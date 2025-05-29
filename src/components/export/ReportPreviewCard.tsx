
'use client';

import * as React from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { formatCurrency } from "@/lib/utils";
import type { Transaction } from "@/types";
import { format, parseISO } from 'date-fns';
import type { DateRange } from 'react-day-picker';

interface ReportPreviewCardProps {
  transactions: Transaction[];
  dateRange?: DateRange;
  currency: string;
}

const ReportPreviewCard = React.forwardRef<HTMLDivElement, ReportPreviewCardProps>(
  ({ transactions, dateRange, currency }, ref) => {
    const { totalIncome, totalExpenses, netBalance } = React.useMemo(() => {
      let income = 0;
      let expenses = 0;

      const filteredTransactions = transactions.filter(t => {
        if (!dateRange || !dateRange.from || !dateRange.to) return true; // No date filter if range is incomplete
        const transactionDate = parseISO(t.date);
        return transactionDate >= dateRange.from && transactionDate <= dateRange.to;
      });
      
      filteredTransactions.forEach(t => {
        if (t.type === 'income') {
          income += t.amount;
        } else {
          expenses += t.amount;
        }
      });
      return { totalIncome: income, totalExpenses: expenses, netBalance: income - expenses };
    }, [transactions, dateRange]);

    const formattedDateRange = dateRange && dateRange.from && dateRange.to
      ? `${format(dateRange.from, 'PP')} - ${format(dateRange.to, 'PP')}`
      : 'All Time';

    return (
      <div ref={ref} className="p-4 bg-background"> {/* Added padding and background for capture */}
        <Card className="w-full max-w-md shadow-lg border border-border">
          <CardHeader>
            <CardTitle className="text-xl text-center">Financial Summary</CardTitle>
            <CardDescription className="text-center">
              Report for period: {formattedDateRange}
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-3 text-sm">
            <div className="flex justify-between items-center p-2 border-b">
              <span className="font-medium text-foreground">Total Income:</span>
              <span className="font-semibold text-green-600">{formatCurrency(totalIncome, currency)}</span>
            </div>
            <div className="flex justify-between items-center p-2 border-b">
              <span className="font-medium text-foreground">Total Expenses:</span>
              <span className="font-semibold text-red-600">{formatCurrency(totalExpenses, currency)}</span>
            </div>
            <div className="flex justify-between items-center p-2 bg-muted rounded-md">
              <span className="font-medium text-foreground">Net Balance:</span>
              <span className={`font-bold ${netBalance >= 0 ? 'text-green-700' : 'text-red-700'}`}>
                {formatCurrency(netBalance, currency)}
              </span>
            </div>
          </CardContent>
        </Card>
      </div>
    );
  }
);
ReportPreviewCard.displayName = 'ReportPreviewCard';

export default ReportPreviewCard;
