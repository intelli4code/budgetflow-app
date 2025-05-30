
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
        font-family: system-ui, -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Oxygen, Ubuntu, Cantarell, 'Open Sans', 'Helvetica Neue', sans-serif;
        color: hsl(215, 25%, 85%); /* Light gray text */
        background-color: hsl(222, 47%, 11%); /* Very dark blue-gray background */
        padding: 25px;
        width: 100%;
        max-width: 800px; 
        margin: 0 auto; 
        box-sizing: border-box;
      }
      .report-header-detailed-modern {
        text-align: center;
        margin-bottom: 30px;
      }
      .report-header-detailed-modern h1 {
        font-size: 26px; 
        color: hsl(0, 0%, 100%); /* White */
        font-weight: 600;
        margin-bottom: 8px;
        letter-spacing: 0.5px;
      }
      .report-header-detailed-modern h5 {
        font-size: 14px;
        color: hsl(215, 20%, 65%); /* Medium-light gray */
        font-weight: 400;
        margin: 4px 0;
      }
      .report-header-detailed-modern hr.title-hr {
        border: 0;
        height: 1px;
        background-color: hsl(223, 20%, 30%); /* Subtle border color */
        margin-top: 20px;
        margin-bottom: 30px;
      }
      .report-table-wrapper-modern {
        border-radius: 8px;
        overflow: hidden; /* To clip table corners */
        border: 1px solid hsl(223, 20%, 25%); /* Subtle border for the table wrapper */
      }
      .report-table-detailed-modern {
        width: 100%;
        border-collapse: collapse; 
      }
      .report-table-detailed-modern th, 
      .report-table-detailed-modern td {
        padding: 12px 15px; /* Increased padding */
        text-align: left;
        font-size: 13px; /* Slightly larger font */
        border-bottom: 1px solid hsl(223, 20%, 25%); /* Subtle row separator */
      }
      .report-table-detailed-modern thead tr {
        background-color: hsl(223, 30%, 18%) !important; /* Slightly lighter dark for header */
      }
      .report-table-detailed-modern thead th {
        color: hsl(215, 25%, 85%) !important; 
        font-weight: 600; /* Bold */
        text-transform: uppercase;
        letter-spacing: 0.5px; /* Added letter spacing */
      }
      .report-table-detailed-modern tbody tr {
        background-color: hsl(222, 47%, 11%) !important; /* Main dark for body rows */
      }
      .report-table-detailed-modern tbody tr:hover { /* Wont show in export, but good for preview */
        background-color: hsl(223, 30%, 15%) !important;
      }
      .report-table-detailed-modern tbody td {
         color: hsl(215, 25%, 80%) !important; /* Slightly brighter for data */
      }
      .report-table-detailed-modern tbody tr:last-child td {
        border-bottom: none; /* No border for the last row */
      }
      .report-table-detailed-modern .amount-expense {
        color: #FF7A7A !important; /* Softer Red for expense */
        font-weight: 500;
      }
      .report-table-detailed-modern .amount-income {
        color: #63E6BE !important; /* Softer Green for income */
        font-weight: 500;
      }
      .watermark-detailed-modern {
        text-align: center;
        margin-top: 40px;
        padding-top: 20px;
      }
      .watermark-detailed-modern hr.watermark-hr {
        border: 0;
        height: 1px;
        background-color: hsl(223, 20%, 30%);
        margin-bottom: 15px;
        width: 30%;
        margin-left: auto;
        margin-right: auto;
      }
      .watermark-detailed-modern p {
        font-size: 12px;
        color: hsl(215, 20%, 55%); /* Muted watermark text */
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
       .report-header-detailed-simple hr.title-hr { /* Changed from hr to hr.title-hr */
        border: 0;
        height: 1px;
        background-color: #DDDDDD;
        margin-top: 10px;
        margin-bottom: 15px;
      }
      .report-table-wrapper-simple { /* Added for consistency, though might not be strictly needed for simple */
         /* No special wrapper styles for simple light, direct table styling */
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
      }
      .watermark-detailed-simple hr.watermark-hr { /* Changed from hr to hr.watermark-hr */
        border: 0;
        height: 1px;
        background-color: #EEEEEE;
        margin-bottom: 10px;
        width: 50%;
        margin-left: auto;
        margin-right: auto;
      }
      .watermark-detailed-simple p { /* Added p tag for watermark text */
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
        <div ref={ref} className={`font-sans ${containerClass}`} style={{ backgroundColor: isModern ? 'hsl(222, 47%, 11%)' : '#ffffff' }}>
          <style jsx global>{stylesToApply}</style>
          <div className={headerClass}>
            <h1>Detailed Transaction Report</h1>
            <h5>Period: {formattedDateRange}</h5>
            <h5>Currency: {currency}</h5>
            <hr className="title-hr"/>
          </div>
          <p className="py-10 text-center" style={{color: isModern ? 'hsl(215, 20%, 65%)' : '#555555'}}>No transactions to display for the selected criteria.</p>
          <div className={watermarkClass}>
            <hr className="watermark-hr"/>
            <p>Expense tracker by Hamza Munir</p>
          </div>
        </div>
      );
    }

    return (
      <div ref={ref} className={`font-sans ${containerClass}`} style={{ backgroundColor: isModern ? 'hsl(222, 47%, 11%)' : '#ffffff' }}>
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

