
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
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Calendar } from '@/components/ui/calendar';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { CalendarIcon, Paperclip, MapPin, Zap, Loader2 } from 'lucide-react';
import { format } from 'date-fns';
import { cn } from '@/lib/utils';
import { useToast } from '@/hooks/use-toast';
import { categorizeTransaction, type CategorizeTransactionInput } from '@/ai/flows/categorize-transaction';
import type { PastTransaction, Transaction, TransactionType, FirestoreTransactionData } from '@/types';
import { CATEGORY_SUGGESTIONS } from '@/lib/constants';
import { useAuth } from '@/contexts/AuthContext';
import { addTransaction } from '@/lib/firebase/firestore'; // Import addTransaction
import { useMutation, useQueryClient } from '@tanstack/react-query';


const transactionFormSchema = z.object({
  type: z.enum(['income', 'expense']).default('expense'),
  amount: z.coerce.number().positive({ message: 'Amount must be positive' }),
  date: z.date({ required_error: 'Date is required' }),
  categoryId: z.string().min(1, { message: 'Category is required' }),
  description: z.string().min(1, { message: 'Description is required' }).max(100),
  paymentMethod: z.string().optional(),
  location: z.string().optional(),
});

type TransactionFormValues = z.infer<typeof transactionFormSchema>;

const mockPastTransactions: PastTransaction[] = [
    { description: "Starbucks coffee", category: "Food & Drinks" },
    { description: "Monthly rent payment", category: "Housing" },
    { description: "Netflix subscription", category: "Life & Entertainment" }
];

