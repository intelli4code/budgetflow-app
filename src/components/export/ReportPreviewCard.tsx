
'use client';

import * as React from 'react';
import { formatCurrency } from "@/lib/utils";
import type { Transaction } from "@/types";
import { format, parseISO } from 'date-fns';
import type { DateRange } from 'react-day-picker';

interface ReportPreviewCardProps {
  transactions: Transaction[];
  dateRange?: DateRange;
  currency: string;
}

const getSummaryReportStyles = () => `
  /* Custom font for better aesthetics */
  @import url('https://fonts.googleapis.com/css2?family=Inter:wght@300;400;600;700&display=swap');

  .summary-report-root-container {
    font-family: 'Inter', sans-serif;
    background-color: #f3f4f6 !important; /* Light gray page background */
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: flex-start;
    padding: 2rem;
    width: 100%; /* Should be controlled by html2canvas width option */
    min-height: 600px; /* Ensure enough height for typical summary */
    box-sizing: border-box;
    position: relative;
  }

  .watermark-overlay-summary {
    position: absolute; /* Relative to .summary-report-root-container */
    top: 0;
    left: 0;
    width: 100%;
    height: 100%;
    display: flex;
    align-items: center;
    justify-content: center;
    z-index: 1;
    pointer-events: none;
    overflow: hidden;
  }

  .watermark-text-summary {
    font-family: 'Inter', sans-serif;
    font-weight: bold;
    color: rgba(0, 0, 0, 0.08) !important;
    text-align: center;
    line-height: 1.2;
    white-space: nowrap;
    transform: rotate(-45deg) scale(1.5);
    font-size: 6vw; /* Adjusted based on typical capture width for summary (e.g. 500-600px) */
    opacity: 1 !important;
  }

  .watermark-subtext-summary {
    font-size: 0.3em;
    color: rgba(0, 0, 0, 0.04) !important;
    display: block;
    font-weight: normal;
  }

  .summary-report-main-content-card {
    max-width: 36rem; /* approx 576px, suitable for summary */
    width: 100%;
    background-color: #ffffff !important;
    box-shadow: 0 10px 15px -3px rgba(0,0,0,0.1), 0 4px 6px -2px rgba(0,0,0,0.05); /* shadow-lg */
    border-radius: 0.5rem; /* rounded-lg */
    padding: 2rem; /* p-8 */
    margin-top: 1rem;
    margin-bottom: 1rem;
    position: relative;
    z-index: 2;
    box-sizing: border-box;
  }
  
  .summary-report-title-section {
    margin-bottom: 2rem; /* mb-8 */
    text-align: center;
  }
  .summary-report-title-section h1 {
    font-size: 1.875rem; /* text-3xl */
    line-height: 2.25rem;
    font-weight: 700; /* font-bold */
    color: #1f2937 !important; /* text-gray-800 */
    margin-bottom: 0.5rem; /* mb-2 */
  }
  .summary-report-title-section .period-text {
    font-size: 1rem; /* text-base */
    line-height: 1.5rem;
    color: #4b5563 !important; /* text-gray-600 */
  }

  .summary-item {
    display: flex;
    justify-content: space-between;
    align-items: center;
    padding: 0.75rem 0; /* py-3 */
    border-bottom: 1px solid #e5e7eb; /* border-gray-200 */
  }
  .summary-item:last-child {
    border-bottom: none;
  }
  .summary-item-label {
    font-size: 0.875rem; /* text-sm */
    font-weight: 500; /* font-medium */
    color: #374151 !important; /* text-gray-700 */
  }
  .summary-item-value {
    font-size: 0.875rem; /* text-sm */
    font-weight: 600; /* font-semibold */
  }
  .summary-item-value.income {
    color: #16a34a !important; /* green-600 */
  }
  .summary-item-value.expense {
    color: #dc2626 !important; /* red-600 */
  }
  .summary-item-value.net-positive {
    color: #15803d !important; /* green-700 */
    font-size: 1rem; /* text-base for emphasis */
  }
  .summary-item-value.net-negative {
    color: #b91c1c !important; /* red-700 */
    font-size: 1rem; /* text-base for emphasis */
  }

  .summary-report-footer-notes {
    margin-top: 2rem; /* mt-8 */
    color: #4b5563 !important; /* text-gray-600 */
    font-size: 0.8125rem; /* Slightly smaller text-sm */
    line-height: 1.25rem;
    text-align: center;
  }
`;


const ReportPreviewCard = React.forwardRef<HTMLDivElement, ReportPreviewCardProps>(
  ({ transactions, dateRange, currency }, ref) => {
    
    const reportStyles = getSummaryReportStyles();

    const { totalIncome, totalExpenses, netBalance } = React.useMemo(() => {
      let income = 0;
      let expenses = 0;

      const filteredTransactions = transactions.filter(t => {
        if (!dateRange || !dateRange.from || !dateRange.to) return true;
        const transactionDate = parseISO(t.date);
        return transactionDate >= dateRange.from && transactionDate <= dateRange.to;
      });
      
      filteredTransactions.forEach(t => {
        if (t.type === 'income') {
          income += t.amount;
        } else {
          expenses += t.amount;
        }
      });
      return { totalIncome: income, totalExpenses: expenses, netBalance: income - expenses };
    }, [transactions, dateRange]);

    const formattedDateRange = dateRange && dateRange.from && dateRange.to
      ? `${format(dateRange.from, 'MMMM d, yyyy')} to ${format(dateRange.to, 'MMMM d, yyyy')}`
      : 'All Time';

    return (
      <div ref={ref} className="summary-report-root-container">
        <style dangerouslySetInnerHTML={{ __html: reportStyles }} />
        
        <div className="watermark-overlay-summary">
            <div className="watermark-text-summary">
                EXPENSE TRACKER
                <span className="watermark-subtext-summary">By Hamza Munir</span>
            </div>
        </div>

        <div className="summary-report-main-content-card">
            <div className="summary-report-title-section">
                <h1>Financial Summary</h1>
                <p className="period-text">For the period of {formattedDateRange}</p>
            </div>

            <div className="space-y-2">
                <div className="summary-item">
                  <span className="summary-item-label">Total Income:</span>
                  <span className="summary-item-value income">{formatCurrency(totalIncome, currency)}</span>
                </div>
                <div className="summary-item">
                  <span className="summary-item-label">Total Expenses:</span>
                  <span className="summary-item-value expense">{formatCurrency(totalExpenses, currency)}</span>
                </div>
                <div className="summary-item" style={{ paddingTop: '1rem', borderTop: '2px solid #e5e7eb', marginTop:'0.5rem' }}>
                  <span className="summary-item-label" style={{ fontWeight: '700', fontSize: '1rem'}}>Net Balance:</span>
                  <span className={`summary-item-value ${netBalance >= 0 ? 'net-positive' : 'net-negative'}`}>
                    {formatCurrency(netBalance, currency)}
                  </span>
                </div>
            </div>
            
            <div className="summary-report-footer-notes">
                <p>This report summarizes your income and expenses for the specified period.</p>
                <p>Generated by BudgetFlow - Expense Tracker by Hamza Munir.</p>
            </div>
        </div>
      </div>
    );
  }
);
ReportPreviewCard.displayName = 'ReportPreviewCard';

export default ReportPreviewCard;

    