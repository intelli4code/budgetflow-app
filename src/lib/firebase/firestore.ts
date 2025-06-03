
'use server';
import { db } from '@/lib/firebase/config';
import type { Transaction, Budget, FirestoreTransactionData, FirestoreBudgetData, UserSettings, NotificationSettings, Category, NewCategoryData, FirestoreCategoryData, Goal, FirestoreGoalData, DashboardWidgetSettings, UserExportData } from '@/types';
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
  limit,
  writeBatch,
} from 'firebase/firestore';
import type { DocumentSnapshot } from 'firebase/firestore';
import { APP_VERSION } from '@/lib/constants';

// Helper to safely convert Firestore data to ISO string
const safeToISOString = (dateInput: any, fieldName: string, docId: string): string => {
  if (dateInput instanceof Timestamp) {
    return dateInput.toDate().toISOString();
  }
  // Check if it's a Firestore ServerTimestamp sentinel object by checking for a specific method
  // This check might need adjustment if the sentinel object structure changes
  if (typeof dateInput === 'object' && dateInput !== null && typeof dateInput.isEqual === 'function' && dateInput.toString().includes('FieldValue.serverTimestamp')) {
    console.warn(`[FirestoreUtils] Firestore FieldValue (serverTimestamp) encountered directly for field '${fieldName}' in document ID '${docId}' during read. Using current time as fallback.`);
    return new Date().toISOString(); // Fallback for unresolved server timestamp
  }
  if (dateInput === null || dateInput === undefined) {
    // For required fields like createdAt/updatedAt, a fallback might be necessary.
    // For optional date fields (like Budget.endDate), returning empty or null might be intended.
    // Here, for simplicity, if it's a timestamp field, let's return epoch for critical ones.
    if (['createdAt', 'updatedAt'].includes(fieldName)) {
      console.warn(`[FirestoreUtils] Null or undefined value for critical date field '${fieldName}' in doc ID '${docId}'. Using epoch as fallback.`);
      return new Date(0).toISOString(); // Epoch for required fields
    }
    return ''; // Or null, depending on how you want to handle optional empty dates
  }

  let date: Date;
  if (typeof dateInput === 'string' || typeof dateInput === 'number') {
    date = new Date(dateInput);
  } else if (typeof dateInput.toDate === 'function') { // Handles Firestore Timestamps that might not be instanceof Timestamp (e.g., after JSON stringify/parse)
    try {
      date = dateInput.toDate();
      if (!(date instanceof Date)) date = new Date(NaN); // Ensure it's a real Date object
    } catch (e) {
      console.warn(`[FirestoreUtils] Error calling .toDate() on field '${fieldName}' for doc ID '${docId}'. Input:`, dateInput, `Error:`, e);
      date = new Date(NaN);
    }
  } else if (typeof dateInput === 'object' && 'seconds' in dateInput && 'nanoseconds' in dateInput) { // Handles plain objects from Firestore Timestamp structure
    try {
        date = new Timestamp(dateInput.seconds, dateInput.nanoseconds).toDate();
    } catch (e) {
        console.warn(`[FirestoreUtils] Error converting plain object to Timestamp for field '${fieldName}' for doc ID '${docId}'. Input:`, dateInput, `Error:`, e);
        date = new Date(NaN);
    }
  }
  else {
    console.warn(`[FirestoreUtils] Unrecognized date format for field '${fieldName}' in doc ID '${docId}'. Input:`, dateInput, `Type: ${typeof dateInput}. Attempting direct new Date().`);
    date = new Date(dateInput); // Last resort
  }

  if (isNaN(date.getTime())) {
    console.error(`[FirestoreUtils] Invalid date created for field '${fieldName}' in doc ID '${docId}'. Input led to NaN. Using epoch as fallback. Input:`, dateInput);
    return new Date(0).toISOString(); // Fallback for invalid dates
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
    location: data.location,
    tags: data.tags || [],
    recurrence: data.recurrence ? {
        isRecurring: data.recurrence.isRecurring,
        frequency: data.recurrence.frequency,
        endDate: data.recurrence.endDate ? safeToISOString(data.recurrence.endDate, 'recurrence.endDate', snapshot.id) : null,
        nextDueDate: data.recurrence.nextDueDate ? safeToISOString(data.recurrence.nextDueDate, 'recurrence.nextDueDate', snapshot.id) : null,
    } : null,
    createdAt: safeToISOString(data.createdAt, 'createdAt', snapshot.id),
    updatedAt: safeToISOString(data.updatedAt, 'updatedAt', snapshot.id),
  } as Transaction;
};


