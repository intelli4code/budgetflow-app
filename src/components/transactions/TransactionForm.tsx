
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
import { CalendarIcon, Paperclip, MapPin, Zap, Loader2, Trash2, Image as ImageIcon } from 'lucide-react';
import { format } from 'date-fns';
import { cn } from '@/lib/utils';
import { useToast } from '@/hooks/use-toast';
import { categorizeTransaction, type CategorizeTransactionInput } from '@/ai/flows/categorize-transaction';
import type { PastTransaction, Transaction, FirestoreTransactionData } from '@/types';
import { CATEGORY_SUGGESTIONS, MAX_FILE_SIZE_BYTES } from '@/lib/constants'; // Import MAX_FILE_SIZE_BYTES from constants
import { useAuth } from '@/contexts/AuthContext';
import { addTransaction, updateTransaction } from '@/lib/firebase/firestore';
import { uploadReceiptImage, deleteReceiptImage } from '@/lib/firebase/storage'; // MAX_FILE_SIZE_BYTES removed from here
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useRouter } from 'next/navigation'; // For redirecting after save
import Image from 'next/image';


const transactionFormSchema = z.object({
  type: z.enum(['income', 'expense']).default('expense'),
  amount: z.coerce.number().positive({ message: 'Amount must be positive' }),
  date: z.date({ required_error: 'Date is required' }),
  categoryId: z.string().min(1, { message: 'Category is required' }),
  description: z.string().min(1, { message: 'Description is required' }).max(100),
  paymentMethod: z.string().optional(),
  location: z.string().optional(),
  photoUrl: z.string().optional().nullable(), // Can be string (URL), or null if removed
  // We don't include the actual file in schema, it's handled separately
});

type TransactionFormValues = z.infer<typeof transactionFormSchema>;

interface TransactionFormProps {
  transaction?: Transaction; // For edit mode
}

const mockPastTransactions: PastTransaction[] = [
    { description: "Starbucks coffee", category: "Food & Drinks" },
    { description: "Monthly rent payment", category: "Housing" },
    { description: "Netflix subscription", category: "Life & Entertainment" }
];

