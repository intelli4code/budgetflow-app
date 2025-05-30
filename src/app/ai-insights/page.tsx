
'use client';

import * as React from 'react';
import PageHeader from "@/components/shared/PageHeader";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Loader2, AlertTriangle, Lightbulb, Sparkles, ShoppingCart, Landmark, Target } from 'lucide-react'; // Added Target
import { useAuth } from '@/contexts/AuthContext';
import { useQuery, useMutation } from '@tanstack/react-query';
import type { Transaction, Budget } from '@/types';
import { getTransactions, getBudgets } from '@/lib/firebase/firestore';
import { getFinancialInsights, type FinancialInsightsInput, type FinancialInsightsOutput } from '@/ai/flows/get-financial-insights-flow';
import { format } from 'date-fns';
import Link from 'next/link';

// Helper to prepare budget data with calculated currentSpent
// This is crucial because the AI flow needs up-to-date spending.
const prepareBudgetsWithSpending = (budgets: Budget[], transactions: Transaction[]): FinancialInsightsInput['budgets'] => {
  return budgets.map(budget => {
    let currentSpent = 0;
    if (budget.categoryId) {
      // Filter transactions for this specific category and for the budget's period if applicable
      // For simplicity, this example assumes monthly budgets align with all transactions for the category.
      // A more robust solution would check transaction dates against budget.startDate and budget.endDate.
      currentSpent = transactions
        .filter(t => t.type === 'expense' && t.categoryId === budget.categoryId)
        .reduce((sum, t) => sum + t.amount, 0);
    } else { // Overall budget (if budget.categoryId is null/undefined)
      currentSpent = transactions
        .filter(t => t.type === 'expense')
        .reduce((sum, t) => sum + t.amount, 0);
    }
    return {
      id: budget.id,
      name: budget.name,
      categoryId: budget.categoryId,
      amountBudgeted: budget.amountBudgeted,
      currentSpent: currentSpent, // Use calculated spending
      type: budget.type,
    };
  });
};

const prepareTransactionsForAI = (transactions: Transaction[]): FinancialInsightsInput['transactions'] => {
  return transactions.map(t => ({
    id: t.id,
    amount: t.amount,
    date: t.date,
    categoryId: t.categoryId,
    description: t.description,
    type: t.type,
  }));
};


