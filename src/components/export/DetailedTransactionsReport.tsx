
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

    // Styles based on the provided image for 'modern' (dark theme)
    const getModernStyles = () => `
      .report-container-detailed-modern {
        font-family: 'Arial', sans-serif;
        color: #E2E8F0; /* Default light text for dark background */
        background-color: #1A202C; /* Dark charcoal/blue background */
        padding: 30px 20px;
        width: 100%;
        max-width: 800px; 
        margin: 0 auto; 
      }
      .report-header-detailed-modern {
        text-align: center;
        margin-bottom: 25px;
      }
      .report-header-detailed-modern h1 {
        font-size: 26px; /* Slightly smaller than previous modern */
        color: #FFFFFF; /* White title */
        font-weight: bold;
        margin-bottom: 8px;
      }
      .report-header-detailed-modern p {
        font-size: 13px;
        color: #A0AEC0; /* Light gray for subheadings */
        margin: 3px 0;
      }
      .report-table-detailed-modern {
        width: 100%;
        border-collapse: collapse; 
        margin-top: 20px;
        border: none;
      }
      .report-table-detailed-modern th, 
      .report-table-detailed-modern td {
        padding: 10px 12px;
        text-align: left;
        font-size: 12px;
        border-bottom: 1px solid #2D3748; /* Darker border for rows */
      }
      .report-table-detailed-modern thead tr {
        background-color: #2D3748 !important; /* Slightly lighter dark for header bg */
      }
      .report-table-detailed-modern thead th {
        color: #E2E8F0 !important; /* Light text for header */
        font-weight: bold;
        text-transform: uppercase;
        letter-spacing: 0.5px;
        border-bottom: 2px solid #4A5568; /* Contrasting border below headers */
      }
      .report-table-detailed-modern tbody tr {
        background-color: transparent !important; /* Inherit container dark bg */
        color: #CBD5E0 !important; /* Lighter gray for body text */
      }
      .report-table-detailed-modern tbody tr:hover {
        background-color: #2D3748 !important; /* Hover effect */
      }
      .report-table-detailed-modern tbody tr:last-child td {
         border-bottom: none;
      }
      .report-table-detailed-modern .amount-expense {
        color: #F56565 !important; /* Red for expense */
        font-weight: bold;
      }
      .report-table-detailed-modern .amount-income {
        color: #48BB78 !important; /* Green for income */
        font-weight: bold;
      }
      .watermark-detailed-modern {
        text-align: center;
        margin-top: 30px;
        padding-top: 15px;
        font-size: 11px;
        color: #718096; /* Medium gray for watermark */
        border-top: 1px solid #2D3748;
      }
    `;

    const getSimpleLightStyles = () => `
      .report-container-detailed-simple {
        font-family: 'Arial', sans-serif;
        color: #333333;
        background-color: #ffffff;
        padding: 20px;
      }
      .report-header-detailed-simple {
        text-align: center;
        margin-bottom: 20px;
        padding-bottom: 10px;
        border-bottom: 1px solid #cccccc;
      }
      .report-header-detailed-simple h1 {
        font-size: 22px;
        margin-bottom: 5px;
        color: #333333;
        font-weight: 600;
      }
      .report-header-detailed-simple p {
        font-size: 12px;
        color: #555555;
        margin: 2px 0;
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
      }
      .report-table-detailed-simple tbody tr {
        background-color: #ffffff !important;
        color: #333333 !important;
      }
      .report-table-detailed-simple tbody tr:nth-child(even) {
        background-color: #f9f9f9 !important;
      }
      .report-table-detailed-simple tbody tr:hover {
        background-color: #eaeaea !important;
      }
      .report-table-detailed-simple .amount-expense {
        color: #D32F2F !important;
      }
      .report-table-detailed-simple .amount-income {
        color: #388E3C !important;
      }
      .watermark-detailed-simple {
        text-align: center;
        margin-top: 25px;
        padding-top: 10px;
        font-size: 9px;
        color: #aaaaaa;
        border-top: 1px solid #eeeeee;
      }
    `;

    const isModern = styleTemplate === 'modern';
    const stylesToApply = isModern ? getModernStyles() : getSimpleLightStyles();
    const containerClass = isModern ? 'report-container-detailed-modern' : 'report-container-detailed-simple';
    const headerClass = isModern ? 'report-header-detailed-modern' : 'report-header-detailed-simple';
    const tableClass = isModern ? 'report-table-detailed-modern' : 'report-table-detailed-simple';
    const watermarkClass = isModern ? 'watermark-detailed-modern' : 'watermark-detailed-simple';

    if (!transactions || transactions.length === 0) {
      return (
        <div ref={ref} className={`p-8 text-center font-sans ${containerClass} ${isModern ? 'text-muted-foreground' : 'text-gray-500'}`}>
          <style jsx global>{stylesToApply}</style>
          <div className={headerClass}>
            <h1>Detailed Transaction Report</h1>
            <p>Period: {formattedDateRange}</p>
            <p>Currency: {currency}</p>
          </div>
          <p className="py-10">No transactions to display for the selected criteria.</p>
          <div className={watermarkClass}>
            Expense tracker by Hamza Munir
          </div>
        </div>
      );
    }

    return (
      <div ref={ref} className={`font-sans ${containerClass}`} style={{ backgroundColor: isModern ? '#1A202C' : '#ffffff' }}>
        <style jsx global>{`
          @media print {
            body { -webkit-print-color-adjust: exact; print-color-adjust: exact; }
          }
          ${stylesToApply}
        `}</style>
        <div className={headerClass}>
          <h1>Detailed Transaction Report</h1>
          <p>Period: {formattedDateRange}</p>
          <p>Currency: {currency}</p>
        </div>
        <table className={tableClass}>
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
        <div className={watermarkClass}>
          Expense tracker by Hamza Munir
        </div>
      </div>
    );
  }
);

DetailedTransactionsReport.displayName = 'DetailedTransactionsReport';
export default DetailedTransactionsReport;
