'use client';

import * as React from 'react';
import PageHeader from "@/components/shared/PageHeader";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { PlusCircle, Edit3, Trash2, Target, AlertTriangle, CheckCircle2 } from "lucide-react";
import type { Budget } from "@/types";
import CreateBudgetDialog from "@/components/budgets/CreateBudgetDialog";

const mockBudgets: Budget[] = [
  { id: '1', userId: 'user1', name: 'Overall Monthly Spending', amountBudgeted: 2000, currentSpent: 1150, startDate: '2024-07-01T00:00:00Z', type: 'monthly', createdAt: '2024-07-01T00:00:00Z', updatedAt: '2024-07-01T00:00:00Z' },
  { id: '2', userId: 'user1', name: 'Groceries', categoryId: 'Food', amountBudgeted: 400, currentSpent: 280, startDate: '2024-07-01T00:00:00Z', type: 'monthly', createdAt: '2024-07-01T00:00:00Z', updatedAt: '2024-07-01T00:00:00Z' },
  { id: '3', userId: 'user1', name: 'Entertainment', categoryId: 'Entertainment', amountBudgeted: 150, currentSpent: 160, startDate: '2024-07-01T00:00:00Z', type: 'monthly', createdAt: '2024-07-01T00:00:00Z', updatedAt: '2024-07-01T00:00:00Z' },
  { id: '4', userId: 'user1', name: 'New Laptop Fund', amountBudgeted: 800, currentSpent: 350, startDate: '2024-01-01T00:00:00Z', type: 'savings_goal', createdAt: '2024-01-01T00:00:00Z', updatedAt: '2024-07-01T00:00:00Z' },
];

const BudgetCard = ({ budget }: { budget: Budget }) => {
  const [progress, setProgress] = React.useState(0);
  
  React.useEffect(() => {
    // Ensure client-side calculation for progress
    setProgress(budget.amountBudgeted > 0 ? (budget.currentSpent / budget.amountBudgeted) * 100 : 0);
  }, [budget.currentSpent, budget.amountBudgeted]);


  const isOverBudget = budget.currentSpent > budget.amountBudgeted;
  const isApproachingLimit = progress >= 80 && progress <= 100;

  let progressBarColor = 'bg-primary'; // Default green (on track)
  let statusIcon = <CheckCircle2 className="h-5 w-5 text-green-500" />;
  if (isOverBudget) {
    progressBarColor = 'bg-destructive'; // Red (over budget)
    statusIcon = <AlertTriangle className="h-5 w-5 text-destructive" />;
  } else if (isApproachingLimit) {
    progressBarColor = 'bg-yellow-500'; // Yellow (approaching limit)
    statusIcon = <AlertTriangle className="h-5 w-5 text-yellow-500" />;
  }


  return (
    <Card className="shadow-lg w-full">
      <CardHeader>
        <div className="flex justify-between items-start">
          <div>
            <CardTitle className="flex items-center">
              <Target className="mr-2 h-5 w-5 text-primary" />
              {budget.name}
            </CardTitle>
            <CardDescription>
              {budget.type === 'monthly' ? `Monthly Budget` : `Savings Goal`}
              {budget.categoryId && ` - ${budget.categoryId}`}
            </CardDescription>
          </div>
          {statusIcon}
        </div>
      </CardHeader>
      <CardContent>
        <div className="mb-2">
          <span className="text-2xl font-bold">${budget.currentSpent.toFixed(2)}</span>
          <span className="text-sm text-muted-foreground"> / ${budget.amountBudgeted.toFixed(2)}</span>
        </div>
        <Progress value={Math.min(progress, 100)} className={`h-3 [&>div]:${progressBarColor}`} />
        <p className="text-xs text-muted-foreground mt-1">{progress.toFixed(0)}% used</p>
      </CardContent>
      <CardFooter className="flex justify-end gap-2">
        <Button variant="outline" size="sm"><Edit3 className="mr-1 h-4 w-4" /> Edit</Button>
        <Button variant="destructive" size="sm" className="bg-destructive hover:bg-destructive/90"><Trash2 className="mr-1 h-4 w-4" /> Delete</Button>
      </CardFooter>
    </Card>
  );
};


export default function BudgetsPage() {
  const [budgets, setBudgets] = React.useState<Budget[]>(mockBudgets);
  const [isCreateModalOpen, setIsCreateModalOpen] = React.useState(false);

  const handleAddBudget = (newBudget: Omit<Budget, 'id' | 'createdAt' | 'updatedAt' | 'userId' >) => {
    const createdBudget: Budget = {
      ...newBudget,
      id: String(Date.now()), // Mock ID
      userId: 'user1', // Mock userId
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
    setBudgets(prev => [...prev, createdBudget]);
  };


  return (
    <div className="container mx-auto space-y-6">
      <PageHeader title="Budgets & Goals" description="Set and track your financial targets.">
        <Button onClick={() => setIsCreateModalOpen(true)}>
          <PlusCircle className="mr-2 h-4 w-4" /> Create New Budget
        </Button>
      </PageHeader>

      {budgets.length === 0 ? (
        <div className="text-center py-10">
          <Target className="mx-auto h-12 w-12 text-muted-foreground mb-4" />
          <h3 className="text-xl font-semibold mb-2">No budgets yet!</h3>
          <p className="text-muted-foreground mb-4">Create budgets to start tracking your spending goals.</p>
          <Button onClick={() => setIsCreateModalOpen(true)}>
            <PlusCircle className="mr-2 h-4 w-4" /> Create Your First Budget
          </Button>
        </div>
      ) : (
        <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
          {budgets.map((budget) => (
            <BudgetCard key={budget.id} budget={budget} />
          ))}
        </div>
      )}
      <CreateBudgetDialog 
        isOpen={isCreateModalOpen} 
        onClose={() => setIsCreateModalOpen(false)}
        onAddBudget={handleAddBudget}
      />
    </div>
  );
}
