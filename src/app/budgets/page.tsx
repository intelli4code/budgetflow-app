
'use client';

import * as React from 'react';
import PageHeader from "@/components/shared/PageHeader";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { PlusCircle, Edit3, Trash2, Target, AlertTriangle, CheckCircle2, Loader2 } from "lucide-react";
import type { Budget } from "@/types";
import CreateBudgetDialog from "@/components/budgets/CreateBudgetDialog";
import { useAuth } from '@/contexts/AuthContext';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { getBudgets, deleteBudget } from '@/lib/firebase/firestore';
import { useToast } from '@/hooks/use-toast';
import Link from 'next/link';
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from "@/components/ui/alert-dialog";
import { formatCurrency } from '@/lib/utils'; // Import formatCurrency

const BudgetCard = ({ budget, onEdit, onDelete, isDeleting, currency }: { budget: Budget, onEdit: (budget: Budget) => void, onDelete: (id: string) => void, isDeleting: boolean, currency: string }) => {
  const [progress, setProgress] = React.useState(0);
  
  React.useEffect(() => {
    setProgress(budget.amountBudgeted > 0 ? (budget.currentSpent / budget.amountBudgeted) * 100 : 0);
  }, [budget.currentSpent, budget.amountBudgeted]);

  const isOverBudget = budget.currentSpent > budget.amountBudgeted;
  const isApproachingLimit = progress >= 80 && progress <= 100;

  let progressBarColor = 'bg-primary';
  let statusIcon = <CheckCircle2 className="h-5 w-5 text-green-500" />;
  if (isOverBudget) {
    progressBarColor = 'bg-destructive';
    statusIcon = <AlertTriangle className="h-5 w-5 text-destructive" />;
  } else if (isApproachingLimit) {
    progressBarColor = 'bg-yellow-500'; // Ensure this class exists or Tailwind purges it. If not, use a direct style or ensure it's in globals.
    statusIcon = <AlertTriangle className="h-5 w-5 text-yellow-500" />;
  }

  return (
    <Card className="shadow-lg w-full">
      <CardHeader>
        <div className="flex justify-between items-start">
          <div>
            <CardTitle className="flex items-center text-lg sm:text-xl">
              <Target className="mr-2 h-5 w-5 text-primary" />
              {budget.name}
            </CardTitle>
            <CardDescription>
              {budget.type === 'monthly' ? `Monthly Budget` : budget.type === 'savings_goal' ? `Savings Goal` : 'One-Time Budget'}
              {budget.categoryId && ` - ${budget.categoryId}`}
            </CardDescription>
          </div>
          {statusIcon}
        </div>
      </CardHeader>
      <CardContent>
        <div className="mb-2">
          <span className="text-xl sm:text-2xl font-bold">{formatCurrency(budget.currentSpent, currency)}</span>
          <span className="text-sm text-muted-foreground"> / {formatCurrency(budget.amountBudgeted, currency)}</span>
        </div>
        <Progress value={Math.min(progress, 100)} className={`h-3 [&>div]:${progressBarColor}`} />
        <p className="text-xs text-muted-foreground mt-1">{progress.toFixed(0)}% used</p>
      </CardContent>
      <CardFooter className="flex flex-col sm:flex-row justify-end gap-2">
        <Button variant="outline" size="sm" onClick={() => onEdit(budget)} disabled={isDeleting} className="w-full sm:w-auto"><Edit3 className="mr-1 h-4 w-4" /> Edit</Button>
        <AlertDialog>
          <AlertDialogTrigger asChild>
            <Button variant="destructive" size="sm" className="bg-destructive hover:bg-destructive/90 w-full sm:w-auto" disabled={isDeleting}>
              {isDeleting ? <Loader2 className="mr-1 h-4 w-4 animate-spin" /> : <Trash2 className="mr-1 h-4 w-4" />}
              Delete
            </Button>
          </AlertDialogTrigger>
          <AlertDialogContent>
            <AlertDialogHeader>
              <AlertDialogTitle>Are you sure?</AlertDialogTitle>
              <AlertDialogDescription>
                This action cannot be undone. This will permanently delete the budget "{budget.name}".
              </AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel>Cancel</AlertDialogCancel>
              <AlertDialogAction
                onClick={() => onDelete(budget.id)}
                className="bg-destructive hover:bg-destructive/90"
              >
                Delete
              </AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
      </CardFooter>
    </Card>
  );
};

