
'use client'; 

import * as React from 'react';
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { DollarSign, TrendingUp, ListFilter, PlusCircle, Loader2, AlertTriangle } from "lucide-react";
import Link from "next/link";
import PageHeader from "@/components/shared/PageHeader";
import { PieChart, Pie, Cell, Legend, Tooltip, ResponsiveContainer } from 'recharts';
import type { Transaction, Budget } from "@/types";
import { useAuth } from '@/contexts/AuthContext';
import { useQuery } from '@tanstack/react-query';
import { getTransactions } from '@/lib/firebase/firestore'; // Assuming getBudgets is also in firestore.ts
import { getBudgets } from '@/lib/firebase/firestore'; // Add this if not already imported


const mockSpendingDataColors = [ // Using consistent colors for categories
  'hsl(var(--chart-1))', 'hsl(var(--chart-2))', 'hsl(var(--chart-3))',
  'hsl(var(--chart-4))', 'hsl(var(--chart-5))',
];


export default function DashboardPage() {
  const { user, loading: authLoading } = useAuth();
  const [budgetProgress, setBudgetProgress] = React.useState(0);
  
  if (user && !authLoading) {
    console.log('[DashboardPage] User is authenticated. UID for queries:', user.uid);
  }

  const { data: transactions, isLoading: transactionsLoading, error: transactionsError } = useQuery<Transaction[], Error>({
    queryKey: ['transactions', user?.uid, { limit: 5 }], // Add limit for dashboard query
    queryFn: async () => {
      if (!user?.uid) {
        console.log('[DashboardPage] Transactions queryFn: No user UID, returning empty array.');
        return [];
      }
      console.log(`[DashboardPage] Transactions queryFn: Fetching transactions for user ${user.uid}`);
      try {
        const allTransactions = await getTransactions(user.uid); // Call Firestore service
        console.log(`[DashboardPage] Transactions queryFn: Successfully fetched ${allTransactions.length} transactions for user ${user.uid}`);
        return allTransactions.slice(0, 5); // Limit here after fetching all
      } catch (err) {
        console.error(`[DashboardPage] Transactions queryFn: Error during getTransactions for user ${user.uid}:`, err);
        // Log the full error structure
        console.error(`[DashboardPage] Transactions queryFn: Full error object:`, JSON.stringify(err, Object.getOwnPropertyNames(err)));
        throw err; // Re-throw to let react-query handle it
      }
    },
    enabled: !!user && !authLoading,
    onError: (err: Error) => { // Explicitly type err
        console.error('[DashboardPage] Transactions query error (from useQuery onError):', err);
        // Log the full error structure
        console.error('[DashboardPage] Transactions query full error object (from useQuery onError):', JSON.stringify(err, Object.getOwnPropertyNames(err)));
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
            // Log the full error structure
            console.error(`[DashboardPage] Budgets queryFn: Full error object:`, JSON.stringify(err, Object.getOwnPropertyNames(err)));
            throw err; // Re-throw
        }
    },
    enabled: !!user && !authLoading,
    onError: (err: Error) => { // Explicitly type err
        console.error('[DashboardPage] Budgets query error (from useQuery onError):', err);
        // Log the full error structure
        console.error('[DashboardPage] Budgets query full error object (from useQuery onError):', JSON.stringify(err, Object.getOwnPropertyNames(err)));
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
    
    const overallBudget = budgets.find(b => !b.categoryId && b.type === 'monthly'); // Example: find overall monthly budget
    const budgeted = overallBudget ? overallBudget.amountBudgeted : budgets.reduce((sum, b) => sum + b.amountBudgeted, 0); // Fallback sum or specific logic

    const sortedCategories = Object.entries(categoryMap)
      .sort(([, a], [, b]) => b - a)
      .slice(0, 5)
      .map(([name, value], index) => ({ name, value, color: mockSpendingDataColors[index % mockSpendingDataColors.length] }));
    
    // Simplified net balance for example, could be based on accounts in a real app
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
      <div className="container mx-auto space-y-6 flex flex-col items-center justify-center min-h-[calc(100vh-150px)]">
        <Loader2 className="h-12 w-12 animate-spin text-primary" />
        <p className="text-muted-foreground mt-4">Loading dashboard data...</p>
      </div>
    );
  }
  
  if (!user) {
     return (
      <div className="container mx-auto space-y-6 text-center py-10">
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
    const errorMessage = errorToLog?.message || "Unknown error occurred.";
    // Log the full error structure if it exists
    if (errorToLog) {
        console.error(`[DashboardPage] Displaying full error object:`, JSON.stringify(errorToLog, Object.getOwnPropertyNames(errorToLog)));
    }
    console.error(`[DashboardPage] Displaying error message: ${errorMessage}`);
    return (
      <div className="container mx-auto space-y-6">
        <PageHeader title="Dashboard" description="Your financial overview at a glance." />
        <AlertTriangle className="mx-auto h-12 w-12 text-destructive mb-4" />
        <p className="text-center text-destructive">
          Error loading dashboard data: {errorMessage}
        </p>
      </div>
    );
  }

  return (
    <div className="container mx-auto space-y-6">
      <PageHeader title="Dashboard" description="Your financial overview at a glance." />

      <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
        <Card className="shadow-lg">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total Spending (This Month)</CardTitle>
            <DollarSign className="h-5 w-5 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">${totalSpent.toFixed(2)}</div>
            <p className="text-xs text-muted-foreground">
              {totalBudgeted > 0 ? `out of $${totalBudgeted.toFixed(2)} budgeted` : 'No budget set'}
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
                ${netBalance.toFixed(2)}
            </div>
            <p className="text-xs text-muted-foreground">Based on logged transactions</p>
          </CardContent>
        </Card>
      </div>

      <div className="grid gap-6 md:grid-cols-2">
        <Card className="shadow-lg">
          <CardHeader>
            <CardTitle>Recent Transactions</CardTitle>
            <CardDescription>Your last few transactions.</CardDescription>
          </CardHeader>
          <CardContent>
            {recentTransactions.length > 0 ? (
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Description</TableHead>
                    <TableHead>Category</TableHead>
                    <TableHead className="text-right">Amount</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {recentTransactions.map((transaction) => (
                    <TableRow key={transaction.id}>
                      <TableCell className="font-medium">{transaction.description}</TableCell>
                      <TableCell>{transaction.categoryId}</TableCell>
                      <TableCell className={`text-right ${transaction.type === 'income' ? 'text-green-600' : 'text-red-600'}`}>
                        {transaction.type === 'income' ? '+' : '-'}${transaction.amount.toFixed(2)}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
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
          <CardContent className="h-[300px] w-full">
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
                  <Tooltip formatter={(value: number, name: string) => [`$${value.toFixed(2)}`, name]}/>
                  <Legend />
                </PieChart>
              </ResponsiveContainer>
            ) : (
                 <p className="text-muted-foreground text-center pt-10">No spending data available to display categories.</p>
            )}
          </CardContent>
        </Card>
      </div>
      
      <div className="fixed bottom-6 right-6">
        <Button size="lg" className="rounded-full shadow-xl h-16 w-16 p-0" asChild>
          <Link href="/transactions/new">
            <PlusCircle className="h-8 w-8" />
            <span className="sr-only">Add Transaction</span>
          </Link>
        </Button>
      </div>
    </div>
  );
}
