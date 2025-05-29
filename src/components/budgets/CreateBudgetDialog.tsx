
'use client';

import * as React from 'react';
import { useForm, Controller } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import * as z from 'zod';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Calendar } from '@/components/ui/calendar';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { CalendarIcon, Loader2, ListPlus } from 'lucide-react';
import { format } from 'date-fns';
import { cn } from '@/lib/utils';
import type { Budget, BudgetType, FirestoreBudgetData, Category } from '@/types';
import { useAuth } from '@/contexts/AuthContext';
import { addBudget, updateBudget, getUserCategories } from '@/lib/firebase/firestore';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useToast } from '@/hooks/use-toast';
import Link from 'next/link';

const budgetFormSchema = z.object({
  name: z.string().min(1, 'Budget name is required'),
  amountBudgeted: z.coerce.number().positive('Amount must be positive'),
  type: z.enum(['monthly', 'savings_goal', 'one_time']).default('monthly'),
  categoryId: z.string().optional(), // Will store category name
  startDate: z.date({ required_error: 'Start date is required' }),
  endDate: z.date().optional(),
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
  initialData?: Budget;
}

const OVERALL_BUDGET_VALUE = "_OVERALL_BUDGET_"; // Special value for non-category specific budget

export default function CreateBudgetDialog({ isOpen, onClose, initialData }: CreateBudgetDialogProps) {
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const { toast } = useToast();

  const form = useForm<BudgetFormValues>({
    resolver: zodResolver(budgetFormSchema),
  });

  const { register, handleSubmit, control, formState: { errors, isSubmitting: isFormSubmitting }, watch, reset, setValue } = form;
  const budgetType = watch('type');

  const { data: userCategories, isLoading: categoriesLoading, error: categoriesError } = useQuery<Category[], Error>({
    queryKey: ['userCategories', user?.uid, 'expenseForBudget'], // More specific key
    queryFn: async () => {
      if (!user?.uid) return [];
      const allCats = await getUserCategories(user.uid);
      // Budgets are typically for expenses, but we could allow income budgets too.
      // For now, let's provide all categories or filter for 'expense'.
      // Decided to show all for now, user can decide. Could be refined.
      return allCats; 
    },
    enabled: !!user && isOpen, // Fetch only when dialog is open and user is available
  });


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

      if (budgetData.id) {
        return updateBudget(user.uid, budgetData.id, dataToSave);
      } else {
        return addBudget(user.uid, dataToSave);
      }
    },
    onSuccess: () => {
      toast({
        title: initialData ? 'Budget Updated' : 'Budget Created',
        description: `Successfully ${initialData ? 'updated' : 'created'} budget.`,
      });
      queryClient.invalidateQueries({ queryKey: ['budgets', user?.uid] });
      queryClient.invalidateQueries({ queryKey: ['dashboardData', user?.uid] }); // If dashboard uses budget info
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
    reset({ 
      name: '',
      amountBudgeted: undefined,
      type: 'monthly',
      categoryId: OVERALL_BUDGET_VALUE,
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
          categoryId: initialData.categoryId || OVERALL_BUDGET_VALUE, // Ensure OVERALL_BUDGET_VALUE if empty
          startDate: new Date(initialData.startDate),
          endDate: initialData.endDate ? new Date(initialData.endDate) : undefined,
        });
      } else {
         reset({
            name: '',
            amountBudgeted: undefined,
            type: 'monthly',
            categoryId: OVERALL_BUDGET_VALUE,
            startDate: new Date(),
            endDate: undefined,
        });
      }
    }
  }, [isOpen, initialData, reset]);
  
  const isProcessing = mutation.isPending || isFormSubmitting || (categoriesLoading && isOpen);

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
            <Input id="name" {...register('name')} placeholder="e.g., Monthly Groceries, Vacation Fund" disabled={isProcessing} />
            {errors.name && <p className="text-sm text-destructive mt-1">{errors.name.message}</p>}
          </div>

          <div>
            <Label htmlFor="amountBudgeted">Amount</Label>
            <Input id="amountBudgeted" type="number" step="0.01" {...register('amountBudgeted')} placeholder="0.00" disabled={isProcessing} />
            {errors.amountBudgeted && <p className="text-sm text-destructive mt-1">{errors.amountBudgeted.message}</p>}
          </div>

          <div>
            <Label htmlFor="type">Budget Type</Label>
            <Controller
              name="type"
              control={control}
              render={({ field }) => (
                <Select onValueChange={field.onChange} defaultValue={field.value} disabled={isProcessing}>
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
              <div className="flex items-center gap-2">
                <Controller
                    name="categoryId"
                    control={control}
                    render={({ field }) => (
                    <Select 
                        onValueChange={field.onChange} 
                        value={field.value || OVERALL_BUDGET_VALUE}
                        disabled={isProcessing || categoriesLoading}
                    >
                        <SelectTrigger id="categoryId" className="flex-grow">
                            <SelectValue placeholder={categoriesLoading ? "Loading..." : "Select category"} />
                        </SelectTrigger>
                        <SelectContent>
                        <SelectItem value={OVERALL_BUDGET_VALUE}>Overall Budget (No Specific Category)</SelectItem>
                        {categoriesLoading ? (
                            <div className="p-2 text-center text-muted-foreground">Loading categories...</div>
                        ) : categoriesError ? (
                            <div className="p-2 text-center text-destructive">Error loading.</div>
                        ): (userCategories || []).length > 0 ? (
                            (userCategories || []).map(cat => (
                            <SelectItem key={cat.id} value={cat.name}>{cat.name} ({cat.type})</SelectItem>
                            ))
                        ) : (
                             <div className="p-4 text-center text-muted-foreground">
                              No categories found. 
                              <Link href="/settings#categories" className="text-primary underline ml-1" onClick={onCloseAndReset}>Add one?</Link>
                            </div>
                        )}
                        </SelectContent>
                    </Select>
                    )}
                />
                 <Button variant="outline" size="icon" asChild disabled={isProcessing} onClick={onCloseAndReset}>
                    <Link href="/settings#categories" aria-label="Manage Categories">
                        <ListPlus />
                    </Link>
                 </Button>
              </div>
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
                    <Button variant="outline" className={cn("w-full justify-start text-left font-normal", !field.value && "text-muted-foreground")} disabled={isProcessing}>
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
                      <Button variant="outline" className={cn("w-full justify-start text-left font-normal", !field.value && "text-muted-foreground")} disabled={isProcessing}>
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
            <Button type="button" variant="outline" onClick={onCloseAndReset} disabled={isProcessing}>Cancel</Button>
            <Button type="submit" disabled={isProcessing}>
              {isProcessing ? <><Loader2 className="mr-2 h-4 w-4 animate-spin" />Processing...</> : (initialData ? 'Save Changes' : 'Create Budget')}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
