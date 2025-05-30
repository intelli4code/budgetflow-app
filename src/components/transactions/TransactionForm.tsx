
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
import { CalendarIcon, Paperclip, MapPin, Zap, Loader2, Trash2, FileText, ListPlus } from 'lucide-react'; // Added FileText
import { format } from 'date-fns';
import { cn } from '@/lib/utils';
import { useToast } from '@/hooks/use-toast';
import { categorizeTransaction, type CategorizeTransactionInput } from '@/ai/flows/categorize-transaction';
import type { PastTransaction, Transaction, FirestoreTransactionData, Category, TransactionType } from '@/types';
import { MAX_FILE_SIZE_BYTES } from '@/lib/constants';
import { useAuth } from '@/contexts/AuthContext';
import { addTransaction, updateTransaction, getUserCategories } from '@/lib/firebase/firestore';
import { uploadReceiptImage, deleteReceiptImage } from '@/lib/firebase/storage';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useRouter } from 'next/navigation';
import Image from 'next/image';
import Link from 'next/link';


const transactionFormSchema = z.object({
  type: z.enum(['income', 'expense']).default('expense'),
  amount: z.coerce.number().positive({ message: 'Amount must be positive' }),
  date: z.date({ required_error: 'Date is required' }),
  categoryId: z.string().min(1, { message: 'Category is required. Please select or add one in Settings.' }), 
  description: z.string().min(1, { message: 'Description is required' }).max(100),
  paymentMethod: z.string().optional(),
  location: z.string().optional(),
  photoUrl: z.string().optional().nullable(), // Can be image URL or marker for PDF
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

export default function TransactionForm({ transaction }: TransactionFormProps) {
  const { toast } = useToast();
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const router = useRouter();
  const isEditMode = !!transaction;

  const [isAISuggesting, setIsAISuggesting] = React.useState(false);
  
  const [selectedFile, setSelectedFile] = React.useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = React.useState<string | null>(null); // For image previews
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
  const transactionType = watch('type');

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
        date: new Date(transaction.date),
        categoryId: transaction.categoryId, 
        description: transaction.description,
        paymentMethod: transaction.paymentMethod || '',
        location: transaction.location || '',
        photoUrl: transaction.photoUrl || null,
      });
      setCurrentPhotoUrl(transaction.photoUrl);
      setPreviewUrl(transaction.photoUrl?.includes('.pdf') ? null : transaction.photoUrl || null);
      setSelectedFile(null); 
    } else {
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
      setPreviewUrl(null);
      setSelectedFile(null);
    }
  }, [transaction, reset]);

  const mutation = useMutation({
    mutationFn: async (data: { formValues: TransactionFormValues, fileToUpload?: File | null, existingPhotoUrlFromTransaction?: string | null }) => {
      if (!user) throw new Error("User not authenticated");
      
      let finalPhotoUrl = data.existingPhotoUrlFromTransaction; // Start with existing URL

      if (data.fileToUpload) { // If a new file is selected for upload
        if (data.existingPhotoUrlFromTransaction) {
          // Delete old file from storage ONLY if a new one is successfully uploaded
          // This deletion is now handled inside updateTransaction or addTransaction logic if a new URL is generated
        }
        finalPhotoUrl = await uploadReceiptImage(user.uid, data.fileToUpload);
      } else if (data.formValues.photoUrl === null && data.existingPhotoUrlFromTransaction) {
        // If photoUrl is explicitly set to null (meaning user removed it) and there was an existing one
        await deleteReceiptImage(data.existingPhotoUrlFromTransaction);
        finalPhotoUrl = null;
      }

      const transactionDataToSave: Omit<FirestoreTransactionData, 'createdAt' | 'updatedAt' | 'userId'> = {
          ...data.formValues,
          date: data.formValues.date.toISOString(),
          photoUrl: finalPhotoUrl || undefined, // Ensure it's string | undefined
      };
      
      if (isEditMode && transaction?.id) {
        await updateTransaction(user.uid, transaction.id, transactionDataToSave, transaction.photoUrl); // Pass old URL for conditional deletion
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


      if (isEditMode && transaction?.id) {
        router.push(`/transactions/${transaction.id}`); 
      } else {
        form.reset({
            type: 'expense', amount: undefined, date: new Date(), categoryId: '', 
            description: '', paymentMethod: '', location: '', photoUrl: null
        }); 
        setCurrentPhotoUrl(null);
        setPreviewUrl(null);
        setSelectedFile(null);
        if (fileInputRef.current) fileInputRef.current.value = "";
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

  const onSubmit = (data: TransactionFormValues) => {
    mutation.mutate({formValues: data, fileToUpload: selectedFile, existingPhotoUrlFromTransaction: transaction?.photoUrl});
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
        setPreviewUrl(null);
        if (fileInputRef.current) fileInputRef.current.value = "";
        return;
      }
      setSelectedFile(file);
      setValue('photoUrl', "PENDING_UPLOAD"); // Mark that a file is pending
      if (file.type.startsWith('image/')) {
        setPreviewUrl(URL.createObjectURL(file));
      } else {
        setPreviewUrl(null); // No visual preview for non-images like PDF, but file is selected
      }
      setCurrentPhotoUrl("PENDING_UPLOAD"); // For consistency with photoUrl field
    } else {
      setSelectedFile(null);
      setPreviewUrl(null);
      if (!transaction?.photoUrl) { // If not editing or no existing photo
        setValue('photoUrl', null);
        setCurrentPhotoUrl(null);
      } else { // Revert to existing photo if file selection is cancelled
        setValue('photoUrl', transaction.photoUrl);
        setCurrentPhotoUrl(transaction.photoUrl);
        setPreviewUrl(transaction.photoUrl?.includes('.pdf') ? null : transaction.photoUrl || null);
      }
    }
  };
  
  const handleRemovePhoto = () => {
    setSelectedFile(null);
    setPreviewUrl(null);
    setValue('photoUrl', null); 
    setCurrentPhotoUrl(null);
    if (fileInputRef.current) fileInputRef.current.value = "";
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
              description: `Suggested: ${result.category}. Please add it in Settings or choose an existing one.`,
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
  
  const isProcessing = mutation.isPending || isFormSubmitting || isAISuggesting || (categoriesLoading && !!user);

  return (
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
                        setValue('categoryId', ''); 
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
                              <Link href="/settings#categories" className="text-primary underline ml-1">Add one?</Link>
                            </div>
                          )}
                        </SelectContent>
                    </Select>
                    )}
                />
                 <Button variant="outline" size="icon" asChild disabled={isProcessing}>
                    <Link href="/settings#categories" aria-label="Manage Categories">
                        <ListPlus />
                    </Link>
                 </Button>
            </div>
            {errors.categoryId && <p className="text-sm text-destructive mt-1">{errors.categoryId.message}</p>}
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
          
          <div>
            <Label htmlFor="photo">Attach Receipt (Image/PDF, Max {MAX_FILE_SIZE_BYTES / (1024*1024)}MB)</Label>
            <div className="flex items-center gap-2">
                <Input 
                  id="photo" 
                  type="file" 
                  className="flex-grow" 
                  accept="image/*,application/pdf" 
                  onChange={handleFileChange} 
                  ref={fileInputRef} 
                  disabled={isProcessing} 
                />
                <Paperclip className="h-5 w-5 text-muted-foreground" />
            </div>

            {/* Preview Area */}
            {(previewUrl || (selectedFile && selectedFile.type === 'application/pdf') || (currentPhotoUrl && !selectedFile)) && (
              <div className="mt-2 relative group w-full sm:w-48 min-h-[5rem] border border-dashed rounded-md p-2 flex flex-col items-center justify-center">
                {previewUrl && selectedFile?.type.startsWith('image/') && (
                  <Image src={previewUrl} alt="Receipt preview" layout="fill" objectFit="cover" className="rounded-md" data-ai-hint="receipt image"/>
                )}
                {selectedFile && selectedFile.type === 'application/pdf' && (
                  <div className="text-center">
                    <FileText className="h-10 w-10 mx-auto text-muted-foreground mb-1" />
                    <p className="text-xs text-muted-foreground truncate max-w-full">{selectedFile.name}</p>
                  </div>
                )}
                {!selectedFile && currentPhotoUrl && currentPhotoUrl !== "PENDING_UPLOAD" && (
                  <>
                    {currentPhotoUrl.toLowerCase().includes('.pdf') ? (
                       <div className="text-center">
                        <FileText className="h-10 w-10 mx-auto text-muted-foreground mb-1" />
                        <p className="text-xs text-muted-foreground truncate max-w-full">Current PDF Attached</p>
                        <a href={currentPhotoUrl} target="_blank" rel="noopener noreferrer" className="text-primary text-xs hover:underline">View PDF</a>
                      </div>
                    ) : (
                      <Image src={currentPhotoUrl} alt="Current receipt" layout="fill" objectFit="cover" className="rounded-md" data-ai-hint="receipt image"/>
                    )}
                  </>
                )}
                {(selectedFile || currentPhotoUrl) && (
                  <Button 
                      type="button" 
                      variant="destructive" 
                      size="icon" 
                      className="absolute top-1 right-1 opacity-70 group-hover:opacity-100 transition-opacity h-6 w-6 p-0"
                      onClick={handleRemovePhoto}
                      aria-label="Remove photo"
                      disabled={isProcessing}
                  >
                      <Trash2 className="h-3 w-3" />
                  </Button>
                )}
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
