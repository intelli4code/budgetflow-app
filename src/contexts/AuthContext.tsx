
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

interface AuthContextType {
  user: User | null;
  loading: boolean;
  loginWithGoogle: () => Promise<void>;
  loginWithEmail: (email: string, pass: string) => Promise<void>;
  signupWithEmail: (email: string, pass: string) => Promise<void>;
  logout: () => Promise<void>;
  updateUserProfileName: (newName: string) => Promise<void>;
}

const AuthContext = React.createContext<AuthContextType | undefined>(undefined);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = React.useState<User | null>(null);
  const [loading, setLoading] = React.useState(true);
  const [initialAuthProcessed, setInitialAuthProcessed] = React.useState(false); // Added
  const { toast } = useToast();
  const router = useRouter();

  React.useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (currentUser) => {
      setUser(currentUser);
      setLoading(false);
      if (!initialAuthProcessed) { // Added check
        setInitialAuthProcessed(true);
      }
    });
    return () => unsubscribe();
  }, [initialAuthProcessed]); // Added initialAuthProcessed to dependency array

  // Effect for showing "connected to DB" toast
  React.useEffect(() => {
    if (initialAuthProcessed && !loading && user) { // Show only if user is logged in
      toast({
        title: "Connection Established",
        description: "Successfully connected and ready to go!",
        variant: "default", 
      });
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [initialAuthProcessed, loading, user]); // Removed toast from deps as it's stable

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
      toast({ title: 'Login Successful', description: 'Welcome back!' });
      router.push('/'); 
    } catch (error) {
      handleAuthError(error as AuthError, 'logging in with Google');
    } finally {
      setLoading(false);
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
      // This user object might not have displayName yet if not set during signup.
      // It's generally better to rely on onAuthStateChanged for the user state.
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
      setUser(null); // Explicitly set user to null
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
    setLoading(true); // Indicate loading during profile update
    try {
      await updateProfile(auth.currentUser, { displayName: newName });
      // Manually update the user state as onAuthStateChanged might not fire immediately for profile updates
      // Or rely on onAuthStateChanged to update the user object naturally.
      // For immediate feedback, create a new user object:
      const updatedUser = { ...auth.currentUser, displayName: newName } as User;
      setUser(updatedUser);
      toast({ title: "Profile Updated", description: "Your display name has been updated." });
    } catch (error) {
      handleAuthError(error as AuthError, "updating profile name");
    } finally {
      setLoading(false);
    }
  };

  const value = { user, loading, loginWithGoogle, loginWithEmail, signupWithEmail, logout, updateUserProfileName };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
};

export const useAuth = (): AuthContextType => {
  const context = React.useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};
