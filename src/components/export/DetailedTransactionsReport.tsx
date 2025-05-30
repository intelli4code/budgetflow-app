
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

    // Extremely simplified CSS for debugging html2canvas "Unsupported angle type" error.
    const getModernStyles = () => `
      .report-container-detailed-modern {
        font-family: Arial, Helvetica, sans-serif;
        color: #000000; /* Black text */
        background-color: #ffffff !important; /* White background */
        padding: 20px;
        border: 1px solid #cccccc; /* Light gray border */
        width: 100%;
        max-width: 800px; /* Or your desired max width */
        margin: 0 auto;
        box-sizing: border-box;
      }
      .report-header-detailed-modern h1 {
        font-size: 20px;
        font-weight: bold;
        text-align: center;
        margin-bottom: 5px;
      }
      .report-header-detailed-modern h5 {
        font-size: 12px;
        text-align: center;
        margin-bottom: 10px;
        color: #555555;
      }
      .report-table-detailed-modern {
        width: 100%;
        border-collapse: collapse;
        font-size: 10px; /* Smaller font for more data */
      }
      .report-table-detailed-modern th,
      .report-table-detailed-modern td {
        border: 1px solid #dddddd; /* Light gray cell borders */
        padding: 4px 6px; /* Reduced padding */
        text-align: left;
      }
      .report-table-detailed-modern thead th {
        background-color: #f0f0f0 !important; /* Very light gray header */
        font-weight: bold;
      }
      .report-table-detailed-modern .amount {
        text-align: right;
        font-weight: normal;
      }
      .report-table-detailed-modern .amount-expense {
        color: #D32F2F !important; /* Red for expenses */
      }
      .report-table-detailed-modern .amount-income {
        color: #388E3C !important; /* Green for income */
      }
      .watermark-detailed-modern {
        text-align: center;
        margin-top: 15px;
        padding-top: 8px;
        border-top: 1px solid #eeeeee;
        font-size: 9px;
        color: #aaaaaa;
      }
    `;

    const getSimpleLightStyles = () => `
      .report-container-detailed-simple {
        font-family: 'Arial', sans-serif;
        color: #333333;
        background-color: #ffffff !important; /* Ensure background for capture */
        padding: 20px;
        border: 1px solid #DDDDDD;
        width: 100%;
        max-width: 800px;
        margin: 0 auto;
        box-sizing: border-box;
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
        color: #D32F2F !important;
      }
      .report-table-detailed-simple .amount-income {
        color: #388E3C !important;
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
    const contentClass = ''; // No specific content class for these simple styles
    const tableWrapperClass = ''; // No specific table wrapper for these simple styles
    const tableClass = isModern ? 'report-table-detailed-modern' : 'report-table-detailed-simple';
    const watermarkClass = isModern ? 'watermark-detailed-modern' : 'watermark-detailed-simple';

    if (!transactions || transactions.length === 0) {
      return (
        <div ref={ref} className={`${containerClass}`} style={{ backgroundColor: '#ffffff' }}>
          <style jsx global>{stylesToApply}</style>
          <div className={headerClass}>
            <h1>Detailed Transaction Report</h1>
            <h5>Period: {formattedDateRange}</h5>
            <h5>Currency: {currency}</h5>
          </div>
          <div className={contentClass}>
            <p style={{ textAlign: 'center', padding: '2rem 0', color: '#555555' }}>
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
      <div ref={ref} className={`${containerClass}`} style={{ backgroundColor: '#ffffff' }}>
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
                      {formatCurrency(t.amount, currency, { style: 'decimal', minimumFractionDigits: 2, maximumFractionDigits: 2 })}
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

