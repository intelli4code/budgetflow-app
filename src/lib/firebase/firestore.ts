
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
  getDoc, // Added for fetching a single document
} from 'firebase/firestore';
import { deleteReceiptImage } from './storage'; // Import storage helper

// --- Transaction Functions ---

const transactionFromFirestore = (snapshot: QueryDocumentSnapshot<DocumentData> | DocumentSnapshot<DocumentData>): Transaction => {
  const data = snapshot.data();
  if (!data) throw new Error("Transaction data not found.");
  return {
    id: snapshot.id,
    userId: data.userId,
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
        userId, 
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
    };
    const docRef = await addDoc(collection(db, 'users', userId, 'transactions'), {
      ...dataToSave,
      date: Timestamp.fromDate(new Date(dataToSave.date)), 
      createdAt: serverTimestamp(), 
      updatedAt: serverTimestamp(), 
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

export async function getTransactionById(userId: string, transactionId: string): Promise<Transaction | null> {
  if (!userId || !transactionId) throw new Error('User ID and Transaction ID are required.');
  try {
    const docRef = doc(db, 'users', userId, 'transactions', transactionId);
    const docSnap = await getDoc(docRef);
    if (docSnap.exists()) {
      return transactionFromFirestore(docSnap as QueryDocumentSnapshot<DocumentData>); // Cast needed due to overload
    } else {
      return null;
    }
  } catch (error) {
    console.error("Error getting transaction by ID: ", error);
    throw error;
  }
}

export async function updateTransaction(userId: string, transactionId: string, transactionData: Partial<FirestoreTransactionData>, oldPhotoUrl?: string | null): Promise<void> {
  if (!userId || !transactionId) throw new Error('User ID and Transaction ID are required to update a transaction.');
  try {
    const docRef = doc(db, 'users', userId, 'transactions', transactionId);
    
    const updateData: any = { ...transactionData, updatedAt: serverTimestamp() };
    if (transactionData.date && typeof transactionData.date === 'string') {
        updateData.date = Timestamp.fromDate(new Date(transactionData.date));
    }

    // Handle photo update: if a new photoUrl is provided and it's different from old, delete old one.
    // If photoUrl is explicitly set to null/empty (meaning remove photo), delete old one.
    if (transactionData.hasOwnProperty('photoUrl')) { // Check if photoUrl is part of the update
      if (oldPhotoUrl && transactionData.photoUrl !== oldPhotoUrl) {
        await deleteReceiptImage(oldPhotoUrl);
      }
      // If photoUrl is now null or empty, and there was an oldPhotoUrl, it implies deletion.
      // deleteReceiptImage handles null/empty photoUrl gracefully.
      if (!transactionData.photoUrl && oldPhotoUrl) {
         await deleteReceiptImage(oldPhotoUrl);
      }
       updateData.photoUrl = transactionData.photoUrl || null; // Ensure it's null if empty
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
    // First, get the transaction to check for a photoUrl
    const transactionToDelete = await getTransactionById(userId, transactionId);
    
    const docRef = doc(db, 'users', userId, 'transactions', transactionId);
    await deleteDoc(docRef);

    // If transaction had a photo, delete it from storage
    if (transactionToDelete?.photoUrl) {
      await deleteReceiptImage(transactionToDelete.photoUrl);
    }
  } catch (error) {
    console.error("Error deleting transaction: ", error);
    throw error;
  }
}

// --- Budget Functions ---
// (Keep existing budget functions, no changes needed for them in this step)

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
        currentSpent: 0, 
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
    const updateData: any = { ...budgetData, updatedAt: serverTimestamp() };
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

// Type for Firestore DocumentSnapshot, used in getTransactionById
import type { DocumentSnapshot } from 'firebase/firestore';
