'use client';

import * as React from 'react';
import { useForm, Controller } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import * as z from 'zod';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Textarea } from '@/components/ui/textarea';
import { Card, CardContent, CardHeader, CardTitle, CardFooter } from '@/components/ui/card';
import { Calendar } from '@/components/ui/calendar';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { CalendarIcon, MapPin, Zap, Loader2, ListPlus, Repeat, XCircle, TagsIcon, PlusCircle } from 'lucide-react';
import { format, parseISO } from 'date-fns';
import { cn } from '@/lib/utils';
import { useToast } from '@/hooks/use-toast';
import { categorizeTransaction, type CategorizeTransactionInput } from '@/ai/flows/categorize-transaction';
import type { PastTransaction, Transaction, FirestoreTransactionData, Category, TransactionType, RecurrenceSettings, NewCategoryData } from '@/types';
import { RECURRENCE_FREQUENCIES, RECURRENCE_FREQUENCY_LABELS } from '@/lib/constants';
import { useAuth } from '@/contexts/AuthContext';
import { addTransaction, updateTransaction, getUserCategories, addCategory } from '@/lib/firebase/firestore';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { Switch } from '@/components/ui/switch';
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from '@/components/ui/accordion';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";


const recurrenceSchema = z.object({
    isRecurring: z.boolean().default(false),
    frequency: z.enum(RECURRENCE_FREQUENCIES).optional(),
    endDate: z.date().optional().nullable(),
}).refine(data => {
    if (data.isRecurring && !data.frequency) {
        return false;
    }
    return true;
}, {
    message: "Frequency is required for recurring transactions.",
    path: ["frequency"],
});

const transactionFormSchema = z.object({
  type: z.enum(['income', 'expense']).default('expense'),
  amount: z.coerce.number().positive({ message: 'Amount must be positive' }),
  date: z.date({ required_error: 'Date is required' }),
  categoryId: z.string().min(1, { message: 'Category is required. Please select or add one.' }),
  description: z.string().min(1, { message: 'Description is required' }).max(100),
  paymentMethod: z.string().optional(),
  location: z.string().optional(),
  tags: z.string().optional(),
  recurrence: recurrenceSchema.optional(),
});

type TransactionFormValues = z.infer<typeof transactionFormSchema>;

interface TransactionFormProps {
  transaction?: Transaction;
}

const mockPastTransactions: PastTransaction[] = [
    { description: "Starbucks coffee", category: "Food & Drinks" },
    { description: "Monthly rent payment", category: "Housing" },
    { description: "Netflix subscription", category: "Life & Entertainment" }
];

const newCategoryFormSchema = z.object({
  newCategoryName: z.string().min(1, "Category name is required").max(50, "Category name too long"),
});
type NewCategoryFormValues = z.infer<typeof newCategoryFormSchema>;

