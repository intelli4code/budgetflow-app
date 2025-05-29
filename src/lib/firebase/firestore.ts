
'use server';
import { db } from '@/lib/firebase/config';
import type { Transaction, Budget, FirestoreTransactionData, FirestoreBudgetData } from '@/types';
import {
  collection,
  addDoc,
  getDocs,
  doc,
  updateDoc,
  deleteDoc,
  query,
  where,
  orderBy,
  Timestamp,
  serverTimestamp,
  DocumentData,
  QueryDocumentSnapshot,
} from 'firebase/firestore';

// --- Transaction Functions ---

const transactionToFirestore = (transaction: FirestoreTransactionData): DocumentData => {
  return {
    ...transaction,
    date: Timestamp.fromDate(new Date(transaction.date)),
    createdAt: transaction.createdAt ? Timestamp.fromDate(new Date(transaction.createdAt)) : serverTimestamp(),
    updatedAt: serverTimestamp(),
  };
};

const transactionFromFirestore = (snapshot: QueryDocumentSnapshot<DocumentData>): Transaction => {
  const data = snapshot.data();
  return {
    id: snapshot.id,
    userId: data.userId, // Ensure userId is part of the document data or derive if needed
    amount: data.amount,
    date: (data.date as Timestamp).toDate().toISOString(),
    categoryId: data.categoryId,
    description: data.description,
    type: data.type,
    paymentMethod: data.paymentMethod,
    photoUrl: data.photoUrl,
    location: data.location,
    createdAt: (data.createdAt as Timestamp).toDate().toISOString(),
    updatedAt: (data.updatedAt as Timestamp).toDate().toISOString(),
  } as Transaction;
};


export async function addTransaction(userId: string, transactionData: Omit<FirestoreTransactionData, 'createdAt' | 'updatedAt' | 'userId'>): Promise<string> {
  if (!userId) throw new Error('User ID is required to add a transaction.');
  try {
    const dataToSave: FirestoreTransactionData = {
        ...transactionData,
        userId, // Add userId to the document data as well for easier querying if needed directly on collection group
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
    };
    const docRef = await addDoc(collection(db, 'users', userId, 'transactions'), {
      ...dataToSave,
      date: Timestamp.fromDate(new Date(dataToSave.date)), // Convert string date to Firestore Timestamp
      createdAt: serverTimestamp(), // Use serverTimestamp for creation
      updatedAt: serverTimestamp(), // Use serverTimestamp for initial update
    });
    return docRef.id;
  } catch (error) {
    console.error("Error adding transaction: ", error);
    throw error;
  }
}

export async function getTransactions(userId: string): Promise<Transaction[]> {
  if (!userId) throw new Error('User ID is required to get transactions.');
  try {
    const q = query(collection(db, 'users', userId, 'transactions'), orderBy('date', 'desc'));
    const querySnapshot = await getDocs(q);
    return querySnapshot.docs.map(docSnapshot => transactionFromFirestore(docSnapshot));
  } catch (error) {
    console.error("Error getting transactions: ", error);
    throw error;
  }
}

export async function updateTransaction(userId: string, transactionId: string, transactionData: Partial<FirestoreTransactionData>): Promise<void> {
  if (!userId || !transactionId) throw new Error('User ID and Transaction ID are required to update a transaction.');
  try {
    const docRef = doc(db, 'users', userId, 'transactions', transactionId);
    const updateData = { ...transactionData, updatedAt: serverTimestamp() };
    if (transactionData.date && typeof transactionData.date === 'string') {
        updateData.date = Timestamp.fromDate(new Date(transactionData.date));
    }
    await updateDoc(docRef, updateData);
  } catch (error) {
    console.error("Error updating transaction: ", error);
    throw error;
  }
}

export async function deleteTransaction(userId: string, transactionId: string): Promise<void> {
  if (!userId || !transactionId) throw new Error('User ID and Transaction ID are required to delete a transaction.');
  try {
    const docRef = doc(db, 'users', userId, 'transactions', transactionId);
    await deleteDoc(docRef);
  } catch (error)
{
    console.error("Error deleting transaction: ", error);
    throw error;
  }
}

// --- Budget Functions ---

const budgetFromFirestore = (snapshot: QueryDocumentSnapshot<DocumentData>): Budget => {
  const data = snapshot.data();
  return {
    id: snapshot.id,
    userId: data.userId,
    name: data.name,
    categoryId: data.categoryId,
    amountBudgeted: data.amountBudgeted,
    currentSpent: data.currentSpent,
    startDate: (data.startDate as Timestamp).toDate().toISOString(),
    endDate: data.endDate ? (data.endDate as Timestamp).toDate().toISOString() : null,
    type: data.type,
    createdAt: (data.createdAt as Timestamp).toDate().toISOString(),
    updatedAt: (data.updatedAt as Timestamp).toDate().toISOString(),
  } as Budget;
};

export async function addBudget(userId: string, budgetData: Omit<FirestoreBudgetData, 'createdAt' | 'updatedAt' | 'userId' | 'currentSpent'>): Promise<string> {
  if (!userId) throw new Error('User ID is required to add a budget.');
  try {
    const dataToSave: FirestoreBudgetData = {
        ...budgetData,
        userId,
        currentSpent: 0, // Initialize currentSpent to 0
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
    };
    const docRef = await addDoc(collection(db, 'users', userId, 'budgets'), {
      ...dataToSave,
      startDate: Timestamp.fromDate(new Date(dataToSave.startDate)),
      endDate: dataToSave.endDate ? Timestamp.fromDate(new Date(dataToSave.endDate)) : null,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return docRef.id;
  } catch (error) {
    console.error("Error adding budget: ", error);
    throw error;
  }
}

export async function getBudgets(userId: string): Promise<Budget[]> {
  if (!userId) throw new Error('User ID is required to get budgets.');
  try {
    const q = query(collection(db, 'users', userId, 'budgets'), orderBy('createdAt', 'desc'));
    const querySnapshot = await getDocs(q);
    return querySnapshot.docs.map(docSnapshot => budgetFromFirestore(docSnapshot));
  } catch (error) {
    console.error("Error getting budgets: ", error);
    throw error;
  }
}

export async function updateBudget(userId: string, budgetId: string, budgetData: Partial<FirestoreBudgetData>): Promise<void> {
  if (!userId || !budgetId) throw new Error('User ID and Budget ID are required to update a budget.');
  try {
    const docRef = doc(db, 'users', userId, 'budgets', budgetId);
    const updateData = { ...budgetData, updatedAt: serverTimestamp() };
    if (budgetData.startDate && typeof budgetData.startDate === 'string') {
        updateData.startDate = Timestamp.fromDate(new Date(budgetData.startDate));
    }
    if (budgetData.endDate && typeof budgetData.endDate === 'string') {
        updateData.endDate = Timestamp.fromDate(new Date(budgetData.endDate));
    } else if (budgetData.hasOwnProperty('endDate') && budgetData.endDate === null) {
        updateData.endDate = null;
    }
    await updateDoc(docRef, updateData);
  } catch (error) {
    console.error("Error updating budget: ", error);
    throw error;
  }
}

export async function deleteBudget(userId: string, budgetId: string): Promise<void> {
  if (!userId || !budgetId) throw new Error('User ID and Budget ID are required to delete a budget.');
  try {
    const docRef = doc(db, 'users', userId, 'budgets', budgetId);
    await deleteDoc(docRef);
  } catch (error) {
    console.error("Error deleting budget: ", error);
    throw error;
  }
}