export default function AiInsightsPage() {
  const { user, loading: authLoading, currency } = useAuth();

  const { data: transactions, isLoading: transactionsLoading, error: transactionsError } = useQuery<Transaction[], Error>({
    queryKey: ['transactions', user?.uid, 'allForAI'],
    queryFn: () => {
      if (!user?.uid) return Promise.resolve([]);
      return getTransactions(user.uid);
    },
    enabled: !!user && !authLoading,
  });

  const { data: budgets, isLoading: budgetsLoading, error: budgetsError } = useQuery<Budget[], Error>({
    queryKey: ['budgets', user?.uid, 'allForAI'],
    queryFn: () => {
      if (!user?.uid) return Promise.resolve([]);
      return getBudgets(user.uid);
    },
    enabled: !!user && !authLoading,
  });

  const insightsMutation = useMutation<FinancialInsightsOutput, Error, void>({
    mutationFn: async () => {
      if (!user || !transactions || !budgets) {
        throw new Error("User data, transactions, or budgets not available.");
      }
      const preparedBudgets = prepareBudgetsWithSpending(budgets, transactions);
      const preparedTransactions = prepareTransactionsForAI(transactions);

      const input: FinancialInsightsInput = {
        transactions: preparedTransactions,
        budgets: preparedBudgets,
        currency: currency,
        currentDate: format(new Date(), 'yyyy-MM-dd'),
      };
      return getFinancialInsights(input);
    },
  });

  const handleGenerateInsights = () => {
    insightsMutation.mutate();
  };

  if (authLoading) {
    return (
      <div className="container mx-auto px-4 sm:px-6 lg:px-8 py-6 flex flex-col items-center justify-center min-h-[calc(100vh-150px)]">
        <Loader2 className="h-12 w-12 animate-spin text-primary" />
        <p className="text-muted-foreground mt-4">Loading user data...</p>
      </div>
    );
  }

  if (!user) {
    return (
      <div className="container mx-auto px-4 sm:px-6 lg:px-8 py-10 text-center">
        <PageHeader title="AI Financial Insights" description="Get personalized financial advice." />
        <p className="text-muted-foreground">Please log in to access AI insights.</p>
        <Button asChild className="mt-4">
          <Link href="/login">Go to Login</Link>
        </Button>
      </div>
    );
  }

  if (transactionsLoading || budgetsLoading) {
     return (
      <div className="container mx-auto px-4 sm:px-6 lg:px-8 py-6 flex flex-col items-center justify-center min-h-[calc(100vh-150px)]">
        <Loader2 className="h-12 w-12 animate-spin text-primary" />
        <p className="text-muted-foreground mt-4">Loading financial data for analysis...</p>
      </div>
    );
  }

  if (transactionsError || budgetsError) {
    return (
      <div className="container mx-auto px-4 sm:px-6 lg:px-8 py-6 space-y-6">
        <PageHeader title="AI Financial Insights" description="Get personalized financial advice." />
        <Alert variant="destructive">
          <AlertTriangle className="h-4 w-4" />
          <AlertTitle>Error Loading Data</AlertTitle>
          <AlertDescription>
            Could not load necessary financial data: {transactionsError?.message || budgetsError?.message}
          </AlertDescription>
        </Alert>
      </div>
    );
  }

  return (
    <div className="container mx-auto px-4 sm:px-6 lg:px-8 py-6 space-y-6">
      <PageHeader title="AI Financial Insights" description="Unlock personalized advice powered by AI to understand and improve your finances.">
        <Button onClick={handleGenerateInsights} disabled={insightsMutation.isPending || !transactions || !budgets}>
          {insightsMutation.isPending ? (
            <><Loader2 className="mr-2 h-4 w-4 animate-spin" /> Generating...</>
          ) : (
            <><Sparkles className="mr-2 h-4 w-4" /> Generate Insights</>
          )}
        </Button>
      </PageHeader>

      {insightsMutation.isError && (
        <Alert variant="destructive">
          <AlertTriangle className="h-4 w-4" />
          <AlertTitle>Error Generating Insights</AlertTitle>
          <AlertDescription>{insightsMutation.error?.message || "An unknown error occurred."}</AlertDescription>
        </Alert>
      )}

      {!insightsMutation.data && !insightsMutation.isPending && !insightsMutation.isError && (
        <Card className="shadow-lg text-center">
          <CardHeader>
            <CardTitle className="flex items-center justify-center">
              <Lightbulb className="mr-2 h-6 w-6 text-primary" />
              Ready for Insights?
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-muted-foreground">Click the "Generate Insights" button to get your personalized financial analysis and tips.</p>
             {(transactions?.length === 0 && budgets?.length === 0) && (
                <Alert variant="default" className="mt-4 text-left">
                    <ShoppingCart className="h-4 w-4" />
                    <AlertTitle>Add Data for Better Insights</AlertTitle>
                    <AlertDescription>
                        You don't have any transactions or budgets yet. Add some data to get meaningful AI insights!
                        <div className="mt-3">
                            <Button asChild variant="outline" size="sm" className="mr-2">
                                <Link href="/transactions/new">Add Transaction</Link>
                            </Button>
                            <Button asChild variant="outline" size="sm">
                                <Link href="/budgets">Create Budget</Link>
                            </Button>
                        </div>
                    </AlertDescription>
                </Alert>
            )}
          </CardContent>
        </Card>
      )}

      {insightsMutation.data && (
        <div className="space-y-6">
          <Card className="shadow-lg">
            <CardHeader>
              <CardTitle className="flex items-center"><ShoppingCart className="mr-2 h-5 w-5 text-primary" /> Spending Summary</CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-muted-foreground whitespace-pre-line">{insightsMutation.data.spendingSummary}</p>
            </CardContent>
          </Card>

          {insightsMutation.data.budgetInsights.length > 0 && (
            <Card className="shadow-lg">
              <CardHeader>
                <CardTitle className="flex items-center"><Target className="mr-2 h-5 w-5 text-primary" /> Budget Insights</CardTitle>
              </CardHeader>
              <CardContent>
                <ul className="space-y-3">
                  {insightsMutation.data.budgetInsights.map((insight) => (
                    <li key={insight.budgetId} className="text-muted-foreground p-3 bg-muted/50 rounded-md">
                      <strong className="text-foreground">{insight.budgetName}:</strong> {insight.insight}
                    </li>
                  ))}
                </ul>
              </CardContent>
            </Card>
          )}

          {insightsMutation.data.generalTips.length > 0 && (
            <Card className="shadow-lg">
              <CardHeader>
                <CardTitle className="flex items-center"><Landmark className="mr-2 h-5 w-5 text-primary" /> General Financial Tips</CardTitle>
              </CardHeader>
              <CardContent>
                <ul className="space-y-2 list-disc list-inside">
                  {insightsMutation.data.generalTips.map((tip, index) => (
                    <li key={index} className="text-muted-foreground">{tip}</li>
                  ))}
                </ul>
              </CardContent>
            </Card>
          )}
        </div>
      )}
    </div>
  );
}
