
'use client';

import * as React from 'react';
import { 
  onAuthStateChanged, 
  User, 
  GoogleAuthProvider, 
  signInWithPopup, 
  signOut as firebaseSignOut,
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  updateProfile, 
  AuthError
} from 'firebase/auth';
import { auth } from '@/lib/firebase/config';
import { useToast } from '@/hooks/use-toast';
import { useRouter } from 'next/navigation';
import type { UserSettings } from '@/types';
import { getUserSettings } from '@/lib/firebase/firestore';

interface AuthContextType {
  user: User | null;
  loading: boolean;
  currency: string; // Added currency
  userSettings: UserSettings | null; // Added userSettings
  loginWithGoogle: () => Promise<void>;
  loginWithEmail: (email: string, pass: string) => Promise<void>;
  signupWithEmail: (email: string, pass: string) => Promise<void>;
  logout: () => Promise<void>;
  updateUserProfileName: (newName: string) => Promise<void>;
  refreshUserSettings: () => Promise<void>; // Added for manual refresh
}

const AuthContext = React.createContext<AuthContextType | undefined>(undefined);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = React.useState<User | null>(null);
  const [loading, setLoading] = React.useState(true);
  const [initialAuthProcessed, setInitialAuthProcessed] = React.useState(false);
  const [userSettings, setUserSettings] = React.useState<UserSettings | null>(null);
  const [currency, setCurrency] = React.useState<string>('USD'); // Default currency

  const { toast } = useToast();
  const router = useRouter();

  const fetchUserSettings = React.useCallback(async (currentUser: User | null) => {
    if (currentUser) {
      try {
        const settings = await getUserSettings(currentUser.uid);
        setUserSettings(settings);
        setCurrency(settings?.currency || 'USD');
      } catch (error) {
        console.error("Error fetching user settings in AuthContext:", error);
        setUserSettings(null); // Reset on error
        setCurrency('USD'); // Fallback to default
        // Optionally toast an error, but might be too noisy on every auth change
      }
    } else {
      setUserSettings(null);
      setCurrency('USD'); // Reset to default if no user
    }
  }, []);

  React.useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (currentUser) => {
      setUser(currentUser);
      await fetchUserSettings(currentUser); // Fetch settings on auth change
      setLoading(false);
      if (!initialAuthProcessed) {
        setInitialAuthProcessed(true);
      }
    });
    return () => unsubscribe();
  }, [initialAuthProcessed, fetchUserSettings]);

  React.useEffect(() => {
    if (initialAuthProcessed && !loading && user) {
      toast({
        title: "Connection Established",
        description: "Successfully connected and ready to go!",
        variant: "default", 
      });
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [initialAuthProcessed, loading, user]);

  const handleAuthError = (error: AuthError, context: string) => {
    console.error(`${context} error:`, error);
    let message = 'An unexpected error occurred.';
    if (error.code) {
      switch (error.code) {
        case 'auth/user-not-found':
        case 'auth/wrong-password':
          message = 'Invalid email or password.';
          break;
        case 'auth/email-already-in-use':
          message = 'This email is already in use. Please try logging in.';
          break;
        case 'auth/weak-password':
          message = 'Password is too weak. It should be at least 6 characters.';
          break;
        case 'auth/popup-closed-by-user':
            message = 'Google Sign-In cancelled by user.';
            break;
        case 'auth/requires-recent-login':
            message = 'This operation is sensitive and requires recent authentication. Please log in again.';
            break;
        default:
          message = error.message || `Failed to ${context}.`;
      }
    }
    toast({ title: `Error ${context}`, description: message, variant: 'destructive' });
  }

  const loginWithGoogle = async () => {
    setLoading(true);
    try {
      const provider = new GoogleAuthProvider();
      await signInWithPopup(auth, provider);
      // User state will be updated by onAuthStateChanged, which also fetches settings
      toast({ title: 'Login Successful', description: 'Welcome back!' });
      router.push('/'); 
    } catch (error) {
      handleAuthError(error as AuthError, 'logging in with Google');
    } finally {
      setLoading(false); // Loading false after potential settings fetch completes via onAuthStateChanged
    }
  };

  const loginWithEmail = async (email: string, pass: string) => {
    setLoading(true);
    try {
      await signInWithEmailAndPassword(auth, email, pass);
      toast({ title: 'Login Successful', description: 'Welcome back!' });
      router.push('/');
    } catch (error) {
      handleAuthError(error as AuthError, 'logging in');
    } finally {
      setLoading(false);
    }
  }

  const signupWithEmail = async (email: string, pass: string) => {
    setLoading(true);
    try {
      await createUserWithEmailAndPassword(auth, email, pass);
      toast({ title: 'Signup Successful', description: 'Welcome to BudgetFlow!' });
      router.push('/');
    } catch (error) {
      handleAuthError(error as AuthError, 'signing up');
    } finally {
      setLoading(false);
    }
  }

  const logout = async () => {
    setLoading(true);
    try {
      await firebaseSignOut(auth);
      setUser(null); 
      setUserSettings(null); // Clear settings on logout
      setCurrency('USD'); // Reset currency on logout
      toast({ title: 'Logged Out', description: 'You have been successfully logged out.' });
      router.push('/login');
    } catch (error) {
      handleAuthError(error as AuthError, 'logging out');
    } finally {
      setLoading(false);
    }
  };

  const updateUserProfileName = async (newName: string) => {
    if (!auth.currentUser) {
      toast({ title: "Error", description: "You must be logged in to update your profile.", variant: "destructive" });
      return;
    }
    setLoading(true); 
    try {
      await updateProfile(auth.currentUser, { displayName: newName });
      const updatedUser = { ...auth.currentUser, displayName: newName } as User;
      setUser(updatedUser); // Update local user state immediately
      toast({ title: "Profile Updated", description: "Your display name has been updated." });
    } catch (error) {
      handleAuthError(error as AuthError, "updating profile name");
    } finally {
      setLoading(false);
    }
  };
  
  const refreshUserSettings = React.useCallback(async () => {
    if (auth.currentUser) {
      await fetchUserSettings(auth.currentUser);
    }
  }, [fetchUserSettings]);


  const value = { user, loading, currency, userSettings, loginWithGoogle, loginWithEmail, signupWithEmail, logout, updateUserProfileName, refreshUserSettings };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
};

export const useAuth = (): AuthContextType => {
  const context = React.useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};
