
'use client';

import * as _React from 'react';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuLabel, DropdownMenuSeparator, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { MoreHorizontal, Edit3, Trash2, Loader2, Eye, ArrowUpDown, ArrowUp, ArrowDown, TagsIcon, Repeat } from "lucide-react"; // Added Repeat
import type { Transaction } from "@/types";
import { format as formatDateFns, parseISO } from "date-fns";
import { Input } from '../ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '../ui/select';
import { useAuth } from '@/contexts/AuthContext';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { deleteTransaction } from '@/lib/firebase/firestore';
import { useToast } from '@/hooks/use-toast';
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from "@/components/ui/alert-dialog";
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { formatCurrency, cn } from '@/lib/utils';


interface TransactionsTableProps {
  transactions: Transaction[];
}

const ALL_CATEGORIES_VALUE = "_ALL_CATEGORIES_";
type SortableColumn = 'date' | 'amount' | null;
type SortDirection = 'asc' | 'desc';

export default function TransactionsTable({ transactions: initialTransactions }: TransactionsTableProps) {
  const { user, currency } = useAuth();
  const queryClient = useQueryClient();
  const { toast } = useToast();
  const router = useRouter();

  const [filterDate, setFilterDate] = _React.useState('');
  const [filterCategory, setFilterCategory] = _React.useState(ALL_CATEGORIES_VALUE);
  const [searchTerm, setSearchTerm] = _React.useState('');
  const [tagFilter, setTagFilter] = _React.useState('');
  const [isDeletingId, setIsDeletingId] = _React.useState<string | null>(null);

  const [minAmountFilter, setMinAmountFilter] = _React.useState('');
  const [maxAmountFilter, setMaxAmountFilter] = _React.useState('');
  const [paymentMethodFilter, setPaymentMethodFilter] = _React.useState('');
  const [sortColumn, setSortColumn] = _React.useState<SortableColumn>('date');
  const [sortDirection, setSortDirection] = _React.useState<SortDirection>('desc');


  const deleteMutation = useMutation({
    mutationFn: (transactionId: string) => {
      if (!user) throw new Error("User not authenticated");
      setIsDeletingId(transactionId);
      return deleteTransaction(user.uid, transactionId);
    },
    onSuccess: (_, transactionId) => {
      toast({ title: "Transaction Deleted", description: "Transaction successfully removed." });
      queryClient.invalidateQueries({ queryKey: ['transactions', user?.uid] });
      queryClient.invalidateQueries({ queryKey: ['dashboardData', user?.uid] });
      queryClient.invalidateQueries({ queryKey: ['budgets', user?.uid] });
      queryClient.invalidateQueries({ queryKey: ['goals', user?.uid] }); // Invalidate goals query
    },
    onError: (error: Error) => {
      toast({ title: "Error Deleting", description: error.message || "Could not delete transaction.", variant: "destructive" });
    },
    onSettled: () => {
      setIsDeletingId(null);
    }
  });

  const handleDelete = (id: string) => {
    deleteMutation.mutate(id);
  };


  const handleEdit = (id: string) => {
    router.push(`/transactions/${id}/edit`);
  };

  const handleSort = (column: SortableColumn) => {
    if (!column) return;
    if (sortColumn === column) {
      setSortDirection(sortDirection === 'asc' ? 'desc' : 'asc');
    } else {
      setSortColumn(column);
      setSortDirection('asc');
    }
  };

  const getSortIcon = (column: SortableColumn) => {
    if (sortColumn !== column) return <ArrowUpDown className="ml-2 h-3 w-3" />;
    if (sortDirection === 'asc') return <ArrowUp className="ml-2 h-3 w-3" />;
    return <ArrowDown className="ml-2 h-3 w-3" />;
  };

  const filteredTransactions = _React.useMemo(() => {
    const minAmount = parseFloat(minAmountFilter);
    const maxAmount = parseFloat(maxAmountFilter);
    const searchTag = tagFilter.trim().toLowerCase();

    return initialTransactions
      .filter(transaction => {
        const transactionDate = formatDateFns(parseISO(transaction.date), 'yyyy-MM-dd');
        return filterDate ? transactionDate === filterDate : true;
      })
      .filter(transaction => (filterCategory === ALL_CATEGORIES_VALUE) ? true : transaction.categoryId === filterCategory)
      .filter(transaction => transaction.description.toLowerCase().includes(searchTerm.toLowerCase()))
      .filter(transaction => {
        if (minAmountFilter && !isNaN(minAmount) && transaction.amount < minAmount) return false;
        if (maxAmountFilter && !isNaN(maxAmount) && transaction.amount > maxAmount) return false;
        return true;
      })
      .filter(transaction => {
        if (!paymentMethodFilter) return true;
        return transaction.paymentMethod?.toLowerCase().includes(paymentMethodFilter.toLowerCase());
      })
      .filter(transaction => { 
        if (!searchTag) return true;
        return transaction.tags?.some(tag => tag.toLowerCase().includes(searchTag));
      });
  }, [initialTransactions, filterDate, filterCategory, searchTerm, minAmountFilter, maxAmountFilter, paymentMethodFilter, tagFilter]);

  const sortedTransactions = _React.useMemo(() => {
    if (!sortColumn) return filteredTransactions;
    return [...filteredTransactions].sort((a, b) => {
      let comparison = 0;
      if (sortColumn === 'date') {
        comparison = parseISO(a.date).getTime() - parseISO(b.date).getTime();
      } else if (sortColumn === 'amount') {
        comparison = a.amount - b.amount;
      }
      return sortDirection === 'asc' ? comparison : -comparison;
    });
  }, [filteredTransactions, sortColumn, sortDirection]);

  const uniqueCategories = _React.useMemo(() => {
    const categories = new Set(initialTransactions.map(t => t.categoryId));
    return Array.from(categories);
  }, [initialTransactions]);

  const resetFilters = () => {
    setSearchTerm('');
    setFilterDate('');
    setFilterCategory(ALL_CATEGORIES_VALUE);
    setMinAmountFilter('');
    setMaxAmountFilter('');
    setPaymentMethodFilter('');
    setTagFilter(''); 
    setSortColumn('date');
    setSortDirection('desc');
  };


  return (
    <div className="space-y-4">
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-6 gap-3 items-end p-4 border rounded-lg bg-card">
            <Input
                type="text"
                placeholder="Search descriptions..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full"
            />
            <Input
                type="date"
                value={filterDate}
                onChange={(e) => setFilterDate(e.target.value)}
                className="w-full"
            />
            <Select
              value={filterCategory}
              onValueChange={setFilterCategory}
            >
                <SelectTrigger className="w-full">
                    <SelectValue placeholder="Filter by category" />
                </SelectTrigger>
                <SelectContent>
                    <SelectItem value={ALL_CATEGORIES_VALUE}>All Categories</SelectItem>
                    {uniqueCategories.map(category => (
                        <SelectItem key={category} value={category}>{category}</SelectItem>
                    ))}
                </SelectContent>
            </Select>
            <Input
                type="number"
                placeholder="Min amount"
                value={minAmountFilter}
                onChange={(e) => setMinAmountFilter(e.target.value)}
                className="w-full"
            />
            <Input
                type="number"
                placeholder="Max amount"
                value={maxAmountFilter}
                onChange={(e) => setMaxAmountFilter(e.target.value)}
                className="w-full"
            />
            <Input
                type="text"
                placeholder="Payment method..."
                value={paymentMethodFilter}
                onChange={(e) => setPaymentMethodFilter(e.target.value)}
                className="w-full"
            />
            <Input 
                type="text"
                placeholder="Filter by tag..."
                value={tagFilter}
                onChange={(e) => setTagFilter(e.target.value)}
                className="w-full"
            />
             <Button variant="ghost" onClick={resetFilters} className="w-full xl:col-start-6 xl:col-span-1 md:col-start-3 md:col-span-1 sm:col-span-2">
                Clear Filters
            </Button>
        </div>

      <div className="rounded-lg border shadow-sm bg-card overflow-x-auto">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead
                className="px-2 py-3 sm:px-4 cursor-pointer hover:bg-muted/50 transition-colors"
                onClick={() => handleSort('date')}
              >
                <div className="flex items-center">
                  Date {getSortIcon('date')}
                </div>
              </TableHead>
              <TableHead className="px-2 py-3 sm:px-4">Description / Tags</TableHead>
              <TableHead className="hidden md:table-cell px-2 py-3 sm:px-4">Category</TableHead>
              <TableHead className="hidden sm:table-cell px-2 py-3 sm:px-4">Type</TableHead>
              <TableHead
                className="text-right px-2 py-3 sm:px-4 cursor-pointer hover:bg-muted/50 transition-colors"
                onClick={() => handleSort('amount')}
              >
                 <div className="flex items-center justify-end">
                   Amount {getSortIcon('amount')}
                 </div>
              </TableHead>
              <TableHead className="text-center px-2 py-3 sm:px-4">Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {sortedTransactions.length > 0 ? (
              sortedTransactions.map((transaction) => (
                <TableRow key={transaction.id}>
                  <TableCell className="px-2 py-3 sm:px-4 whitespace-nowrap">{formatDateFns(parseISO(transaction.date), "MMM d, yy")}</TableCell>
                  <TableCell className="font-medium px-2 py-3 sm:px-4">
                    <div className="flex items-center gap-1">
                        {transaction.recurrence?.isRecurring && (
                            <Repeat className="h-3 w-3 text-muted-foreground flex-shrink-0" title="Recurring Transaction" />
                        )}
                        <Link href={`/transactions/${transaction.id}`} className="hover:underline text-primary block truncate max-w-[80px] sm:max-w-[100px] md:max-w-[150px] lg:max-w-xs">
                            {transaction.description}
                        </Link>
                    </div>
                    {transaction.tags && transaction.tags.length > 0 && (
                        <div className="mt-1 flex flex-wrap gap-1">
                            {transaction.tags.slice(0, 3).map(tag => ( 
                                <Badge key={tag} variant="secondary" className="text-xs px-1.5 py-0.5">{tag}</Badge>
                            ))}
                            {transaction.tags.length > 3 && <Badge variant="outline" className="text-xs px-1.5 py-0.5">...</Badge>}
                        </div>
                    )}
                  </TableCell>
                  <TableCell className="hidden md:table-cell px-2 py-3 sm:px-4">
                    <Badge variant="secondary" className="whitespace-nowrap">{transaction.categoryId}</Badge>
                  </TableCell>
                  <TableCell className="hidden sm:table-cell px-2 py-3 sm:px-4">
                    <Badge variant={transaction.type === 'income' ? 'default' : 'outline'}
                           className={cn(transaction.type === 'income' ? 'bg-accent text-accent-foreground' : '', 'whitespace-nowrap')}
                    >
                      {transaction.type}
                    </Badge>
                  </TableCell>
                  <TableCell className={cn('text-right font-semibold px-2 py-3 sm:px-4 whitespace-nowrap', transaction.type === 'income' ? 'text-green-600' : 'text-red-600')}>
                    {transaction.type === 'income' ? '+' : '-'}{formatCurrency(transaction.amount, currency)}
                  </TableCell>
                  <TableCell className="text-center px-2 py-3 sm:px-4">
                    {isDeletingId === transaction.id ? (
                      <Loader2 className="h-4 w-4 animate-spin mx-auto" />
                    ) : (
                    <DropdownMenu>
                      <DropdownMenuTrigger asChild>
                        <Button variant="ghost" className="h-8 w-8 p-0">
                          <span className="sr-only">Open menu</span>
                          <MoreHorizontal className="h-4 w-4" />
                        </Button>
                      </DropdownMenuTrigger>
                      <DropdownMenuContent align="end">
                        <DropdownMenuLabel>Actions</DropdownMenuLabel>
                        <DropdownMenuItem asChild>
                          <Link href={`/transactions/${transaction.id}`} className="flex items-center cursor-pointer">
                            <Eye className="mr-2 h-4 w-4" /> View Details
                          </Link>
                        </DropdownMenuItem>
                        <DropdownMenuItem onClick={() => handleEdit(transaction.id)}>
                          <Edit3 className="mr-2 h-4 w-4" /> Edit
                        </DropdownMenuItem>
                        <DropdownMenuSeparator />
                        <AlertDialog>
                          <AlertDialogTrigger asChild>
                            <Button variant="ghost" className="w-full justify-start text-sm font-normal text-destructive hover:bg-destructive/10 hover:text-destructive px-2 py-1.5 relative flex items-center">
                              <Trash2 className="mr-2 h-4 w-4" /> Delete
                            </Button>
                          </AlertDialogTrigger>
                          <AlertDialogContent>
                            <AlertDialogHeader>
                              <AlertDialogTitle>Are you sure?</AlertDialogTitle>
                              <AlertDialogDescription>
                                This action cannot be undone. This will permanently delete the transaction "{transaction.description}".
                              </AlertDialogDescription>
                            </AlertDialogHeader>
                            <AlertDialogFooter>
                              <AlertDialogCancel>Cancel</AlertDialogCancel>
                              <AlertDialogAction
                                onClick={() => handleDelete(transaction.id)}
                                className="bg-destructive hover:bg-destructive/90"
                              >
                                Delete
                              </AlertDialogAction>
                            </AlertDialogFooter>
                          </AlertDialogContent>
                        </AlertDialog>
                      </DropdownMenuContent>
                    </DropdownMenu>
                    )}
                  </TableCell>
                </TableRow>
              ))
            ) : (
              <TableRow>
                <TableCell colSpan={6} className="h-24 text-center px-2 py-3 sm:px-4">
                  No transactions found matching your filters.
                </TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>
      </div>
    </div>
  );
}
