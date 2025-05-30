
'use client'; 

import * as React from 'react';
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { DollarSign, TrendingUp, PlusCircle, Loader2, AlertTriangle } from "lucide-react";
import Link from "next/link";
import PageHeader from "@/components/shared/PageHeader";
import { PieChart, Pie, Cell, Legend, Tooltip, ResponsiveContainer } from 'recharts';
import type { Transaction, Budget } from "@/types";
import { useAuth } from '@/contexts/AuthContext';
import { useQuery } from '@tanstack/react-query';
import { getTransactions, getBudgets } from '@/lib/firebase/firestore'; 
import { formatCurrency } from '@/lib/utils';
import { useGlobalLoading } from '@/contexts/GlobalLoadingContext'; // Added

const mockSpendingDataColors = [ 
  'hsl(var(--chart-1))', 'hsl(var(--chart-2))', 'hsl(var(--chart-3))',
  'hsl(var(--chart-4))', 'hsl(var(--chart-5))',
];


export default function DashboardPage() {
  const { user, loading: authLoading, currency } = useAuth();
  const { setIsLoadingPage } = useGlobalLoading(); // Added
  const [budgetProgress, setBudgetProgress] = React.useState(0);
  
  if (user && !authLoading) {
    console.log('[DashboardPage] User is authenticated. UID for queries:', user.uid);
  }

  const { data: transactions, isLoading: transactionsLoading, error: transactionsError } = useQuery<Transaction[], Error>({
    queryKey: ['transactions', user?.uid, { limit: 5 }], 
    queryFn: async () => {
      if (!user?.uid) {
        console.log('[DashboardPage] Transactions queryFn: No user UID, returning empty array.');
        return [];
      }
      console.log(`[DashboardPage] Transactions queryFn: Fetching transactions for user ${user.uid}`);
      try {
        const allTransactions = await getTransactions(user.uid); 
        console.log(`[DashboardPage] Transactions queryFn: Successfully fetched ${allTransactions.length} transactions for user ${user.uid}`);
        return allTransactions.slice(0, 5); 
      } catch (err) {
        console.error(`[DashboardPage] Transactions queryFn: Error during getTransactions for user ${user.uid}:`, err);
        console.error(`[DashboardPage] Transactions queryFn: Full error object:`, JSON.stringify(err, Object.getOwnPropertyNames(err as object)));
        throw err; 
      }
    },
    enabled: !!user && !authLoading,
    onError: (err: Error) => { 
        console.error('[DashboardPage] Transactions query error (from useQuery onError):', err);
        console.error('[DashboardPage] Transactions query full error object (from useQuery onError):', JSON.stringify(err, Object.getOwnPropertyNames(err as object)));
    }
  });

  const { data: budgets, isLoading: budgetsLoading, error: budgetsError } = useQuery<Budget[], Error>({
    queryKey: ['budgets', user?.uid],
    queryFn: async () => {
        if (!user?.uid) {
          console.log('[DashboardPage] Budgets queryFn: No user UID, returning empty array.');
          return [];
        }
        console.log(`[DashboardPage] Budgets queryFn: Fetching budgets for user ${user.uid}`);
        try {
            const fetchedBudgets = await getBudgets(user.uid);
            console.log(`[DashboardPage] Budgets queryFn: Successfully fetched ${fetchedBudgets.length} budgets for user ${user.uid}`);
            return fetchedBudgets;
        } catch (err) {
            console.error(`[DashboardPage] Budgets queryFn: Error during getBudgets for user ${user.uid}:`, err);
            console.error(`[DashboardPage] Budgets queryFn: Full error object:`, JSON.stringify(err, Object.getOwnPropertyNames(err as object)));
            throw err; 
        }
    },
    enabled: !!user && !authLoading,
    onError: (err: Error) => { 
        console.error('[DashboardPage] Budgets query error (from useQuery onError):', err);
        console.error('[DashboardPage] Budgets query full error object (from useQuery onError):', JSON.stringify(err, Object.getOwnPropertyNames(err as object)));
    }
  });

  const recentTransactions = transactions || [];

  const { totalSpent, totalBudgeted, topSpendingCategories, netBalance } = React.useMemo(() => {
    if (!transactions || !budgets) return { totalSpent: 0, totalBudgeted: 0, topSpendingCategories: [], netBalance: 0 };

    let spent = 0;
    let income = 0;
    const categoryMap: { [key: string]: number } = {};

    transactions.forEach(t => {
      if (t.type === 'expense') {
        spent += t.amount;
        categoryMap[t.categoryId] = (categoryMap[t.categoryId] || 0) + t.amount;
      } else {
        income += t.amount;
      }
    });
    
    const overallBudget = budgets.find(b => !b.categoryId && b.type === 'monthly'); 
    const budgeted = overallBudget ? overallBudget.amountBudgeted : budgets.reduce((sum, b) => sum + b.amountBudgeted, 0); 

    const sortedCategories = Object.entries(categoryMap)
      .sort(([, a], [, b]) => b - a)
      .slice(0, 5)
      .map(([name, value], index) => ({ name, value, color: mockSpendingDataColors[index % mockSpendingDataColors.length] }));
    
    
    const calculatedNetBalance = income - spent; 

    return { totalSpent: spent, totalBudgeted: budgeted, topSpendingCategories: sortedCategories, netBalance: calculatedNetBalance };
  }, [transactions, budgets]);


  React.useEffect(() => {
    if (totalBudgeted > 0) {
      setBudgetProgress((totalSpent / totalBudgeted) * 100);
    } else {
      setBudgetProgress(0);
    }
  }, [totalSpent, totalBudgeted]);

  if (authLoading || ((transactionsLoading || budgetsLoading) && user)) {
    return (
      <div className="container mx-auto px-4 sm:px-6 lg:px-8 py-6 flex flex-col items-center justify-center min-h-[calc(100vh-150px)]">
        <Loader2 className="h-12 w-12 animate-spin text-primary" />
        <p className="text-muted-foreground mt-4">Loading dashboard data...</p>
      </div>
    );
  }
  
  if (!user) {
     return (
      <div className="container mx-auto px-4 sm:px-6 lg:px-8 py-10 text-center">
        <PageHeader title="Dashboard" description="Your financial overview at a glance." />
        <p className="text-muted-foreground">Please log in to view your dashboard.</p>
         <Button asChild className="mt-4">
            <Link href="/login">Go to Login</Link>
        </Button>
      </div>
    );
  }

  if (transactionsError || budgetsError) {
    const errorToLog = transactionsError || budgetsError;
    let errorMessage = "Unknown error occurred.";
    if (errorToLog) {
        errorMessage = errorToLog.message;
        console.error(`[DashboardPage] Displaying full error object:`, JSON.stringify(errorToLog, Object.getOwnPropertyNames(errorToLog as object)));
    }
    console.error(`[DashboardPage] Displaying error: ${errorMessage}`);
    return (
      <div className="container mx-auto px-4 sm:px-6 lg:px-8 py-6 space-y-6">
        <PageHeader title="Dashboard" description="Your financial overview at a glance." />
        <div className="flex flex-col items-center text-center">
          <AlertTriangle className="h-12 w-12 text-destructive mb-4" />
          <p className="text-destructive">
            Error loading dashboard data: {errorMessage}
          </p>
        </div>
      </div>
    );
  }

  const handleAddTransactionClick = () => {
    setIsLoadingPage(true);
    // Router push will be handled by Link component
  };

  return (
    <div className="container mx-auto px-4 sm:px-6 lg:px-8 py-6 space-y-6">
      <PageHeader title="Dashboard" description="Your financial overview at a glance." />

      <div className="grid gap-4 sm:gap-6 grid-cols-1 md:grid-cols-2 lg:grid-cols-3">
        <Card className="shadow-lg">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total Spending (This Month)</CardTitle>
            <DollarSign className="h-5 w-5 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{formatCurrency(totalSpent, currency)}</div>
            <p className="text-xs text-muted-foreground">
              {totalBudgeted > 0 ? `out of ${formatCurrency(totalBudgeted, currency)} budgeted` : 'No budget set'}
            </p>
          </CardContent>
        </Card>

        <Card className="shadow-lg">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Budget Progress</CardTitle>
            <TrendingUp className="h-5 w-5 text-muted-foreground" />
          </CardHeader>
          <CardContent>
             {totalBudgeted > 0 ? (
                <>
                  <Progress value={budgetProgress > 100 ? 100 : budgetProgress} className="h-3 my-2" />
                  <p className="text-xs text-muted-foreground">{budgetProgress.toFixed(0)}% of budget used</p>
                </>
              ) : (
                <p className="text-xs text-muted-foreground">No budget to track progress against.</p>
              )}
          </CardContent>
        </Card>

        <Card className="shadow-lg md:col-span-2 lg:col-span-1">
           <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Net Balance (This Month)</CardTitle>
            {/* Icon can be added here */}
          </CardHeader>
          <CardContent>
            <div className={`text-2xl font-bold ${netBalance >= 0 ? 'text-green-600' : 'text-red-600'}`}>
                {formatCurrency(netBalance, currency)}
            </div>
            <p className="text-xs text-muted-foreground">Based on logged transactions</p>
          </CardContent>
        </Card>
      </div>

      <div className="grid gap-4 sm:gap-6 grid-cols-1 lg:grid-cols-2">
        <Card className="shadow-lg">
          <CardHeader>
            <CardTitle>Recent Transactions</CardTitle>
            <CardDescription>Your last few transactions.</CardDescription>
          </CardHeader>
          <CardContent>
            {recentTransactions.length > 0 ? (
              <div className="overflow-x-auto">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Description</TableHead>
                      <TableHead className="hidden sm:table-cell">Category</TableHead>
                      <TableHead className="text-right">Amount</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {recentTransactions.map((transaction) => (
                      <TableRow key={transaction.id}>
                        <TableCell className="font-medium truncate max-w-[150px] sm:max-w-xs">{transaction.description}</TableCell>
                        <TableCell className="hidden sm:table-cell">{transaction.categoryId}</TableCell>
                        <TableCell className={`text-right ${transaction.type === 'income' ? 'text-green-600' : 'text-red-600'}`}>
                          {transaction.type === 'income' ? '+' : '-'}{formatCurrency(transaction.amount, currency)}
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
            ) : (
              <p className="text-muted-foreground text-center py-4">No recent transactions.</p>
            )}
            <div className="mt-4 text-center">
              <Button variant="outline" asChild>
                <Link href="/transactions">View All Transactions</Link>
              </Button>
            </div>
          </CardContent>
        </Card>

        <Card className="shadow-lg">
          <CardHeader>
            <CardTitle>Top Spending Categories</CardTitle>
            <CardDescription>Your spending distribution this month.</CardDescription>
          </CardHeader>
          <CardContent className="h-[300px] sm:h-[350px] w-full">
            {topSpendingCategories.length > 0 ? (
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={topSpendingCategories}
                    cx="50%"
                    cy="50%"
                    labelLine={false}
                    outerRadius={80}
                    fill="#8884d8"
                    dataKey="value"
                    nameKey="name"
                    label={({ name, percent }) => `${name} ${(percent * 100).toFixed(0)}%`}
                  >
                    {topSpendingCategories.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={entry.color} />
                    ))}
                  </Pie>
                  <Tooltip formatter={(value: number, name: string) => [formatCurrency(value, currency), name]}/>
                  <Legend />
                </PieChart>
              </ResponsiveContainer>
            ) : (
                 <p className="text-muted-foreground text-center pt-10">No spending data available to display categories.</p>
            )}
          </CardContent>
        </Card>
      </div>
      
      <div className="fixed bottom-4 right-4 sm:bottom-6 sm:right-6">
        <Button size="lg" className="rounded-full shadow-xl h-14 w-14 sm:h-16 sm:w-16 p-0" asChild>
          <Link href="/transactions/new" onClick={handleAddTransactionClick}>
            <PlusCircle className="h-7 w-7 sm:h-8 sm:w-8" />
            <span className="sr-only">Add Transaction</span>
          </Link>
        </Button>
      </div>
    </div>
  );
}
