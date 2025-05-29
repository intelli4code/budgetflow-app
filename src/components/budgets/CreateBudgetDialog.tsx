'use client';

import * as React from 'react';
import { useForm, Controller } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import * as z from 'zod';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogClose } from '@/components/ui/dialog';
import { Calendar } from '@/components/ui/calendar';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { CalendarIcon } from 'lucide-react';
import { format } from 'date-fns';
import { cn } from '@/lib/utils';
import type { Budget, BudgetType } from '@/types';
import { CATEGORY_SUGGESTIONS } from '@/lib/constants';

const budgetFormSchema = z.object({
  name: z.string().min(1, 'Budget name is required'),
  amountBudgeted: z.coerce.number().positive('Amount must be positive'),
  type: z.enum(['monthly', 'savings_goal', 'one_time']).default('monthly'),
  categoryId: z.string().optional(), // Empty string means "Overall Budget"
  startDate: z.date({ required_error: 'Start date is required' }),
  endDate: z.date().optional(),
  currentSpent: z.number().default(0),
}).refine(data => {
    if (data.type === 'one_time' && !data.endDate) {
        return false;
    }
    return true;
}, {
    message: "End date is required for one-time budgets",
    path: ["endDate"],
});

type BudgetFormValues = z.infer<typeof budgetFormSchema>;

interface CreateBudgetDialogProps {
  isOpen: boolean;
  onClose: () => void;
  onAddBudget: (budget: Omit<Budget, 'id' | 'createdAt' | 'updatedAt' | 'userId'>) => void;
  initialData?: Partial<Budget>;
}

const OVERALL_BUDGET_VALUE = "_OVERALL_BUDGET_"; // Special value for "Overall Budget"

