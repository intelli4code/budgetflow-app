
import type { LucideIcon } from 'lucide-react';
import { LayoutDashboard, ListChecks, Target, BarChart3, Settings, Receipt } from 'lucide-react';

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
  { label: 'Settings', href: '/settings', icon: Settings },
];

export const APP_NAME = 'BudgetFlow';

export const CATEGORY_SUGGESTIONS = [
  "Food & Drinks", "Shopping", "Housing", "Transportation", "Vehicle", 
  "Life & Entertainment", "Communication, PC", "Financial expenses", 
  "Investments", "Income", "Others"
];

export const MAX_FILE_SIZE_MB = 10;
export const MAX_FILE_SIZE_BYTES = MAX_FILE_SIZE_MB * 1024 * 1024;
