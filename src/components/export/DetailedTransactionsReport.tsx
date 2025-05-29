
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
        <div ref={ref} className="p-8 bg-background text-center text-muted-foreground font-sans">
          No transactions to display for the selected period.
        </div>
      );
    }

    return (
      <div ref={ref} className="p-8 bg-white font-sans"> {/* Changed background to white for the overall capture area */}
        <style jsx global>{`
          @media print {
            body { -webkit-print-color-adjust: exact; print-color-adjust: exact; }
          }
          .report-container-detailed {
            font-family: 'Arial', sans-serif; /* Modern sans-serif font */
            color: #333; /* Default text color for header */
          }
          .report-header-detailed {
            text-align: center;
            margin-bottom: 25px;
            padding-bottom: 15px;
            border-bottom: 2px solid #64B5F6; /* Primary color border */
          }
          .report-header-detailed h1 {
            font-size: 22px; /* Larger, more attractive heading */
            margin-bottom: 8px;
            color: #64B5F6; /* Primary color for main title */
            font-weight: 600;
          }
          .report-header-detailed p {
            font-size: 13px;
            color: #555;
            margin: 4px 0;
          }
          .report-table-detailed {
            width: 100%;
            border-collapse: collapse;
            margin-top: 20px;
            box-shadow: 0 2px 10px rgba(0,0,0,0.1); /* Subtle shadow for modern feel */
            border: 1px solid white; /* Overall table border - white (will be overridden by cell borders if needed) */
          }
          .report-table-detailed th, .report-table-detailed td {
            border: 1px solid white; /* White borders for all cells */
            padding: 10px 12px; /* Increased padding */
            text-align: left;
            font-size: 11px; /* Slightly larger font */
          }
          .report-table-detailed thead tr {
            background-color: white !important; /* White background for header row */
          }
          .report-table-detailed thead th {
            color: #212529 !important; /* Blackish text for header cells */
            font-weight: 600; /* Bolder header text */
            text-transform: uppercase; /* Uppercase headers */
            letter-spacing: 0.5px;
          }
          .report-table-detailed tbody tr {
            background-color: black !important; /* Black background for body rows */
            color: white !important; /* White text for body rows */
          }
          .report-table-detailed tbody tr:hover { /* Subtle hover for interactivity if ever displayed live */
            background-color: #1a1a1a !important;
          }
          .report-table-detailed .amount-expense {
            color: #FF7F7F !important; /* Lighter red for dark background */
            font-weight: 500;
          }
          .report-table-detailed .amount-income {
            color: #A5D6A7 !important; /* Accent green, adjusted for dark bg if needed */
            font-weight: 500;
          }
          .watermark-detailed {
            text-align: center;
            margin-top: 30px;
            padding-top: 15px;
            font-size: 10px;
            color: #888;
            border-top: 1px solid #eee;
          }
        `}</style>
        <div className="report-container-detailed">
          <div className="report-header-detailed">
            <h1>Detailed Transaction Report</h1>
            <p>Period: {formattedDateRange}</p>
            <p>Currency: {currency}</p>
          </div>
          <table className="report-table-detailed">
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
                  <td>{t.type.charAt(0).toUpperCase() + t.type.slice(1)}</td>
                  <td className={t.type === 'expense' ? 'amount-expense' : 'amount-income'}>
                    {formatCurrency(t.amount, currency)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          <div className="watermark-detailed">
            Expense tracker by Hamza Munir
          </div>
        </div>
      </div>
    );
  }
);

DetailedTransactionsReport.displayName = 'DetailedTransactionsReport';
export default DetailedTransactionsReport;

