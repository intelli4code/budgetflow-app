'use client'; // Required for charts and interactive elements

import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { DollarSign, TrendingUp, ListFilter, PlusCircle } from "lucide-react";
import Link from "next/link";
import PageHeader from "@/components/shared/PageHeader";

import { Bar, BarChart, CartesianGrid, XAxis, YAxis, Tooltip, ResponsiveContainer, PieChart, Pie, Cell, Legend } from 'recharts';
import type { Transaction } from "@/types";
import { useEffect, useState } from "react";


// Mock Data
const mockRecentTransactions: Transaction[] = [
  { id: '1', userId: 'user1', amount: 50.00, date: new Date(Date.now() - 86400000).toISOString(), categoryId: 'food', description: 'Groceries', type: 'expense', createdAt: new Date().toISOString(), updatedAt: new Date().toISOString() },
  { id: '2', userId: 'user1', amount: 12.50, date: new Date(Date.now() - 172800000).toISOString(), categoryId: 'transport', description: 'Coffee', type: 'expense', createdAt: new Date().toISOString(), updatedAt: new Date().toISOString() },
  { id: '3', userId: 'user1', amount: 2000.00, date: new Date(Date.now() - 259200000).toISOString(), categoryId: 'salary', description: 'Monthly Salary', type: 'income', createdAt: new Date().toISOString(), updatedAt: new Date().toISOString() },
  { id: '4', userId: 'user1', amount: 75.00, date: new Date(Date.now() - 345600000).toISOString(), categoryId: 'entertainment', description: 'Movie Tickets', type: 'expense', createdAt: new Date().toISOString(), updatedAt: new Date().toISOString() },
  { id: '5', userId: 'user1', amount: 30.00, date: new Date(Date.now() - 432000000).toISOString(), categoryId: 'food', description: 'Lunch with friends', type: 'expense', createdAt: new Date().toISOString(), updatedAt: new Date().toISOString() },
];

const mockSpendingData = [
  { name: 'Food', value: 400, color: 'hsl(var(--chart-1))' },
  { name: 'Transport', value: 150, color: 'hsl(var(--chart-2))' },
  { name: 'Shopping', value: 300, color: 'hsl(var(--chart-3))' },
  { name: 'Utilities', value: 200, color: 'hsl(var(--chart-4))' },
  { name: 'Other', value: 100, color: 'hsl(var(--chart-5))' },
];

const totalBudget = 2000;
const spentAmount = 1150; // Sum of mockSpendingData values

export default function DashboardPage() {
  const [budgetProgress, setBudgetProgress] = useState(0);

  useEffect(() => {
    // Calculate progress after mount to avoid hydration mismatch
    setBudgetProgress((spentAmount / totalBudget) * 100);
  }, []);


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
            <div className="text-2xl font-bold">${spentAmount.toFixed(2)}</div>
            <p className="text-xs text-muted-foreground">out of ${totalBudget.toFixed(2)} budgeted</p>
          </CardContent>
        </Card>

        <Card className="shadow-lg">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Budget Progress</CardTitle>
            <TrendingUp className="h-5 w-5 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <Progress value={budgetProgress} className="h-3 my-2" />
            <p className="text-xs text-muted-foreground">{budgetProgress.toFixed(0)}% of budget used</p>
          </CardContent>
        </Card>

        <Card className="shadow-lg md:col-span-2 lg:col-span-1">
           <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Net Balance</CardTitle>
            {/* Icon can be added here */}
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">$5,789.00</div>
            <p className="text-xs text-muted-foreground">Across all accounts</p>
          </CardContent>
        </Card>
      </div>

      <div className="grid gap-6 md:grid-cols-2">
        <Card className="shadow-lg">
          <CardHeader>
            <CardTitle>Recent Transactions</CardTitle>
            <CardDescription>Your last 5 transactions.</CardDescription>
          </CardHeader>
          <CardContent>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Description</TableHead>
                  <TableHead>Category</TableHead>
                  <TableHead className="text-right">Amount</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {mockRecentTransactions.map((transaction) => (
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
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={mockSpendingData}
                  cx="50%"
                  cy="50%"
                  labelLine={false}
                  outerRadius={80}
                  fill="#8884d8"
                  dataKey="value"
                  nameKey="name"
                  label={({ name, percent }) => `${name} ${(percent * 100).toFixed(0)}%`}
                >
                  {mockSpendingData.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={entry.color} />
                  ))}
                </Pie>
                <Tooltip formatter={(value: number, name: string) => [`$${value.toFixed(2)}`, name]}/>
                <Legend />
              </PieChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>
      </div>
      
      {/* Quick Add FAB equivalent for web */}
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
