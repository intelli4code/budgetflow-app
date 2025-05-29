
'use client';

import * as React from 'react';
import type { Transaction } from "@/types";
import { formatCurrency } from "@/lib/utils";
import { format, parseISO } from 'date-fns';
import type { DateRange } from 'react-day-picker';

interface DetailedTransactionsReportProps {
  transactions: Transaction[];
  currency: string;
  dateRange?: DateRange;
}

const DetailedTransactionsReport = React.forwardRef<HTMLDivElement, DetailedTransactionsReportProps>(
  ({ transactions, currency, dateRange }, ref) => {
    const formattedDateRange = dateRange && dateRange.from && dateRange.to
      ? `${format(dateRange.from, 'PP')} - ${format(dateRange.to, 'PP')}`
      : 'All Time';

    if (!transactions || transactions.length === 0) {
      return (
        <div ref={ref} className="p-4 bg-background text-center text-muted-foreground">
          No transactions to display for the selected period.
        </div>
      );
    }

    return (
      <div ref={ref} className="p-8 bg-background">
        <style jsx global>{`
          @media print {
            body { -webkit-print-color-adjust: exact; print-color-adjust: exact; }
          }
          .report-table { width: 100%; border-collapse: collapse; font-family: Arial, sans-serif; }
          .report-table th, .report-table td { border: 1px solid #ddd; padding: 8px; text-align: left; font-size: 10px; }
          .report-table th { background-color: #f2f2f2; color: #333; }
          .report-table tr:nth-child(even) { background-color: #f9f9f9; }
          .report-header { text-align: center; margin-bottom: 20px; }
          .report-header h1 { font-size: 18px; margin-bottom: 5px; color: #333; }
          .report-header p { font-size: 12px; color: #666; }
          .amount-expense { color: #D32F2F; }
          .amount-income { color: #388E3C; }
        `}</style>
        <div className="report-header">
          <h1>Detailed Transaction Report</h1>
          <p>Period: {formattedDateRange}</p>
          <p>Currency: {currency}</p>
        </div>
        <table className="report-table">
          <thead>
            <tr>
              <th>Date</th>
              <th>Description</th>
              <th>Category</th>
              <th>Type</th>
              <th>Amount</th>
            </tr>
          </thead>
          <tbody>
            {transactions.map((t) => (
              <tr key={t.id}>
                <td>{format(parseISO(t.date), 'PP')}</td>
                <td>{t.description}</td>
                <td>{t.categoryId}</td>
                <td>{t.type}</td>
                <td className={t.type === 'expense' ? 'amount-expense' : 'amount-income'}>
                  {formatCurrency(t.amount, currency)}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    );
  }
);

DetailedTransactionsReport.displayName = 'DetailedTransactionsReport';
export default DetailedTransactionsReport;
