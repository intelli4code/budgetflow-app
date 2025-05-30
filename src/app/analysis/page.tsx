
'use client';

import * as React from 'react';
import PageHeader from "@/components/shared/PageHeader";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { ResponsiveContainer, PieChart, Pie, Cell, Tooltip, Legend, BarChart, Bar, XAxis, YAxis, CartesianGrid, LineChart, Line } from 'recharts';
import { useAuth } from '@/contexts/AuthContext';
import { useQuery } from '@tanstack/react-query';
import type { Transaction, Category, TransactionType } from '@/types';
import { getTransactions, getUserCategories } from '@/lib/firebase/firestore';
import { Loader2, AlertTriangle, BarChart3, CalendarIcon } from 'lucide-react';
import { format, parseISO, startOfMonth, endOfMonth, eachMonthOfInterval, subMonths, isValid, isWithinInterval, getYear, setYear, setMonth, startOfYear, endOfYear } from 'date-fns';
import { Button } from '@/components/ui/button';
import Link from 'next/link';
import { formatCurrency, cn } from '@/lib/utils';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Label } from "@/components/ui/label";
import type { DateRange } from 'react-day-picker';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { Calendar } from '@/components/ui/calendar';


const CHART_COLORS = [
  'hsl(var(--chart-1))', 'hsl(var(--chart-2))', 'hsl(var(--chart-3))',
  'hsl(var(--chart-4))', 'hsl(var(--chart-5))', 'hsl(var(--primary))', 'hsl(var(--accent))'
];

const ALL_CATEGORIES_VALUE = "_ALL_CATEGORIES_";
const ALL_TRANSACTION_TYPES_VALUE = "_ALL_TYPES_";
const ALL_MONTHS_VALUE = -1; // Special value for "All Year" in month selector

const DatePickerWithRange = ({ className, date, onDateChange }: { className?: string; date?: DateRange; onDateChange: (range?: DateRange) => void }) => {
  return (
    <div className={cn("grid gap-2", className)}>
      <Popover>
        <PopoverTrigger asChild>
          <Button
            id="date"
            variant={"outline"}
            className={cn(
              "w-full justify-start text-left font-normal",
              !date && "text-muted-foreground"
            )}
          >
            <CalendarIcon className="mr-2 h-4 w-4" />
            {date?.from ? (
              date.to ? (
                <>
                  {format(date.from, "LLL dd, y")} -{" "}
                  {format(date.to, "LLL dd, y")}
                </>
              ) : (
                format(date.from, "LLL dd, y")
              )
            ) : (
              <span>Pick a date range</span>
            )}
          </Button>
        </PopoverTrigger>
        <PopoverContent className="w-auto p-0" align="start">
          <Calendar
            initialFocus
            mode="range"
            defaultMonth={date?.from}
            selected={date}
            onSelect={onDateChange}
            numberOfMonths={2}
          />
        </PopoverContent>
      </Popover>
    </div>
  );
};

const currentYear = getYear(new Date());
const recentYears = Array.from({ length: 10 }, (_, i) => currentYear - i); // Last 10 years


