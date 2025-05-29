
'use server';
import { db } from '@/lib/firebase/config';
import type { Transaction, Budget, FirestoreTransactionData, FirestoreBudgetData, UserSettings, NotificationSettings, Category, NewCategoryData, FirestoreCategoryData } from '@/types';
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
  getDoc,
  setDoc,
} from 'firebase/firestore';
import { deleteReceiptImage } from './storage';
import type { DocumentSnapshot } from 'firebase/firestore';


// --- Transaction Functions ---

const transactionFromFirestore = (snapshot: QueryDocumentSnapshot<DocumentData> | DocumentSnapshot<DocumentData>): Transaction => {
  const data = snapshot.data();
  if (!data) throw new Error("Transaction data not found.");
  return {
    id: snapshot.id,
    userId: data.userId,
    amount: data.amount,
    date: (data.date instanceof Timestamp ? data.date.toDate() : new Date(data.date)).toISOString(),
    categoryId: data.categoryId, // Stores category name
    description: data.description,
    type: data.type,
    paymentMethod: data.paymentMethod,
    photoUrl: data.photoUrl,
    location: data.location,
    createdAt: (data.createdAt instanceof Timestamp ? data.createdAt.toDate() : new Date(data.createdAt)).toISOString(),
    updatedAt: (data.updatedAt instanceof Timestamp ? data.updatedAt.toDate() : new Date(data.updatedAt)).toISOString(),
  } as Transaction;
};


export async function addTransaction(userId: string, transactionData: Omit<FirestoreTransactionData, 'createdAt' | 'updatedAt' | 'userId'>): Promise<string> {
  if (!userId) throw new Error('User ID is required to add a transaction.');
  try {
    const dateString = typeof transactionData.date === 'string' ? transactionData.date : new Date(transactionData.date).toISOString();

    const dataToSave = {
        ...transactionData,
        date: Timestamp.fromDate(new Date(dateString)),
        userId,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
    };

    const docRef = await addDoc(collection(db, 'users', userId, 'transactions'), dataToSave);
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
      return transactionFromFirestore(docSnap as QueryDocumentSnapshot<DocumentData>);
    } else {
      return null;
    }
  } catch (error) {
    console.error("Error getting transaction by ID: ", error);
    throw error;
  }
}

