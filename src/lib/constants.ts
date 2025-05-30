
import type { LucideIcon } from 'lucide-react';
import { LayoutDashboard, ListChecks, Target, BarChart3, Settings, Download, Sparkles, Flag } from 'lucide-react'; // Added Sparkles, Flag

export interface NavItem {
  label: string;
  href: string;
  icon: LucideIcon;
}

export const NAV_ITEMS: NavItem[] = [
  { label: 'Dashboard', href: '/', icon: LayoutDashboard },
  { label: 'Transactions', href: '/transactions', icon: ListChecks },
  { label: 'Budgets', href: '/budgets', icon: Target },
  { label: 'Goals', href: '/goals', icon: Flag }, // Added Goals
  { label: 'Analysis', href: '/analysis', icon: BarChart3 },
  { label: 'Export', href: '/export', icon: Download },
  { label: 'AI Insights', href: '/ai-insights', icon: Sparkles },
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

// Max file size for profile pictures (e.g., 1MB)
export const MAX_PROFILE_PIC_SIZE_MB = 1;
export const MAX_PROFILE_PIC_SIZE_BYTES = MAX_PROFILE_PIC_SIZE_MB * 1024 * 1024;

// Max file size for receipts (e.g., 10MB)
export const MAX_FILE_SIZE_MB = 10;
export const MAX_FILE_SIZE_BYTES = MAX_FILE_SIZE_MB * 1024 * 1024;

export const GOAL_ICONS = [
    "Award", "Briefcase", "Car", "Coins", "CreditCard", "DollarSign", "Gift", 
    "GraduationCap", "Heart", "Home", "Landmark", "Palette", "Plane", 
    "Save", "ShoppingBag", "Smile", "Star", "TrendingUp", "Wallet", "PiggyBank"
];

export const RECURRENCE_FREQUENCIES: RecurrenceSettings['frequency'][] = [
    'daily', 'weekly', 'bi-weekly', 'monthly', 'yearly'
];
export const RECURRENCE_FREQUENCY_LABELS: Record<RecurrenceSettings['frequency'], string> = {
    daily: "Daily",
    weekly: "Weekly",
    'bi-weekly': "Bi-Weekly",
    monthly: "Monthly",
    yearly: "Yearly",
};
