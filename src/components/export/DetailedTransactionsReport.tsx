
'use client';

import * as React from 'react';
import type { Transaction } from "@/types";
import { formatCurrency } from "@/lib/utils";
import { format, parseISO } from 'date-fns';
import type { DateRange } from 'react-day-picker';
import { Briefcase, TrendingUp, TrendingDown, CreditCard, MapPin } from 'lucide-react'; // Added icons

interface DetailedTransactionsReportProps {
  transactions: Transaction[];
  currency: string;
  dateRange?: DateRange;
}

// Define colors based on your theme (can be HSL or HEX)
// These are conceptual and should align with your globals.css if possible,
// but for html2canvas, direct values are often more reliable.
const THEME_COLORS = {
  background: '#F7FAFC', // Very light gray, almost white
  cardBackground: '#FFFFFF',
  textPrimary: '#2D3748', // Dark gray
  textSecondary: '#718096', // Medium gray
  accentBlue: '#3182CE', // A pleasant blue
  income: '#38A169', // Green
  expense: '#E53E3E', // Red
  borderLight: '#E2E8F0',
  shadow: '0 4px 6px -1px rgba(0, 0, 0, 0.1), 0 2px 4px -1px rgba(0, 0, 0, 0.06)',
};

const getReportStyles = () => `
  .report-canvas-container {
    font-family: system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, "Noto Sans", sans-serif, "Apple Color Emoji", "Segoe UI Emoji", "Segoe UI Symbol", "Noto Color Emoji";
    color: ${THEME_COLORS.textPrimary};
    background-color: ${THEME_COLORS.background} !important;
    padding: 24px; /* Increased padding */
    width: 100%;
    max-width: 800px; /* Maintain a reasonable width for readability */
    margin: 0 auto;
    box-sizing: border-box;
  }
  .report-header {
    text-align: center;
    margin-bottom: 32px; /* More space after header */
  }
  .report-header h1 {
    font-size: 28px; /* Slightly larger */
    font-weight: 600; /* Semi-bold */
    color: ${THEME_COLORS.accentBlue};
    margin-bottom: 8px;
  }
  .report-header h5 {
    font-size: 14px;
    color: ${THEME_COLORS.textSecondary};
    margin: 4px 0;
    font-weight: 400;
  }
  .report-header hr {
    border: 0;
    height: 1px;
    background-color: ${THEME_COLORS.borderLight};
    margin-top: 16px;
    margin-bottom: 24px;
  }
  .transactions-grid {
    display: grid;
    grid-template-columns: repeat(auto-fill, minmax(300px, 1fr)); /* Responsive grid */
    gap: 20px; /* Space between cards */
  }
  .transaction-card {
    background-color: ${THEME_COLORS.cardBackground} !important;
    border-radius: 8px; /* Softer radius */
    border: 1px solid ${THEME_COLORS.borderLight};
    box-shadow: ${THEME_COLORS.shadow};
    padding: 20px; /* Good padding inside card */
    display: flex;
    flex-direction: column;
    gap: 12px; /* Space between elements in card */
  }
  .transaction-card .date {
    font-size: 12px;
    color: ${THEME_COLORS.textSecondary};
    text-align: right;
  }
  .transaction-card .description {
    font-size: 18px; /* Clear description */
    font-weight: 500; /* Medium weight */
    color: ${THEME_COLORS.textPrimary};
    line-height: 1.4;
  }
  .transaction-card .amount {
    font-size: 22px; /* Prominent amount */
    font-weight: 700; /* Bold */
    text-align: left; /* Align amount to the left */
  }
  .transaction-card .amount-income {
    color: ${THEME_COLORS.income} !important;
  }
  .transaction-card .amount-expense {
    color: ${THEME_COLORS.expense} !important;
  }
  .transaction-card .category-badge {
    background-color: ${THEME_COLORS.accentBlue} !important;
    color: white !important;
    font-size: 10px;
    padding: 4px 8px;
    border-radius: 12px;
    text-transform: uppercase;
    font-weight: 500;
    display: inline-block; /* Fit content */
  }
  .transaction-card .type-indicator {
    display: flex;
    align-items: center;
    font-size: 12px;
    font-weight: 500;
  }
  .transaction-card .type-indicator svg {
    width: 14px;
    height: 14px;
    margin-right: 6px;
  }
  .transaction-card .details-row {
    display: flex;
    justify-content: space-between;
    align-items: center;
    margin-top: 8px;
  }
  .transaction-card .optional-info {
    font-size: 11px;
    color: ${THEME_COLORS.textSecondary};
    display: flex;
    align-items: center;
    gap: 4px; /* Small gap for icon and text */
  }
   .transaction-card .optional-info svg {
    width: 12px;
    height: 12px;
  }
  .watermark {
    text-align: center;
    margin-top: 40px; /* More space before watermark */
    padding-top: 20px;
    border-top: 1px solid ${THEME_COLORS.borderLight};
    font-size: 12px;
    color: ${THEME_COLORS.textSecondary};
  }
  .no-transactions-message {
    text-align: center;
    padding: 40px 20px;
    font-size: 16px;
    color: ${THEME_COLORS.textSecondary};
    background-color: ${THEME_COLORS.cardBackground};
    border: 1px dashed ${THEME_COLORS.borderLight};
    border-radius: 8px;
  }
`;

