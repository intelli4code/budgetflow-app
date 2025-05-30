
'use client';

import * as React from 'react';
import type { Transaction } from "@/types";
import { formatCurrency } from "@/lib/utils";
import { format, parseISO } from 'date-fns';
import type { DateRange } from 'react-day-picker';
import type { TransactionFilterType } from '@/app/export/page';

interface DetailedTransactionsReportProps {
  transactions: Transaction[];
  currency: string;
  dateRange?: DateRange;
  transactionFilter: TransactionFilterType;
}

const getReportStyles = () => `
  /* Custom font for better aesthetics */
  @import url('https://fonts.googleapis.com/css2?family=Inter:wght@300;400;600;700&display=swap');

  .report-root-container-detailed {
    font-family: 'Inter', sans-serif;
    background-color: #f3f4f6 !important; /* Light gray page background */
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: flex-start;
    padding: 2rem;
    width: 100%; /* Should be controlled by html2canvas width option */
    min-height: 100vh; /* For visual consistency if rendered in DOM */
    box-sizing: border-box;
    position: relative; /* For absolute positioning of watermark relative to this container */
  }

  .watermark-overlay-export {
    position: absolute;
    top: 0;
    left: 0;
    width: 100%;
    height: 100%;
    display: flex;
    align-items: center;
    justify-content: center;
    z-index: 1; /* Content should be below it */
    pointer-events: none;
    overflow: hidden;
  }

  .watermark-text-export {
    font-family: 'Inter', sans-serif;
    font-weight: bold;
    color: rgba(0, 0, 0, 0.08) !important;
    text-align: center;
    line-height: 1.2;
    white-space: nowrap;
    transform: rotate(-45deg) scale(1.5);
    font-size: 6vw;
    opacity: 1 !important;
  }

  .watermark-subtext-export {
    font-size: 0.3em;
    color: rgba(0, 0, 0, 0.04) !important;
    display: block;
    font-weight: normal;
  }

  .report-main-content-card {
    max-width: 56rem; /* approx 896px */
    width: 100%;
    background-color: #ffffff !important;
    box-shadow: 0 10px 15px -3px rgba(0,0,0,0.1), 0 4px 6px -2px rgba(0,0,0,0.05);
    border-radius: 0.5rem; /* rounded-lg */
    padding: 2rem; /* p-8 */
    margin-top: 1rem;
    margin-bottom: 1rem;
    position: relative;
    z-index: 2;
    box-sizing: border-box;
  }
  
  .report-title-section {
    margin-bottom: 2rem; /* mb-8 */
    text-align: center;
  }
  .report-title-section h1 {
    font-size: 2rem; /* Adjusted from 2.25rem for better fit */
    line-height: 2.25rem;
    font-weight: 700; /* font-bold */
    color: #1f2937 !important; /* text-gray-800 */
    margin-bottom: 0.5rem; /* mb-2 */
  }
  .report-title-section .period-text {
    font-size: 1rem; /* Adjusted from 1.125rem */
    line-height: 1.5rem;
    color: #4b5563 !important; /* text-gray-600 */
  }

  .report-info-grid {
    display: grid;
    grid-template-columns: 1fr; /* Default to 1 column */
    gap: 1rem; /* gap-4 */
    margin-bottom: 1.5rem; /* mb-6 */
  }
  @media (min-width: 600px) { /* Smaller breakpoint for 2 columns */
    .report-info-grid {
      grid-template-columns: repeat(2, 1fr);
    }
  }
  .report-info-grid .info-item {
    background-color: #f9fafb !important;
    padding: 0.75rem;
    border-radius: 0.375rem;
    border: 1px solid #e5e7eb !important;
  }
  .report-info-grid label {
    display: block;
    font-size: 0.75rem; /* text-xs */
    line-height: 1rem;
    font-weight: 600; /* font-semibold */
    color: #4b5563 !important; /* text-gray-600 */
    margin-bottom: 0.25rem;
    text-transform: uppercase;
  }
  .report-info-grid .info-value {
    font-size: 0.875rem; /* text-sm */
    color: #1f2937 !important; /* text-gray-800 */
    font-weight: 500;
  }

  .table-container-export {
    overflow-x: auto;
    border-radius: 0.375rem; /* rounded-md */
    border: 1px solid #e5e7eb !important; /* border-gray-200 */
    margin-top: 1rem;
  }
  .styled-table-export {
    width: 100%;
    border-collapse: collapse;
  }
  .styled-table-export th, .styled-table-export td {
    padding: 0.75rem 1rem; /* px-4 py-3 */
    text-align: left;
    border-bottom: 1px solid #e5e7eb !important;
    font-size: 0.875rem; /* text-sm */
    white-space: nowrap;
  }
  .styled-table-export thead {
     background-color: #f9fafb !important; /* bg-gray-50 */
  }
  .styled-table-export th {
    font-weight: 600;
    color: #374151 !important; /* text-gray-700 */
    text-transform: uppercase;
    letter-spacing: 0.05em; /* tracking-wider */
  }
  
  .styled-table-export tbody {
    background-color: #ffffff !important; /* bg-white */
  }
  .styled-table-export td.date-cell,
  .styled-table-export td.category-cell {
    font-weight: 500; /* font-medium */
    color: #111827 !important; /* text-gray-900 */
  }
  .styled-table-export td.description-cell {
    color: #374151 !important; /* text-gray-700 */
    white-space: normal; /* Allow description to wrap */
    min-width: 150px;
  }
  .styled-table-export td.amount-cell {
    text-align: right;
  }
  .styled-table-export td.amount-income {
    color: #15803d !important; /* Tailwind green-700 */
    font-weight: 600;
  }
  .styled-table-export td.amount-expense {
    color: #b91c1c !important; /* Tailwind red-700 */
    font-weight: 600;
  }

  .total-row-export td {
    font-weight: 700 !important;
    background-color: #e0f2fe !important; /* Light blue for total row */
    border-top: 2px solid #90cdf4 !important; /* Stronger top border */
    color: #1f2937 !important;
    font-size: 0.95rem;
  }
  .total-row-export td:first-child {
     text-align: right;
     padding-right: 1rem;
  }
   .total-row-export td:last-child {
     text-align: right;
  }

  .report-footer-notes {
    margin-top: 2rem; /* mt-8 */
    color: #4b5563 !important; /* text-gray-600 */
    font-size: 0.8125rem;
    line-height: 1.25rem;
    text-align: center;
  }
`;