export default function TransactionForm({ transaction }: TransactionFormProps) {
  const { toast } = useToast();
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const router = useRouter();
  const isEditMode = !!transaction;

  const [isAISuggesting, setIsAISuggesting] = React.useState(false);
  const [suggestedCategory, setSuggestedCategory] = React.useState<string | null>(null);
  const [showAllCategories, setShowAllCategories] = React.useState(false);
  const [selectedFile, setSelectedFile] = React.useState<File | null>(null);
  const [currentPhotoUrl, setCurrentPhotoUrl] = React.useState<string | null | undefined>(transaction?.photoUrl);
  const fileInputRef = React.useRef<HTMLInputElement>(null);


  const form = useForm<TransactionFormValues>({
    resolver: zodResolver(transactionFormSchema),
    defaultValues: {
      type: transaction?.type || 'expense',
      amount: transaction?.amount || undefined,
      date: transaction?.date ? new Date(transaction.date) : new Date(),
      categoryId: transaction?.categoryId || '',
      description: transaction?.description || '',
      paymentMethod: transaction?.paymentMethod || '',
      location: transaction?.location || '',
      photoUrl: transaction?.photoUrl || null,
    },
  });

  const { register, handleSubmit, control, formState: { errors, isSubmitting: isFormSubmitting }, watch, setValue, reset } = form;
  const descriptionValue = watch('description');

  React.useEffect(() => {
    if (suggestedCategory && !isEditMode) { // Only auto-set for new transactions
      setValue('categoryId', suggestedCategory, { shouldValidate: true });
    }
  }, [suggestedCategory, setValue, isEditMode]);

  React.useEffect(() => {
    if (transaction) {
      reset({
        type: transaction.type,
        amount: transaction.amount,
        date: new Date(transaction.date),
        categoryId: transaction.categoryId,
        description: transaction.description,
        paymentMethod: transaction.paymentMethod || '',
        location: transaction.location || '',
        photoUrl: transaction.photoUrl || null,
      });
      setCurrentPhotoUrl(transaction.photoUrl);
      setSelectedFile(null); // Clear any previously selected file on form reset for edit
    } else {
      // Reset for new transaction form
       reset({
        type: 'expense',
        amount: undefined,
        date: new Date(),
        categoryId: '',
        description: '',
        paymentMethod: '',
        location: '',
        photoUrl: null,
      });
      setCurrentPhotoUrl(null);
      setSelectedFile(null);
    }
  }, [transaction, reset]);

  const mutation = useMutation({
    mutationFn: async (data: { formValues: TransactionFormValues, fileToUpload?: File | null, existingPhotoUrl?: string | null }) => {
      if (!user) throw new Error("User not authenticated");

      let photoUrl = data.existingPhotoUrl;

      if (data.fileToUpload) { // New file selected for upload
        if (data.existingPhotoUrl) { // If there's an old photo, it will be deleted by updateTransaction or implicitly by uploading new
           // No need to await deleteReceiptImage here; updateTransaction will handle it if photoUrl changes
        }
        photoUrl = await uploadReceiptImage(user.uid, data.fileToUpload);
      } else if (data.formValues.photoUrl === null && data.existingPhotoUrl) {
        // photoUrl was explicitly cleared in the form, and there was an existing photo
        await deleteReceiptImage(data.existingPhotoUrl);
        photoUrl = null;
      }


      const transactionDataToSave: Omit<FirestoreTransactionData, 'createdAt' | 'updatedAt' | 'userId'> = {
          ...data.formValues,
          date: data.formValues.date.toISOString(),
          photoUrl: photoUrl || undefined, // Ensure undefined if null, to avoid sending null to Firestore unless intended for removal
      };
      
      if (isEditMode && transaction?.id) {
        await updateTransaction(user.uid, transaction.id, transactionDataToSave, transaction.photoUrl);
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
      queryClient.invalidateQueries({ queryKey: ['transaction', user?.uid, transaction?.id] }); // For detail page
      queryClient.invalidateQueries({ queryKey: ['dashboardData', user?.uid] }); // For dashboard updates

      if (isEditMode && transaction?.id) {
        router.push(`/transactions/${transaction.id}`); // Redirect to detail page after edit
      } else {
        form.reset(); // Reset form for new transaction
        setCurrentPhotoUrl(null);
        setSelectedFile(null);
        if (fileInputRef.current) fileInputRef.current.value = ""; // Clear file input
        setSuggestedCategory(null);
        setShowAllCategories(false);
         router.push('/transactions'); // Redirect to transactions list after add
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

  const onSubmit = (data: TransactionFormValues) => {
    mutation.mutate({formValues: data, fileToUpload: selectedFile, existingPhotoUrl: transaction?.photoUrl});
  };

  const handleFileChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (file) {
      if (file.size > MAX_FILE_SIZE_BYTES) {
        toast({
          title: "File too large",
          description: `Please select a file smaller than ${MAX_FILE_SIZE_BYTES / (1024*1024)}MB.`,
          variant: "destructive",
        });
        setSelectedFile(null);
        if (fileInputRef.current) fileInputRef.current.value = "";
        return;
      }
      setSelectedFile(file);
      setValue('photoUrl', "PENDING_UPLOAD"); // Temporary value to indicate a file is selected
      setCurrentPhotoUrl(URL.createObjectURL(file)); // For preview
    } else {
      setSelectedFile(null);
      // If no file is selected, and there was no existing photo, set photoUrl to null.
      // If there was an existing photo, clearing the file input doesn't mean remove it yet.
      // Removal is handled by dedicated button or if formValues.photoUrl is null on submit
      if (!transaction?.photoUrl) {
        setValue('photoUrl', null);
        setCurrentPhotoUrl(null);
      } else {
        // If editing and clearing selection, revert preview to original photo
        setValue('photoUrl', transaction.photoUrl);
        setCurrentPhotoUrl(transaction.photoUrl);
      }
    }
  };
  
  const handleRemovePhoto = () => {
    setSelectedFile(null);
    setValue('photoUrl', null); // Explicitly set to null for removal on submit
    setCurrentPhotoUrl(null);
    if (fileInputRef.current) fileInputRef.current.value = "";
  };

  const handleDescriptionBlur = async () => {
    if (descriptionValue && descriptionValue.trim().length > 2 && !form.getValues('categoryId') && !isEditMode) {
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
      } finally {
        setIsAISuggesting(false);
      }
    }
  };
  
  const currentCategories = React.useMemo(() => {
    let categories = [...CATEGORY_SUGGESTIONS];
    if (suggestedCategory && !categories.includes(suggestedCategory)) {
      categories = [suggestedCategory, ...categories];
    }
    // If editing, ensure the transaction's current category is in the list and selectable
    if (isEditMode && transaction?.categoryId && !categories.includes(transaction.categoryId)) {
      categories = [transaction.categoryId, ...categories];
    }

    if (showAllCategories) return categories;
    
    if (suggestedCategory && !isEditMode) {
        const uniqueTop = [suggestedCategory, ...categories.filter(c => c !== suggestedCategory)];
        return uniqueTop.slice(0,5);
    }
    // For edit mode, or if no suggestion, show initial slice including current category if it's outside top 5
    if (isEditMode && transaction?.categoryId && !categories.slice(0,5).includes(transaction.categoryId)) {
        return [transaction.categoryId, ...categories.filter(c => c !== transaction.categoryId)].slice(0,5)
    }
    return categories.slice(0,5);
  }, [suggestedCategory, showAllCategories, isEditMode, transaction?.categoryId]);

  const isProcessing = mutation.isPending || isFormSubmitting || isAISuggesting;

  return (
    <Card className="shadow-lg">
      <CardHeader>
        <CardTitle>{isEditMode ? 'Edit Transaction' : 'Create New Transaction'}</CardTitle>
      </CardHeader>
      <CardContent>
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-6">
          {/* Form fields remain largely the same, just disabled state and values change */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div>
              <Label htmlFor="type">Type</Label>
              <Controller
                name="type"
                control={control}
                render={({ field }) => (
                  <Select onValueChange={field.onChange} value={field.value} disabled={isProcessing}>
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
                        onValueChange={(value) => { field.onChange(value); if(value !== suggestedCategory && !isEditMode) setSuggestedCategory(null);}} 
                        value={field.value}
                        disabled={isProcessing}
                    >
                        <SelectTrigger id="categoryId" className="flex-grow">
                        <SelectValue placeholder="Select category" />
                        </SelectTrigger>
                        <SelectContent>
                        {currentCategories.map((cat) => (
                            <SelectItem key={cat} value={cat}>
                            {cat}{cat === suggestedCategory && !CATEGORY_SUGGESTIONS.includes(cat) && " (New)"}{cat === suggestedCategory && CATEGORY_SUGGESTIONS.includes(cat) && !showAllCategories && !isEditMode && " (AI ✨)"}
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
              <Input id="paymentMethod" {...register('paymentMethod')} placeholder="e.g., Credit Card, Cash" disabled={isProcessing} />
            </div>

            <div>
              <Label htmlFor="location">Location (Optional)</Label>
              <div className="flex items-center gap-2">
                <Input id="location" {...register('location')} placeholder="e.g., Starbucks Downtown" className="flex-grow" disabled={isProcessing}/>
                <Button type="button" variant="outline" size="icon" aria-label="Tag location" disabled> {/* Location tagging not implemented */}
                    <MapPin className="h-4 w-4"/>
                </Button>
              </div>
            </div>
          </div>
          
          <div>
            <Label htmlFor="photo">Attach Receipt (Image, Max {MAX_FILE_SIZE_BYTES / (1024*1024)}MB)</Label>
            <div className="flex items-center gap-2">
                <Input id="photo" type="file" className="flex-grow" accept="image/*" onChange={handleFileChange} ref={fileInputRef} disabled={isProcessing} />
                <Paperclip className="h-5 w-5 text-muted-foreground" />
            </div>
            {currentPhotoUrl && (
                <div className="mt-2 relative group w-32 h-32">
                    <Image src={currentPhotoUrl} alt="Receipt preview" layout="fill" objectFit="cover" className="rounded-md" data-ai-hint="receipt image" />
                    <Button 
                        type="button" 
                        variant="destructive" 
                        size="icon" 
                        className="absolute top-1 right-1 opacity-0 group-hover:opacity-100 transition-opacity"
                        onClick={handleRemovePhoto}
                        aria-label="Remove photo"
                        disabled={isProcessing}
                    >
                        <Trash2 className="h-4 w-4" />
                    </Button>
                </div>
            )}
             {errors.photoUrl && <p className="text-sm text-destructive mt-1">{errors.photoUrl.message}</p>}
          </div>

          <CardFooter className="flex justify-end pt-4 px-0">
            <Button type="submit" className="w-full sm:w-auto" disabled={isProcessing}>
              {isProcessing ? <><Loader2 className="mr-2 h-4 w-4 animate-spin" /> Processing...</> : (isEditMode ? 'Save Changes' : 'Add Transaction')}
            </Button>
          </CardFooter>
        </form>
      </CardContent>
    </Card>
  );
}
