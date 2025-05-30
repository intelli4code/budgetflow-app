
'use client';

import * as React from 'react';
import PageHeader from "@/components/shared/PageHeader";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Loader2, AlertTriangle, Lightbulb, Sparkles, ShoppingCart, Landmark, Target, SearchCode } from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import type { Transaction, Budget, TransactionType, DetectedSubscription } from '@/types'; // Added DetectedSubscription
import { getTransactions, getBudgets } from '@/lib/firebase/firestore';
import { getFinancialInsights, type FinancialInsightsInput, type FinancialInsightsOutput } from '@/ai/flows/get-financial-insights-flow';
import { detectSubscriptions, type SubscriptionDetectionInput, type SubscriptionDetectionOutput } from '@/ai/flows/detect-subscriptions-flow'; // Added
import { format } from 'date-fns';
import Link from 'next/link';
import { formatCurrency } from '@/lib/utils';

const prepareBudgetsWithSpending = (budgets: Budget[], transactions: Transaction[]): FinancialInsightsInput['budgets'] => {
  return budgets.map(budget => {
    let currentSpent = 0;
    if (budget.categoryId) {
      currentSpent = transactions
        .filter(t => t.type === 'expense' && t.categoryId === budget.categoryId)
        .reduce((sum, t) => sum + t.amount, 0);
    } else { 
      currentSpent = transactions
        .filter(t => t.type === 'expense')
        .reduce((sum, t) => sum + t.amount, 0);
    }
    return {
      id: budget.id,
      name: budget.name,
      categoryId: budget.categoryId,
      amountBudgeted: budget.amountBudgeted,
      currentSpent: currentSpent,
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

const prepareTransactionsForSubscriptionAI = (transactions: Transaction[]): SubscriptionDetectionInput['transactions'] => {
  return transactions.map(t => ({
    id: t.id,
    amount: t.amount,
    date: t.date,
    description: t.description,
    type: t.type,
  }));
};


export default function AiInsightsPage() {
  const { user, loading: authLoading, currency } = useAuth();
  const queryClient = useQueryClient();

  const { data: transactions, isLoading: transactionsLoading, error: transactionsError } = useQuery<Transaction[], Error>({
    queryKey: ['transactions', user?.uid, 'allForAI'],
    queryFn: () => {
      if (!user?.uid) return Promise.resolve([]);
      return getTransactions(user.uid); // Fetch all transactions for AI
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
      const preparedAITransactions = prepareTransactionsForAI(transactions);

      const input: FinancialInsightsInput = {
        transactions: preparedAITransactions,
        budgets: preparedBudgets,
        currency: currency,
        currentDate: format(new Date(), 'yyyy-MM-dd'),
      };
      return getFinancialInsights(input);
    },
    onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: ['financialInsightsCache', user?.uid]}); // Example cache key
    }
  });

  const subscriptionMutation = useMutation<SubscriptionDetectionOutput, Error, void>({
    mutationFn: async () => {
        if(!user || !transactions) {
            throw new Error("User data or transactions not available for subscription detection.");
        }
        const preparedSubTransactions = prepareTransactionsForSubscriptionAI(transactions);
        const input: SubscriptionDetectionInput = {
            transactions: preparedSubTransactions,
            currency: currency,
            currentDate: format(new Date(), 'yyyy-MM-dd'),
        };
        return detectSubscriptions(input);
    },
    onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: ['detectedSubscriptionsCache', user?.uid]});
    }
  });

  const handleGenerateInsights = () => {
    insightsMutation.mutate();
  };

  const handleDetectSubscriptions = () => {
    subscriptionMutation.mutate();
  }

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
      <PageHeader title="AI Financial Insights" description="Unlock personalized advice and discover hidden subscriptions.">
        <div className="flex flex-col sm:flex-row gap-2">
            <Button onClick={handleGenerateInsights} disabled={insightsMutation.isPending || !transactions || !budgets || subscriptionMutation.isPending} className="w-full sm:w-auto">
            {insightsMutation.isPending ? (
                <><Loader2 className="mr-2 h-4 w-4 animate-spin" /> Generating Financial Tips...</>
            ) : (
                <><Sparkles className="mr-2 h-4 w-4" /> Generate Financial Tips</>
            )}
            </Button>
            <Button onClick={handleDetectSubscriptions} disabled={subscriptionMutation.isPending || !transactions || insightsMutation.isPending} className="w-full sm:w-auto">
            {subscriptionMutation.isPending ? (
                <><Loader2 className="mr-2 h-4 w-4 animate-spin" /> Detecting Subscriptions...</>
            ) : (
                <><SearchCode className="mr-2 h-4 w-4" /> Detect Subscriptions</>
            )}
            </Button>
        </div>
      </PageHeader>

      {insightsMutation.isError && (
        <Alert variant="destructive">
          <AlertTriangle className="h-4 w-4" />
          <AlertTitle>Error Generating Financial Tips</AlertTitle>
          <AlertDescription>{insightsMutation.error?.message || "An unknown error occurred."}</AlertDescription>
        </Alert>
      )}

      {subscriptionMutation.isError && (
        <Alert variant="destructive">
          <AlertTriangle className="h-4 w-4" />
          <AlertTitle>Error Detecting Subscriptions</AlertTitle>
          <AlertDescription>{subscriptionMutation.error?.message || "An unknown error occurred."}</AlertDescription>
        </Alert>
      )}

      {(!insightsMutation.data && !insightsMutation.isPending && !insightsMutation.isError && !subscriptionMutation.data && !subscriptionMutation.isPending && !subscriptionMutation.isError) && (
        <Card className="shadow-lg text-center">
          <CardHeader>
            <CardTitle className="flex items-center justify-center">
              <Lightbulb className="mr-2 h-6 w-6 text-primary" />
              Ready for Insights?
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-muted-foreground">Click the buttons above to get your personalized financial analysis, tips, and detect potential subscriptions.</p>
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

      {/* Financial Insights Display */}
      {insightsMutation.data && (
        <div className="space-y-6 mt-6">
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

    {/* Subscription Detection Display */}
    {subscriptionMutation.data && (
        <div className="space-y-6 mt-8 pt-6 border-t">
          <Card className="shadow-lg">
            <CardHeader>
              <CardTitle className="flex items-center"><SearchCode className="mr-2 h-5 w-5 text-primary" /> Suspected Subscriptions</CardTitle>
              <CardDescription>AI has identified these potential recurring subscriptions based on your transaction history.</CardDescription>
            </CardHeader>
            <CardContent>
              {subscriptionMutation.data.suspectedSubscriptions.length > 0 ? (
                <ul className="space-y-4">
                  {subscriptionMutation.data.suspectedSubscriptions.map((sub, index) => (
                    <li key={index} className="p-4 bg-muted/50 rounded-md border">
                      <div className="flex justify-between items-center mb-1">
                        <h4 className="font-semibold text-foreground">{sub.name}</h4>
                        <Badge variant="outline">{sub.frequency}</Badge>
                      </div>
                      <p className="text-sm text-muted-foreground">
                        Estimated Amount: {formatCurrency(sub.estimatedAmount, sub.currency)}
                      </p>
                      <div className="mt-2">
                        <p className="text-xs font-medium text-muted-foreground mb-1">Supporting Transactions:</p>
                        <ul className="list-disc list-inside pl-2 space-y-1">
                          {sub.transactions.slice(0,3).map(tx => ( // Show up to 3 example transactions
                            <li key={tx.id} className="text-xs text-muted-foreground">
                              {format(parseISO(tx.date), 'MMM d, yyyy')}: {tx.description} ({formatCurrency(tx.amount, sub.currency)})
                            </li>
                          ))}
                        </ul>
                      </div>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="text-muted-foreground text-center py-4">No suspected subscriptions found in your recent transactions.</p>
              )}
            </CardContent>
          </Card>
        </div>
      )}
    </div>
  );
}
