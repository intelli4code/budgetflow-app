
export type TransactionType = 'income' | 'expense';

export interface RecurrenceSettings {
  isRecurring: boolean;
  frequency: 'daily' | 'weekly' | 'bi-weekly' | 'monthly' | 'yearly';
  endDate?: string | null; // ISO string
  nextDueDate?: string | null; // ISO string, for potential future automation
}

export interface Transaction {
  id: string; // Firestore document ID
  userId: string;
  amount: number;
  date: string; // ISO string (e.g., new Date().toISOString())
  categoryId: string; // This will store the category NAME
  description: string;
  type: TransactionType;
  paymentMethod?: string;
  location?: string;
  tags?: string[];
  recurrence?: RecurrenceSettings | null;
  createdAt: string; // ISO string
  updatedAt: string; // ISO string
}

// Represents a user-defined category
export interface Category {
  id: string; // Firestore document ID
  userId: string;
  name: string;
  type: TransactionType; // 'income' | 'expense'
  createdAt: string; // ISO string
  updatedAt: string; // ISO string
}

// Data for adding a new category via forms/API
export interface NewCategoryData {
  name: string;
  type: TransactionType;
}

export type BudgetType = 'monthly' | 'savings_goal' | 'one_time';

export interface Budget {
  id: string; // Firestore document ID
  userId: string;
  name: string;
  categoryId?: string | null; // This will store the category NAME
  amountBudgeted: number;
  currentSpent: number;
  startDate: string; // ISO string
  endDate?: string | null; // ISO string
  type: BudgetType;
  createdAt: string; // ISO string
  updatedAt: string; // ISO string
}

export type AccountType = 'cash' | 'bank_account' | 'credit_card' | 'savings_account';

export interface Account {
  id: string;
  userId: string;
  name: string;
  balance: number;
  type: AccountType;
  createdAt: string; // ISO string
  updatedAt: string; // ISO string
}

// For AI categorization
export interface PastTransaction {
  description: string;
  category: string;
}

// Financial Goal Types
export interface Goal {
  id: string; // Firestore document ID
  userId: string;
  name: string;
  targetAmount: number;
  currentAmount: number;
  targetDate?: string | null; // ISO string
  notes?: string;
  icon?: string; // Lucide icon name string e.g. "Award", "TrendingUp"
  createdAt: string; // ISO string
  updatedAt: string; // ISO string
}
export type FirestoreGoalData = Omit<Goal, 'id' | 'userId'>;


// For AI Subscription Detection
export interface DetectedSubscription {
  name: string;
  estimatedAmount: number;
  currency: string;
  frequency: 'monthly' | 'yearly' | 'weekly' | 'unknown';
  transactions: Array<{ id: string; date: string; amount: number; description: string }>;
}

export interface SubscriptionDetectionInput {
  transactions: Array<{ id: string; date: string; amount: number; description: string; type: TransactionType }>;
  currency: string;
  currentDate: string; // ISO Date
}

export interface SubscriptionDetectionOutput {
  suspectedSubscriptions: DetectedSubscription[];
}


// Utility type for data being sent to Firestore (omits id, userId is handled by path)
export type FirestoreTransactionData = Omit<Transaction, 'id' | 'userId'>;
export type FirestoreBudgetData = Omit<Budget, 'id' | 'userId'>;
export type FirestoreCategoryData = Omit<Category, 'id' | 'userId'>;


// Settings Types
export interface NotificationSettings {
  budgetAlerts: boolean;
  billReminders: boolean;
  dailySummary: boolean;
}

export interface AppearanceSettings {
  theme: 'light' | 'dark' | 'system';
}

export interface DashboardWidgetSettings {
  showSpendingSummary: boolean;
  showBudgetProgress: boolean;
  showNetBalance: boolean;
  showRecentTransactions: boolean;
  showTopCategories: boolean;
  selectedDashboardMonth?: string | null; // YYYY-MM format, or null for current month
}

export interface UserSettings {
  notifications: NotificationSettings;
  appearance?: AppearanceSettings;
  currency?: string; // e.g., 'USD', 'EUR', 'GBP'
  dashboardSettings?: DashboardWidgetSettings;
  updatedAt?: string; // ISO string for when settings were last updated
}

// For Data Export/Import
export interface UserExportData {
  transactions: Omit<Transaction, 'id' | 'userId'>[];
  budgets: Omit<Budget, 'id' | 'userId'>[];
  goals: Omit<Goal, 'id' | 'userId'>[];
  categories: Omit<Category, 'id' | 'userId'>[];
  settings: Omit<UserSettings, 'updatedAt'>;
  exportDate: string; // ISO string
  appVersion?: string; // Optional app version
}
