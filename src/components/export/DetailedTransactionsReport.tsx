
'use client';

import * as React from 'react';
import type { Transaction } from "@/types";
import { formatCurrency } from "@/lib/utils";
import { format, parseISO } from 'date-fns';
import type { DateRange } from 'react-day-picker';

export type ExportStyleTemplate = 'modern' | 'simpleLight';

interface DetailedTransactionsReportProps {
  transactions: Transaction[];
  currency: string;
  dateRange?: DateRange;
  styleTemplate?: ExportStyleTemplate;
}

const DetailedTransactionsReport = React.forwardRef<HTMLDivElement, DetailedTransactionsReportProps>(
  ({ transactions, currency, dateRange, styleTemplate = 'modern' }, ref) => {
    const formattedDateRange = dateRange && dateRange.from && dateRange.to
      ? `${format(dateRange.from, 'PP')} - ${format(dateRange.to, 'PP')}`
      : 'All Time';

    // Styles mimicking ReportPreviewCard (ShadCN Card style)
    const getModernStyles = () => `
      .report-container-detailed-modern {
        font-family: var(--font-geist-sans, system-ui, -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif);
        color: hsl(var(--foreground)); /* Using HSL var for theme compatibility */
        background-color: hsl(var(--card)) !important; /* Card background */
        padding: 20px; /* Consistent padding */
        border: 1px solid hsl(var(--border));
        border-radius: var(--radius); /* ShadCN's default radius */
        box-shadow: 0 1px 3px 0 rgba(0, 0, 0, 0.1), 0 1px 2px 0 rgba(0, 0, 0, 0.06); /* ShadCN card shadow */
        width: 100%;
        max-width: 800px; 
        margin: 0 auto;
        box-sizing: border-box;
      }
      .report-header-detailed-modern { /* Mimics CardHeader */
        padding-bottom: 1.5rem; /* p-6, pt-0 for content */
        text-align: center;
        margin-bottom: 1rem;
      }
      .report-header-detailed-modern h1 { /* Mimics CardTitle */
        font-size: 1.5rem; /* text-2xl */
        font-weight: 600; /* font-semibold */
        line-height: 1;
        letter-spacing: -0.025em; /* tracking-tight */
        color: hsl(var(--card-foreground));
        margin-bottom: 0.375rem; /* space-y-1.5 in CardHeader */
      }
      .report-header-detailed-modern h5 { /* Mimics CardDescription */
        font-size: 0.875rem; /* text-sm */
        color: hsl(var(--muted-foreground));
        margin: 2px 0;
        font-weight: normal;
      }
      .report-content-detailed-modern { /* Mimics CardContent */
        /* padding-top: 0 for CardContent if header has p-6 */
      }
      .report-table-wrapper-modern {
        /* No specific wrapper for this card style, table sits in content */
      }
      .report-table-detailed-modern {
        width: 100%;
        border-collapse: collapse;
        font-size: 0.875rem; /* text-sm */
      }
      .report-table-detailed-modern th,
      .report-table-detailed-modern td {
        padding: 0.75rem 1rem; /* py-3 px-4 */
        text-align: left;
        border-bottom: 1px solid hsl(var(--border));
      }
      .report-table-detailed-modern thead th {
        color: hsl(var(--muted-foreground)) !important;
        font-weight: 500; /* font-medium */
        background-color: transparent !important; /* No special bg for header in this style */
      }
      .report-table-detailed-modern tbody tr:last-child td {
        border-bottom: none; /* No border for last row */
      }
      .report-table-detailed-modern tbody tr {
        background-color: transparent !important; /* No zebra striping for this simpler card style */
      }
      .report-table-detailed-modern .amount {
        text-align: right;
        font-weight: 500;
      }
      .report-table-detailed-modern .amount-expense {
        color: hsl(var(--destructive)) !important;
      }
      .report-table-detailed-modern .amount-income {
        color: hsl(var(--accent)) !important; /* Using accent for income, or could be a specific green */
      }
      .watermark-detailed-modern {
        text-align: center;
        margin-top: 1.5rem; /* Consistent spacing */
        padding-top: 1rem;
        border-top: 1px solid hsl(var(--border));
      }
      .watermark-detailed-modern p {
        font-size: 0.75rem; /* text-xs */
        color: hsl(var(--muted-foreground));
      }
    `;

    const getSimpleLightStyles = () => `
      .report-container-detailed-simple {
        font-family: 'Arial', sans-serif;
        color: #333333;
        background-color: #ffffff;
        padding: 20px;
        border: 1px solid #DDDDDD;
        width: 100%;
        max-width: 800px;
        margin: 0 auto;
      }
      .report-header-detailed-simple {
        text-align: center;
        margin-bottom: 20px;
      }
      .report-header-detailed-simple h1 {
        font-size: 22px;
        margin-bottom: 5px;
        color: #333333;
        font-weight: 600;
      }
      .report-header-detailed-simple h5 {
        font-size: 12px;
        color: #555555;
        margin: 2px 0;
        font-weight: normal;
      }
       .report-header-detailed-simple hr.title-hr {
        border: 0;
        height: 1px;
        background-color: #DDDDDD;
        margin-top: 10px;
        margin-bottom: 15px;
      }
      .report-table-wrapper-simple {
        /* No specific wrapper styles for simple theme */
      }
      .report-table-detailed-simple {
        width: 100%;
        border-collapse: collapse;
        margin-top: 15px;
        border: 1px solid #dddddd;
      }
      .report-table-detailed-simple th, .report-table-detailed-simple td {
        border: 1px solid #dddddd;
        padding: 8px 10px;
        text-align: left;
        font-size: 11px;
      }
      .report-table-detailed-simple thead tr {
        background-color: #f2f2f2 !important;
      }
      .report-table-detailed-simple thead th {
        color: #333333 !important;
        font-weight: bold;
        text-transform: uppercase;
      }
      .report-table-detailed-simple tbody tr {
        background-color: #ffffff !important;
        color: #333333 !important;
      }
      .report-table-detailed-simple tbody tr:nth-child(even) {
        background-color: #f9f9f9 !important;
      }
      .report-table-detailed-simple .amount-expense {
        color: #D32F2F !important; /* Darker red for better readability on light background */
      }
      .report-table-detailed-simple .amount-income {
        color: #388E3C !important; /* Darker green */
      }
      .watermark-detailed-simple {
        text-align: center;
        margin-top: 25px;
        padding-top: 10px;
        border-top: 1px solid #EEEEEE;
      }
      .watermark-detailed-simple p {
        font-size: 10px;
        color: #aaaaaa;
      }
    `;

    const isModern = styleTemplate === 'modern';
    const stylesToApply = isModern ? getModernStyles() : getSimpleLightStyles();
    const containerClass = isModern ? 'report-container-detailed-modern' : 'report-container-detailed-simple';
    const headerClass = isModern ? 'report-header-detailed-modern' : 'report-header-detailed-simple';
    const contentClass = isModern ? 'report-content-detailed-modern' : ''; // Only for modern
    const tableWrapperClass = isModern ? 'report-table-wrapper-modern' : 'report-table-wrapper-simple';
    const tableClass = isModern ? 'report-table-detailed-modern' : 'report-table-detailed-simple';
    const watermarkClass = isModern ? 'watermark-detailed-modern' : 'watermark-detailed-simple';

    if (!transactions || transactions.length === 0) {
      return (
        <div ref={ref} className={`${containerClass}`} style={{ backgroundColor: isModern ? 'hsl(var(--card))' : '#ffffff' }}>
          <style jsx global>{stylesToApply}</style>
          <div className={headerClass}>
            <h1>Detailed Transaction Report</h1>
            <h5>Period: {formattedDateRange}</h5>
            <h5>Currency: {currency}</h5>
            {isModern ? null : <hr className="title-hr"/>}
          </div>
          <div className={contentClass}>
            <p style={{ textAlign: 'center', padding: '2rem 0', color: isModern ? 'hsl(var(--muted-foreground))' : '#555555' }}>
              No transactions to display for the selected criteria.
            </p>
          </div>
          <div className={watermarkClass}>
            <p>Expense tracker by Hamza Munir</p>
          </div>
        </div>
      );
    }

    return (
      <div ref={ref} className={`${containerClass}`} style={{ backgroundColor: isModern ? 'hsl(var(--card))' : '#ffffff' }}>
        <style jsx global>{`
          @media print {
            body { -webkit-print-color-adjust: exact; print-color-adjust: exact; }
          }
          ${stylesToApply}
        `}</style>
        <div className={headerClass}>
          <h1>Detailed Transaction Report</h1>
          <h5>Period: {formattedDateRange}</h5>
          <h5>Currency: {currency}</h5>
          {isModern ? null : <hr className="title-hr"/>}
        </div>
        <div className={contentClass}>
          <div className={tableWrapperClass}>
            <table className={tableClass}>
              <thead>
                <tr>
                  <th>Date</th>
                  <th>Description</th>
                  <th>Category</th>
                  <th>Type</th>
                  <th style={{textAlign: 'right'}}>Amount</th>
                </tr>
              </thead>
              <tbody>
                {transactions.map((t) => (
                  <tr key={t.id}>
                    <td>{format(parseISO(t.date), 'PP')}</td>
                    <td>{t.description}</td>
                    <td>{t.categoryId}</td>
                    <td>{t.type.charAt(0).toUpperCase() + t.type.slice(1)}</td>
                    <td className={`${t.type === 'expense' ? 'amount-expense' : 'amount-income'} amount`}>
                      {currency} {formatCurrency(t.amount, currency, { style: 'decimal', minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
        <div className={watermarkClass}>
          <p>Expense tracker by Hamza Munir</p>
        </div>
      </div>
    );
  }
);

DetailedTransactionsReport.displayName = 'DetailedTransactionsReport';
export default DetailedTransactionsReport;
    