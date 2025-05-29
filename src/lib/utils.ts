
import { clsx, type ClassValue } from "clsx"
import { twMerge } from "tailwind-merge"

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}

/**
 * Formats a number as a currency string according to the user's locale and specified currency code.
 * @param amount The number to format.
 * @param currencyCode The ISO 4217 currency code (e.g., 'USD', 'EUR', 'INR'). Defaults to 'USD'.
 * @param options Optional Intl.NumberFormatOptions to customize formatting (e.g., notation: 'compact').
 * @returns A localized currency string.
 */
export function formatCurrency(
  amount: number,
  currencyCode: string = 'USD',
  options?: Intl.NumberFormatOptions
): string {
  try {
    const defaultOptions: Intl.NumberFormatOptions = {
      style: 'currency',
      currency: currencyCode,
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    };
    const formatter = new Intl.NumberFormat(undefined, { ...defaultOptions, ...options });
    return formatter.format(amount);
  } catch (error) {
    console.warn(`Failed to format currency for code ${currencyCode}. Falling back to simple formatting. Error: ${error instanceof Error ? error.message : String(error)}`);
    // Basic fallback
    const symbol = currencyCode === 'INR' ? '₹' : currencyCode === 'EUR' ? '€' : currencyCode === 'GBP' ? '£' : '$';
    let formattedAmount = amount.toFixed(2);
    if (options?.notation === 'compact' && amount >= 1000) {
        if (amount >= 1000000) {
            formattedAmount = (amount / 1000000).toFixed(1) + 'M';
        } else {
            formattedAmount = (amount / 1000).toFixed(1) + 'K';
        }
    }
    return `${symbol}${formattedAmount}`;
  }
}
