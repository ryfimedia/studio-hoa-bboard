
'use client';

import { createContext, useContext, ReactNode, useState, useEffect } from 'react';
import { onAuthStateChanged, User, signInWithPopup, GoogleAuthProvider, signInWithEmailAndPassword, createUserWithEmailAndPassword, getIdTokenResult } from 'firebase/auth';
import { auth, db } from '@/lib/firebase';
import { doc, getDoc, setDoc, addDoc, collection, Timestamp, serverTimestamp } from 'firebase/firestore';
import { createSessionCookie, signOut as signOutAction, getUserFromSession } from '@/app/auth/actions';
import { usePathname, useRouter } from 'next/navigation';
import { getSeatsForPlan } from '@/lib/stripe';
import { trackEvent } from '@/lib/analytics';
import { stripe } from '@/lib/stripe';


interface AuthContextType {
  user: User | null;
  loading: boolean;
  role: string | null;
  hoaId: string | null;
  signIn: (email:string, pass:string) => Promise<any>;
  signUp: (email:string, pass:string, role: string) => Promise<any>;
  signInWithGoogle: () => Promise<any>;
  signOut: () => void;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

interface AuthProviderProps {
  children: ReactNode;
}

export function AuthProvider({ children }: AuthProviderProps) {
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
        
        const idTokenResult = await getIdTokenResult(user, true); // Force refresh
        const userRole = idTokenResult.claims.role || null;
        let userHoaId = idTokenResult.claims.hoaId || null;

        if (!userHoaId && userRole === 'owner') {
             // This is a new owner, create an HOA for them.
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
            
            // Update user's custom claims with the new HOA ID
            try {
                 await fetch('/api/auth/set-claims', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ uid: user.uid, claims: { role: 'owner', hoaId: userHoaId } }),
                });

                await setDoc(doc(db, 'users', user.uid), { hoaId: userHoaId }, { merge: true });
            } catch (e) {
                console.error("Could not set claims for new owner", e);
            }
        }
        
        setRole(userRole);
        setHoaId(userHoaId);

        // Create session cookie
        const idToken = await user.getIdToken();
        if (idToken) {
          await createSessionCookie(idToken);
        }

        // Redirect to dashboard if on an auth page
        if (pathname.startsWith('/login') || pathname.startsWith('/register')) {
            router.push('/dashboard');
        }

      } else {
        setUser(null);
        setRole(null);
        setHoaId(null);
        await signOutAction();
      }
      setLoading(false);
    });

    return () => unsubscribe();
  }, [pathname, router]);

  const signUp = async (email: string, pass: string, role: string) => {
    setLoading(true);
    try {
        const userCredential = await createUserWithEmailAndPassword(auth, email, pass);
        const user = userCredential.user;
        await setDoc(doc(db, "users", user.uid), {
            uid: user.uid,
            email: user.email,
            role,
            createdAt: serverTimestamp(),
        });
        
        // Set custom claims
        await fetch('/api/auth/set-claims', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ uid: user.uid, claims: { role } }),
        });

        await trackEvent('user_registered', { userId: user.uid, role });

        // We'll rely on the onAuthStateChanged listener to set the user state and redirect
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
            // New user, default to owner. The onAuthStateChanged logic will create the HOA.
            const defaultRole = "owner";
            await setDoc(userDocRef, {
                uid: user.uid,
                email: user.email,
                displayName: user.displayName,
                photoURL: user.photoURL,
                role: defaultRole,
                createdAt: serverTimestamp(),
            });
            // Set custom claims
            await fetch('/api/auth/set-claims', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ uid: user.uid, claims: { role: defaultRole } }),
            });
             await trackEvent('user_registered', { userId: user.uid, role: defaultRole, method: 'google' });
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