const DetailedTransactionsReport = React.forwardRef<HTMLDivElement, DetailedTransactionsReportProps>(
  ({ transactions, currency, dateRange }, ref) => {
    const formattedDateRange = dateRange && dateRange.from && dateRange.to
      ? `${format(dateRange.from, 'PP')} - ${format(dateRange.to, 'PP')}`
      : 'All Time';

    const stylesToApply = getReportStyles();

    return (
      <div ref={ref} className="report-canvas-container" style={{ backgroundColor: THEME_COLORS.background }}>
        <style jsx global>{`
          @media print {
            body { -webkit-print-color-adjust: exact; print-color-adjust: exact; }
          }
          ${stylesToApply}
        `}</style>
        <div className="report-header">
          <h1>Detailed Transaction Report</h1>
          <h5>Period: {formattedDateRange}</h5>
          <h5>Currency: {currency}</h5>
          <hr />
        </div>

        {transactions && transactions.length > 0 ? (
          <div className="transactions-grid">
            {transactions.map((t) => (
              <div key={t.id} className="transaction-card">
                <div className="date">{format(parseISO(t.date), 'MMM dd, yyyy')}</div>
                <div className="description">{t.description}</div>
                <div className={`amount ${t.type === 'expense' ? 'amount-expense' : 'amount-income'}`}>
                  {t.type === 'expense' ? '-' : '+'}{formatCurrency(t.amount, currency)}
                </div>
                <div className="details-row">
                  <span className="category-badge">{t.categoryId}</span>
                  <div className={`type-indicator ${t.type === 'expense' ? 'text-red-600' : 'text-green-600'}`}>
                    {t.type === 'income' ? 
                        <TrendingUp strokeWidth={2} /> : 
                        <TrendingDown strokeWidth={2} />
                    }
                    {t.type.charAt(0).toUpperCase() + t.type.slice(1)}
                  </div>
                </div>
                {(t.paymentMethod || t.location) && (
                  <div className="details-row" style={{ marginTop: '12px', borderTop: `1px solid ${THEME_COLORS.borderLight}`, paddingTop: '12px' }}>
                    {t.paymentMethod && (
                      <div className="optional-info">
                        <CreditCard /> {t.paymentMethod}
                      </div>
                    )}
                    {t.location && (
                      <div className="optional-info">
                        <MapPin /> {t.location}
                      </div>
                    )}
                  </div>
                )}
              </div>
            ))}
          </div>
        ) : (
          <div className="no-transactions-message">
            No transactions to display for the selected criteria.
          </div>
        )}

        <div className="watermark">
          <p>Expense tracker by Hamza Munir</p>
        </div>
      </div>
    );
  }
);

DetailedTransactionsReport.displayName = 'DetailedTransactionsReport';
export default DetailedTransactionsReport;
    