export default function BudgetsPage() {
  const { user, loading: authLoading, currency } = useAuth(); // Get currency
  const queryClient = useQueryClient();
  const { toast } = useToast();

  const [isCreateModalOpen, setIsCreateModalOpen] = React.useState(false);
  const [editingBudget, setEditingBudget] = React.useState<Budget | undefined>(undefined);
  const [deletingBudgetId, setDeletingBudgetId] = React.useState<string | null>(null);


  const { data: budgets, isLoading: budgetsLoading, error } = useQuery<Budget[], Error>({
    queryKey: ['budgets', user?.uid],
    queryFn: () => {
      if (!user?.uid) return Promise.resolve([]);
      return getBudgets(user.uid);
    },
    enabled: !!user && !authLoading,
  });

  const deleteMutation = useMutation({
    mutationFn: (budgetId: string) => {
      if (!user) throw new Error("User not authenticated");
      setDeletingBudgetId(budgetId);
      return deleteBudget(user.uid, budgetId);
    },
    onSuccess: () => {
      toast({ title: "Budget Deleted", description: "Budget successfully removed." });
      queryClient.invalidateQueries({ queryKey: ['budgets', user?.uid] });
      queryClient.invalidateQueries({ queryKey: ['dashboardData', user?.uid] });
    },
    onError: (error: Error) => {
      toast({ title: "Error Deleting Budget", description: error.message || "Could not delete budget.", variant: "destructive" });
    },
    onSettled: () => {
      setDeletingBudgetId(null);
    }
  });

  const handleOpenCreateModal = (budgetToEdit?: Budget) => {
    setEditingBudget(budgetToEdit);
    setIsCreateModalOpen(true);
  };

  const handleCloseCreateModal = () => {
    setEditingBudget(undefined);
    setIsCreateModalOpen(false);
  };

  if (authLoading || (budgetsLoading && user)) {
    return (
      <div className="container mx-auto px-4 sm:px-6 lg:px-8 py-10 text-center">
        <Loader2 className="mx-auto h-12 w-12 animate-spin text-primary" />
        <p className="text-muted-foreground">Loading budgets...</p>
      </div>
    );
  }

   if (!user) {
     return (
      <div className="container mx-auto px-4 sm:px-6 lg:px-8 py-10 text-center">
        <PageHeader title="Budgets & Goals" description="Set and track your financial targets." />
        <p className="text-muted-foreground">Please log in to manage your budgets.</p>
         <Button asChild className="mt-4">
            <Link href="/login">Go to Login</Link>
        </Button>
      </div>
    );
  }

  if (error) {
    return (
      <div className="container mx-auto px-4 sm:px-6 lg:px-8 space-y-6">
         <PageHeader title="Budgets & Goals" description="Set and track your financial targets." />
        <div className="text-center py-10 text-red-500">Error loading budgets: {error.message}</div>
      </div>
    );
  }

  return (
    <div className="container mx-auto px-4 sm:px-6 lg:px-8 py-6 space-y-6">
      <PageHeader title="Budgets & Goals" description="Set and track your financial targets.">
        <Button onClick={() => handleOpenCreateModal()}>
          <PlusCircle className="mr-2 h-4 w-4" /> Create New Budget
        </Button>
      </PageHeader>

      {(budgets || []).length === 0 && !budgetsLoading ? (
        <div className="text-center py-10">
          <Target className="mx-auto h-12 w-12 text-muted-foreground mb-4" />
          <h3 className="text-xl font-semibold mb-2">No budgets yet!</h3>
          <p className="text-muted-foreground mb-4">Create budgets to start tracking your spending goals.</p>
          <Button onClick={() => handleOpenCreateModal()}>
            <PlusCircle className="mr-2 h-4 w-4" /> Create Your First Budget
          </Button>
        </div>
      ) : (
        <div className="grid gap-4 sm:gap-6 grid-cols-1 md:grid-cols-2 lg:grid-cols-3">
          {(budgets || []).map((budget) => (
            <BudgetCard 
              key={budget.id} 
              budget={budget}
              onEdit={handleOpenCreateModal}
              onDelete={deleteMutation.mutate}
              isDeleting={deleteMutation.isPending && deletingBudgetId === budget.id}
              currency={currency} // Pass currency to BudgetCard
            />
          ))}
        </div>
      )}
      <CreateBudgetDialog 
        isOpen={isCreateModalOpen} 
        onClose={handleCloseCreateModal}
        initialData={editingBudget}
      />
    </div>
  );
}
