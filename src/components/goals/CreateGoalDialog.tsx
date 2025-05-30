
'use client';

import * as React from 'react';
import { useForm, Controller } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import * as z from 'zod';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Calendar } from '@/components/ui/calendar';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { CalendarIcon, Loader2, Info } from 'lucide-react';
import type { Icon as LucideIconType } from 'lucide-react';
import { format, parseISO } from 'date-fns';
import { cn } from '@/lib/utils';
import type { Goal, FirestoreGoalData } from '@/types';
import { GOAL_ICONS } from '@/lib/constants';
import { useAuth } from '@/contexts/AuthContext';
import { addGoal, updateGoal } from '@/lib/firebase/firestore';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useToast } from '@/hooks/use-toast';
import { Textarea } from '@/components/ui/textarea';
import * as Icons from 'lucide-react'; // Import all icons

const goalFormSchema = z.object({
  name: z.string().min(1, 'Goal name is required').max(100, 'Name too long'),
  targetAmount: z.coerce.number().positive('Target amount must be positive'),
  currentAmount: z.coerce.number().min(0, 'Current amount cannot be negative').optional().default(0),
  targetDate: z.date().optional().nullable(),
  notes: z.string().max(200, 'Notes too long').optional(),
  icon: z.string().optional(),
}).refine(data => !data.currentAmount || data.currentAmount <= data.targetAmount, {
    message: "Current amount cannot exceed target amount",
    path: ["currentAmount"],
});

type GoalFormValues = z.infer<typeof goalFormSchema>;

interface CreateGoalDialogProps {
  isOpen: boolean;
  onClose: () => void;
  initialData?: Goal;
}