export async function addTransaction(userId: string, transactionData: Omit<FirestoreTransactionData, 'createdAt' | 'updatedAt' | 'userId'>): Promise<string> {
  if (!userId) throw new Error('User ID is required to add a transaction.');
  try {
    const dateString = typeof transactionData.date === 'string' ? transactionData.date : new Date(transactionData.date).toISOString();

    const dataToSave: any = {
        ...transactionData,
        date: Timestamp.fromDate(new Date(dateString)),
        userId,
        tags: transactionData.tags || [],
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
    };

    if (transactionData.recurrence) {
        dataToSave.recurrence = { ...transactionData.recurrence };
        if (transactionData.recurrence.endDate) {
            dataToSave.recurrence.endDate = Timestamp.fromDate(new Date(transactionData.recurrence.endDate));
        }
        if (transactionData.recurrence.nextDueDate) { // Ensure nextDueDate is also converted if present
            dataToSave.recurrence.nextDueDate = Timestamp.fromDate(new Date(transactionData.recurrence.nextDueDate));
        }
    } else {
        dataToSave.recurrence = null;
    }

    const docRef = await addDoc(collection(db, 'users', userId, 'transactions'), dataToSave);
    return docRef.id;
  } catch (error) {
    console.error("[Firestore] Error adding transaction: ", error);
    throw error;
  }
}

