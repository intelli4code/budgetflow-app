
'use client';

import * as React from 'react';
import PageHeader from "@/components/shared/PageHeader";
import { Button } from "@/components/ui/button";
import { PlusCircle, Loader2, AlertTriangle, Flag } from "lucide-react";
import type { Goal } from "@/types";
import CreateGoalDialog from "@/components/goals/CreateGoalDialog";
import GoalCard from "@/components/goals/GoalCard";
import { useAuth } from '@/contexts/AuthContext';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { getGoals, deleteGoal } from '@/lib/firebase/firestore';
import { useToast } from '@/hooks/use-toast';
import Link from 'next/link';
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from "@/components/ui/alert-dialog";

export default function GoalsPage() {
  const { user, loading: authLoading, currency } = useAuth();
  const queryClient = useQueryClient();
  const { toast } = useToast();

  const [isCreateModalOpen, setIsCreateModalOpen] = React.useState(false);
  const [editingGoal, setEditingGoal] = React.useState<Goal | undefined>(undefined);
  const [deletingGoalId, setDeletingGoalId] = React.useState<string | null>(null);

  const { data: goals, isLoading: goalsLoading, error } = useQuery<Goal[], Error>({
    queryKey: ['goals', user?.uid],
    queryFn: () => {
      if (!user?.uid) return Promise.resolve([]);
      return getGoals(user.uid);
    },
    enabled: !!user && !authLoading,
  });

  const deleteMutation = useMutation({
    mutationFn: (goalId: string) => {
      if (!user) throw new Error("User not authenticated");
      setDeletingGoalId(goalId);
      return deleteGoal(user.uid, goalId);
    },
    onSuccess: () => {
      toast({ title: "Goal Deleted", description: "Financial goal successfully removed." });
      queryClient.invalidateQueries({ queryKey: ['goals', user?.uid] });
    },
    onError: (error: Error) => {
      toast({ title: "Error Deleting Goal", description: error.message || "Could not delete goal.", variant: "destructive" });
    },
    onSettled: () => {
      setDeletingGoalId(null);
    }
  });

  const handleOpenCreateModal = (goalToEdit?: Goal) => {
    setEditingGoal(goalToEdit);
    setIsCreateModalOpen(true);
  };

  const handleCloseCreateModal = () => {
    setEditingGoal(undefined);
    setIsCreateModalOpen(false);
  };

  if (authLoading || (goalsLoading && user)) {
    return (
      <div className="container mx-auto px-4 sm:px-6 lg:px-8 py-10 text-center">
        <Loader2 className="mx-auto h-12 w-12 animate-spin text-primary" />
        <p className="text-muted-foreground">Loading financial goals...</p>
      </div>
    );
  }

   if (!user) {
     return (
      <div className="container mx-auto px-4 sm:px-6 lg:px-8 py-10 text-center">
        <PageHeader title="Financial Goals" description="Set and track your financial targets." />
        <p className="text-muted-foreground">Please log in to manage your goals.</p>
         <Button asChild className="mt-4">
            <Link href="/login">Go to Login</Link>
        </Button>
      </div>
    );
  }

  if (error) {
    return (
      <div className="container mx-auto px-4 sm:px-6 lg:px-8 space-y-6">
         <PageHeader title="Financial Goals" description="Set and track your financial targets." />
        <div className="text-center py-10 text-red-500">Error loading goals: {error.message}</div>
      </div>
    );
  }

  return (
    <div className="container mx-auto px-4 sm:px-6 lg:px-8 py-6 space-y-6">
      <PageHeader title="Financial Goals" description="Define your aspirations and track your progress.">
        <Button onClick={() => handleOpenCreateModal()}>
          <PlusCircle className="mr-2 h-4 w-4" /> Create New Goal
        </Button>
      </PageHeader>

      {(goals || []).length === 0 && !goalsLoading ? (
        <div className="text-center py-10">
          <Flag className="mx-auto h-12 w-12 text-muted-foreground mb-4" />
          <h3 className="text-xl font-semibold mb-2">No goals yet!</h3>
          <p className="text-muted-foreground mb-4">Create financial goals to start tracking your progress towards them.</p>
          <Button onClick={() => handleOpenCreateModal()}>
            <PlusCircle className="mr-2 h-4 w-4" /> Create Your First Goal
          </Button>
        </div>
      ) : (
        <div className="grid gap-4 sm:gap-6 grid-cols-1 md:grid-cols-2 lg:grid-cols-3">
          {(goals || []).map((goal) => (
            <GoalCard 
              key={goal.id} 
              goal={goal}
              onEdit={handleOpenCreateModal}
              onDelete={deleteMutation.mutate}
              isDeleting={deleteMutation.isPending && deletingGoalId === goal.id}
              currency={currency}
            />
          ))}
        </div>
      )}
      <CreateGoalDialog 
        isOpen={isCreateModalOpen} 
        onClose={handleCloseCreateModal}
        initialData={editingGoal}
      />
    </div>
  );
}
