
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

// Helper to safely convert Firestore data to ISO string
const safeToISOString = (dateInput: any, fieldName: string, docId: string): string => {
  if (dateInput instanceof Timestamp) {
    return dateInput.toDate().toISOString();
  }

  // Check for serverTimestamp sentinel
  if (typeof dateInput === 'object' && dateInput !== null && typeof dateInput.isEqual === 'function') {
    // This is a generic check for FieldValue types. serverTimestamp() is one of them.
    // If it's a serverTimestamp, it means the data hasn't been resolved by the server yet for this client.
    // This scenario is rare on reads but good to handle defensively.
    console.warn(`[FirestoreUtils] Firestore FieldValue (potentially serverTimestamp) encountered directly for field '${fieldName}' in document ID '${docId}'. This is unusual on read. Using current time as fallback.`);
    return new Date().toISOString(); // Fallback to current time or epoch
  }
  
  if (dateInput === null || dateInput === undefined) {
    console.warn(`[FirestoreUtils] Timestamp field '${fieldName}' is missing or null for document ID '${docId}'. Defaulting to epoch.`);
    return new Date(0).toISOString();
  }

  let date: Date;
  if (typeof dateInput === 'string' || typeof dateInput === 'number') {
    date = new Date(dateInput);
  } else if (typeof dateInput.toDate === 'function') { 
    try {
      date = dateInput.toDate();
      if (!(date instanceof Date)) date = new Date(NaN);
    } catch (e) {
      console.warn(`[FirestoreUtils] Error calling .toDate() on field '${fieldName}' for doc ID '${docId}'. Input:`, dateInput, `Error:`, e);
      date = new Date(NaN);
    }
  } else if (typeof dateInput === 'object' && 'seconds' in dateInput && 'nanoseconds' in dateInput) {
    try {
        date = new Timestamp(dateInput.seconds, dateInput.nanoseconds).toDate();
    } catch (e) {
        console.warn(`[FirestoreUtils] Error converting plain object to Timestamp for field '${fieldName}' for doc ID '${docId}'. Input:`, dateInput, `Error:`, e);
        date = new Date(NaN);
    }
  } else {
    console.warn(`[FirestoreUtils] Unrecognized date format for field '${fieldName}' in doc ID '${docId}'. Input:`, dateInput, `Type: ${typeof dateInput}. Attempting direct new Date().`);
    date = new Date(dateInput);
  }

  if (isNaN(date.getTime())) {
    console.warn(`[FirestoreUtils] Invalid date encountered for field '${fieldName}' in document ID '${docId}'. Input:`, dateInput, `Type: ${typeof dateInput}. Defaulting to epoch.`);
    return new Date(0).toISOString();
  }
  return date.toISOString();
};


// --- Transaction Functions ---

const transactionFromFirestore = (snapshot: QueryDocumentSnapshot<DocumentData> | DocumentSnapshot<DocumentData>): Transaction => {
  const data = snapshot.data();
  if (!data) throw new Error("Transaction data not found for snapshot ID: " + snapshot.id);
  return {
    id: snapshot.id,
    userId: data.userId,
    amount: data.amount,
    date: safeToISOString(data.date, 'date', snapshot.id),
    categoryId: data.categoryId,
    description: data.description,
    type: data.type,
    paymentMethod: data.paymentMethod,
    photoUrl: data.photoUrl,
    location: data.location,
    createdAt: safeToISOString(data.createdAt, 'createdAt', snapshot.id),
    updatedAt: safeToISOString(data.updatedAt, 'updatedAt', snapshot.id),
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
    console.error("[Firestore] Error adding transaction: ", error);
    throw error;
  }
}

export async function getTransactions(userId: string): Promise<Transaction[]> {
  if (!userId) throw new Error('User ID is required to get transactions.');
  console.log(`[Firestore] getTransactions called for userId: ${userId}`);
  try {
    const q = query(collection(db, 'users', userId, 'transactions'), orderBy('date', 'desc'));
    const querySnapshot = await getDocs(q);
    console.log(`[Firestore] getTransactions for userId ${userId}: Found ${querySnapshot.docs.length} documents.`);
    return querySnapshot.docs.map(docSnapshot => transactionFromFirestore(docSnapshot));
  } catch (error) {
    console.error(`[Firestore] Error getting transactions for userId ${userId}:`, error);
    
    if ((error as any).code === 'permission-denied') {
        console.error("[Firestore] Permission denied while fetching transactions. Check Firestore rules.");
    }
    throw error;
  }
}

export async function getTransactionById(userId: string, transactionId: string): Promise<Transaction | null> {
  if (!userId || !transactionId) throw new Error('User ID and Transaction ID are required.');
  try {
    const docRef = doc(db, 'users', userId, 'transactions', transactionId);
    const docSnap = await getDoc(docRef);
    if (docSnap.exists()) {
      return transactionFromFirestore(docSnap as DocumentSnapshot<DocumentData>); 
    } else {
      return null;
    }
  } catch (error) {
    console.error("[Firestore] Error getting transaction by ID: ", error);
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
    console.error("[Firestore] Error updating transaction: ", error);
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
  } catch (error)
{
    console.error("[Firestore] Error deleting transaction: ", error);
    throw error;
  }
}

// --- Budget Functions ---

