'use client';

import { createContext, useContext, ReactNode, useState, useEffect } from 'react';
import { onAuthStateChanged, User, signInWithPopup, GoogleAuthProvider, signInWithEmailAndPassword, createUserWithEmailAndPassword } from 'firebase/auth';
import { auth, db } from '@/lib/firebase';
import { doc, getDoc, setDoc } from 'firebase/firestore';
import { createSessionCookie, signOut as signOutAction } from '@/app/auth/actions';
import { useRouter } from 'next/navigation';

interface AuthContextType {
  user: User | null;
  loading: boolean;
  role: string | null;
  hoaId: string | null;
  signIn: (email:string, pass:string) => Promise<any>;
  signUp: (email:string, pass:string, role: string, hoaId: string) => Promise<any>;
  signInWithGoogle: () => Promise<any>;
  signOut: () => void;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

interface AuthProviderProps {
  children: ReactNode;
  user: any; // Type from server-side session
}

export function AuthProvider({ children, user: serverUser }: AuthProviderProps) {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const [role, setRole] = useState<string | null>(null);
  const [hoaId, setHoaId] = useState<string | null>(null);
  const router = useRouter();

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (user) => {
      setLoading(true);
      if (user) {
        setUser(user);
        const token = await user.getIdTokenResult();
        const userRole = token.claims.role || null;
        const userHoaId = token.claims.hoaId || null;
        
        // If claims are not on the token, fetch from firestore
        if(!userRole) {
            const userDoc = await getDoc(doc(db, 'users', user.uid));
            if (userDoc.exists()) {
                const data = userDoc.data();
                setRole(data.role);
                setHoaId(data.hoaId);
            }
        } else {
            setRole(userRole);
            setHoaId(userHoaId);
        }

        // Create session cookie
        const idToken = await user.getIdToken();
        await createSessionCookie(idToken);

      } else {
        setUser(null);
        setRole(null);
        setHoaId(null);
        if (serverUser) {
           signOutAction();
        }
      }
      setLoading(false);
    });

    return () => unsubscribe();
  }, [serverUser]);

  const signUp = async (email: string, pass: string, role: string, hoaId: string) => {
    setLoading(true);
    try {
        const userCredential = await createUserWithEmailAndPassword(auth, email, pass);
        await setDoc(doc(db, "users", userCredential.user.uid), {
            uid: userCredential.user.uid,
            email: userCredential.user.email,
            role,
            hoaId,
        });
        // We'll rely on the onAuthStateChanged listener to set the user state
        return { success: true };
    } catch(error: any) {
        return { success: false, error: error.message };
    } finally {
        setLoading(false);
    }
  }

  const signIn = async (email: string, pass: string) => {
    setLoading(true);
    try {
        await signInWithEmailAndPassword(auth, email, pass);
        // onAuthStateChanged will handle the rest
        return { success: true };
    } catch(error: any) {
        return { success: false, error: error.message };
    } finally {
        setLoading(false);
    }
  }

  const signInWithGoogle = async () => {
    setLoading(true);
    try {
        const provider = new GoogleAuthProvider();
        const result = await signInWithPopup(auth, provider);
        const user = result.user;
        
        // Check if user exists in Firestore
        const userDocRef = doc(db, "users", user.uid);
        const userDoc = await getDoc(userDocRef);

        if (!userDoc.exists()) {
            // New user, prompt for role/HOA ID or set defaults
            // For now, we will set a default role and redirect to a profile page to complete setup
            const defaultRole = "resident";
            const defaultHoaId = "default-hoa"; // You should have a better way to handle this
            await setDoc(userDocRef, {
                uid: user.uid,
                email: user.email,
                displayName: user.displayName,
                photoURL: user.photoURL,
                role: defaultRole,
                hoaId: defaultHoaId,
            });
            setRole(defaultRole);
            setHoaId(defaultHoaId);
        }
        // onAuthStateChanged will handle the rest
        return { success: true };
    } catch (error: any) {
        return { success: false, error: error.message };
    } finally {
        setLoading(false);
    }
  };


  const signOut = async () => {
    setLoading(true);
    await auth.signOut();
    await signOutAction(); // Clear server session
    setUser(null);
    setRole(null);
    setHoaId(null);
    router.push('/login');
    setLoading(false);
  };

  const value = { user, loading, role, hoaId, signIn, signUp, signInWithGoogle, signOut };

  return <AuthContext.Provider value={value}>{!loading && children}</AuthContext.Provider>;
}

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};