const DetailedTransactionsReport = React.forwardRef<HTMLDivElement, DetailedTransactionsReportProps>(
  ({ transactions, currency, dateRange, transactionFilter }, ref) => {
    
    const reportStyles = getReportStyles();

    const formattedDateRange = dateRange && dateRange.from && dateRange.to
      ? `${format(dateRange.from, 'MMMM d, yyyy')} to ${format(dateRange.to, 'MMMM d, yyyy')}`
      : 'All Time';
    
    const generationDate = format(new Date(), 'MMMM d, yyyy');

    let reportTitleDisplay = "Transaction Report";
    let totalLabel = "NET TOTAL";
    if (transactionFilter === 'income') {
      reportTitleDisplay = "Income Report";
      totalLabel = "TOTAL INCOME";
    } else if (transactionFilter === 'expense') {
      reportTitleDisplay = "Expense Report";
      totalLabel = "TOTAL EXPENSES";
    }

    const totalAmount = transactions.reduce((acc, t) => {
        if (transactionFilter === 'all') {
            return acc + (t.type === 'income' ? t.amount : -t.amount);
        }
        return acc + t.amount; 
    }, 0);
    
    return (
      <div ref={ref} className="report-root-container-detailed">
        <style dangerouslySetInnerHTML={{ __html: reportStyles }} />
        
        <div id="watermark-overlay-export" className="watermark-overlay-export">
            <div className="watermark-text-export">
                EXPENSE TRACKER
                <span className="watermark-subtext-export">By Hamza Munir</span>
            </div>
        </div>

        <div className="report-main-content-card">
            <div className="report-title-section">
                <h1>{reportTitleDisplay}</h1>
                <p className="period-text">For the period of {formattedDateRange}</p>
            </div>

            <div className="report-info-grid">
                <div className="info-item">
                    <label htmlFor="reportTypeInfo">Report Type</label>
                    <div id="reportTypeInfo" className="info-value">{transactionFilter.charAt(0).toUpperCase() + transactionFilter.slice(1)} Transactions</div>
                </div>
                <div className="info-item">
                    <label htmlFor="reportDateInfo">Report Generated</label>
                    <div id="reportDateInfo" className="info-value">{generationDate}</div>
                </div>
            </div>

            <div className="table-container-export">
                <table className="styled-table-export">
                    <thead>
                        <tr>
                            <th>Date</th>
                            <th>Category</th>
                            <th>Description</th>
                            <th>Amount</th>
                        </tr>
                    </thead>
                    <tbody>
                        {transactions && transactions.length > 0 ? (
                            transactions.map((t) => (
                            <tr key={t.id}>
                                <td className="date-cell">{format(parseISO(t.date), 'MMM d, yyyy')}</td>
                                <td className="category-cell">{t.categoryId}</td>
                                <td className="description-cell">{t.description}</td>
                                <td className={`amount-cell ${t.type === 'income' ? 'amount-income' : 'amount-expense'}`}>
                                 {t.type === 'income' ? '+' : ''}{formatCurrency(t.amount, currency)}
                                </td>
                            </tr>
                            ))
                        ) : (
                            <tr>
                                <td colSpan={4} style={{ textAlign: 'center', padding: '2rem', color: '#6b7280' }}>
                                    No transactions match the selected criteria.
                                </td>
                            </tr>
                        )}
                        {transactions && transactions.length > 0 && (
                           <tr className="total-row-export">
                                <td colSpan={3} style={{textAlign: 'right'}}>{totalLabel}:</td>
                                <td className={`amount-cell ${
                                  transactionFilter === 'all' ? (totalAmount >= 0 ? 'amount-income' : 'amount-expense') : 
                                  (transactionFilter === 'income' || totalAmount >=0) ? 'amount-income' : 'amount-expense'
                                }`}>
                                    {transactionFilter === 'all' && totalAmount < 0 ? '-' : ''}
                                    {formatCurrency(transactionFilter === 'all' && totalAmount < 0 ? Math.abs(totalAmount) : totalAmount, currency)}
                                </td>
                            </tr>
                        )}
                    </tbody>
                </table>
            </div>

            <div className="report-footer-notes">
                <p>This report summarizes all selected {transactionFilter === 'all' ? 'transactions' : transactionFilter} for the specified period.</p>
                <p>Generated by BudgetFlow - Expense Tracker by Hamza Munir.</p>
            </div>
        </div>
      </div>
    );
  }
);

DetailedTransactionsReport.displayName = 'DetailedTransactionsReport';
export default DetailedTransactionsReport;

