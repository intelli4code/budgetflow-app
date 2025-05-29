'use client';

import PageHeader from "@/components/shared/PageHeader";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { ResponsiveContainer, PieChart, Pie, Cell, Tooltip, Legend, BarChart, Bar, XAxis, YAxis, CartesianGrid, LineChart, Line } from 'recharts';
import * as _React from 'react'; // Ensure React is imported

// Mock Data for Charts
const spendingByCategoryData = [
  { name: 'Food', value: 450, color: 'hsl(var(--chart-1))' },
  { name: 'Transport', value: 120, color: 'hsl(var(--chart-2))' },
  { name: 'Shopping', value: 300, color: 'hsl(var(--chart-3))' },
  { name: 'Utilities', value: 180, color: 'hsl(var(--chart-4))' },
  { name: 'Entertainment', value: 220, color: 'hsl(var(--chart-5))' },
];

const spendingTrendData = [
  { month: 'Jan', spending: 1200 }, { month: 'Feb', spending: 1100 },
  { month: 'Mar', spending: 1350 }, { month: 'Apr', spending: 1250 },
  { month: 'May', spending: 1400 }, { month: 'Jun', spending: 1300 },
];

const incomeVsExpenseData = [
  { period: 'Q1', income: 6000, expense: 4500 },
  { period: 'Q2', income: 6200, expense: 4800 },
  // Add more data for other periods if needed
];


export default function AnalysisPage() {
  return (
    <div className="container mx-auto space-y-6">
      <PageHeader title="Financial Analysis" description="Visualize your spending habits and trends." />

      <Tabs defaultValue="spendingBreakdown" className="w-full">
        <TabsList className="grid w-full grid-cols-1 sm:grid-cols-3 mb-6">
          <TabsTrigger value="spendingBreakdown">Spending Breakdown</TabsTrigger>
          <TabsTrigger value="spendingTrends">Spending Trends</TabsTrigger>
          <TabsTrigger value="incomeVsExpense">Income vs. Expense</TabsTrigger>
        </TabsList>

        <TabsContent value="spendingBreakdown">
          <Card className="shadow-lg">
            <CardHeader>
              <CardTitle>Spending by Category</CardTitle>
              <CardDescription>Distribution of your expenses across categories this month.</CardDescription>
            </CardHeader>
            <CardContent className="h-[350px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={spendingByCategoryData}
                    cx="50%"
                    cy="50%"
                    labelLine={false}
                    outerRadius={100}
                    fill="#8884d8"
                    dataKey="value"
                    nameKey="name"
                    label={({ name, percent }) => `${name} ${(percent * 100).toFixed(0)}%`}
                  >
                    {spendingByCategoryData.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={entry.color || '#000000'} />
                    ))}
                  </Pie>
                  <Tooltip formatter={(value: number, name: string) => [`$${value.toFixed(2)}`, name]}/>
                  <Legend />
                </PieChart>
              </ResponsiveContainer>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="spendingTrends">
          <Card className="shadow-lg">
            <CardHeader>
              <CardTitle>Monthly Spending Trend</CardTitle>
              <CardDescription>How your spending has changed over the past few months.</CardDescription>
            </CardHeader>
            <CardContent className="h-[350px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={spendingTrendData}>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis dataKey="month" />
                  <YAxis tickFormatter={(value) => `$${value}`} />
                  <Tooltip formatter={(value: number) => [`$${value.toFixed(2)}`, "Spending"]}/>
                  <Legend />
                  <Line type="monotone" dataKey="spending" stroke="hsl(var(--primary))" strokeWidth={2} activeDot={{ r: 6 }} />
                </LineChart>
              </ResponsiveContainer>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="incomeVsExpense">
          <Card className="shadow-lg">
            <CardHeader>
              <CardTitle>Income vs. Expense</CardTitle>
              <CardDescription>Comparison of your total income and expenses over periods.</CardDescription>
            </CardHeader>
            <CardContent className="h-[350px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={incomeVsExpenseData}>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis dataKey="period" />
                  <YAxis tickFormatter={(value) => `$${value / 1000}k`} />
                  <Tooltip formatter={(value: number, name: string) => [`$${value.toFixed(2)}`, name.charAt(0).toUpperCase() + name.slice(1)]}/>
                  <Legend />
                  <Bar dataKey="income" fill="hsl(var(--accent))" radius={[4, 4, 0, 0]} />
                  <Bar dataKey="expense" fill="hsl(var(--destructive))" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}