export default function CreateGoalDialog({ isOpen, onClose, initialData }: CreateGoalDialogProps) {
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const { toast } = useToast();

  const form = useForm<GoalFormValues>({
    resolver: zodResolver(goalFormSchema),
    defaultValues: {
      name: '',
      targetAmount: undefined,
      currentAmount: 0,
      targetDate: null,
      notes: '',
      icon: GOAL_ICONS[0],
    }
  });

  const { register, handleSubmit, control, formState: { errors, isSubmitting: isFormSubmitting }, reset, watch } = form;
  const selectedIcon = watch('icon');

  const mutation = useMutation({
    mutationFn: (goalData: {values: GoalFormValues, id?: string}) => {
      if (!user) throw new Error("User not authenticated");
      
      const dataToSave: Omit<FirestoreGoalData, 'createdAt' | 'updatedAt' | 'userId'> = {
        name: goalData.values.name,
        targetAmount: goalData.values.targetAmount,
        currentAmount: goalData.values.currentAmount || 0,
        targetDate: goalData.values.targetDate ? goalData.values.targetDate.toISOString() : null,
        notes: goalData.values.notes || '',
        icon: goalData.values.icon || GOAL_ICONS[0],
      };

      if (goalData.id) {
        return updateGoal(user.uid, goalData.id, dataToSave);
      } else {
        return addGoal(user.uid, dataToSave);
      }
    },
    onSuccess: () => {
      toast({
        title: initialData ? 'Goal Updated' : 'Goal Created',
        description: `Successfully ${initialData ? 'updated' : 'created'} financial goal.`,
      });
      queryClient.invalidateQueries({ queryKey: ['goals', user?.uid] });
      onCloseAndReset();
    },
    onError: (error: Error) => {
      toast({
        title: `Error ${initialData ? 'updating' : 'creating'} goal`,
        description: error.message || "Could not save goal. Please try again.",
        variant: "destructive",
      });
    },
  });

  const onSubmit = (data: GoalFormValues) => {
    mutation.mutate({values: data, id: initialData?.id});
  };

  const onCloseAndReset = () => {
    reset({
      name: '',
      targetAmount: undefined,
      currentAmount: 0,
      targetDate: null,
      notes: '',
      icon: GOAL_ICONS[0],
    });
    onClose();
  };

  React.useEffect(() => {
    if (isOpen) {
      if (initialData) {
        reset({
          name: initialData.name,
          targetAmount: initialData.targetAmount,
          currentAmount: initialData.currentAmount,
          targetDate: initialData.targetDate ? parseISO(initialData.targetDate) : null,
          notes: initialData.notes || '',
          icon: initialData.icon || GOAL_ICONS[0],
        });
      } else {
        reset(); // Reset to default values
      }
    }
  }, [isOpen, initialData, reset]);
  
  const isProcessing = mutation.isPending || isFormSubmitting;

  const IconComponent = selectedIcon ? (Icons[selectedIcon as keyof typeof Icons] as LucideIconType) : Info;


  return (
    <Dialog open={isOpen} onOpenChange={(open) => { if (!open) onCloseAndReset(); }}>
      <DialogContent className="sm:max-w-lg w-[90%]">
        <DialogHeader>
          <DialogTitle>{initialData ? 'Edit Financial Goal' : 'Create New Financial Goal'}</DialogTitle>
          <DialogDescription>
            Define your financial target and track your progress.
          </DialogDescription>
        </DialogHeader>
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4 py-4 max-h-[70vh] overflow-y-auto pr-2">
          <div>
            <Label htmlFor="name">Goal Name</Label>
            <Input id="name" {...register('name')} placeholder="e.g., New Car, Vacation Fund" disabled={isProcessing} />
            {errors.name && <p className="text-sm text-destructive mt-1">{errors.name.message}</p>}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <Label htmlFor="targetAmount">Target Amount</Label>
              <Input id="targetAmount" type="number" step="0.01" {...register('targetAmount')} placeholder="0.00" disabled={isProcessing} />
              {errors.targetAmount && <p className="text-sm text-destructive mt-1">{errors.targetAmount.message}</p>}
            </div>
            <div>
              <Label htmlFor="currentAmount">Current Amount Saved</Label>
              <Input id="currentAmount" type="number" step="0.01" {...register('currentAmount')} placeholder="0.00" disabled={isProcessing} />
              {errors.currentAmount && <p className="text-sm text-destructive mt-1">{errors.currentAmount.message}</p>}
            </div>
          </div>
          
          <div>
            <Label htmlFor="targetDate">Target Date (Optional)</Label>
            <Controller
              name="targetDate"
              control={control}
              render={({ field }) => (
                <Popover>
                  <PopoverTrigger asChild>
                    <Button variant="outline" className={cn("w-full justify-start text-left font-normal", !field.value && "text-muted-foreground")} disabled={isProcessing}>
                      <CalendarIcon className="mr-2 h-4 w-4" />
                      {field.value ? format(field.value, "PPP") : <span>Pick a target date</span>}
                    </Button>
                  </PopoverTrigger>
                  <PopoverContent className="w-auto p-0"><Calendar mode="single" selected={field.value || undefined} onSelect={field.onChange} initialFocus /></PopoverContent>
                </Popover>
              )}
            />
            {errors.targetDate && <p className="text-sm text-destructive mt-1">{errors.targetDate.message}</p>}
          </div>

          <div>
            <Label htmlFor="icon">Icon (Optional)</Label>
            <Controller
                name="icon"
                control={control}
                render={({ field }) => (
                    <Select onValueChange={field.onChange} value={field.value || GOAL_ICONS[0]} disabled={isProcessing}>
                        <SelectTrigger id="icon" className="w-full">
                            <div className="flex items-center gap-2">
                                <IconComponent className="h-4 w-4" />
                                <SelectValue placeholder="Select an icon" />
                            </div>
                        </SelectTrigger>
                        <SelectContent className="max-h-60">
                            {GOAL_ICONS.map(iconName => {
                                const CurrentIcon = Icons[iconName as keyof typeof Icons] as LucideIconType;
                                return (
                                    <SelectItem key={iconName} value={iconName}>
                                        <div className="flex items-center gap-2">
                                            <CurrentIcon className="h-4 w-4" />
                                            {iconName}
                                        </div>
                                    </SelectItem>
                                );
                            })}
                        </SelectContent>
                    </Select>
                )}
            />
          </div>

          <div>
            <Label htmlFor="notes">Notes (Optional)</Label>
            <Textarea id="notes" {...register('notes')} placeholder="Any additional details about your goal..." disabled={isProcessing} />
            {errors.notes && <p className="text-sm text-destructive mt-1">{errors.notes.message}</p>}
          </div>


          <DialogFooter className="flex-col-reverse sm:flex-row sm:justify-end sm:space-x-2 pt-4">
            <Button type="button" variant="outline" onClick={onCloseAndReset} disabled={isProcessing} className="w-full sm:w-auto">Cancel</Button>
            <Button type="submit" disabled={isProcessing} className="w-full sm:w-auto">
              {isProcessing ? <><Loader2 className="mr-2 h-4 w-4 animate-spin" />Processing...</> : (initialData ? 'Save Changes' : 'Create Goal')}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