export default function TransactionForm({ initialData }: { initialData?: Partial<Transaction> }) {
  const { toast } = useToast();
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const [isAISuggesting, setIsAISuggesting] = React.useState(false);
  const [suggestedCategory, setSuggestedCategory] = React.useState<string | null>(null);
  const [showAllCategories, setShowAllCategories] = React.useState(false);

  const form = useForm<TransactionFormValues>({
    resolver: zodResolver(transactionFormSchema),
    defaultValues: {
      type: initialData?.type || 'expense',
      amount: initialData?.amount || undefined,
      date: initialData?.date ? new Date(initialData.date) : new Date(),
      categoryId: initialData?.categoryId || '',
      description: initialData?.description || '',
      paymentMethod: initialData?.paymentMethod || '',
      location: initialData?.location || '',
    },
  });

  const { register, handleSubmit, control, formState: { errors, isSubmitting }, watch, setValue } = form;
  const descriptionValue = watch('description');

  React.useEffect(() => {
    if (suggestedCategory) {
      setValue('categoryId', suggestedCategory, { shouldValidate: true });
    }
  }, [suggestedCategory, setValue]);

  const mutation = useMutation({
    mutationFn: (newTransaction: Omit<FirestoreTransactionData, 'createdAt' | 'updatedAt' | 'userId'>) => {
      if (!user) throw new Error("User not authenticated");
      return addTransaction(user.uid, newTransaction);
    },
    onSuccess: () => {
      toast({
        title: `Transaction ${initialData ? 'updated' : 'added'}!`,
        description: `Successfully recorded transaction.`,
      });
      queryClient.invalidateQueries({ queryKey: ['transactions', user?.uid] });
      form.reset();
      setSuggestedCategory(null);
      setShowAllCategories(false);
    },
    onError: (error) => {
      toast({
        title: "Error saving transaction",
        description: error.message || "Could not save transaction. Please try again.",
        variant: "destructive",
      });
    },
  });


  const handleDescriptionBlur = async () => {
    if (descriptionValue && descriptionValue.trim().length > 2 && !form.getValues('categoryId')) { // Only suggest if category is not already set
      setIsAISuggesting(true);
      setSuggestedCategory(null); 
      try {
        const aiInput: CategorizeTransactionInput = {
          description: descriptionValue,
          pastTransactions: mockPastTransactions, 
        };
        const result = await categorizeTransaction(aiInput);
        if (result.category) {
          setSuggestedCategory(result.category);
           toast({
            title: "AI Suggestion",
            description: `Category suggested: ${result.category}`,
          });
        }
      } catch (error) {
        console.error("AI categorization error:", error);
        // Optionally show a less intrusive error or log it
      } finally {
        setIsAISuggesting(false);
      }
    }
  };
  
  const onSubmit = (data: TransactionFormValues) => {
    if (!user) {
      toast({ title: "Authentication Error", description: "You must be logged in to add a transaction.", variant: "destructive" });
      return;
    }
    const transactionDataToSave: Omit<FirestoreTransactionData, 'createdAt' | 'updatedAt' | 'userId'> = {
        ...data,
        date: data.date.toISOString(), // Convert Date to ISO string
        // photoUrl and other fields if handled
    };
    mutation.mutate(transactionDataToSave);
  };
  
  const currentCategories = React.useMemo(() => {
    let categories = [...CATEGORY_SUGGESTIONS];
    if (suggestedCategory && !categories.includes(suggestedCategory)) {
      categories = [suggestedCategory, ...categories];
    }
    if (showAllCategories) return categories;
    
    if (suggestedCategory) {
        // Ensure suggestedCategory is first, then take next 4 unique ones
        const uniqueTop = [suggestedCategory, ...categories.filter(c => c !== suggestedCategory)];
        return uniqueTop.slice(0,5);
    }
    return categories.slice(0,5);
  }, [suggestedCategory, showAllCategories]);


  return (
    <Card className="shadow-lg">
      <CardHeader>
        <CardTitle>{initialData ? 'Edit Transaction' : 'Create New Transaction'}</CardTitle>
      </CardHeader>
      <CardContent>
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div>
              <Label htmlFor="type">Type</Label>
              <Controller
                name="type"
                control={control}
                render={({ field }) => (
                  <Select onValueChange={field.onChange} defaultValue={field.value} disabled={isSubmitting || mutation.isPending}>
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
              <Input id="amount" type="number" step="0.01" {...register('amount')} placeholder="0.00" disabled={isSubmitting || mutation.isPending} />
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
                        className={cn(
                            "w-full justify-start text-left font-normal",
                            !field.value && "text-muted-foreground"
                        )}
                        disabled={isSubmitting || mutation.isPending}
                        >
                        <CalendarIcon className="mr-2 h-4 w-4" />
                        {field.value ? format(field.value, "PPP") : <span>Pick a date</span>}
                        </Button>
                    </PopoverTrigger>
                    <PopoverContent className="w-auto p-0">
                        <Calendar
                        mode="single"
                        selected={field.value}
                        onSelect={field.onChange}
                        initialFocus
                        disabled={isSubmitting || mutation.isPending}
                        />
                    </PopoverContent>
                    </Popover>
                )}
            />
            {errors.date && <p className="text-sm text-destructive mt-1">{errors.date.message}</p>}
          </div>
          
          <div>
            <Label htmlFor="description">Description</Label>
            <Textarea
              id="description"
              {...register('description')}
              placeholder="e.g., Groceries, Salary, Dinner"
              onBlur={handleDescriptionBlur}
              disabled={isSubmitting || mutation.isPending}
            />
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
                        onValueChange={(value) => { field.onChange(value); if(value !== suggestedCategory) setSuggestedCategory(null);}} 
                        value={field.value}
                        disabled={isSubmitting || mutation.isPending}
                    >
                        <SelectTrigger id="categoryId" className="flex-grow">
                        <SelectValue placeholder="Select category" />
                        </SelectTrigger>
                        <SelectContent>
                        {currentCategories.map((cat) => (
                            <SelectItem key={cat} value={cat}>
                            {cat}{cat === suggestedCategory && !CATEGORY_SUGGESTIONS.includes(cat) && " (New)"}{cat === suggestedCategory && CATEGORY_SUGGESTIONS.includes(cat) && !showAllCategories && " (AI ✨)"}
                            </SelectItem>
                        ))}
                        {!showAllCategories && CATEGORY_SUGGESTIONS.length > 5 && (
                            <Button variant="link" size="sm" className="w-full justify-start p-2 text-primary" onClick={(e) => {e.preventDefault(); setShowAllCategories(true);}}>Show all...</Button>
                        )}
                         {showAllCategories && (
                            <Button variant="link" size="sm" className="w-full justify-start p-2 text-primary" onClick={(e) => {e.preventDefault(); setShowAllCategories(false);}}>Show less...</Button>
                        )}
                        </SelectContent>
                    </Select>
                    )}
                />
            </div>
            {errors.categoryId && <p className="text-sm text-destructive mt-1">{errors.categoryId.message}</p>}
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div>
              <Label htmlFor="paymentMethod">Payment Method (Optional)</Label>
              <Input id="paymentMethod" {...register('paymentMethod')} placeholder="e.g., Credit Card, Cash" disabled={isSubmitting || mutation.isPending} />
            </div>

            <div>
              <Label htmlFor="location">Location (Optional)</Label>
              <div className="flex items-center gap-2">
                <Input id="location" {...register('location')} placeholder="e.g., Starbucks Downtown" className="flex-grow" disabled={isSubmitting || mutation.isPending}/>
                <Button type="button" variant="outline" size="icon" aria-label="Tag location" disabled={isSubmitting || mutation.isPending}>
                    <MapPin className="h-4 w-4"/>
                </Button>
              </div>
            </div>
          </div>
          
          <div>
            <Label htmlFor="photo">Attach Receipt (Optional)</Label>
            <div className="flex items-center gap-2">
                <Input id="photo" type="file" className="flex-grow" accept="image/*" disabled={isSubmitting || mutation.isPending} />
                <Paperclip className="h-5 w-5 text-muted-foreground" />
            </div>
          </div>

          <div className="flex justify-end pt-4">
            <Button type="submit" className="w-full sm:w-auto" disabled={isSubmitting || mutation.isPending || isAISuggesting}>
              {mutation.isPending || isSubmitting ? <><Loader2 className="mr-2 h-4 w-4 animate-spin" /> Processing...</> : (initialData ? 'Save Changes' : 'Add Transaction')}
            </Button>
          </div>
        </form>
      </CardContent>
    </Card>
  );
}
