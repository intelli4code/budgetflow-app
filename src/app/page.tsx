
'use client';

import * as React from 'react';
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { DollarSign, TrendingUp, PlusCircle, Loader2, AlertTriangle, ListChecks, PieChartIcon, Scale } from "lucide-react"; // Adjusted icons
import Link from "next/link";
import PageHeader from "@/components/shared/PageHeader";
import { PieChart as RechartsPieChart, Pie, Cell, Legend, Tooltip, ResponsiveContainer } from 'recharts';
import type { Transaction, Budget, UserSettings } from "@/types";
import { useAuth } from '@/contexts/AuthContext';
import { useQuery } from '@tanstack/react-query';
import { getTransactions, getBudgets } from '@/lib/firebase/firestore';
import { formatCurrency } from '@/lib/utils';
import { useGlobalLoading } from '@/contexts/GlobalLoadingContext';
import { format, parseISO, startOfMonth, endOfMonth, isWithinInterval, getYear, getMonth } from 'date-fns';

const mockSpendingDataColors = [
  'hsl(var(--chart-1))', 'hsl(var(--chart-2))', 'hsl(var(--chart-3))',
  'hsl(var(--chart-4))', 'hsl(var(--chart-5))',
];


export default function DashboardPage() {
  const { user, loading: authLoading, currency, userSettings } = useAuth();
  const { setIsLoadingPage } = useGlobalLoading();
  
  const selectedDashboardMonthSetting = userSettings?.dashboardSettings?.selectedDashboardMonth;

  const [effectiveDashboardDate, setEffectiveDashboardDate] = React.useState(new Date());

  React.useEffect(() => {
    if (selectedDashboardMonthSetting) {
      const [year, month] = selectedDashboardMonthSetting.split('-').map(Number);
      setEffectiveDashboardDate(new Date(year, month - 1, 1));
    } else {
      setEffectiveDashboardDate(new Date()); // Current month
    }
  }, [selectedDashboardMonthSetting]);


  const { data: allTransactions, isLoading: transactionsLoading, error: transactionsError } = useQuery<Transaction[], Error>({
    queryKey: ['transactions', user?.uid, 'allForDashboard'], // Changed queryKey to reflect fetching all
    queryFn: async () => {
      if (!user?.uid) return [];
      return getTransactions(user.uid); // Fetch all transactions
    },
    enabled: !!user && !authLoading,
  });

  const { data: allBudgets, isLoading: budgetsLoading, error: budgetsError } = useQuery<Budget[], Error>({
    queryKey: ['budgets', user?.uid, 'allForDashboard'], // Changed queryKey
    queryFn: async () => {
        if (!user?.uid) return [];
        return getBudgets(user.uid); // Fetch all budgets
    },
    enabled: !!user && !authLoading,
  });

  const dashboardDisplaySettings = userSettings?.dashboardSettings || {
    showSpendingSummary: true,
    showBudgetProgress: true,
    showNetBalance: true,
    showRecentTransactions: true,
    showTopCategories: true,
    selectedDashboardMonth: null,
  };
  
  const formattedSelectedMonth = format(effectiveDashboardDate, 'MMMM yyyy');

  const { transactionsForSelectedMonth, totalSpentForSelectedMonth, totalIncomeForSelectedMonth, netBalanceForSelectedMonth, topSpendingCategoriesForSelectedMonth, generalMonthlyBudget } = React.useMemo(() => {
    if (!allTransactions || !allBudgets) return { 
        transactionsForSelectedMonth: [], 
        totalSpentForSelectedMonth: 0, 
        totalIncomeForSelectedMonth: 0, 
        netBalanceForSelectedMonth: 0, 
        topSpendingCategoriesForSelectedMonth: [],
        generalMonthlyBudget: 0,
    };

    const start = startOfMonth(effectiveDashboardDate);
    const end = endOfMonth(effectiveDashboardDate);
    const interval = { start, end };

    const monthTransactions = allTransactions.filter(t => {
      try {
        const transactionDate = parseISO(t.date);
        return isWithinInterval(transactionDate, interval);
      } catch (e) { return false; }
    });

    let spent = 0;
    let income = 0;
    const categoryMap: { [key: string]: number } = {};

    monthTransactions.forEach(t => {
      if (t.type === 'expense') {
        spent += t.amount;
        categoryMap[t.categoryId] = (categoryMap[t.categoryId] || 0) + t.amount;
      } else {
        income += t.amount;
      }
    });

    const sortedCategories = Object.entries(categoryMap)
      .sort(([, a], [, b]) => b - a)
      .slice(0, 5)
      .map(([name, value], index) => ({ name, value, color: mockSpendingDataColors[index % mockSpendingDataColors.length] }));

    const calculatedNetBalance = income - spent;
    
    // Calculate general monthly budget
    const overallBudget = allBudgets.find(b => !b.categoryId && b.type === 'monthly');
    const monthlyBudgetTotal = overallBudget 
        ? overallBudget.amountBudgeted 
        : allBudgets.filter(b => b.type ==='monthly').reduce((sum, b) => sum + b.amountBudgeted, 0);

    return { 
        transactionsForSelectedMonth: monthTransactions,
        totalSpentForSelectedMonth: spent, 
        totalIncomeForSelectedMonth: income,
        netBalanceForSelectedMonth: calculatedNetBalance, 
        topSpendingCategoriesForSelectedMonth: sortedCategories,
        generalMonthlyBudget: monthlyBudgetTotal,
    };
  }, [allTransactions, allBudgets, effectiveDashboardDate]);

  const budgetProgress = generalMonthlyBudget > 0 ? (totalSpentForSelectedMonth / generalMonthlyBudget) * 100 : 0;
  const recentTransactionsForDisplay = (allTransactions || []).slice(0, 5);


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
    }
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
  };

  return (
    <div className="container mx-auto px-4 sm:px-6 lg:px-8 py-6 space-y-6">
      <PageHeader title="Dashboard" description={`Your financial overview for ${formattedSelectedMonth}.`} />

      <div className="grid gap-4 sm:gap-6 grid-cols-1 md:grid-cols-2 lg:grid-cols-3">
        {dashboardDisplaySettings.showSpendingSummary && (
            <Card className="shadow-lg">
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">Total Spending ({formattedSelectedMonth})</CardTitle>
                <DollarSign className="h-5 w-5 text-muted-foreground" />
            </CardHeader>
            <CardContent>
                <div className="text-2xl font-bold">{formatCurrency(totalSpentForSelectedMonth, currency)}</div>
                <p className="text-xs text-muted-foreground">
                {generalMonthlyBudget > 0 ? `out of ${formatCurrency(generalMonthlyBudget, currency)} budgeted (general monthly)` : 'No general monthly budget set'}
                </p>
            </CardContent>
            </Card>
        )}

        {dashboardDisplaySettings.showBudgetProgress && (
            <Card className="shadow-lg">
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">Budget Progress ({formattedSelectedMonth})</CardTitle>
                <TrendingUp className="h-5 w-5 text-muted-foreground" />
            </CardHeader>
            <CardContent>
                {generalMonthlyBudget > 0 ? (
                    <>
                    <Progress value={budgetProgress > 100 ? 100 : budgetProgress} className="h-3 my-2" />
                    <p className="text-xs text-muted-foreground">{budgetProgress.toFixed(0)}% of general monthly budget used</p>
                    </>
                ) : (
                    <p className="text-xs text-muted-foreground">No general monthly budget to track progress against.</p>
                )}
            </CardContent>
            </Card>
        )}

        {dashboardDisplaySettings.showNetBalance && (
            <Card className="shadow-lg md:col-span-2 lg:col-span-1">
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">Net Balance ({formattedSelectedMonth})</CardTitle>
                <Scale className="h-5 w-5 text-muted-foreground" />
            </CardHeader>
            <CardContent>
                <div className={`text-2xl font-bold ${netBalanceForSelectedMonth >= 0 ? 'text-green-600' : 'text-red-600'}`}>
                    {formatCurrency(netBalanceForSelectedMonth, currency)}
                </div>
                <p className="text-xs text-muted-foreground">Income - Expenses for {formattedSelectedMonth}</p>
            </CardContent>
            </Card>
        )}
      </div>

      <div className="grid gap-4 sm:gap-6 grid-cols-1 lg:grid-cols-2">
        {dashboardDisplaySettings.showRecentTransactions && (
            <Card className="shadow-lg">
            <CardHeader>
                <CardTitle>Recent Transactions (Overall)</CardTitle>
                <CardDescription>Your last few global transactions.</CardDescription>
            </CardHeader>
            <CardContent>
                {recentTransactionsForDisplay.length > 0 ? (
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
                        {recentTransactionsForDisplay.map((transaction) => (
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
        )}

        {dashboardDisplaySettings.showTopCategories && (
            <Card className="shadow-lg">
            <CardHeader>
                <CardTitle>Top Spending Categories ({formattedSelectedMonth})</CardTitle>
                <CardDescription>Your spending distribution for {formattedSelectedMonth}.</CardDescription>
            </CardHeader>
            <CardContent className="h-[300px] sm:h-[350px] w-full">
                {topSpendingCategoriesForSelectedMonth.length > 0 ? (
                <ResponsiveContainer width="100%" height="100%">
                    <RechartsPieChart>
                    <Pie
                        data={topSpendingCategoriesForSelectedMonth}
                        cx="50%"
                        cy="50%"
                        labelLine={false}
                        outerRadius={80}
                        fill="#8884d8"
                        dataKey="value"
                        nameKey="name"
                        label={({ name, percent }) => `${name} ${(percent * 100).toFixed(0)}%`}
                    >
                        {topSpendingCategoriesForSelectedMonth.map((entry, index) => (
                        <Cell key={`cell-${index}`} fill={entry.color} />
                        ))}
                    </Pie>
                    <Tooltip formatter={(value: number, name: string) => [formatCurrency(value, currency), name]}/>
                    <Legend />
                    </RechartsPieChart>
                </ResponsiveContainer>
                ) : (
                    <p className="text-muted-foreground text-center pt-10">No spending data available for {formattedSelectedMonth} to display categories.</p>
                )}
            </CardContent>
            </Card>
        )}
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