export default function AnalysisPage() {
  const { user, loading: authLoading, currency } = useAuth();

  const [selectedYear, setSelectedYear] = React.useState<number>(currentYear);
  const [selectedMonth, setSelectedMonth] = React.useState<number>(ALL_MONTHS_VALUE); // -1 for "All Year"
  const [dateRange, setDateRange] = React.useState<DateRange | undefined>(() => {
    const end = endOfYear(new Date()); // Default to full current year
    const start = startOfYear(new Date());
    return { from: start, to: end };
  });
  const [selectedCategory, setSelectedCategory] = React.useState<string>(ALL_CATEGORIES_VALUE);
  const [transactionTypeFilter, setTransactionTypeFilter] = React.useState<TransactionType | typeof ALL_TRANSACTION_TYPES_VALUE>(ALL_TRANSACTION_TYPES_VALUE);


  React.useEffect(() => {
    let newFrom: Date;
    let newTo: Date;
    const targetYearDate = setYear(new Date(), selectedYear);

    if (selectedMonth === ALL_MONTHS_VALUE) { // "All Year"
      newFrom = startOfYear(targetYearDate);
      newTo = endOfYear(targetYearDate);
    } else {
      const targetMonthDate = setMonth(targetYearDate, selectedMonth);
      newFrom = startOfMonth(targetMonthDate);
      newTo = endOfMonth(targetMonthDate);
    }
    setDateRange({ from: newFrom, to: newTo });
  }, [selectedYear, selectedMonth]);


  const { data: allTransactions, isLoading: transactionsLoading, error: transactionsError } = useQuery<Transaction[], Error>({
    queryKey: ['transactions', user?.uid, 'allForAnalysisPage'],
    queryFn: () => {
      if (!user?.uid) return Promise.resolve([]);
      return getTransactions(user.uid);
    },
    enabled: !!user && !authLoading,
  });

  const { data: userCategories, isLoading: categoriesLoading, error: categoriesError } = useQuery<Category[], Error>({
    queryKey: ['userCategories', user?.uid, 'forAnalysis'],
    queryFn: () => {
      if (!user?.uid) return Promise.resolve([]);
      return getUserCategories(user.uid);
    },
    enabled: !!user && !authLoading,
  });


  const filteredTransactionsForAnalysis = React.useMemo(() => {
    if (!allTransactions) return [];
    let filtered = allTransactions;

    if (dateRange?.from && dateRange?.to) {
      const interval = { start: dateRange.from, end: dateRange.to };
      filtered = filtered.filter(t => {
        try {
          const transactionDate = parseISO(t.date);
          return isValid(transactionDate) && isWithinInterval(transactionDate, interval);
        } catch (e) { return false; }
      });
    } else if (dateRange?.from) {
        filtered = filtered.filter(t => {
            try {
                const transactionDate = parseISO(t.date);
                return isValid(transactionDate) && transactionDate >= dateRange.from!;
            } catch (e) { return false; }
        });
    }

    if (selectedCategory !== ALL_CATEGORIES_VALUE) {
      filtered = filtered.filter(t => t.categoryId === selectedCategory);
    }

    if (transactionTypeFilter !== ALL_TRANSACTION_TYPES_VALUE) {
      filtered = filtered.filter(t => t.type === transactionTypeFilter);
    }
    return filtered;
  }, [allTransactions, dateRange, selectedCategory, transactionTypeFilter]);


  const analysisData = React.useMemo(() => {
    if (!filteredTransactionsForAnalysis) return null;

    const spendingByCategory: { [key: string]: number } = {};
    filteredTransactionsForAnalysis
      .filter(t => t.type === 'expense')
      .forEach(t => {
        spendingByCategory[t.categoryId] = (spendingByCategory[t.categoryId] || 0) + t.amount;
      });
    const spendingByCategoryData = Object.entries(spendingByCategory)
      .map(([name, value], index) => ({ name, value, color: CHART_COLORS[index % CHART_COLORS.length] }))
      .sort((a,b) => b.value - a.value);


    const monthsInView = dateRange?.from && dateRange?.to
        ? eachMonthOfInterval({ start: dateRange.from, end: dateRange.to })
        : eachMonthOfInterval({ start: startOfYear(new Date()), end: endOfYear(new Date()) });

    const spendingTrendData = monthsInView.map(monthStart => {
      const monthEnd = endOfMonth(monthStart);
      const monthlySpending = filteredTransactionsForAnalysis
        .filter(t => t.type === 'expense' && isWithinInterval(parseISO(t.date), {start: monthStart, end: monthEnd}))
        .reduce((sum, t) => sum + t.amount, 0);
      return { month: format(monthStart, 'MMM yy'), spending: monthlySpending };
    });

    const incomeVsExpenseData = monthsInView.map(monthStart => {
      const monthEnd = endOfMonth(monthStart);
      const monthlyIncome = filteredTransactionsForAnalysis
        .filter(t => t.type === 'income' && isWithinInterval(parseISO(t.date), {start: monthStart, end: monthEnd}))
        .reduce((sum, t) => sum + t.amount, 0);
      const monthlyExpense = filteredTransactionsForAnalysis
        .filter(t => t.type === 'expense' && isWithinInterval(parseISO(t.date), {start: monthStart, end: monthEnd}))
        .reduce((sum, t) => sum + t.amount, 0);
      return { period: format(monthStart, 'MMM yy'), income: monthlyIncome, expense: monthlyExpense };
    });

    return { spendingByCategoryData, spendingTrendData, incomeVsExpenseData };
  }, [filteredTransactionsForAnalysis, dateRange]);


  if (authLoading || ((transactionsLoading || categoriesLoading) && user)) {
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

  if (transactionsError || categoriesError) {
    return (
      <div className="container mx-auto px-4 sm:px-6 lg:px-8 py-6 space-y-6">
        <PageHeader title="Financial Analysis" description="Visualize your spending habits and trends." />
        <div className="text-center py-10">
          <AlertTriangle className="mx-auto h-12 w-12 text-destructive mb-4" />
          <p className="text-destructive">Could not load data for analysis: {transactionsError?.message || categoriesError?.message}</p>
        </div>
      </div>
    );
  }

  if (!analysisData || allTransactions?.length === 0) {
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

      <Card className="shadow-md">
        <CardHeader>
            <CardTitle>Filters</CardTitle>
        </CardHeader>
        <CardContent className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 items-end">
            <div className="grid grid-cols-2 gap-2">
                <div>
                    <Label htmlFor="year-filter">Year</Label>
                    <Select value={selectedYear.toString()} onValueChange={(val) => setSelectedYear(parseInt(val))}>
                        <SelectTrigger id="year-filter"><SelectValue /></SelectTrigger>
                        <SelectContent>
                            {recentYears.map(year => <SelectItem key={year} value={year.toString()}>{year}</SelectItem>)}
                        </SelectContent>
                    </Select>
                </div>
                <div>
                    <Label htmlFor="month-filter">Month</Label>
                    <Select value={selectedMonth.toString()} onValueChange={(val) => setSelectedMonth(parseInt(val))}>
                        <SelectTrigger id="month-filter"><SelectValue /></SelectTrigger>
                        <SelectContent>
                            <SelectItem value={ALL_MONTHS_VALUE.toString()}>All Year</SelectItem>
                            {Array.from({length: 12}).map((_, i) => (
                                <SelectItem key={i} value={i.toString()}>{format(new Date(2000, i, 1), 'MMMM')}</SelectItem>
                            ))}
                        </SelectContent>
                    </Select>
                </div>
            </div>
             <div>
                <Label htmlFor="date-range-picker">Custom Date Range</Label>
                <DatePickerWithRange date={dateRange} onDateChange={setDateRange} />
            </div>
            <div>
                <Label htmlFor="category-filter">Category</Label>
                <Select value={selectedCategory} onValueChange={setSelectedCategory} disabled={categoriesLoading}>
                    <SelectTrigger id="category-filter">
                        <SelectValue placeholder="Select category" />
                    </SelectTrigger>
                    <SelectContent>
                        <SelectItem value={ALL_CATEGORIES_VALUE}>All Categories</SelectItem>
                        {userCategories?.map(cat => (
                            <SelectItem key={cat.id} value={cat.name}>{cat.name} ({cat.type})</SelectItem>
                        ))}
                    </SelectContent>
                </Select>
            </div>
            <div>
                <Label>Transaction Type</Label>
                 <RadioGroup
                    value={transactionTypeFilter}
                    onValueChange={(value) => setTransactionTypeFilter(value as TransactionType | typeof ALL_TRANSACTION_TYPES_VALUE)}
                    className="flex space-x-2 pt-2"
                >
                    <div className="flex items-center space-x-1">
                        <RadioGroupItem value={ALL_TRANSACTION_TYPES_VALUE} id="typeAll" />
                        <Label htmlFor="typeAll" className="font-normal cursor-pointer">All</Label>
                    </div>
                    <div className="flex items-center space-x-1">
                        <RadioGroupItem value="income" id="typeIncome" />
                        <Label htmlFor="typeIncome" className="font-normal cursor-pointer">Income</Label>
                    </div>
                    <div className="flex items-center space-x-1">
                        <RadioGroupItem value="expense" id="typeExpense" />
                        <Label htmlFor="typeExpense" className="font-normal cursor-pointer">Expense</Label>
                    </div>
                </RadioGroup>
            </div>
        </CardContent>
      </Card>


      <Tabs defaultValue="spendingBreakdown" className="w-full">
        <TabsList className="grid w-full grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2 sm:gap-4 mb-6">
          <TabsTrigger className="text-xs sm:text-sm" value="spendingBreakdown">Spending Breakdown</TabsTrigger>
          <TabsTrigger className="text-xs sm:text-sm" value="spendingTrends">Spending Trends</TabsTrigger>
          <TabsTrigger className="text-xs sm:text-sm" value="incomeVsExpense">Income vs. Expense</TabsTrigger>
        </TabsList>

        <TabsContent value="spendingBreakdown" >
          <Card className="shadow-lg">
            <CardHeader>
              <CardTitle>Spending by Category</CardTitle>
              <CardDescription>
                Distribution of your expenses across categories for the selected period.
                Only shows if "All" or "Expense" type is selected.
              </CardDescription>
            </CardHeader>
            <CardContent className="h-[300px] sm:h-[350px] w-full ">
            {(transactionTypeFilter === 'expense' || transactionTypeFilter === ALL_TRANSACTION_TYPES_VALUE) && analysisData.spendingByCategoryData.length > 0 ? (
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
                 <p className="text-muted-foreground text-center pt-10">
                    {transactionTypeFilter === 'income' ? 'Spending breakdown is not applicable for income only.' : 'No spending data for selected filters.'}
                </p>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="spendingTrends" >
          <Card className="shadow-lg">
            <CardHeader>
              <CardTitle>Monthly Spending Trend</CardTitle>
              <CardDescription>
                How your spending has changed over the selected period.
                Only shows if "All" or "Expense" type is selected.
                </CardDescription>
            </CardHeader>
            <CardContent className="h-[300px] sm:h-[350px] w-full">
            {(transactionTypeFilter === 'expense' || transactionTypeFilter === ALL_TRANSACTION_TYPES_VALUE) && analysisData.spendingTrendData.length > 0 ? (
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
                 <p className="text-muted-foreground text-center pt-10">
                    {transactionTypeFilter === 'income' ? 'Spending trend is not applicable for income only.' : 'Not enough data for spending trends with selected filters.'}
                </p>
            )}
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="incomeVsExpense">
          <Card className="shadow-lg">
            <CardHeader>
              <CardTitle>Income vs. Expense</CardTitle>
              <CardDescription>Comparison of your total income and expenses over the selected period.</CardDescription>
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
                <p className="text-muted-foreground text-center pt-10">Not enough data for income vs. expense comparison with selected filters.</p>
            )}
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}