const budgetFromFirestore = (snapshot: QueryDocumentSnapshot<DocumentData>): Budget => {
  const data = snapshot.data();
  if (!data) throw new Error("Budget data not found for snapshot ID: " + snapshot.id);
  return {
    id: snapshot.id,
    userId: data.userId,
    name: data.name,
    categoryId: data.categoryId,
    amountBudgeted: data.amountBudgeted,
    currentSpent: data.currentSpent,
    startDate: safeToISOString(data.startDate, 'startDate', snapshot.id),
    endDate: data.endDate ? safeToISOString(data.endDate, 'endDate', snapshot.id) : null,
    type: data.type,
    createdAt: safeToISOString(data.createdAt, 'createdAt', snapshot.id),
    updatedAt: safeToISOString(data.updatedAt, 'updatedAt', snapshot.id),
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
    console.error("[Firestore] Error adding budget: ", error);
    throw error;
  }
}

export async function getBudgets(userId: string): Promise<Budget[]> {
  if (!userId) throw new Error('User ID is required to get budgets.');
  console.log(`[Firestore] getBudgets called for userId: ${userId}`);
  try {
    const q = query(collection(db, 'users', userId, 'budgets'), orderBy('createdAt', 'desc'));
    const querySnapshot = await getDocs(q);
    console.log(`[Firestore] getBudgets for userId ${userId}: Found ${querySnapshot.docs.length} documents.`);
    return querySnapshot.docs.map(docSnapshot => budgetFromFirestore(docSnapshot));
  } catch (error) {
    console.error(`[Firestore] Error getting budgets for userId ${userId}:`, error);
    if ((error as any).code === 'permission-denied') {
        console.error("[Firestore] Permission denied while fetching budgets. Check Firestore rules.");
    }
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
    console.error("[Firestore] Error updating budget: ", error);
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
    console.error("[Firestore] Error deleting budget: ", error);
    throw error;
  }
}


// --- Category Functions ---

const categoryFromFirestore = (snapshot: QueryDocumentSnapshot<DocumentData> | DocumentSnapshot<DocumentData>): Category => {
  const data = snapshot.data();
  if (!data) throw new Error("Category data not found for snapshot ID: " + snapshot.id);
  return {
    id: snapshot.id,
    userId: data.userId,
    name: data.name,
    type: data.type,
    createdAt: safeToISOString(data.createdAt, 'createdAt', snapshot.id),
    updatedAt: safeToISOString(data.updatedAt, 'updatedAt', snapshot.id),
  } as Category;
};

export async function addCategory(userId: string, categoryData: NewCategoryData): Promise<string> {
  if (!userId) throw new Error('User ID is required to add a category.');
  if (!categoryData.name || !categoryData.type) throw new Error('Category name and type are required.');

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
      userId,
      createdAt: serverTimestamp() as Timestamp, 
      updatedAt: serverTimestamp() as Timestamp,
    };
    const docRef = await addDoc(collection(db, 'users', userId, 'categories'), dataToSave);
    return docRef.id;
  } catch (error) {
    console.error("[Firestore] Error adding category: ", error);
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
    console.error("[Firestore] Error getting user categories: ", error);
    throw error;
  }
}

export async function deleteCategory(userId: string, categoryId: string): Promise<void> {
  if (!userId || !categoryId) throw new Error('User ID and Category ID are required to delete a category.');
  try {
    const docRef = doc(db, 'users', userId, 'categories', categoryId);
    await deleteDoc(docRef);
  } catch (error) {
    console.error("[Firestore] Error deleting category: ", error);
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
      if (!data) return null; 
      
      const settingsData: UserSettings = {
        notifications: data.notifications || { budgetAlerts: true, billReminders: false, dailySummary: true }, 
        appearance: data.appearance, 
        currency: data.currency || 'USD', // Default to USD if not set
        updatedAt: data.updatedAt ? safeToISOString(data.updatedAt, 'updatedAt', docSnap.id) : undefined,
      };
      return settingsData;
    }
    // If no settings document exists, create a default one.
    const defaultSettings: UserSettings = {
      notifications: { budgetAlerts: true, billReminders: false, dailySummary: true },
      appearance: { theme: 'system' },
      currency: 'USD',
      updatedAt: new Date().toISOString(),
    };
    await setDoc(docRef, { 
      ...defaultSettings, 
      updatedAt: serverTimestamp() // Store server timestamp on creation
    });
    // Return the default settings (with updatedAt as a fresh ISO string for the client)
    return { ...defaultSettings, updatedAt: new Date(defaultSettings.updatedAt!).toISOString() };

  } catch (error) {
    console.error("[Firestore] Error getting user settings: ", error);
    throw error;
  }
}

export async function updateUserNotificationSettings(userId: string, notificationSettings: NotificationSettings): Promise<void> {
  if (!userId) throw new Error('User ID is required to update notification settings.');
  try {
    const settingsDocRef = doc(db, 'users', userId, 'settings', 'appSettings');
    await setDoc(settingsDocRef, { notifications: notificationSettings, updatedAt: serverTimestamp() }, { merge: true });
  } catch (error) {
    console.error("[Firestore] Error updating notification settings: ", error);
    throw error;
  }
}

export async function updateUserCurrencySetting(userId: string, currency: string): Promise<void> {
  if (!userId) throw new Error('User ID is required to update currency setting.');
  if (!currency) throw new Error('Currency code is required.');
  try {
    const settingsDocRef = doc(db, 'users', userId, 'settings', 'appSettings');
    await setDoc(settingsDocRef, { currency: currency, updatedAt: serverTimestamp() }, { merge: true });
  } catch (error) {
    console.error("[Firestore] Error updating currency setting: ", error);
    throw error;
  }
}
    
