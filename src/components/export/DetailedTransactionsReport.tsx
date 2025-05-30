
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
        font-family: system-ui, -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif;
        color: #333333; /* Dark gray for text */
        background-color: #ffffff !important; /* Ensure white background for capture */
        padding: 30px 20px;
        width: 100%;
        max-width: 800px; /* Maintain a reasonable width */
        margin: 0 auto;
        box-sizing: border-box;
      }
      .report-header-detailed-modern {
        text-align: center;
        margin-bottom: 25px;
      }
      .report-header-detailed-modern h1 {
        font-size: 24px; /* Slightly reduced for balance */
        color: #2c3e50; /* Darker, more neutral blue/gray */
        font-weight: 600; /* Semibold */
        margin-bottom: 8px;
      }
      .report-header-detailed-modern h5 {
        font-size: 13px;
        color: #7f8c8d; /* Softer gray */
        font-weight: normal;
        margin: 4px 0;
      }
      .report-header-detailed-modern hr.title-hr {
        border: 0;
        height: 1px; /* Thinner line */
        background-color: #bdc3c7; /* Lighter gray line */
        margin-top: 15px;
        margin-bottom: 25px;
        width: 100%;
      }
      .report-table-wrapper-modern {
        border: 1px solid #e0e0e0; /* Light border around table */
        border-radius: 8px; /* Rounded corners for the table wrapper */
        overflow: hidden; /* To clip table corners if table itself isn't rounded */
        box-shadow: 0 2px 4px rgba(0,0,0,0.05); /* Subtle shadow */
      }
      .report-table-detailed-modern {
        width: 100%;
        border-collapse: collapse;
      }
      .report-table-detailed-modern th,
      .report-table-detailed-modern td {
        padding: 12px 15px; /* More padding */
        text-align: left;
        font-size: 12px; /* Slightly smaller for more data */
        border-bottom: 1px solid #ecf0f1; /* Light horizontal lines */
      }
      .report-table-detailed-modern thead th {
        background-color: #f7f9fa !important; /* Very light gray for header */
        color: #555555 !important; /* Darker gray header text */
        font-weight: 600; /* Semibold */
        text-transform: uppercase;
        letter-spacing: 0.5px;
      }
      .report-table-detailed-modern tbody tr {
        background-color: #ffffff !important;
      }
      .report-table-detailed-modern tbody tr:nth-child(even) {
        background-color: #fcfdfe !important; /* Very subtle zebra striping */
      }
      .report-table-detailed-modern tbody tr:hover {
        background-color: #f0f4f8 !important; /* Hover state */
      }
      .report-table-detailed-modern td {
        color: #34495e !important; /* Main text color */
      }
      .report-table-detailed-modern .amount {
        text-align: right;
        font-weight: 500; /* Medium weight for amounts */
      }
      .report-table-detailed-modern .amount-expense {
        color: #e74c3c !important; /* Clear red */
      }
      .report-table-detailed-modern .amount-income {
        color: #27ae60 !important; /* Clear green */
      }
      .watermark-detailed-modern {
        text-align: center;
        margin-top: 30px;
        padding-top: 15px;
      }
      .watermark-detailed-modern hr.watermark-hr {
        border: 0;
        height: 1px;
        background-color: #ecf0f1; /* Light gray line */
        margin-bottom: 10px;
        width: 40%; /* Shorter line */
        margin-left: auto;
        margin-right: auto;
      }
      .watermark-detailed-modern p {
        font-size: 11px;
        color: #95a5a6; /* Lighter gray for watermark */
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
      }
      .watermark-detailed-simple hr.watermark-hr {
        border: 0;
        height: 1px;
        background-color: #EEEEEE;
        margin-bottom: 10px;
        width: 50%;
        margin-left: auto;
        margin-right: auto;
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
    const tableWrapperClass = isModern ? 'report-table-wrapper-modern' : 'report-table-wrapper-simple';
    const tableClass = isModern ? 'report-table-detailed-modern' : 'report-table-detailed-simple';
    const watermarkClass = isModern ? 'watermark-detailed-modern' : 'watermark-detailed-simple';

    if (!transactions || transactions.length === 0) {
      return (
        <div ref={ref} className={`font-sans ${containerClass}`} style={{ backgroundColor: '#ffffff' }}> {/* Default white bg */}
          <style jsx global>{stylesToApply}</style>
          <div className={headerClass}>
            <h1>Detailed Transaction Report</h1>
            <h5>Period: {formattedDateRange}</h5>
            <h5>Currency: {currency}</h5>
            {isModern ? <hr className="title-hr"/> : <hr className="title-hr"/>}
          </div>
          <p className="py-10 text-center" style={{color: '#555555'}}>No transactions to display for the selected criteria.</p>
          <div className={watermarkClass}>
            <hr className="watermark-hr"/>
            <p>Expense tracker by Hamza Munir</p>
          </div>
        </div>
      );
    }

    return (
      <div ref={ref} className={`font-sans ${containerClass}`} style={{ backgroundColor: isModern ? '#ffffff' : '#ffffff' }}>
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
          <hr className="title-hr"/>
        </div>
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
        <div className={watermarkClass}>
           <hr className="watermark-hr"/>
          <p>Expense tracker by Hamza Munir</p>
        </div>
      </div>
    );
  }
);

DetailedTransactionsReport.displayName = 'DetailedTransactionsReport';
export default DetailedTransactionsReport;

