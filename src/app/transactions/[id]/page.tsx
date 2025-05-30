
'use client';

import * as React from 'react';
import { useParams, useRouter } from 'next/navigation';
import Link from 'next/link';
import { useQuery } from '@tanstack/react-query';
import { useAuth } from '@/contexts/AuthContext';
import type { Transaction } from '@/types';
import { getTransactionById } from '@/lib/firebase/firestore';
import PageHeader from '@/components/shared/PageHeader';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle, CardFooter } from '@/components/ui/card';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Loader2, AlertTriangle, CalendarDays, Tag, DollarSign, Type, MapPin, Edit3, ArrowLeft, Paperclip, FileText } from 'lucide-react';
import { format as formatDateFns, parseISO } from "date-fns";
import Image from 'next/image';
import { formatCurrency } from '@/lib/utils';

export default function TransactionDetailPage() {
  const params = useParams();
  const router = useRouter();
  const transactionId = params.id as string;
  const { user, loading: authLoading, currency } = useAuth();

  const { data: transaction, isLoading, error, isError } = useQuery<Transaction | null, Error>({
    queryKey: ['transaction', user?.uid, transactionId],
    queryFn: () => {
      if (!user?.uid || !transactionId) return null;
      return getTransactionById(user.uid, transactionId);
    },
    enabled: !!user && !!transactionId && !authLoading,
  });

  if (authLoading || (isLoading && user)) {
    return (
      <div className="container mx-auto px-4 sm:px-6 lg:px-8 py-6 flex flex-col items-center justify-center min-h-[calc(100vh-150px)]">
        <Loader2 className="h-12 w-12 animate-spin text-primary" />
        <p className="text-muted-foreground mt-4">Loading transaction details...</p>
      </div>
    );
  }

  if (!user) {
    return (
     <div className="container mx-auto px-4 sm:px-6 lg:px-8 py-10 text-center">
       <PageHeader title="Transaction Detail" />
       <p className="text-muted-foreground">Please log in to view transaction details.</p>
        <Button asChild className="mt-4">
           <Link href="/login">Go to Login</Link>
       </Button>
     </div>
   );
 }

  if (isError) {
    return (
      <div className="container mx-auto px-4 sm:px-6 lg:px-8 py-6 space-y-6">
        <PageHeader title="Error" description="Could not load transaction."/>
        <Alert variant="destructive">
          <AlertTriangle className="h-4 w-4" />
          <AlertTitle>Failed to load transaction</AlertTitle>
          <AlertDescription>{error?.message || 'An unknown error occurred.'}</AlertDescription>
        </Alert>
        <Button variant="outline" onClick={() => router.back()}><ArrowLeft className="mr-2 h-4 w-4" /> Back</Button>
      </div>
    );
  }

  if (!transaction && !isLoading) {
    return (
      <div className="container mx-auto px-4 sm:px-6 lg:px-8 py-6 space-y-6">
        <PageHeader title="Transaction Not Found" />
        <Alert>
          <AlertTriangle className="h-4 w-4" />
          <AlertTitle>Not Found</AlertTitle>
          <AlertDescription>The transaction you are looking for does not exist or you do not have permission to view it.</AlertDescription>
        </Alert>
        <Button variant="outline" asChild>
          <Link href="/transactions"><ArrowLeft className="mr-2 h-4 w-4" /> Back to Transactions</Link>
        </Button>
      </div>
    );
  }
  
  if (!transaction) { 
     return (
      <div className="container mx-auto px-4 sm:px-6 lg:px-8 py-6 flex flex-col items-center justify-center min-h-[calc(100vh-150px)]">
        <Loader2 className="h-12 w-12 animate-spin text-primary" />
        <p className="text-muted-foreground mt-4">Loading...</p>
      </div>
    );
  }

  const isPdf = transaction.photoUrl && transaction.photoUrl.toLowerCase().includes('.pdf');
  // A more robust check might involve looking at query parameters often present in Firebase Storage URLs for PDFs
  // or checking a mimeType if we were to store it. For now, '.pdf' in URL is a heuristic.

  return (
    <div className="container mx-auto px-4 sm:px-6 lg:px-8 py-6 space-y-6">
      <PageHeader title="Transaction Detail" description={`Details for: ${transaction.description}`}>
        <div className="flex flex-col sm:flex-row gap-2 mt-2 sm:mt-0">
          <Button variant="outline" onClick={() => router.push('/transactions')} className="w-full sm:w-auto">
            <ArrowLeft className="mr-2 h-4 w-4" /> Back to List
          </Button>
          <Button asChild className="w-full sm:w-auto">
            <Link href={`/transactions/${transaction.id}/edit`}>
              <Edit3 className="mr-2 h-4 w-4" /> Edit Transaction
            </Link>
          </Button>
        </div>
      </PageHeader>

      <Card className="shadow-lg">
        <CardHeader>
          <CardTitle className="text-xl sm:text-2xl">{transaction.description}</CardTitle>
          <CardDescription>
            {transaction.type === 'income' ? 'Income' : 'Expense'} recorded on {formatDateFns(parseISO(transaction.date), 'PPPp')}
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm">
            <div className="flex items-center">
              <DollarSign className="h-5 w-5 mr-2 text-primary" />
              <strong>Amount:</strong>
              <span className={`ml-2 font-semibold ${transaction.type === 'income' ? 'text-green-600' : 'text-red-600'}`}>
                {transaction.type === 'income' ? '+' : '-'}{formatCurrency(transaction.amount, currency)}
              </span>
            </div>
            <div className="flex items-center">
              <CalendarDays className="h-5 w-5 mr-2 text-primary" />
              <strong>Date:</strong>
              <span className="ml-2">{formatDateFns(parseISO(transaction.date), 'MMMM dd, yyyy')}</span>
            </div>
            <div className="flex items-center">
              <Tag className="h-5 w-5 mr-2 text-primary" />
              <strong>Category:</strong>
              <span className="ml-2">{transaction.categoryId}</span>
            </div>
             <div className="flex items-center">
              <Type className="h-5 w-5 mr-2 text-primary" />
              <strong>Type:</strong>
              <span className="ml-2 capitalize">{transaction.type}</span>
            </div>
            {transaction.paymentMethod && (
              <div className="flex items-center">
                <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="mr-2 text-primary"><rect width="20" height="14" x="2" y="5" rx="2"/><line x1="2" x2="22" y1="10" y2="10"/></svg>
                <strong>Payment Method:</strong>
                <span className="ml-2">{transaction.paymentMethod}</span>
              </div>
            )}
            {transaction.location && (
              <div className="flex items-center">
                <MapPin className="h-5 w-5 mr-2 text-primary" />
                <strong>Location:</strong>
                <span className="ml-2">{transaction.location}</span>
              </div>
            )}
          </div>

          {transaction.photoUrl && (
            <div className="mt-6">
              <h3 className="text-lg font-semibold mb-2 flex items-center">
                <Paperclip className="h-5 w-5 mr-2 text-primary" />
                Attached Receipt/Document
              </h3>
              {isPdf ? (
                <div className="flex items-center space-x-2 p-3 border rounded-md bg-muted/50">
                  <FileText className="h-8 w-8 text-primary" />
                  <div>
                    <p className="text-sm font-medium">Document Attached</p>
                    <a 
                      href={transaction.photoUrl} 
                      target="_blank" 
                      rel="noopener noreferrer"
                      className="text-xs text-primary hover:underline"
                    >
                      View/Download PDF
                    </a>
                  </div>
                </div>
              ) : (
                <div className="relative w-full max-w-md h-auto aspect-auto rounded-md overflow-hidden border">
                   <Image 
                      src={transaction.photoUrl} 
                      alt={`Receipt for ${transaction.description}`} 
                      width={600} 
                      height={800} 
                      className="object-contain w-full h-auto"
                      data-ai-hint="receipt image"
                    />
                </div>
              )}
            </div>
          )}
        </CardContent>
         <CardFooter className="text-xs text-muted-foreground flex flex-col sm:flex-row sm:justify-between">
            <p>Created: {formatDateFns(parseISO(transaction.createdAt), 'PPpp')}</p>
            <p className="mt-1 sm:mt-0">Last Updated: {formatDateFns(parseISO(transaction.updatedAt), 'PPpp')}</p>
         </CardFooter>
      </Card>
    </div>
  );
}
