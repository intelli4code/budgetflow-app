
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

    const getModernStyles = () => `
      .report-container-detailed {
        font-family: 'Arial', sans-serif;
        color: #333; /* Default text color for header/watermark if not overridden */
        background-color: #000000; /* Black background for the overall modern report div */
        padding: 20px; /* Add padding to the main container */
      }
      .report-header-detailed {
        text-align: center;
        margin-bottom: 25px;
        padding-bottom: 15px;
        border-bottom: 2px solid #64B5F6; /* Primary color border */
      }
      .report-header-detailed h1 {
        font-size: 24px;
        margin-bottom: 8px;
        color: #64B5F6; /* Primary color for main title */
        font-weight: 600;
      }
      .report-header-detailed p {
        font-size: 14px;
        color: #cccccc; /* Lighter text for dark background */
        margin: 4px 0;
      }
      .report-table-detailed {
        width: 100%;
        border-collapse: collapse;
        margin-top: 20px;
        box-shadow: 0 2px 10px rgba(255,255,255,0.1); /* Subtle white shadow for modern feel on dark */
        border: 1px solid #ffffff; /* Overall table border - white */
      }
      .report-table-detailed th, .report-table-detailed td {
        border: 1px solid #ffffff; /* White borders for all cells */
        padding: 10px 12px;
        text-align: left;
        font-size: 12px;
      }
      .report-table-detailed thead tr {
        background-color: #ffffff !important; /* White background for header row */
      }
      .report-table-detailed thead th {
        color: #212529 !important; /* Blackish text for header cells */
        font-weight: 600;
        text-transform: uppercase;
        letter-spacing: 0.5px;
      }
      .report-table-detailed tbody tr {
        background-color: #000000 !important; /* Black background for body rows */
        color: #ffffff !important; /* White text for body rows */
      }
      .report-table-detailed tbody tr:hover {
        background-color: #1a1a1a !important;
      }
      .report-table-detailed .amount-expense {
        color: #FF7F7F !important; /* Lighter red for dark background */
        font-weight: 500;
      }
      .report-table-detailed .amount-income {
        color: #A5D6A7 !important; /* Accent green for dark bg */
        font-weight: 500;
      }
      .watermark-detailed {
        text-align: center;
        margin-top: 30px;
        padding-top: 15px;
        font-size: 10px;
        color: #888888; /* Muted gray for watermark on dark */
        border-top: 1px solid #444444; /* Darker border for dark bg */
      }
    `;

    const getSimpleLightStyles = () => `
      .report-container-detailed {
        font-family: 'Arial', sans-serif;
        color: #333333;
        background-color: #ffffff; /* White background for the overall report div */
        padding: 20px;
      }
      .report-header-detailed {
        text-align: center;
        margin-bottom: 20px;
        padding-bottom: 10px;
        border-bottom: 1px solid #cccccc;
      }
      .report-header-detailed h1 {
        font-size: 22px;
        margin-bottom: 5px;
        color: #333333;
        font-weight: 600;
      }
      .report-header-detailed p {
        font-size: 12px;
        color: #555555;
        margin: 2px 0;
      }
      .report-table-detailed {
        width: 100%;
        border-collapse: collapse;
        margin-top: 15px;
        border: 1px solid #dddddd;
      }
      .report-table-detailed th, .report-table-detailed td {
        border: 1px solid #dddddd;
        padding: 8px 10px;
        text-align: left;
        font-size: 11px;
      }
      .report-table-detailed thead tr {
        background-color: #f2f2f2 !important; /* Light gray background for header */
      }
      .report-table-detailed thead th {
        color: #333333 !important;
        font-weight: bold;
      }
      .report-table-detailed tbody tr {
        background-color: #ffffff !important;
        color: #333333 !important;
      }
      .report-table-detailed tbody tr:nth-child(even) {
        background-color: #f9f9f9 !important; /* Zebra striping for rows */
      }
      .report-table-detailed tbody tr:hover {
        background-color: #eaeaea !important;
      }
      .report-table-detailed .amount-expense {
        color: #D32F2F !important; /* Standard red */
      }
      .report-table-detailed .amount-income {
        color: #388E3C !important; /* Standard green */
      }
      .watermark-detailed {
        text-align: center;
        margin-top: 25px;
        padding-top: 10px;
        font-size: 9px;
        color: #aaaaaa;
        border-top: 1px solid #eeeeee;
      }
    `;

    const stylesToApply = styleTemplate === 'modern' ? getModernStyles() : getSimpleLightStyles();

    if (!transactions || transactions.length === 0) {
      return (
        <div ref={ref} className="p-8 bg-background text-center text-muted-foreground font-sans report-container-detailed">
          <style jsx global>{stylesToApply}</style>
          <div className="report-header-detailed">
            <h1>Detailed Transaction Report</h1>
            <p>Period: {formattedDateRange}</p>
             <p>Currency: {currency}</p>
          </div>
          <p className="py-10">No transactions to display for the selected criteria.</p>
          <div className="watermark-detailed">
            Expense tracker by Hamza Munir
          </div>
        </div>
      );
    }

    return (
      <div ref={ref} className={`font-sans report-container-detailed ${styleTemplate === 'simpleLight' ? 'bg-white' : 'bg-black'}`}>
        <style jsx global>{`
          @media print {
            body { -webkit-print-color-adjust: exact; print-color-adjust: exact; }
          }
          ${stylesToApply}
        `}</style>
        <div className="report-container-detailed"> {/* This inner div will get the padding */}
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

    