export default function TransactionForm({ transaction }: TransactionFormProps) {
  const { toast } = useToast();
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const router = useRouter();
  const isEditMode = !!transaction;

  const [isAISuggesting, setIsAISuggesting] = React.useState(false);
  const [isAddCategoryDialogOpen, setIsAddCategoryDialogOpen] = React.useState(false);
  
  const newCategoryForm = useForm<NewCategoryFormValues>({
    resolver: zodResolver(newCategoryFormSchema),
    defaultValues: { newCategoryName: '' },
  });


  const form = useForm<TransactionFormValues>({
    resolver: zodResolver(transactionFormSchema),
    defaultValues: {
      type: transaction?.type || 'expense',
      amount: transaction?.amount || undefined,
      date: transaction?.date ? parseISO(transaction.date) : new Date(),
      categoryId: transaction?.categoryId || '',
      description: transaction?.description || '',
      paymentMethod: transaction?.paymentMethod || '',
      location: transaction?.location || '',
      tags: transaction?.tags ? transaction.tags.join(', ') : '',
      recurrence: transaction?.recurrence ? {
        isRecurring: transaction.recurrence.isRecurring,
        frequency: transaction.recurrence.frequency,
        endDate: transaction.recurrence.endDate ? parseISO(transaction.recurrence.endDate) : null,
      } : { isRecurring: false, frequency: 'monthly', endDate: null },
    },
  });

  const { register, handleSubmit, control, formState: { errors, isSubmitting: isFormSubmitting }, watch, setValue, reset } = form;
  const descriptionValue = watch('description');
  const transactionType = watch('type');
  const recurrenceSettings = watch('recurrence');

  const { data: userCategories, isLoading: categoriesLoading, error: categoriesError } = useQuery<Category[], Error>({
    queryKey: ['userCategories', user?.uid],
    queryFn: () => {
      if (!user?.uid) return Promise.resolve([]);
      return getUserCategories(user.uid);
    },
    enabled: !!user,
  });

  const availableCategories = React.useMemo(() => {
    if (!userCategories) return [];
    return userCategories.filter(cat => cat.type === transactionType);
  }, [userCategories, transactionType]);


  React.useEffect(() => {
    if (transaction) {
      reset({
        type: transaction.type,
        amount: transaction.amount,
        date: parseISO(transaction.date),
        categoryId: transaction.categoryId,
        description: transaction.description,
        paymentMethod: transaction.paymentMethod || '',
        location: transaction.location || '',
        tags: transaction.tags ? transaction.tags.join(', ') : '',
        recurrence: transaction.recurrence ? {
            isRecurring: transaction.recurrence.isRecurring,
            frequency: transaction.recurrence.frequency,
            endDate: transaction.recurrence.endDate ? parseISO(transaction.recurrence.endDate) : null,
        } : { isRecurring: false, frequency: 'monthly', endDate: null },
      });
    } else {
       reset({
        type: 'expense',
        amount: undefined,
        date: new Date(),
        categoryId: '',
        description: '',
        paymentMethod: '',
        location: '',
        tags: '',
        recurrence: { isRecurring: false, frequency: 'monthly', endDate: null },
      });
    }
  }, [transaction, reset]);

  const transactionMutation = useMutation({
    mutationFn: async (data: TransactionFormValues) => {
      if (!user) throw new Error("User not authenticated");

      const tagsArray = data.tags ? data.tags.split(',').map(tag => tag.trim()).filter(tag => tag) : [];

      const transactionDataToSave: Omit<FirestoreTransactionData, 'createdAt' | 'updatedAt' | 'userId'> = {
          type: data.type,
          amount: data.amount,
          date: data.date.toISOString(),
          categoryId: data.categoryId,
          description: data.description,
          paymentMethod: data.paymentMethod || '',
          location: data.location || '',
          tags: tagsArray,
          recurrence: data.recurrence?.isRecurring ? {
              isRecurring: true,
              frequency: data.recurrence.frequency!,
              endDate: data.recurrence.endDate ? data.recurrence.endDate.toISOString() : null,
          } : null,
      };

      if (isEditMode && transaction?.id) {
        await updateTransaction(user.uid, transaction.id, transactionDataToSave);
      } else {
        await addTransaction(user.uid, transactionDataToSave);
      }
    },
    onSuccess: () => {
      toast({
        title: `Transaction ${isEditMode ? 'updated' : 'added'}!`,
        description: `Successfully ${isEditMode ? 'updated' : 'recorded'} transaction.`,
      });
      queryClient.invalidateQueries({ queryKey: ['transactions', user?.uid] });
      queryClient.invalidateQueries({ queryKey: ['transaction', user?.uid, transaction?.id] });
      queryClient.invalidateQueries({ queryKey: ['dashboardData', user?.uid] });
      queryClient.invalidateQueries({ queryKey: ['budgets', user?.uid] });
      queryClient.invalidateQueries({ queryKey: ['analysisData', user?.uid]});

      if (isEditMode && transaction?.id) {
        router.push(`/transactions/${transaction.id}`);
      } else {
        reset(); // Reset main form
        router.push('/transactions');
      }
    },
    onError: (error: Error) => {
      toast({
        title: `Error ${isEditMode ? 'updating' : 'saving'} transaction`,
        description: error.message || `Could not ${isEditMode ? 'update' : 'save'} transaction. Please try again.`,
        variant: "destructive",
      });
    },
  });

  const addCategoryMutation = useMutation({
    mutationFn: (categoryData: NewCategoryData) => {
      if (!user?.uid) throw new Error("User not authenticated");
      return addCategory(user.uid, categoryData);
    },
    onSuccess: (newCategoryId, variables) => { // Firestore addCategory now returns id
      toast({ title: "Category Added", description: `Category "${variables.name}" successfully created.` });
      queryClient.invalidateQueries({ queryKey: ['userCategories', user?.uid] }).then(() => {
          // After categories are refetched, set the value.
          // We need to ensure the new category is in the availableCategories list.
          // The name is what's stored in categoryId field.
          setValue('categoryId', variables.name, { shouldValidate: true });
      });
      newCategoryForm.reset();
      setIsAddCategoryDialogOpen(false);
    },
    onError: (error: Error) => {
      toast({ title: "Error Adding Category", description: error.message || "Could not add category.", variant: "destructive" });
    },
  });

  const handleAddNewCategory = (data: NewCategoryFormValues) => {
    const newCategory: NewCategoryData = {
      name: data.newCategoryName.trim(),
      type: transactionType, // Use the current transaction type
    };
    addCategoryMutation.mutate(newCategory);
  };


  const onSubmit = (data: TransactionFormValues) => {
    transactionMutation.mutate(data);
  };

  const handleDescriptionBlur = async () => {
    if (descriptionValue && descriptionValue.trim().length > 2 && !form.getValues('categoryId') && !isEditMode) {
      setIsAISuggesting(true);
      try {
        const aiInput: CategorizeTransactionInput = {
          description: descriptionValue,
          pastTransactions: mockPastTransactions, 
        };
        const result = await categorizeTransaction(aiInput);
        if (result.category) {
          const suggestedCatExists = availableCategories.find(cat => cat.name === result.category);
          if (suggestedCatExists) {
            setValue('categoryId', result.category, { shouldValidate: true });
            toast({
              title: "AI Suggestion Applied",
              description: `Category set to: ${result.category}`,
            });
          } else {
             toast({
              title: "AI Suggestion",
              description: `Suggested: ${result.category}. You can add it using the '+' button or choose an existing one.`,
              variant: "default"
            });
          }
        }
      } catch (error) {
        console.error("AI categorization error:", error);
         toast({ title: "AI Error", description: "Could not get AI category suggestion.", variant: "destructive"});
      } finally {
        setIsAISuggesting(false);
      }
    }
  };

  const isProcessing = transactionMutation.isPending || isFormSubmitting || isAISuggesting || (categoriesLoading && !!user);
  const isAddingCategory = addCategoryMutation.isPending;


  return (
    <>
    <Card className="shadow-lg">
      <CardHeader>
        <CardTitle>{isEditMode ? 'Edit Transaction' : 'Create New Transaction'}</CardTitle>
      </CardHeader>
      <CardContent>
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-6">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 sm:gap-6">
            <div>
              <Label htmlFor="type">Type</Label>
              <Controller
                name="type"
                control={control}
                render={({ field }) => (
                  <Select
                    onValueChange={(value) => {
                        field.onChange(value);
                        setValue('categoryId', ''); // Reset category when type changes
                    }}
                    value={field.value}
                    disabled={isProcessing}
                  >
                    <SelectTrigger id="type">
                      <SelectValue placeholder="Select type" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="expense">Expense</SelectItem>
                      <SelectItem value="income">Income</SelectItem>
                    </SelectContent>
                  </Select>
                )}
              />
            </div>

            <div>
              <Label htmlFor="amount">Amount</Label>
              <Input id="amount" type="number" step="0.01" {...register('amount')} placeholder="0.00" disabled={isProcessing} />
              {errors.amount && <p className="text-sm text-destructive mt-1">{errors.amount.message}</p>}
            </div>
          </div>

          <div>
            <Label htmlFor="date">Date</Label>
            <Controller
                name="date"
                control={control}
                render={({ field }) => (
                    <Popover>
                    <PopoverTrigger asChild>
                        <Button
                        variant={"outline"}
                        className={cn("w-full justify-start text-left font-normal", !field.value && "text-muted-foreground")}
                        disabled={isProcessing}
                        >
                        <CalendarIcon className="mr-2 h-4 w-4" />
                        {field.value ? format(field.value, "PPP") : <span>Pick a date</span>}
                        </Button>
                    </PopoverTrigger>
                    <PopoverContent className="w-auto p-0">
                        <Calendar mode="single" selected={field.value} onSelect={field.onChange} initialFocus disabled={isProcessing} />
                    </PopoverContent>
                    </Popover>
                )}
            />
            {errors.date && <p className="text-sm text-destructive mt-1">{errors.date.message}</p>}
          </div>

          <div>
            <Label htmlFor="description">Description</Label>
            <Textarea id="description" {...register('description')} placeholder="e.g., Groceries, Salary, Dinner" onBlur={handleDescriptionBlur} disabled={isProcessing} />
            {errors.description && <p className="text-sm text-destructive mt-1">{errors.description.message}</p>}
            {isAISuggesting && <p className="text-sm text-muted-foreground mt-1 flex items-center"><Zap className="w-4 h-4 mr-1 animate-pulse" />Suggesting category...</p>}
          </div>

          <div>
            <Label htmlFor="categoryId">Category</Label>
             <div className="flex items-center gap-2">
                <Controller
                    name="categoryId"
                    control={control}
                    render={({ field }) => (
                    <Select
                        onValueChange={field.onChange}
                        value={field.value}
                        disabled={isProcessing || categoriesLoading}
                    >
                        <SelectTrigger id="categoryId" className="flex-grow">
                          <SelectValue placeholder={categoriesLoading ? "Loading categories..." : `Select ${transactionType} category`} />
                        </SelectTrigger>
                        <SelectContent>
                          {categoriesLoading ? (
                            <div className="p-2 text-center text-muted-foreground">Loading...</div>
                          ) : categoriesError ? (
                            <div className="p-2 text-center text-destructive">Error loading.</div>
                          ) : availableCategories.length > 0 ? (
                            availableCategories.map((cat) => (
                              <SelectItem key={cat.id} value={cat.name}>
                                {cat.name}
                              </SelectItem>
                            ))
                          ) : (
                            <div className="p-4 text-center text-muted-foreground">
                              No {transactionType} categories found.
                            </div>
                          )}
                        </SelectContent>
                    </Select>
                    )}
                />
                 <Button 
                    type="button" 
                    variant="outline" 
                    size="icon" 
                    onClick={() => setIsAddCategoryDialogOpen(true)} 
                    disabled={isProcessing || categoriesLoading}
                    aria-label="Add New Category"
                >
                    <PlusCircle className="h-4 w-4"/>
                 </Button>
            </div>
            {errors.categoryId && <p className="text-sm text-destructive mt-1">{errors.categoryId.message}</p>}
            {(!categoriesLoading && !categoriesError && availableCategories.length === 0) && (
                <p className="text-xs text-muted-foreground mt-1">
                    No {transactionType} categories available. Click the '+' to add one.
                </p>
            )}
          </div>

          <div>
            <Label htmlFor="tags">Tags (Optional, comma-separated)</Label>
            <Input id="tags" {...register('tags')} placeholder="e.g., work, personal, vacation" disabled={isProcessing} />
            {errors.tags && <p className="text-sm text-destructive mt-1">{errors.tags.message}</p>}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 sm:gap-6">
            <div>
              <Label htmlFor="paymentMethod">Payment Method (Optional)</Label>
              <Input id="paymentMethod" {...register('paymentMethod')} placeholder="e.g., Credit Card, Cash" disabled={isProcessing} />
            </div>

            <div>
              <Label htmlFor="location">Location (Optional)</Label>
              <div className="flex items-center gap-2">
                <Input id="location" {...register('location')} placeholder="e.g., Starbucks Downtown" className="flex-grow" disabled={isProcessing}/>
                <Button type="button" variant="outline" size="icon" aria-label="Tag location" disabled>
                    <MapPin className="h-4 w-4"/>
                </Button>
              </div>
            </div>
          </div>

          <Accordion type="single" collapsible className="w-full">
            <AccordionItem value="recurrence">
              <AccordionTrigger>
                <div className="flex items-center gap-2">
                  <Repeat className="h-4 w-4 text-muted-foreground" />
                  Recurring Transaction (Optional)
                </div>
              </AccordionTrigger>
              <AccordionContent className="space-y-4 pt-4">
                <div className="flex items-center space-x-2">
                  <Controller
                    name="recurrence.isRecurring"
                    control={control}
                    render={({ field }) => (
                      <Switch
                        id="isRecurring"
                        checked={field.value}
                        onCheckedChange={(checked) => {
                            field.onChange(checked);
                            if (!checked) {
                                setValue('recurrence.frequency', undefined);
                                setValue('recurrence.endDate', null);
                            } else if (checked && !recurrenceSettings?.frequency) {
                                setValue('recurrence.frequency', 'monthly');
                            }
                        }}
                        disabled={isProcessing}
                      />
                    )}
                  />
                  <Label htmlFor="isRecurring" className="cursor-pointer">Mark as recurring</Label>
                </div>

                {recurrenceSettings?.isRecurring && (
                  <>
                    <div>
                      <Label htmlFor="recurrenceFrequency">Frequency</Label>
                      <Controller
                        name="recurrence.frequency"
                        control={control}
                        render={({ field }) => (
                          <Select
                            onValueChange={field.onChange}
                            value={field.value}
                            disabled={isProcessing}
                          >
                            <SelectTrigger id="recurrenceFrequency">
                              <SelectValue placeholder="Select frequency" />
                            </SelectTrigger>
                            <SelectContent>
                              {RECURRENCE_FREQUENCIES.map(freq => (
                                <SelectItem key={freq} value={freq}>
                                  {RECURRENCE_FREQUENCY_LABELS[freq]}
                                </SelectItem>
                              ))}
                            </SelectContent>
                          </Select>
                        )}
                      />
                      {errors.recurrence?.frequency && <p className="text-sm text-destructive mt-1">{errors.recurrence.frequency.message}</p>}
                    </div>
                    <div>
                      <Label htmlFor="recurrenceEndDate">End Date (Optional)</Label>
                       <div className="flex items-center gap-2">
                        <Controller
                            name="recurrence.endDate"
                            control={control}
                            render={({ field }) => (
                            <Popover>
                                <PopoverTrigger asChild>
                                <Button
                                    variant={"outline"}
                                    className={cn("w-full justify-start text-left font-normal", !field.value && "text-muted-foreground")}
                                    disabled={isProcessing}
                                >
                                    <CalendarIcon className="mr-2 h-4 w-4" />
                                    {field.value ? format(field.value, "PPP") :
                                    <span>Never (or pick a date)</span>}
                                </Button>
                                </PopoverTrigger>
                                <PopoverContent className="w-auto p-0">
                                <Calendar mode="single" selected={field.value || undefined} onSelect={field.onChange} initialFocus disabled={(date) => date < new Date(new Date().setHours(0,0,0,0))} />
                                </PopoverContent>
                            </Popover>
                            )}
                        />
                        {recurrenceSettings?.endDate && (
                            <Button variant="ghost" size="icon" onClick={() => setValue('recurrence.endDate', null)} disabled={isProcessing} aria-label="Clear end date">
                                <XCircle className="h-4 w-4 text-muted-foreground"/>
                            </Button>
                        )}
                        </div>
                      {errors.recurrence?.endDate && <p className="text-sm text-destructive mt-1">{errors.recurrence.endDate.message}</p>}
                    </div>
                  </>
                )}
              </AccordionContent>
            </AccordionItem>
          </Accordion>

          <CardFooter className="flex justify-end pt-4 px-0">
            <Button type="submit" className="w-full sm:w-auto" disabled={isProcessing}>
              {isProcessing ? <><Loader2 className="mr-2 h-4 w-4 animate-spin" /> Processing...</> : (isEditMode ? 'Save Changes' : 'Add Transaction')}
            </Button>
          </CardFooter>
        </form>
      </CardContent>
    </Card>

    {/* Add New Category Dialog */}
    <Dialog open={isAddCategoryDialogOpen} onOpenChange={setIsAddCategoryDialogOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Add New {transactionType === 'income' ? 'Income' : 'Expense'} Category</DialogTitle>
            <DialogDescription>
              Enter the name for your new category. It will be specific to {transactionType === 'income' ? 'income' : 'expense'} transactions.
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={newCategoryForm.handleSubmit(handleAddNewCategory)} className="space-y-4 py-2">
            <div>
              <Label htmlFor="newCategoryName">Category Name</Label>
              <Input
                id="newCategoryName"
                {...newCategoryForm.register('newCategoryName')}
                placeholder="e.g., Freelance, Utilities"
                disabled={isAddingCategory}
              />
              {newCategoryForm.formState.errors.newCategoryName && (
                <p className="text-sm text-destructive mt-1">{newCategoryForm.formState.errors.newCategoryName.message}</p>
              )}
            </div>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setIsAddCategoryDialogOpen(false)} disabled={isAddingCategory}>
                Cancel
              </Button>
              <Button type="submit" disabled={isAddingCategory}>
                {isAddingCategory ? <><Loader2 className="mr-2 h-4 w-4 animate-spin" /> Saving...</> : 'Save Category'}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </>
  );
}
