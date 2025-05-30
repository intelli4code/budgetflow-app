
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
      .report-container-detailed-modern {
        font-family: 'Arial', sans-serif;
        color: #E2E8F0; 
        background-color: #1A202C; 
        padding: 20px; /* Overall padding for the report content */
        width: 100%;
        max-width: 800px; 
        margin: 0 auto; 
      }
      .report-header-detailed-modern {
        text-align: center;
        margin-bottom: 25px;
      }
      .report-header-detailed-modern h1 {
        font-size: 28px; 
        color: #FFFFFF; 
        font-weight: bold;
        margin-bottom: 10px;
      }
      .report-header-detailed-modern h5 {
        font-size: 14px;
        color: #BDC3C7; /* Off-white */
        font-weight: normal;
        margin-top: 5px;
        margin-bottom: 5px;
      }
      .report-header-detailed-modern hr {
        border: 0;
        height: 1px;
        background-color: #4A5568; /* Darker gray for line */
        margin-top: 15px;
        margin-bottom: 25px;
      }
      .report-table-detailed-modern {
        width: 100%;
        border-collapse: collapse; 
        margin-top: 20px;
        border: 2px solid white;
      }
      .report-table-detailed-modern th, 
      .report-table-detailed-modern td {
        padding: 10px 12px;
        text-align: left;
        font-size: 12px;
        border: 1px solid white; /* Internal cell borders */
      }
      .report-table-detailed-modern thead tr {
        background-color: #FFFFFF !important; 
      }
      .report-table-detailed-modern thead th {
        color: #000000 !important; 
        font-weight: bold;
        text-transform: uppercase;
      }
      .report-table-detailed-modern tbody tr {
        background-color: #000000 !important; 
      }
      .report-table-detailed-modern tbody td {
         color: #FFFFFF !important; 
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
        font-size: 12px;
        color: #A0AEC0; /* Medium gray for watermark */
      }
      .watermark-detailed-modern hr {
        border: 0;
        height: 1px;
        background-color: #4A5568;
        margin-bottom: 15px;
        width: 50%;
        margin-left: auto;
        margin-right: auto;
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
      .report-header-detailed-simple h1 { /* Changed from h2 */
        font-size: 22px; /* Adjusted */
        margin-bottom: 5px;
        color: #333333;
        font-weight: 600;
      }
      .report-header-detailed-simple h5 { /* Changed from p */
        font-size: 12px; /* Adjusted */
        color: #555555;
        margin: 2px 0;
        font-weight: normal;
      }
       .report-header-detailed-simple hr {
        border: 0;
        height: 1px;
        background-color: #DDDDDD;
        margin-top: 10px;
        margin-bottom: 15px;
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
        font-size: 10px; /* Adjusted */
        color: #aaaaaa;
      }
      .watermark-detailed-simple hr {
        border: 0;
        height: 1px;
        background-color: #EEEEEE;
        margin-bottom: 10px;
        width: 50%;
        margin-left: auto;
        margin-right: auto;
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
        <div ref={ref} className={`p-8 text-center font-sans ${containerClass}`} style={{ backgroundColor: isModern ? '#1A202C' : '#ffffff' }}>
          <style jsx global>{stylesToApply}</style>
          <div className={headerClass}>
            <h1>Detailed Transaction Report</h1>
            <h5>Period: {formattedDateRange}</h5>
            <h5>Currency: {currency}</h5>
            <hr />
          </div>
          <p className="py-10" style={{color: isModern ? '#CBD5E0' : '#555555'}}>No transactions to display for the selected criteria.</p>
          <div className={watermarkClass}>
            <hr />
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
          <h5>Period: {formattedDateRange}</h5>
          <h5>Currency: {currency}</h5>
          <hr />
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
          <hr />
          Expense tracker by Hamza Munir
        </div>
      </div>
    );
  }
);

DetailedTransactionsReport.displayName = 'DetailedTransactionsReport';
export default DetailedTransactionsReport;
