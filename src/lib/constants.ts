
import type { LucideIcon } from 'lucide-react';
import { LayoutDashboard, ListChecks, Target, BarChart3, Settings, Download, Sparkles } from 'lucide-react'; // Added Sparkles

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
  { label: 'AI Insights', href: '/ai-insights', icon: Sparkles }, // Added AI Insights
  { label: 'Settings', href: '/settings', icon: Settings },
];

export const APP_NAME = 'BudgetFlow';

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
