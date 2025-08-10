
'use client';

import { createContext, useContext, ReactNode, useState, useEffect } from 'react';
import { onAuthStateChanged, User, signInWithPopup, GoogleAuthProvider, signInWithEmailAndPassword, createUserWithEmailAndPassword, getIdTokenResult, signOut as firebaseSignOut, setPersistence, browserLocalPersistence } from 'firebase/auth';
import { auth, db } from '@/lib/firebase';
import { doc, getDoc, setDoc, addDoc, collection, serverTimestamp } from 'firebase/firestore';
import { createSessionCookie, signOut as signOutAction } from '@/app/auth/actions';
import { getSeatsForPlan } from '@/lib/stripe';
import { trackEvent } from '@/lib/analytics';
import { stripe } from '@/lib/stripe';
import { useRouter, usePathname } from 'next/navigation';


interface AuthContextType {
  user: User | null;
  loading: boolean;
  role: string | null;
  hoaId: string | null;
  signIn: (email:string, pass:string) => Promise<{ success: boolean; error?: any; }>;
  signUp: (email:string, pass:string, role: string) => Promise<{ success: boolean; error?: any; }>;
  signInWithGoogle: () => Promise<{ success: boolean; error?: any; }>;
  signOut: () => void;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: ReactNode; }) {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const [role, setRole] = useState<string | null>(null);
  const [hoaId, setHoaId] = useState<string | null>(null);
  const router = useRouter();
  const pathname = usePathname();
  
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (user) => {
        setLoading(true);
        if (user) {
            setUser(user);
            
            const idTokenResult = await user.getIdTokenResult(true); // Force refresh claims
            const userRole = idTokenResult.claims.role || null;
            let userHoaId = idTokenResult.claims.hoaId || null;

            if (!userHoaId && userRole === 'owner') {
                const stripeCustomer = await stripe.customers.create({
                    email: user.email!,
                    name: user.displayName || user.email!,
                    metadata: { uid: user.uid }
                });

                const newHoaRef = await addDoc(collection(db, 'hoas'), {
                    name: `${user.displayName || user.email?.split('@')[0]}'s HOA`,
                    createdAt: serverTimestamp(),
                    createdBy: user.uid,
                    plan: 'starter',
                    seats: getSeatsForPlan('starter'),
                    stripeSubscriptionStatus: 'incomplete',
                    stripeCustomerId: stripeCustomer.id,
                });
                userHoaId = newHoaRef.id;
                
                await fetch('/api/auth/set-claims', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ uid: user.uid, claims: { role: 'owner', hoaId: userHoaId } }),
                });
                await setDoc(doc(db, 'users', user.uid), { hoaId: userHoaId }, { merge: true });
                const finalTokenResult = await user.getIdTokenResult(true);
                setRole(finalTokenResult.claims.role || null);
                setHoaId(finalTokenResult.claims.hoaId || null);
            } else {
                 setRole(userRole);
                 setHoaId(userHoaId);
            }
            const idToken = await user.getIdToken();
            await createSessionCookie(idToken);
            
            // Redirect logic for authenticated users
            const isAuthPage = pathname === '/login' || pathname === '/register';
            if (isAuthPage) {
                router.replace('/dashboard');
            }

        } else {
            setUser(null);
            setRole(null);
            setHoaId(null);
            await signOutAction();

            // Redirect logic for unauthenticated users
            const isProtectedPage = pathname.startsWith('/dashboard') || pathname.startsWith('/admin') || pathname.startsWith('/settings');
            if (isProtectedPage) {
                router.replace(`/login?next=${encodeURIComponent(pathname)}`);
            }
        }
        setLoading(false);
    });

    return () => unsubscribe();
  }, [pathname, router]);

  const commonSignInLogic = async (user: User, method: 'google' | 'email' = 'email') => {
    await user.getIdToken(true);
    const userDocRef = doc(db, "users", user.uid);
    const userDoc = await getDoc(userDocRef);

    if (!userDoc.exists()) {
        const defaultRole = "owner";
        await setDoc(userDocRef, {
            uid: user.uid,
            email: user.email,
            displayName: user.displayName,
            photoURL: user.photoURL,
            role: defaultRole,
            createdAt: serverTimestamp(),
        });
        await fetch('/api/auth/set-claims', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ uid: user.uid, claims: { role: defaultRole } }),
        });
        await trackEvent('user_registered', { userId: user.uid, role: defaultRole, method });
        await user.getIdToken(true);
    }
  }

  const signUp = async (email: string, pass: string, role: string) => {
    try {
        await setPersistence(auth, browserLocalPersistence);
        const userCredential = await createUserWithEmailAndPassword(auth, email, pass);
        const user = userCredential.user;
        await setDoc(doc(db, "users", user.uid), {
            uid: user.uid,
            email: user.email,
            role,
            createdAt: serverTimestamp(),
        });
        
        await fetch('/api/auth/set-claims', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ uid: user.uid, claims: { role } }),
        });
        await user.getIdToken(true);
        await trackEvent('user_registered', { userId: user.uid, role, method: 'email' });
        return { success: true };
    } catch(error: any) {
        return { success: false, error: error.message };
    }
  }

  const signIn = async (email: string, pass: string) => {
    try {
        await setPersistence(auth, browserLocalPersistence);
        const userCredential = await signInWithEmailAndPassword(auth, email, pass);
        await commonSignInLogic(userCredential.user, 'email');
        return { success: true };
    } catch(error: any) {
        return { success: false, error: error.message };
    }
  }

  const signInWithGoogle = async () => {
    try {
        await setPersistence(auth, browserLocalPersistence);
        const provider = new GoogleAuthProvider();
        const result = await signInWithPopup(auth, provider);
        await commonSignInLogic(result.user, 'google');
        return { success: true };
    } catch (error: any) {
        return { success: false, error: error.message };
    }
  };

  const signOut = async () => {
    await firebaseSignOut(auth);
  };

  const value = { user, loading, role, hoaId, signIn, signUp, signInWithGoogle, signOut };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};
