
export type TransactionType = 'income' | 'expense';

export interface Transaction {
  id: string;
  userId: string;
  amount: number;
  date: string; // ISO string
  categoryId: string;
  description: string;
  type: TransactionType;
  paymentMethod?: string;
  photoUrl?: string;
  location?: string; // or a more complex GeoJSON object
  createdAt: string; // ISO string
  updatedAt: string; // ISO string
}

export interface Category {
  id: string;
  userId:string;
  name: string;
  icon?: string; // Lucide icon name or SVG path
  color?: string; // Hex color
  type: TransactionType | 'transfer'; // To differentiate between income/expense categories
  isCustom: boolean;
  parentId?: string | null; // For sub-categories
  createdAt: string; // ISO string
  updatedAt: string; // ISO string
}

export type BudgetType = 'monthly' | 'savings_goal' | 'one_time';

export interface Budget {
  id: string;
  userId: string;
  name: string;
  categoryId?: string | null; // Optional: if null, it's an overall budget
  amountBudgeted: number;
  currentSpent: number;
  startDate: string; // ISO string
  endDate?: string | null; // ISO string, null for ongoing savings goals or default monthly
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
