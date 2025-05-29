'use client';

import PageHeader from "@/components/shared/PageHeader";
import TransactionsTable from "@/components/transactions/TransactionsTable";
import { Button } from "@/components/ui/button";
import { PlusCircle } from "lucide-react";
import Link from "next/link";
import type { Transaction } from "@/types";

// Mock data for demonstration
const mockTransactions: Transaction[] = [
  { id: '1', userId: 'user1', amount: 50.00, date: '2024-07-20T10:00:00Z', categoryId: 'Food', description: 'Groceries at SuperMart', type: 'expense', paymentMethod: 'Credit Card', createdAt: '2024-07-20T10:00:00Z', updatedAt: '2024-07-20T10:00:00Z' },
  { id: '2', userId: 'user1', amount: 2500.00, date: '2024-07-19T09:00:00Z', categoryId: 'Salary', description: 'Monthly Salary', type: 'income', paymentMethod: 'Bank Transfer', createdAt: '2024-07-19T09:00:00Z', updatedAt: '2024-07-19T09:00:00Z' },
  { id: '3', userId: 'user1', amount: 12.75, date: '2024-07-18T12:30:00Z', categoryId: 'Coffee', description: 'Coffee with client', type: 'expense', paymentMethod: 'Cash', createdAt: '2024-07-18T12:30:00Z', updatedAt: '2024-07-18T12:30:00Z' },
  { id: '4', userId: 'user1', amount: 300.00, date: '2024-07-17T15:00:00Z', categoryId: 'Shopping', description: 'New Shoes', type: 'expense', paymentMethod: 'Credit Card', createdAt: '2024-07-17T15:00:00Z', updatedAt: '2024-07-17T15:00:00Z' },
  { id: '5', userId: 'user1', amount: 70.00, date: '2024-07-16T18:45:00Z', categoryId: 'Utilities', description: 'Electricity Bill', type: 'expense', paymentMethod: 'Bank Transfer', createdAt: '2024-07-16T18:45:00Z', updatedAt: '2024-07-16T18:45:00Z' },
];


export default function TransactionsPage() {
  // In a real app, you would fetch transactions, handle loading states, and errors.
  // const [transactions, setTransactions] = useState<Transaction[]>([]);
  // const [isLoading, setIsLoading] = useState(true);

  // useEffect(() => {
  //   // Fetch transactions
  //   setTransactions(mockTransactions);
  //   setIsLoading(false);
  // }, []);

  // if (isLoading) return <p>Loading transactions...</p>;

  return (
    <div className="container mx-auto space-y-6">
      <PageHeader title="Transactions" description="View and manage your income and expenses.">
        <Button asChild>
          <Link href="/transactions/new">
            <PlusCircle className="mr-2 h-4 w-4" /> Add New Transaction
          </Link>
        </Button>
      </PageHeader>
      
      <TransactionsTable transactions={mockTransactions} />
    </div>
  );
}
