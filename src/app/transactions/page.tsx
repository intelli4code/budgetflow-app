
'use client';

import * as React from 'react';
import PageHeader from "@/components/shared/PageHeader";
import TransactionsTable from "@/components/transactions/TransactionsTable";
import { Button } from "@/components/ui/button";
import { PlusCircle, Loader2 } from "lucide-react";
import Link from "next/link";
import type { Transaction } from "@/types";
import { useAuth } from '@/contexts/AuthContext';
import { getTransactions } from '@/lib/firebase/firestore';
import { useQuery } from '@tanstack/react-query';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';

export default function TransactionsPage() {
  const { user, loading: authLoading } = useAuth();

  const { data: transactions, isLoading: transactionsLoading, error } = useQuery<Transaction[], Error>({
    queryKey: ['transactions', user?.uid],
    queryFn: () => {
      if (!user?.uid) return Promise.resolve([]); // Or throw an error if user must be present
      return getTransactions(user.uid);
    },
    enabled: !!user && !authLoading, // Only run query if user is available and auth is not loading
  });

  if (authLoading || (transactionsLoading && user)) {
    return (
      <div className="container mx-auto space-y-6 text-center py-10">
        <Loader2 className="mx-auto h-12 w-12 animate-spin text-primary" />
        <p className="text-muted-foreground">Loading transactions...</p>
      </div>
    );
  }

  if (error) {
    return (
      <div className="container mx-auto space-y-6">
        <PageHeader title="Transactions" description="View and manage your income and expenses." />
        <Alert variant="destructive">
          <AlertTitle>Error</AlertTitle>
          <AlertDescription>Could not load transactions: {error.message}</AlertDescription>
        </Alert>
      </div>
    );
  }
  
  if (!user) {
     return (
      <div className="container mx-auto space-y-6 text-center py-10">
        <PageHeader title="Transactions" description="View and manage your income and expenses." />
        <p className="text-muted-foreground">Please log in to view your transactions.</p>
         <Button asChild className="mt-4">
            <Link href="/login">Go to Login</Link>
        </Button>
      </div>
    );
  }

  return (
    <div className="container mx-auto space-y-6">
      <PageHeader title="Transactions" description="View and manage your income and expenses.">
        <Button asChild>
          <Link href="/transactions/new">
            <PlusCircle className="mr-2 h-4 w-4" /> Add New Transaction
          </Link>
        </Button>
      </PageHeader>
      
      <TransactionsTable transactions={transactions || []} />
    </div>
  );
}