export async function updateTransaction(userId: string, transactionId: string, transactionData: Partial<Omit<FirestoreTransactionData, 'userId' | 'createdAt'>>, oldPhotoUrl?: string | null): Promise<void> {
  if (!userId || !transactionId) throw new Error('User ID and Transaction ID are required to update a transaction.');
  try {
    const docRef = doc(db, 'users', userId, 'transactions', transactionId);

    const updateData: any = { ...transactionData, updatedAt: serverTimestamp() };
    if (transactionData.date && typeof transactionData.date === 'string') {
        updateData.date = Timestamp.fromDate(new Date(transactionData.date));
    }

    if (transactionData.hasOwnProperty('photoUrl')) {
      if (oldPhotoUrl && transactionData.photoUrl !== oldPhotoUrl) {
        await deleteReceiptImage(oldPhotoUrl);
      }
      if (!transactionData.photoUrl && oldPhotoUrl) {
         await deleteReceiptImage(oldPhotoUrl);
      }
       updateData.photoUrl = transactionData.photoUrl || null;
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
    const transactionToDelete = await getTransactionById(userId, transactionId);

    const docRef = doc(db, 'users', userId, 'transactions', transactionId);
    await deleteDoc(docRef);

    if (transactionToDelete?.photoUrl) {
      await deleteReceiptImage(transactionToDelete.photoUrl);
    }
  } catch (error) {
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
    categoryId: data.categoryId, // Stores category name
    amountBudgeted: data.amountBudgeted,
    currentSpent: data.currentSpent,
    startDate: (data.startDate instanceof Timestamp ? data.startDate.toDate() : new Date(data.startDate)).toISOString(),
    endDate: data.endDate ? (data.endDate instanceof Timestamp ? data.endDate.toDate() : new Date(data.endDate)).toISOString() : null,
    type: data.type,
    createdAt: (data.createdAt instanceof Timestamp ? data.createdAt.toDate() : new Date(data.createdAt)).toISOString(),
    updatedAt: (data.updatedAt instanceof Timestamp ? data.updatedAt.toDate() : new Date(data.updatedAt)).toISOString(),
  } as Budget;
};

export async function addBudget(userId: string, budgetData: Omit<FirestoreBudgetData, 'createdAt' | 'updatedAt' | 'userId' | 'currentSpent'>): Promise<string> {
  if (!userId) throw new Error('User ID is required to add a budget.');
  try {
    const startDateString = typeof budgetData.startDate === 'string' ? budgetData.startDate : new Date(budgetData.startDate).toISOString();
    const endDateString = budgetData.endDate ? (typeof budgetData.endDate === 'string' ? budgetData.endDate : new Date(budgetData.endDate).toISOString()) : null;

    const dataToSave = {
        ...budgetData,
        startDate: Timestamp.fromDate(new Date(startDateString)),
        endDate: endDateString ? Timestamp.fromDate(new Date(endDateString)) : null,
        userId,
        currentSpent: 0,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
    };

    const docRef = await addDoc(collection(db, 'users', userId, 'budgets'), dataToSave);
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

export async function updateBudget(userId: string, budgetId: string, budgetData: Partial<Omit<FirestoreBudgetData, 'userId' | 'createdAt'>>): Promise<void> {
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
  } catch (error)
{
    console.error("Error deleting budget: ", error);
    throw error;
  }
}


// --- Category Functions ---

const categoryFromFirestore = (snapshot: QueryDocumentSnapshot<DocumentData> | DocumentSnapshot<DocumentData>): Category => {
  const data = snapshot.data();
  if (!data) throw new Error("Category data not found.");
  return {
    id: snapshot.id,
    userId: data.userId,
    name: data.name,
    type: data.type,
    createdAt: (data.createdAt instanceof Timestamp ? data.createdAt.toDate() : new Date(data.createdAt)).toISOString(),
    updatedAt: (data.updatedAt instanceof Timestamp ? data.updatedAt.toDate() : new Date(data.updatedAt)).toISOString(),
  } as Category;
};

export async function addCategory(userId: string, categoryData: NewCategoryData): Promise<string> {
  if (!userId) throw new Error('User ID is required to add a category.');
  if (!categoryData.name || !categoryData.type) throw new Error('Category name and type are required.');

  // Check for existing category with the same name and type for this user
  const categoriesRef = collection(db, 'users', userId, 'categories');
  const q = query(categoriesRef, where("name", "==", categoryData.name), where("type", "==", categoryData.type));
  const querySnapshot = await getDocs(q);
  if (!querySnapshot.empty) {
    throw new Error(`Category "${categoryData.name}" (${categoryData.type}) already exists.`);
  }

  try {
    const dataToSave: FirestoreCategoryData = {
      name: categoryData.name,
      type: categoryData.type,
      userId, // Storing userId for potential cross-user queries if rules change, though primarily relying on path
      createdAt: serverTimestamp() as any, // Cast to any to satisfy Timestamp vs Date discrepancy temporarily
      updatedAt: serverTimestamp() as any,
    };
    const docRef = await addDoc(collection(db, 'users', userId, 'categories'), dataToSave);
    return docRef.id;
  } catch (error) {
    console.error("Error adding category: ", error);
    throw error;
  }
}

export async function getUserCategories(userId: string): Promise<Category[]> {
  if (!userId) throw new Error('User ID is required to get categories.');
  try {
    const q = query(collection(db, 'users', userId, 'categories'), orderBy('name', 'asc'));
    const querySnapshot = await getDocs(q);
    return querySnapshot.docs.map(docSnapshot => categoryFromFirestore(docSnapshot));
  } catch (error) {
    console.error("Error getting user categories: ", error);
    throw error;
  }
}

export async function deleteCategory(userId: string, categoryId: string): Promise<void> {
  if (!userId || !categoryId) throw new Error('User ID and Category ID are required to delete a category.');
  // Note: Consider implications if transactions/budgets use this category name.
  // For now, we just delete the category document.
  try {
    const docRef = doc(db, 'users', userId, 'categories', categoryId);
    await deleteDoc(docRef);
  } catch (error) {
    console.error("Error deleting category: ", error);
    throw error;
  }
}


// --- User Settings Functions ---

export async function getUserSettings(userId: string): Promise<UserSettings | null> {
  if (!userId) throw new Error('User ID is required to get settings.');
  try {
    const docRef = doc(db, 'users', userId, 'settings', 'appSettings');
    const docSnap = await getDoc(docRef);
    if (docSnap.exists()) {
      const data = docSnap.data();
      // Ensure updatedAt is a string
      const settingsData: UserSettings = {
        notifications: data.notifications,
        appearance: data.appearance,
        updatedAt: data.updatedAt instanceof Timestamp ? data.updatedAt.toDate().toISOString() : data.updatedAt,
      };
      return settingsData;
    }
    return null;
  } catch (error) {
    console.error("Error getting user settings: ", error);
    // It's better to throw the error or return a specific error object
    // rather than null if the operation itself failed,
    // but for now, returning null to match existing pattern.
    // Consider improving error propagation.
    throw error; // Or return a custom error object / null as per app's error handling strategy
  }
}

export async function updateUserNotificationSettings(userId: string, notificationSettings: NotificationSettings): Promise<void> {
  if (!userId) throw new Error('User ID is required to update notification settings.');
  try {
    const settingsDocRef = doc(db, 'users', userId, 'settings', 'appSettings');
    // serverTimestamp() will correctly be handled by Firestore
    await setDoc(settingsDocRef, { notifications: notificationSettings, updatedAt: serverTimestamp() }, { merge: true });
  } catch (error) {
    console.error("Error updating notification settings: ", error);
    throw error;
  }
}
