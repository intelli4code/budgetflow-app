
'use client';

import * as React from 'react';
import { useParams, useRouter } from 'next/navigation';
import Link from 'next/link';
import { useQuery } from '@tanstack/react-query';
import { useAuth } from '@/contexts/AuthContext';
import type { Transaction } from '@/types';
import { getTransactionById } from '@/lib/firebase/firestore';
import PageHeader from '@/components/shared/PageHeader';
import TransactionForm from '@/components/transactions/TransactionForm';
import { Button } from '@/components/ui/button';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Loader2, AlertTriangle, ArrowLeft } from 'lucide-react';

export default function EditTransactionPage() {
  const params = useParams();
  const router = useRouter();
  const transactionId = params.id as string;
  const { user, loading: authLoading } = useAuth();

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
        <p className="text-muted-foreground mt-4">Loading transaction for editing...</p>
      </div>
    );
  }
  
  if (!user) {
     return (
      <div className="container mx-auto px-4 sm:px-6 lg:px-8 py-10 text-center">
        <PageHeader title="Edit Transaction" />
        <p className="text-muted-foreground">Please log in to edit transactions.</p>
         <Button asChild className="mt-4">
            <Link href="/login">Go to Login</Link>
        </Button>
      </div>
    );
  }

  if (isError) {
    return (
      <div className="container mx-auto px-4 sm:px-6 lg:px-8 py-6 space-y-6">
         <PageHeader title="Error Editing Transaction" />
        <Alert variant="destructive">
          <AlertTriangle className="h-4 w-4" />
          <AlertTitle>Failed to load transaction data</AlertTitle>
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
          <AlertDescription>The transaction you are trying to edit does not exist or you do not have permission.</AlertDescription>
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
         <p className="text-muted-foreground mt-4">Preparing editor...</p>
      </div>
    );
  }

  return (
    <div className="container mx-auto px-4 sm:px-6 lg:px-8 py-6 space-y-6">
      <PageHeader title="Edit Transaction" description="Update the details of your transaction." />
      <div className="max-w-2xl mx-auto">
        <TransactionForm transaction={transaction} />
      </div>
    </div>
  );
}

    