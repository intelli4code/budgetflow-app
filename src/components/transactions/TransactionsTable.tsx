'use client';

import * as _React from 'react'; // Use _React to avoid conflict if React is globally available
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuLabel, DropdownMenuSeparator, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { MoreHorizontal, Edit3, Trash2, Filter } from "lucide-react";
import type { Transaction } from "@/types";
import { format, parseISO } from "date-fns";
import { Input } from '../ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '../ui/select';

interface TransactionsTableProps {
  transactions: Transaction[];
}

const ALL_CATEGORIES_VALUE = "_ALL_CATEGORIES_"; // Special value for "All Categories"

export default function TransactionsTable({ transactions: initialTransactions }: TransactionsTableProps) {
  const [transactions, setTransactions] = _React.useState(initialTransactions);
  const [filterDate, setFilterDate] = _React.useState('');
  const [filterCategory, setFilterCategory] = _React.useState(''); // This will be "" for "All Categories"
  const [searchTerm, setSearchTerm] = _React.useState('');


  const handleDelete = (id: string) => {
    // Implement actual delete logic here
    console.log("Deleting transaction:", id);
    setTransactions(transactions.filter(t => t.id !== id));
  };
  
  const handleEdit = (id: string) => {
    // Implement actual edit logic here (e.g., navigate to edit page or open modal)
    console.log("Editing transaction:", id);
  };

  const handleCategoryFilterChange = (selectedValue: string) => {
    if (selectedValue === ALL_CATEGORIES_VALUE) {
      setFilterCategory(""); // Set to empty string for actual filtering logic
    } else {
      setFilterCategory(selectedValue);
    }
  };

  const filteredTransactions = _React.useMemo(() => {
    return transactions
      .filter(transaction => {
        const transactionDate = format(parseISO(transaction.date), 'yyyy-MM-dd');
        return filterDate ? transactionDate === filterDate : true;
      })
      .filter(transaction => filterCategory ? transaction.categoryId === filterCategory : true) // filterCategory="" means no category filter
      .filter(transaction => transaction.description.toLowerCase().includes(searchTerm.toLowerCase()));
  }, [transactions, filterDate, filterCategory, searchTerm]);

  const uniqueCategories = _React.useMemo(() => {
    const categories = new Set(initialTransactions.map(t => t.categoryId));
    return Array.from(categories);
  }, [initialTransactions]);


  return (
    <div className="space-y-4">
        <div className="flex flex-col sm:flex-row gap-2 items-center p-4 border rounded-lg bg-card">
            <Input
                type="text"
                placeholder="Search descriptions..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="max-w-xs"
            />
            <Input
                type="date"
                value={filterDate}
                onChange={(e) => setFilterDate(e.target.value)}
                className="max-w-xs"
            />
            <Select 
              value={filterCategory === "" ? ALL_CATEGORIES_VALUE : filterCategory} 
              onValueChange={handleCategoryFilterChange}
            >
                <SelectTrigger className="max-w-xs">
                    <SelectValue placeholder="Filter by category" />
                </SelectTrigger>
                <SelectContent>
                    <SelectItem value={ALL_CATEGORIES_VALUE}>All Categories</SelectItem>
                    {uniqueCategories.map(category => (
                        <SelectItem key={category} value={category}>{category}</SelectItem>
                    ))}
                </SelectContent>
            </Select>
             <Button variant="ghost" onClick={() => {setSearchTerm(''); setFilterDate(''); setFilterCategory('');}}>
                Clear Filters
            </Button>
        </div>

      <div className="rounded-lg border shadow-sm bg-card">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Date</TableHead>
              <TableHead>Description</TableHead>
              <TableHead>Category</TableHead>
              <TableHead>Type</TableHead>
              <TableHead className="text-right">Amount</TableHead>
              <TableHead className="text-center">Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {filteredTransactions.length > 0 ? (
              filteredTransactions.map((transaction) => (
                <TableRow key={transaction.id}>
                  <TableCell>{format(parseISO(transaction.date), "MMM d, yyyy")}</TableCell>
                  <TableCell className="font-medium">{transaction.description}</TableCell>
                  <TableCell>
                    <Badge variant="secondary">{transaction.categoryId}</Badge>
                  </TableCell>
                  <TableCell>
                    <Badge variant={transaction.type === 'income' ? 'default' : 'outline'}
                           className={transaction.type === 'income' ? 'bg-accent text-accent-foreground' : ''}
                    >
                      {transaction.type}
                    </Badge>
                  </TableCell>
                  <TableCell className={`text-right font-semibold ${transaction.type === 'income' ? 'text-green-600' : 'text-red-600'}`}>
                    {transaction.type === 'income' ? '+' : '-'}${transaction.amount.toFixed(2)}
                  </TableCell>
                  <TableCell className="text-center">
                    <DropdownMenu>
                      <DropdownMenuTrigger asChild>
                        <Button variant="ghost" className="h-8 w-8 p-0">
                          <span className="sr-only">Open menu</span>
                          <MoreHorizontal className="h-4 w-4" />
                        </Button>
                      </DropdownMenuTrigger>
                      <DropdownMenuContent align="end">
                        <DropdownMenuLabel>Actions</DropdownMenuLabel>
                        <DropdownMenuItem onClick={() => handleEdit(transaction.id)}>
                          <Edit3 className="mr-2 h-4 w-4" /> Edit
                        </DropdownMenuItem>
                        <DropdownMenuItem onClick={() => handleDelete(transaction.id)} className="text-red-600 focus:text-red-600 focus:bg-red-50">
                          <Trash2 className="mr-2 h-4 w-4" /> Delete
                        </DropdownMenuItem>
                      </DropdownMenuContent>
                    </DropdownMenu>
                  </TableCell>
                </TableRow>
              ))
            ) : (
              <TableRow>
                <TableCell colSpan={6} className="h-24 text-center">
                  No transactions found.
                </TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>
      </div>
    </div>
  );
}