export async function getTransactions(userId: string, count?: number): Promise<Transaction[]> {
  if (!userId) {
    console.error("[Firestore] getTransactions: User ID is missing.");
    return []; // Return empty array or throw error based on how you want to handle
  }
  try {
    console.log(`[Firestore] getTransactions called for userId: ${userId}`);
    const transactionsColl = collection(db, 'users', userId, 'transactions');
    let q;
    if (count && count > 0) {
        q = query(transactionsColl, orderBy('date', 'desc'), limit(count));
    } else {
        q = query(transactionsColl, orderBy('date', 'desc'));
    }
    const querySnapshot = await getDocs(q);
    console.log(`[Firestore] getTransactions for userId ${userId}: Found ${querySnapshot.docs.length} documents.`);
    return querySnapshot.docs.map(docSnapshot => transactionFromFirestore(docSnapshot));
  } catch (error: any) {
    console.error(`[Firestore] Error getting transactions for userId ${userId}:`, error.message, error.stack, error.code);
    if (error.code === 'permission-denied' || error.code === 'PERMISSION_DENIED') { // Handle both string and enum style codes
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

export async function updateTransaction(userId: string, transactionId: string, transactionData: Partial<Omit<FirestoreTransactionData, 'userId' | 'createdAt'>>): Promise<void> {
  if (!userId || !transactionId) throw new Error('User ID and Transaction ID are required to update a transaction.');
  try {
    const docRef = doc(db, 'users', userId, 'transactions', transactionId);

    const updateData: any = { ...transactionData, updatedAt: serverTimestamp() };
    if (transactionData.date && typeof transactionData.date === 'string') {
        updateData.date = Timestamp.fromDate(new Date(transactionData.date));
    }
     if (transactionData.hasOwnProperty('tags')) {
        updateData.tags = transactionData.tags || [];
    }

    if (transactionData.hasOwnProperty('recurrence')) {
        if (transactionData.recurrence) {
            updateData.recurrence = { ...transactionData.recurrence };
            if (transactionData.recurrence.endDate) {
                updateData.recurrence.endDate = Timestamp.fromDate(new Date(transactionData.recurrence.endDate));
            }
            if (transactionData.recurrence.nextDueDate) { // Handle nextDueDate
                updateData.recurrence.nextDueDate = Timestamp.fromDate(new Date(transactionData.recurrence.nextDueDate));
            }
        } else {
            updateData.recurrence = null;
        }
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
    const docRef = doc(db, 'users', userId, 'transactions', transactionId);
    await deleteDoc(docRef);
  } catch (error)
{
    console.error("[Firestore] Error deleting transaction: ", error);
    throw error;
  }
}

// --- Budget Functions ---

const budgetFromFirestore = (snapshot: QueryDocumentSnapshot<DocumentData> | DocumentSnapshot<DocumentData>): Budget => {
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
    if (!userId) {
    console.error("[Firestore] getBudgets: User ID is missing.");
    return [];
  }
  try {
    console.log(`[Firestore] getBudgets called for userId: ${userId}`);
    const q = query(collection(db, 'users', userId, 'budgets'), orderBy('createdAt', 'desc'));
    const querySnapshot = await getDocs(q);
    console.log(`[Firestore] getBudgets for userId ${userId}: Found ${querySnapshot.docs.length} documents.`);
    return querySnapshot.docs.map(docSnapshot => budgetFromFirestore(docSnapshot));
  } catch (error: any) {
    console.error(`[Firestore] Error getting budgets for userId ${userId}:`, error.message, error.stack, error.code);
    if (error.code === 'permission-denied' || error.code === 'PERMISSION_DENIED') {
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

// --- Goal Functions ---
const goalFromFirestore = (snapshot: QueryDocumentSnapshot<DocumentData> | DocumentSnapshot<DocumentData>): Goal => {
  const data = snapshot.data();
  if (!data) throw new Error("Goal data not found for snapshot ID: " + snapshot.id);
  return {
    id: snapshot.id,
    userId: data.userId,
    name: data.name,
    targetAmount: data.targetAmount,
    currentAmount: data.currentAmount,
    targetDate: data.targetDate ? safeToISOString(data.targetDate, 'targetDate', snapshot.id) : null,
    notes: data.notes,
    icon: data.icon,
    createdAt: safeToISOString(data.createdAt, 'createdAt', snapshot.id),
    updatedAt: safeToISOString(data.updatedAt, 'updatedAt', snapshot.id),
  } as Goal;
};

export async function addGoal(userId: string, goalData: Omit<FirestoreGoalData, 'createdAt' | 'updatedAt' | 'userId'>): Promise<string> {
  if (!userId) throw new Error('User ID is required to add a goal.');
  try {
    const dataToSave: any = {
      ...goalData,
      userId,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    };
    if (goalData.targetDate) {
      dataToSave.targetDate = Timestamp.fromDate(new Date(goalData.targetDate));
    } else {
      dataToSave.targetDate = null;
    }

    const docRef = await addDoc(collection(db, 'users', userId, 'goals'), dataToSave);
    return docRef.id;
  } catch (error) {
    console.error("[Firestore] Error adding goal: ", error);
    throw error;
  }
}

export async function getGoals(userId: string): Promise<Goal[]> {
  if (!userId) throw new Error('User ID is required to get goals.');
  try {
    const q = query(collection(db, 'users', userId, 'goals'), orderBy('targetDate', 'asc'), orderBy('createdAt', 'desc'));
    const querySnapshot = await getDocs(q);
    return querySnapshot.docs.map(docSnapshot => goalFromFirestore(docSnapshot));
  } catch (error) {
    console.error("[Firestore] Error getting goals: ", error);
    throw error;
  }
}

export async function updateGoal(userId: string, goalId: string, goalData: Partial<Omit<FirestoreGoalData, 'userId' | 'createdAt'>>): Promise<void> {
  if (!userId || !goalId) throw new Error('User ID and Goal ID are required.');
  try {
    const docRef = doc(db, 'users', userId, 'goals', goalId);
    const updateData: any = { ...goalData, updatedAt: serverTimestamp() };

    if (goalData.hasOwnProperty('targetDate')) {
      updateData.targetDate = goalData.targetDate ? Timestamp.fromDate(new Date(goalData.targetDate)) : null;
    }
    await updateDoc(docRef, updateData);
  } catch (error) {
    console.error("[Firestore] Error updating goal: ", error);
    throw error;
  }
}

export async function deleteGoal(userId: string, goalId: string): Promise<void> {
  if (!userId || !goalId) throw new Error('User ID and Goal ID are required.');
  try {
    const docRef = doc(db, 'users', userId, 'goals', goalId);
    await deleteDoc(docRef);
  } catch (error) {
    console.error("[Firestore] Error deleting goal: ", error);
    throw error;
  }
}


// --- User Settings Functions ---

const DEFAULT_DASHBOARD_SETTINGS: DashboardWidgetSettings = {
  showSpendingSummary: true,
  showBudgetProgress: true,
  showNetBalance: true,
  showRecentTransactions: true,
  showTopCategories: true,
  selectedDashboardMonth: null, // Default to current month (handled by client)
};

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
        appearance: data.appearance || { theme: 'system' },
        currency: data.currency || 'USD',
        dashboardSettings: { 
          ...DEFAULT_DASHBOARD_SETTINGS, 
          ...(data.dashboardSettings || {}),
          selectedDashboardMonth: data.dashboardSettings?.selectedDashboardMonth !== undefined ? data.dashboardSettings.selectedDashboardMonth : null,
        },
        updatedAt: data.updatedAt ? safeToISOString(data.updatedAt, 'updatedAt', docSnap.id) : new Date(0).toISOString(),
      };
      return settingsData;
    }
    // If settings doc doesn't exist, create it with defaults
    const defaultSettings: UserSettings = {
      notifications: { budgetAlerts: true, billReminders: false, dailySummary: true },
      appearance: { theme: 'system' },
      currency: 'USD',
      dashboardSettings: DEFAULT_DASHBOARD_SETTINGS,
    };
    await setDoc(docRef, {
      ...defaultSettings,
      updatedAt: serverTimestamp()
    });
    // Fetch again to ensure serverTimestamp is resolved
    const newSnap = await getDoc(docRef);
    const newData = newSnap.data();
    return {
      ...defaultSettings,
      updatedAt: newData?.updatedAt ? safeToISOString(newData.updatedAt, 'updatedAt', newSnap.id) : new Date().toISOString(),
    };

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

export async function updateUserDashboardSettings(userId: string, dashboardSettings: DashboardWidgetSettings): Promise<void> {
  if (!userId) throw new Error('User ID is required to update dashboard settings.');
  try {
    const settingsDocRef = doc(db, 'users', userId, 'settings', 'appSettings');
    // Ensure selectedDashboardMonth is explicitly set to null if undefined, to clear it in Firestore
    const settingsToSave = {
      ...dashboardSettings,
      selectedDashboardMonth: dashboardSettings.selectedDashboardMonth !== undefined ? dashboardSettings.selectedDashboardMonth : null,
    };
    await setDoc(settingsDocRef, { dashboardSettings: settingsToSave, updatedAt: serverTimestamp() }, { merge: true });
  } catch (error) {
    console.error("[Firestore] Error updating dashboard settings: ", error);
    throw error;
  }
}


// --- Data Export/Import Functions ---
export async function getAllUserDataForExport(userId: string): Promise<UserExportData> {
  if (!userId) throw new Error('User ID is required for data export.');
  try {
    const transactions = (await getTransactions(userId)).map(({ id, userId, ...rest }) => rest);
    const budgets = (await getBudgets(userId)).map(({ id, userId, ...rest }) => rest);
    const goals = (await getGoals(userId)).map(({ id, userId, ...rest }) => rest);
    const categories = (await getUserCategories(userId)).map(({ id, userId, ...rest }) => rest);
    const settingsData = await getUserSettings(userId);
    const settings = settingsData ? (({ updatedAt, ...rest }) => rest)(settingsData) : {
      notifications: { budgetAlerts: true, billReminders: false, dailySummary: true },
      appearance: { theme: 'system' as const },
      currency: 'USD',
      dashboardSettings: DEFAULT_DASHBOARD_SETTINGS,
    };


    return {
      transactions,
      budgets,
      goals,
      categories,
      settings,
      exportDate: new Date().toISOString(),
      appVersion: APP_VERSION,
    };
  } catch (error) {
    console.error("[Firestore] Error exporting all user data: ", error);
    throw error;
  }
}

async function deleteAllUserCollectionData(userId: string, collectionName: string): Promise<void> {
  const collRef = collection(db, 'users', userId, collectionName);
  const snapshot = await getDocs(query(collRef));
  const batch = writeBatch(db);
  snapshot.docs.forEach(doc => batch.delete(doc.ref));
  await batch.commit();
  console.log(`[Firestore] Deleted all data from ${collectionName} for user ${userId}`);
}

export async function importAllUserData(userId: string, data: UserExportData): Promise<void> {
  if (!userId) throw new Error('User ID is required for data import.');
  if (!data) throw new Error('No data provided for import.');

  try {
    // 1. Delete existing data
    console.log("[Firestore Import] Deleting existing data...");
    await deleteAllUserCollectionData(userId, 'transactions');
    await deleteAllUserCollectionData(userId, 'budgets');
    await deleteAllUserCollectionData(userId, 'goals');
    await deleteAllUserCollectionData(userId, 'categories');

    // 2. Import new data using batches
    console.log("[Firestore Import] Importing new data...");

    // Import Transactions
    if (data.transactions && data.transactions.length > 0) {
      const transactionsBatch = writeBatch(db);
      data.transactions.forEach(item => {
        const docRef = doc(collection(db, 'users', userId, 'transactions'));
        transactionsBatch.set(docRef, {
          ...item,
          userId,
          date: Timestamp.fromDate(new Date(item.date)),
          createdAt: item.createdAt ? Timestamp.fromDate(new Date(item.createdAt)) : serverTimestamp(),
          updatedAt: item.updatedAt ? Timestamp.fromDate(new Date(item.updatedAt)) : serverTimestamp(),
          recurrence: item.recurrence ? {
            ...item.recurrence,
            endDate: item.recurrence.endDate ? Timestamp.fromDate(new Date(item.recurrence.endDate)) : null,
            nextDueDate: item.recurrence.nextDueDate ? Timestamp.fromDate(new Date(item.recurrence.nextDueDate)) : null,
          } : null,
        });
      });
      await transactionsBatch.commit();
      console.log(`[Firestore Import] Imported ${data.transactions.length} transactions.`);
    }

    // Import Budgets
    if (data.budgets && data.budgets.length > 0) {
      const budgetsBatch = writeBatch(db);
      data.budgets.forEach(item => {
        const docRef = doc(collection(db, 'users', userId, 'budgets'));
        budgetsBatch.set(docRef, {
          ...item,
          userId,
          startDate: Timestamp.fromDate(new Date(item.startDate)),
          endDate: item.endDate ? Timestamp.fromDate(new Date(item.endDate)) : null,
          createdAt: item.createdAt ? Timestamp.fromDate(new Date(item.createdAt)) : serverTimestamp(),
          updatedAt: item.updatedAt ? Timestamp.fromDate(new Date(item.updatedAt)) : serverTimestamp(),
        });
      });
      await budgetsBatch.commit();
      console.log(`[Firestore Import] Imported ${data.budgets.length} budgets.`);
    }

    // Import Goals
    if (data.goals && data.goals.length > 0) {
      const goalsBatch = writeBatch(db);
      data.goals.forEach(item => {
        const docRef = doc(collection(db, 'users', userId, 'goals'));
        goalsBatch.set(docRef, {
          ...item,
          userId,
          targetDate: item.targetDate ? Timestamp.fromDate(new Date(item.targetDate)) : null,
          createdAt: item.createdAt ? Timestamp.fromDate(new Date(item.createdAt)) : serverTimestamp(),
          updatedAt: item.updatedAt ? Timestamp.fromDate(new Date(item.updatedAt)) : serverTimestamp(),
        });
      });
      await goalsBatch.commit();
      console.log(`[Firestore Import] Imported ${data.goals.length} goals.`);
    }

    // Import Categories
    if (data.categories && data.categories.length > 0) {
      const categoriesBatch = writeBatch(db);
      data.categories.forEach(item => {
        const docRef = doc(collection(db, 'users', userId, 'categories'));
        categoriesBatch.set(docRef, {
          ...item,
          userId,
          createdAt: item.createdAt ? Timestamp.fromDate(new Date(item.createdAt)) : serverTimestamp(),
          updatedAt: item.updatedAt ? Timestamp.fromDate(new Date(item.updatedAt)) : serverTimestamp(),
        });
      });
      await categoriesBatch.commit();
      console.log(`[Firestore Import] Imported ${data.categories.length} categories.`);
    }

    // 3. Import Settings
    if (data.settings) {
      const settingsDocRef = doc(db, 'users', userId, 'settings', 'appSettings');
      const settingsToImport = {
        ...data.settings,
        dashboardSettings: {
          ...DEFAULT_DASHBOARD_SETTINGS, // Ensure all dashboard widget flags are present
          ...(data.settings.dashboardSettings || {}), // Override with imported widget flags
          selectedDashboardMonth: data.settings.dashboardSettings?.selectedDashboardMonth !== undefined
            ? data.settings.dashboardSettings.selectedDashboardMonth
            : null, // Ensure selectedDashboardMonth is handled
        },
        updatedAt: serverTimestamp(),
      };
      await setDoc(settingsDocRef, settingsToImport);
      console.log("[Firestore Import] Imported user settings.");
    }

    console.log("[Firestore Import] Data import completed successfully.");

  } catch (error) {
    console.error("[Firestore] Error importing all user data: ", error);
    throw error;
  }
}