export default function CreateBudgetDialog({ isOpen, onClose, onAddBudget, initialData }: CreateBudgetDialogProps) {
  const form = useForm<BudgetFormValues>({
    resolver: zodResolver(budgetFormSchema),
    defaultValues: {
      name: initialData?.name || '',
      amountBudgeted: initialData?.amountBudgeted || undefined,
      type: initialData?.type || 'monthly',
      categoryId: initialData?.categoryId || '', // Form stores "" for Overall Budget
      startDate: initialData?.startDate ? new Date(initialData.startDate) : new Date(),
      endDate: initialData?.endDate ? new Date(initialData.endDate) : undefined,
      currentSpent: initialData?.currentSpent || 0,
    },
  });

  const { register, handleSubmit, control, formState: { errors }, watch, reset } = form;
  const budgetType = watch('type');

  const onSubmit = (data: BudgetFormValues) => {
    onAddBudget({
        ...data,
        startDate: data.startDate.toISOString(),
        endDate: data.endDate ? data.endDate.toISOString() : null,
    });
    reset();
    onClose();
  };

  React.useEffect(() => {
    if (isOpen) {
      reset({
        name: initialData?.name || '',
        amountBudgeted: initialData?.amountBudgeted || undefined,
        type: initialData?.type || 'monthly',
        categoryId: initialData?.categoryId || '',
        startDate: initialData?.startDate ? new Date(initialData.startDate) : new Date(),
        endDate: initialData?.endDate ? new Date(initialData.endDate) : undefined,
        currentSpent: initialData?.currentSpent || 0,
      });
    }
  }, [isOpen, initialData, reset]);


  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="sm:max-w-[425px]">
        <DialogHeader>
          <DialogTitle>{initialData ? 'Edit Budget' : 'Create New Budget'}</DialogTitle>
          <DialogDescription>
            Set up a new budget or savings goal to track your finances.
          </DialogDescription>
        </DialogHeader>
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4 py-4">
          <div>
            <Label htmlFor="name">Budget Name</Label>
            <Input id="name" {...register('name')} placeholder="e.g., Monthly Groceries, Vacation Fund" />
            {errors.name && <p className="text-sm text-destructive mt-1">{errors.name.message}</p>}
          </div>

          <div>
            <Label htmlFor="amountBudgeted">Amount</Label>
            <Input id="amountBudgeted" type="number" step="0.01" {...register('amountBudgeted')} placeholder="0.00" />
            {errors.amountBudgeted && <p className="text-sm text-destructive mt-1">{errors.amountBudgeted.message}</p>}
          </div>

          <div>
            <Label htmlFor="type">Budget Type</Label>
            <Controller
              name="type"
              control={control}
              render={({ field }) => (
                <Select onValueChange={field.onChange} defaultValue={field.value}>
                  <SelectTrigger id="type"><SelectValue placeholder="Select type" /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="monthly">Monthly</SelectItem>
                    <SelectItem value="savings_goal">Savings Goal</SelectItem>
                    <SelectItem value="one_time">One-Time</SelectItem>
                  </SelectContent>
                </Select>
              )}
            />
          </div>

          {budgetType !== 'savings_goal' && (
            <div>
              <Label htmlFor="categoryId">Category (Optional)</Label>
              <Controller
                name="categoryId"
                control={control}
                render={({ field }) => (
                  <Select 
                    onValueChange={(selectedValue) => {
                      if (selectedValue === OVERALL_BUDGET_VALUE) {
                        field.onChange(''); // Store empty string in form for "Overall Budget"
                      } else {
                        field.onChange(selectedValue);
                      }
                    }} 
                    value={field.value === '' ? OVERALL_BUDGET_VALUE : field.value} // Map form's "" to special value for Select
                  >
                    <SelectTrigger id="categoryId"><SelectValue placeholder="Select category (optional)" /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value={OVERALL_BUDGET_VALUE}>Overall Budget</SelectItem>
                      {CATEGORY_SUGGESTIONS.map(cat => (
                        <SelectItem key={cat} value={cat}>{cat}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                )}
              />
            </div>
          )}

          <div>
            <Label htmlFor="startDate">Start Date</Label>
            <Controller
              name="startDate"
              control={control}
              render={({ field }) => (
                <Popover>
                  <PopoverTrigger asChild>
                    <Button variant="outline" className={cn("w-full justify-start text-left font-normal", !field.value && "text-muted-foreground")}>
                      <CalendarIcon className="mr-2 h-4 w-4" />
                      {field.value ? format(field.value, "PPP") : <span>Pick a start date</span>}
                    </Button>
                  </PopoverTrigger>
                  <PopoverContent className="w-auto p-0"><Calendar mode="single" selected={field.value} onSelect={field.onChange} initialFocus /></PopoverContent>
                </Popover>
              )}
            />
            {errors.startDate && <p className="text-sm text-destructive mt-1">{errors.startDate.message}</p>}
          </div>

          {(budgetType === 'one_time' || budgetType === 'savings_goal') && (
            <div>
              <Label htmlFor="endDate">End Date {budgetType === 'one_time' ? '' : '(Optional for Savings Goal)'}</Label>
              <Controller
                name="endDate"
                control={control}
                render={({ field }) => (
                  <Popover>
                    <PopoverTrigger asChild>
                      <Button variant="outline" className={cn("w-full justify-start text-left font-normal", !field.value && "text-muted-foreground")}>
                        <CalendarIcon className="mr-2 h-4 w-4" />
                        {field.value ? format(field.value, "PPP") : <span>Pick an end date</span>}
                      </Button>
                    </PopoverTrigger>
                    <PopoverContent className="w-auto p-0"><Calendar mode="single" selected={field.value} onSelect={field.onChange} initialFocus /></PopoverContent>
                  </Popover>
                )}
              />
              {errors.endDate && <p className="text-sm text-destructive mt-1">{errors.endDate.message}</p>}
            </div>
          )}

          <DialogFooter>
            <DialogClose asChild><Button type="button" variant="outline">Cancel</Button></DialogClose>
            <Button type="submit">{initialData ? 'Save Changes' : 'Create Budget'}</Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
