
import type { LucideIcon } from 'lucide-react';
import { LayoutDashboard, ListChecks, Target, BarChart3, Settings, Download } from 'lucide-react';

export interface NavItem {
  label: string;
  href: string;
  icon: LucideIcon;
}

export const NAV_ITEMS: NavItem[] = [
  { label: 'Dashboard', href: '/', icon: LayoutDashboard },
  { label: 'Transactions', href: '/transactions', icon: ListChecks },
  { label: 'Budgets', href: '/budgets', icon: Target },
  { label: 'Analysis', href: '/analysis', icon: BarChart3 },
  { label: 'Export', href: '/export', icon: Download },
  { label: 'Settings', href: '/settings', icon: Settings },
];

export const APP_NAME = 'BudgetFlow';

export const MAX_FILE_SIZE_MB = 10; // For receipts/general uploads
export const MAX_FILE_SIZE_BYTES = MAX_FILE_SIZE_MB * 1024 * 1024;

export const MAX_PROFILE_PIC_SIZE_MB = 1; // Specific for profile pictures
export const MAX_PROFILE_PIC_SIZE_BYTES = MAX_PROFILE_PIC_SIZE_MB * 1024 * 1024;


export const SUPPORTED_CURRENCIES = [
  { code: 'USD', name: 'US Dollar', symbol: '$' },
  { code: 'EUR', name: 'Euro', symbol: '€' },
  { code: 'GBP', name: 'British Pound', symbol: '£' },
  { code: 'JPY', name: 'Japanese Yen', symbol: '¥' },
  { code: 'CAD', name: 'Canadian Dollar', symbol: 'CA$' },
  { code: 'AUD', name: 'Australian Dollar', symbol: 'A$' },
  { code: 'INR', name: 'Indian Rupee', symbol: '₹' },
  { code: 'PKR', name: 'Pakistani Rupee', symbol: '₨' },
];
