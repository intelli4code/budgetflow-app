
'use client';

import * as _React from 'react'; 
import PageHeader from "@/components/shared/PageHeader";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { ResponsiveContainer, PieChart, Pie, Cell, Tooltip, Legend, BarChart, Bar, XAxis, YAxis, CartesianGrid, LineChart, Line } from 'recharts';
import { useAuth } from '@/contexts/AuthContext';
import { useQuery } from '@tanstack/react-query';
import type { Transaction } from '@/types';
import { getTransactions } from '@/lib/firebase/firestore';
import { Loader2, AlertTriangle, BarChart3 } from 'lucide-react';
import { format, parseISO, startOfMonth, endOfMonth, eachMonthOfInterval, subMonths } from 'date-fns';
import { Button } from '@/components/ui/button';
import Link from 'next/link';
import { formatCurrency } from '@/lib/utils'; // Import formatCurrency


const CHART_COLORS = [
  'hsl(var(--chart-1))', 'hsl(var(--chart-2))', 'hsl(var(--chart-3))',
  'hsl(var(--chart-4))', 'hsl(var(--chart-5))', 'hsl(var(--primary))', 'hsl(var(--accent))'
];

export default function AnalysisPage() {
  const { user, loading: authLoading, currency } = useAuth(); // Get currency

  const { data: transactions, isLoading: transactionsLoading, error } = useQuery<Transaction[], Error>({
    queryKey: ['transactions', user?.uid, 'allForAnalysis'], 
    queryFn: () => {
      if (!user?.uid) return Promise.resolve([]);
      return getTransactions(user.uid); 
    },
    enabled: !!user && !authLoading,
  });

  const analysisData = _React.useMemo(() => {
    if (!transactions) return null;

    const now = new Date();
    const currentMonthStart = startOfMonth(now);
    const currentMonthEnd = endOfMonth(now);

    
    const spendingByCategory: { [key: string]: number } = {};
    transactions
      .filter(t => t.type === 'expense' && parseISO(t.date) >= currentMonthStart && parseISO(t.date) <= currentMonthEnd)
      .forEach(t => {
        spendingByCategory[t.categoryId] = (spendingByCategory[t.categoryId] || 0) + t.amount;
      });
    const spendingByCategoryData = Object.entries(spendingByCategory)
      .map(([name, value], index) => ({ name, value, color: CHART_COLORS[index % CHART_COLORS.length] }))
      .sort((a,b) => b.value - a.value);


    
    const sixMonthsAgo = startOfMonth(subMonths(now, 5)); 
    const monthsInterval = eachMonthOfInterval({ start: sixMonthsAgo, end: now });
    
    const spendingTrendData = monthsInterval.map(monthStart => {
      const monthEnd = endOfMonth(monthStart);
      const monthlySpending = transactions
        .filter(t => t.type === 'expense' && parseISO(t.date) >= monthStart && parseISO(t.date) <= monthEnd)
        .reduce((sum, t) => sum + t.amount, 0);
      return { month: format(monthStart, 'MMM yy'), spending: monthlySpending };
    });

    
    const incomeVsExpenseData = monthsInterval.map(monthStart => {
      const monthEnd = endOfMonth(monthStart);
      const monthlyIncome = transactions
        .filter(t => t.type === 'income' && parseISO(t.date) >= monthStart && parseISO(t.date) <= monthEnd)
        .reduce((sum, t) => sum + t.amount, 0);
      const monthlyExpense = transactions
        .filter(t => t.type === 'expense' && parseISO(t.date) >= monthStart && parseISO(t.date) <= monthEnd)
        .reduce((sum, t) => sum + t.amount, 0);
      return { period: format(monthStart, 'MMM yy'), income: monthlyIncome, expense: monthlyExpense };
    });

    return { spendingByCategoryData, spendingTrendData, incomeVsExpenseData };
  }, [transactions]);


  if (authLoading || (transactionsLoading && user)) {
    return (
      <div className="container mx-auto px-4 sm:px-6 lg:px-8 py-6 flex flex-col items-center justify-center min-h-[calc(100vh-150px)]">
        <Loader2 className="h-12 w-12 animate-spin text-primary" />
        <p className="text-muted-foreground mt-4">Loading financial analysis...</p>
      </div>
    );
  }

  if (!user) {
     return (
      <div className="container mx-auto px-4 sm:px-6 lg:px-8 space-y-6 text-center py-10">
        <PageHeader title="Financial Analysis" description="Visualize your spending habits and trends." />
        <p className="text-muted-foreground">Please log in to view your financial analysis.</p>
         <Button asChild className="mt-4">
            <Link href="/login">Go to Login</Link>
        </Button>
      </div>
    );
  }
  
  if (error) {
    return (
      <div className="container mx-auto px-4 sm:px-6 lg:px-8 py-6 space-y-6">
        <PageHeader title="Financial Analysis" description="Visualize your spending habits and trends." />
        <div className="text-center py-10">
          <AlertTriangle className="mx-auto h-12 w-12 text-destructive mb-4" />
          <p className="text-destructive">Could not load transaction data for analysis: {error.message}</p>
        </div>
      </div>
    );
  }

  if (!analysisData || transactions?.length === 0) {
     return (
      <div className="container mx-auto px-4 sm:px-6 lg:px-8 py-6 space-y-6">
        <PageHeader title="Financial Analysis" description="Visualize your spending habits and trends." />
        <div className="text-center py-10">
            <BarChart3 className="mx-auto h-12 w-12 text-muted-foreground mb-4" />
            <h3 className="text-xl font-semibold mb-2">Not enough data for analysis.</h3>
            <p className="text-muted-foreground mb-4">Start by adding some transactions to see your financial insights.</p>
            <Button asChild>
                <Link href="/transactions/new">Add Transaction</Link>
            </Button>
        </div>
      </div>
    );
  }


  return (
    <div className="container mx-auto px-4 sm:px-6 lg:px-8 py-6 space-y-6">
      <PageHeader title="Financial Analysis" description="Visualize your spending habits and trends." />

      <Tabs defaultValue="spendingBreakdown" className="w-full">
        <TabsList className="grid w-full grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-3 sm:gap-4 mb-6">
          <TabsTrigger className="text-xs" value="spendingBreakdown">Spending Breakdown</TabsTrigger>
          <TabsTrigger className="text-xs" value="spendingTrends">Spending Trends</TabsTrigger>
          <TabsTrigger className="text-xs" value="incomeVsExpense">Income vs. Expense</TabsTrigger>
        </TabsList>

        <TabsContent value="spendingBreakdown" >
          <Card className="shadow-lg">
            <CardHeader>
              <CardTitle>Spending by Category</CardTitle>
              <CardDescription>Distribution of your expenses across categories this month ({format(new Date(), "MMMM yyyy")}).</CardDescription>
            </CardHeader>
            <CardContent className="h-[300px] sm:h-[350px] w-full ">
            {analysisData.spendingByCategoryData.length > 0 ? (
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={analysisData.spendingByCategoryData}
                    cx="50%"
                    cy="50%"
                    labelLine={false}
                    outerRadius={100}
                    fill="#8884d8"
                    dataKey="value"
                    nameKey="name"
                    label={({ name, percent }) => `${name} ${(percent * 100).toFixed(0)}%`}
                  >
                    {analysisData.spendingByCategoryData.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={entry.color || '#000000'} />
                    ))}
                  </Pie>
                  <Tooltip formatter={(value: number, name: string) => [formatCurrency(value, currency), name]}/>
                  <Legend />
                </PieChart>
              </ResponsiveContainer>
              ) : (
                 <p className="text-muted-foreground text-center pt-10">No spending data for this month.</p>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="spendingTrends" >
          <Card className="shadow-lg">
            <CardHeader>
              <CardTitle>Monthly Spending Trend</CardTitle>
              <CardDescription>How your spending has changed over the past few months.</CardDescription>
            </CardHeader>
            <CardContent className="h-[300px] sm:h-[350px] w-full">
            {analysisData.spendingTrendData.length > 0 ? (
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={analysisData.spendingTrendData}>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis dataKey="month" />
                  <YAxis tickFormatter={(value) => formatCurrency(value, currency, {notation: 'compact'})} />
                  <Tooltip formatter={(value: number) => [formatCurrency(value, currency), "Spending"]}/>
                  <Legend />
                  <Line type="monotone" dataKey="spending" stroke="hsl(var(--primary))" strokeWidth={2} activeDot={{ r: 6 }} />
                </LineChart>
              </ResponsiveContainer>
            ) : (
                 <p className="text-muted-foreground text-center pt-10">Not enough data for spending trends.</p>
            )}
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="incomeVsExpense">
          <Card className="shadow-lg">
            <CardHeader>
              <CardTitle>Income vs. Expense</CardTitle>
              <CardDescription>Comparison of your total income and expenses over the past few months.</CardDescription>
            </CardHeader>
            <CardContent className="h-[300px] sm:h-[350px] w-full">
            {analysisData.incomeVsExpenseData.length > 0 ? (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={analysisData.incomeVsExpenseData}>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis dataKey="period" />
                  <YAxis tickFormatter={(value) => formatCurrency(value, currency, {notation: 'compact'})} />
                  <Tooltip formatter={(value: number, name: string) => [formatCurrency(value, currency), name.charAt(0).toUpperCase() + name.slice(1)]}/>
                  <Legend />
                  <Bar dataKey="income" fill="hsl(var(--accent))" radius={[4, 4, 0, 0]} />
                  <Bar dataKey="expense" fill="hsl(var(--destructive))" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            ) : (
                <p className="text-muted-foreground text-center pt-10">Not enough data for income vs. expense comparison.</p>
            )}
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}
