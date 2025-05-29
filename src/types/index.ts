
export type TransactionType = 'income' | 'expense';

export interface Transaction {
  id: string; // Firestore document ID
  userId: string;
  amount: number;
  date: string; // ISO string (e.g., new Date().toISOString())
  categoryId: string; // This will store the category NAME for now
  description: string;
  type: TransactionType;
  paymentMethod?: string;
  photoUrl?: string | null; // URL of the uploaded receipt image or null
  location?: string;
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
  categoryId?: string | null; // This will store the category NAME for now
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

export interface UserSettings {
  notifications: NotificationSettings;
  appearance?: AppearanceSettings;
  currency?: string; // e.g., 'USD', 'EUR', 'GBP'
  updatedAt?: string; // ISO string for when settings were last updated
  // other settings can be added here
}

