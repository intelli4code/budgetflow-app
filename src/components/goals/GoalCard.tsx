
'use client';

import * as React from 'react';
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { Button } from "@/components/ui/button";
import { Edit3, Trash2, Loader2, Info } from "lucide-react";
import type { Icon as LucideIconType } from 'lucide-react';
import * as Icons from 'lucide-react';
import type { Goal } from "@/types";
import { formatCurrency } from '@/lib/utils';
import { format, parseISO } from 'date-fns';
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from "@/components/ui/alert-dialog";

interface GoalCardProps {
  goal: Goal;
  onEdit: (goal: Goal) => void;
  onDelete: (id: string) => void;
  isDeleting: boolean;
  currency: string;
}

export default function GoalCard({ goal, onEdit, onDelete, isDeleting, currency }: GoalCardProps) {
  const progress = goal.targetAmount > 0 ? (goal.currentAmount / goal.targetAmount) * 100 : 0;
  const isAchieved = goal.currentAmount >= goal.targetAmount;

  let progressBarColor = 'bg-primary';
  if (isAchieved) {
    progressBarColor = 'bg-green-500'; // Use a distinct color for achieved goals
  }

  const IconComponent = goal.icon ? (Icons[goal.icon as keyof typeof Icons] as LucideIconType) : Info;

  return (
    <Card className="shadow-lg w-full flex flex-col">
      <CardHeader>
        <div className="flex justify-between items-start">
          <div className="flex items-center gap-2">
            <IconComponent className="h-6 w-6 text-primary" />
            <CardTitle className="text-lg sm:text-xl">{goal.name}</CardTitle>
          </div>
          {isAchieved && <span className="text-xs bg-green-100 text-green-700 font-semibold px-2 py-1 rounded-full">Achieved!</span>}
        </div>
        {goal.targetDate && (
          <CardDescription>
            Target Date: {format(parseISO(goal.targetDate), "MMM d, yyyy")}
          </CardDescription>
        )}
      </CardHeader>
      <CardContent className="flex-grow">
        <div className="mb-2">
          <span className="text-xl sm:text-2xl font-bold">{formatCurrency(goal.currentAmount, currency)}</span>
          <span className="text-sm text-muted-foreground"> / {formatCurrency(goal.targetAmount, currency)}</span>
        </div>
        <Progress value={Math.min(progress, 100)} className={`h-3 [&>div]:${progressBarColor}`} />
        <p className="text-xs text-muted-foreground mt-1">{progress.toFixed(0)}% achieved</p>
        {goal.notes && <p className="text-sm text-muted-foreground mt-3 pt-2 border-t">{goal.notes}</p>}
      </CardContent>
      <CardFooter className="flex flex-col sm:flex-row justify-end gap-2 border-t pt-4 mt-auto">
        <Button variant="outline" size="sm" onClick={() => onEdit(goal)} disabled={isDeleting} className="w-full sm:w-auto">
            <Edit3 className="mr-1 h-4 w-4" /> Edit
        </Button>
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
                This action cannot be undone. This will permanently delete the goal "{goal.name}".
              </AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel>Cancel</AlertDialogCancel>
              <AlertDialogAction
                onClick={() => onDelete(goal.id)}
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
}
