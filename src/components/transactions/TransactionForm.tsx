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
import { CalendarIcon, Paperclip, MapPin, Zap } from 'lucide-react';
import { format } from 'date-fns';
import { cn } from '@/lib/utils';
import { useToast } from '@/hooks/use-toast';
import { categorizeTransaction, type CategorizeTransactionInput } from '@/ai/flows/categorize-transaction';
import type { PastTransaction, Transaction, TransactionType } from '@/types';
import { CATEGORY_SUGGESTIONS } from '@/lib/constants';

const transactionFormSchema = z.object({
  type: z.enum(['income', 'expense']).default('expense'),
  amount: z.coerce.number().positive({ message: 'Amount must be positive' }),
  date: z.date({ required_error: 'Date is required' }),
  categoryId: z.string().min(1, { message: 'Category is required' }),
  description: z.string().min(1, { message: 'Description is required' }).max(100),
  paymentMethod: z.string().optional(),
  // photo: typeof window === 'undefined' ? z.any().optional() : z.instanceof(FileList).optional(), // Complex, handle manually
  location: z.string().optional(),
});

type TransactionFormValues = z.infer<typeof transactionFormSchema>;

// Mock past transactions for AI. In a real app, fetch this for the user.
const mockPastTransactions: PastTransaction[] = [
    { description: "Starbucks coffee", category: "Food & Drinks" },
    { description: "Monthly rent payment", category: "Housing" },
    { description: "Netflix subscription", category: "Life & Entertainment" }
];

export default function TransactionForm({ initialData }: { initialData?: Partial<Transaction> }) {
  const { toast } = useToast();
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

  const { register, handleSubmit, control, formState: { errors }, watch, setValue } = form;
  const descriptionValue = watch('description');

  React.useEffect(() => {
    if (suggestedCategory) {
      setValue('categoryId', suggestedCategory, { shouldValidate: true });
    }
  }, [suggestedCategory, setValue]);

  const handleDescriptionBlur = async () => {
    if (descriptionValue && descriptionValue.trim().length > 2) {
      setIsAISuggesting(true);
      setSuggestedCategory(null); // Reset previous suggestion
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
        toast({
          title: "AI Error",
          description: "Could not get category suggestion.",
          variant: "destructive",
        });
      } finally {
        setIsAISuggesting(false);
      }
    }
  };
  

  const onSubmit = (data: TransactionFormValues) => {
    console.log('Transaction data:', data);
    // Here you would typically send the data to your backend/Firebase
    toast({
      title: `Transaction ${initialData ? 'updated' : 'added'}!`,
      description: `${data.type.charAt(0).toUpperCase() + data.type.slice(1)} of $${data.amount} for ${data.description}.`,
    });
    form.reset();
    setSuggestedCategory(null);
    setShowAllCategories(false);
  };
  
  const currentCategories = React.useMemo(() => {
    if (showAllCategories) return CATEGORY_SUGGESTIONS;
    if (suggestedCategory && !CATEGORY_SUGGESTIONS.includes(suggestedCategory)) {
      return [suggestedCategory, ...CATEGORY_SUGGESTIONS.slice(0,4)];
    }
    if (suggestedCategory) {
      return [suggestedCategory, ...CATEGORY_SUGGESTIONS.filter(c => c !== suggestedCategory).slice(0,4)];
    }
    return CATEGORY_SUGGESTIONS.slice(0,5);
  }, [suggestedCategory, showAllCategories]);


  return (
    <Card className="shadow-lg">
      <CardHeader>
        <CardTitle>{initialData ? 'Edit Transaction' : 'Create New Transaction'}</CardTitle>
      </CardHeader>
      <CardContent>
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {/* Transaction Type */}
            <div>
              <Label htmlFor="type">Type</Label>
              <Controller
                name="type"
                control={control}
                render={({ field }) => (
                  <Select onValueChange={field.onChange} defaultValue={field.value}>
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

            {/* Amount */}
            <div>
              <Label htmlFor="amount">Amount</Label>
              <Input id="amount" type="number" step="0.01" {...register('amount')} placeholder="0.00" />
              {errors.amount && <p className="text-sm text-destructive mt-1">{errors.amount.message}</p>}
            </div>
          </div>

          {/* Date */}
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
                        />
                    </PopoverContent>
                    </Popover>
                )}
            />
            {errors.date && <p className="text-sm text-destructive mt-1">{errors.date.message}</p>}
          </div>
          
          {/* Description */}
          <div>
            <Label htmlFor="description">Description</Label>
            <Textarea
              id="description"
              {...register('description')}
              placeholder="e.g., Groceries, Salary, Dinner"
              onBlur={handleDescriptionBlur}
            />
            {errors.description && <p className="text-sm text-destructive mt-1">{errors.description.message}</p>}
             {isAISuggesting && <p className="text-sm text-muted-foreground mt-1 flex items-center"><Zap className="w-4 h-4 mr-1 animate-pulse" />Suggesting category...</p>}
          </div>

          {/* Category */}
          <div>
            <Label htmlFor="categoryId">Category</Label>
             <div className="flex items-center gap-2">
                <Controller
                    name="categoryId"
                    control={control}
                    render={({ field }) => (
                    <Select onValueChange={(value) => { field.onChange(value); setSuggestedCategory(value); }} value={field.value}>
                        <SelectTrigger id="categoryId" className="flex-grow">
                        <SelectValue placeholder="Select category" />
                        </SelectTrigger>
                        <SelectContent>
                        {currentCategories.map((cat) => (
                            <SelectItem key={cat} value={cat}>
                            {cat}{cat === suggestedCategory && !showAllCategories && " (AI ✨)"}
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
            {/* Payment Method */}
            <div>
              <Label htmlFor="paymentMethod">Payment Method (Optional)</Label>
              <Input id="paymentMethod" {...register('paymentMethod')} placeholder="e.g., Credit Card, Cash" />
            </div>

            {/* Location */}
            <div>
              <Label htmlFor="location">Location (Optional)</Label>
              <div className="flex items-center gap-2">
                <Input id="location" {...register('location')} placeholder="e.g., Starbucks Downtown" className="flex-grow"/>
                <Button type="button" variant="outline" size="icon" aria-label="Tag location">
                    <MapPin className="h-4 w-4"/>
                </Button>
              </div>
            </div>
          </div>
          
          {/* Attach Photo - Basic File Input */}
          <div>
            <Label htmlFor="photo">Attach Receipt (Optional)</Label>
            <div className="flex items-center gap-2">
                <Input id="photo" type="file" className="flex-grow" accept="image/*" />
                <Paperclip className="h-5 w-5 text-muted-foreground" />
            </div>
            {/* errors.photo && <p className="text-sm text-destructive mt-1">{errors.photo.message}</p> */}
          </div>

          <div className="flex justify-end pt-4">
            <Button type="submit" className="w-full sm:w-auto" disabled={isAISuggesting}>
              {isAISuggesting ? 'Processing...' : (initialData ? 'Save Changes' : 'Add Transaction')}
            </Button>
          </div>
        </form>
      </CardContent>
    </Card>
  );
}
