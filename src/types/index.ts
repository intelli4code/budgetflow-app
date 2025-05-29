
export type TransactionType = 'income' | 'expense';

export interface Transaction {
  id: string; // Firestore document ID
  userId: string;
  amount: number;
  date: string; // ISO string (e.g., new Date().toISOString())
  categoryId: string;
  description: string;
  type: TransactionType;
  paymentMethod?: string;
  photoUrl?: string | null; // URL of the uploaded receipt image or null
  location?: string;
  createdAt: string; // ISO string
  updatedAt: string; // ISO string
}

export interface Category {
  id: string;
  userId:string;
  name: string;
  icon?: string; // Lucide icon name or SVG path
  color?: string; // Hex color
  type: TransactionType | 'transfer'; // Can be income, expense, or transfer (for future use)
  isCustom: boolean;
  parentId?: string | null;
  createdAt: string; // ISO string
  updatedAt: string; // ISO string
}

export type BudgetType = 'monthly' | 'savings_goal' | 'one_time';

export interface Budget {
  id: string; // Firestore document ID
  userId: string;
  name: string;
  categoryId?: string | null;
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

// For AI categorization (remains the same)
export interface PastTransaction {
  description: string;
  category: string;
}

// Utility type for data being sent to Firestore (omits id, userId is handled by path)
export type FirestoreTransactionData = Omit<Transaction, 'id' | 'userId'>;
export type FirestoreBudgetData = Omit<Budget, 'id' | 'userId'>;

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
  appearance?: AppearanceSettings; // Optional for now, as theme is client-side first
  // other settings can be added here
}
