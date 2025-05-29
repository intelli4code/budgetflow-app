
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
import { CalendarIcon, Loader2 } from 'lucide-react';
import { format } from 'date-fns';
import { cn } from '@/lib/utils';
import type { Budget, BudgetType, FirestoreBudgetData } from '@/types';
import { CATEGORY_SUGGESTIONS } from '@/lib/constants';
import { useAuth } from '@/contexts/AuthContext';
import { addBudget, updateBudget } from '@/lib/firebase/firestore';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useToast } from '@/hooks/use-toast';

const budgetFormSchema = z.object({
  name: z.string().min(1, 'Budget name is required'),
  amountBudgeted: z.coerce.number().positive('Amount must be positive'),
  type: z.enum(['monthly', 'savings_goal', 'one_time']).default('monthly'),
  categoryId: z.string().optional(), 
  startDate: z.date({ required_error: 'Start date is required' }),
  endDate: z.date().optional(),
  // currentSpent is managed by Firestore default or backend logic, not part of form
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
  // onAddBudget is replaced by mutation
  initialData?: Budget; // Changed from Partial<Budget> to full Budget for editing
}

const OVERALL_BUDGET_VALUE = "_OVERALL_BUDGET_";

export default function CreateBudgetDialog({ isOpen, onClose, initialData }: CreateBudgetDialogProps) {
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const { toast } = useToast();

  const form = useForm<BudgetFormValues>({
    resolver: zodResolver(budgetFormSchema),
    // defaultValues will be set in useEffect
  });

  const { register, handleSubmit, control, formState: { errors, isSubmitting }, watch, reset } = form;
  const budgetType = watch('type');

  const mutation = useMutation({
    mutationFn: (budgetData: {values: BudgetFormValues, id?: string}) => {
      if (!user) throw new Error("User not authenticated");
      
      const dataToSave: Omit<FirestoreBudgetData, 'createdAt' | 'updatedAt' | 'userId' | 'currentSpent'> = {
        name: budgetData.values.name,
        amountBudgeted: budgetData.values.amountBudgeted,
        type: budgetData.values.type,
        categoryId: budgetData.values.categoryId === OVERALL_BUDGET_VALUE ? '' : budgetData.values.categoryId,
        startDate: budgetData.values.startDate.toISOString(),
        endDate: budgetData.values.endDate ? budgetData.values.endDate.toISOString() : null,
      };

      if (budgetData.id) { // Editing existing budget
        return updateBudget(user.uid, budgetData.id, dataToSave);
      } else { // Creating new budget
        return addBudget(user.uid, dataToSave);
      }
    },
    onSuccess: () => {
      toast({
        title: initialData ? 'Budget Updated' : 'Budget Created',
        description: `Successfully ${initialData ? 'updated' : 'created'} budget.`,
      });
      queryClient.invalidateQueries({ queryKey: ['budgets', user?.uid] });
      queryClient.invalidateQueries({ queryKey: ['dashboardData', user?.uid] });
      onCloseAndReset();
    },
    onError: (error: Error) => {
      toast({
        title: `Error ${initialData ? 'updating' : 'creating'} budget`,
        description: error.message || "Could not save budget. Please try again.",
        variant: "destructive",
      });
    },
  });

  const onSubmit = (data: BudgetFormValues) => {
    mutation.mutate({values: data, id: initialData?.id});
  };

  const onCloseAndReset = () => {
    reset({ // Reset to empty or initialData if provided for next open
      name: '',
      amountBudgeted: undefined,
      type: 'monthly',
      categoryId: '',
      startDate: new Date(),
      endDate: undefined,
    });
    onClose();
  };

  React.useEffect(() => {
    if (isOpen) {
      if (initialData) {
        reset({
          name: initialData.name,
          amountBudgeted: initialData.amountBudgeted,
          type: initialData.type,
          categoryId: initialData.categoryId || '', // Map null/undefined categoryId to empty string for form
          startDate: new Date(initialData.startDate),
          endDate: initialData.endDate ? new Date(initialData.endDate) : undefined,
        });
      } else {
         reset({
            name: '',
            amountBudgeted: undefined,
            type: 'monthly',
            categoryId: '',
            startDate: new Date(),
            endDate: undefined,
        });
      }
    }
  }, [isOpen, initialData, reset]);


  return (
    <Dialog open={isOpen} onOpenChange={(open) => { if (!open) onCloseAndReset(); }}>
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
            <Input id="name" {...register('name')} placeholder="e.g., Monthly Groceries, Vacation Fund" disabled={mutation.isPending || isSubmitting} />
            {errors.name && <p className="text-sm text-destructive mt-1">{errors.name.message}</p>}
          </div>

          <div>
            <Label htmlFor="amountBudgeted">Amount</Label>
            <Input id="amountBudgeted" type="number" step="0.01" {...register('amountBudgeted')} placeholder="0.00" disabled={mutation.isPending || isSubmitting} />
            {errors.amountBudgeted && <p className="text-sm text-destructive mt-1">{errors.amountBudgeted.message}</p>}
          </div>

          <div>
            <Label htmlFor="type">Budget Type</Label>
            <Controller
              name="type"
              control={control}
              render={({ field }) => (
                <Select onValueChange={field.onChange} defaultValue={field.value} disabled={mutation.isPending || isSubmitting}>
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

          {budgetType !== 'savings_goal' && ( // For monthly or one-time, category is relevant
            <div>
              <Label htmlFor="categoryId">Category (Optional)</Label>
              <Controller
                name="categoryId"
                control={control}
                render={({ field }) => (
                  <Select 
                    onValueChange={(selectedValue) => field.onChange(selectedValue)} 
                    value={field.value || OVERALL_BUDGET_VALUE} // Default to "Overall Budget" if empty
                    disabled={mutation.isPending || isSubmitting}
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
                    <Button variant="outline" className={cn("w-full justify-start text-left font-normal", !field.value && "text-muted-foreground")} disabled={mutation.isPending || isSubmitting}>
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
                      <Button variant="outline" className={cn("w-full justify-start text-left font-normal", !field.value && "text-muted-foreground")} disabled={mutation.isPending || isSubmitting}>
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
            <Button type="button" variant="outline" onClick={onCloseAndReset} disabled={mutation.isPending || isSubmitting}>Cancel</Button>
            <Button type="submit" disabled={mutation.isPending || isSubmitting}>
              {mutation.isPending || isSubmitting ? <><Loader2 className="mr-2 h-4 w-4 animate-spin" />Processing...</> : (initialData ? 'Save Changes' : 'Create Budget')}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
