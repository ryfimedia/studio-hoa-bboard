
'use server';

import { auth, db } from '@/lib/firebase-admin';
import { cookies } from 'next/headers';
import { UserProfile } from '@/lib/types';


// This is a simplified example. In a real app, you'd want more robust error handling.
export async function signUpWithEmail({ email, password, role }: { email: string, password: string, role: string }) {
  try {
    const userRecord = await auth.createUser({ email, password });
    await auth.setCustomUserClaims(userRecord.uid, { role });
    await db.collection('users').doc(userRecord.uid).set({
      email,
      role,
      uid: userRecord.uid,
    });
    return { success: true };
  } catch (error: any) {
    return { success: false, error: error.message };
  }
}

export async function acceptInvite({ token, uid }: { token: string, uid: string }) {
    const invitesRef = db.collection('invites');
    const q = query(invitesRef, where('token', '==', token), where('status', '==', 'pending'));
    const snapshot = await q.get();

    if (snapshot.empty) {
        return { success: false, error: 'This invitation is invalid or has already been accepted.' };
    }

    const inviteDoc = snapshot.docs[0];
    const invite = inviteDoc.data();
    
    if (invite.expiresAt.toDate() < new Date()) {
        await inviteDoc.ref.update({ status: 'expired' });
        return { success: false, error: 'This invitation has expired.' };
    }

    try {
        // Update user's custom claims
        await auth.setCustomUserClaims(uid, { role: invite.role, hoaId: invite.hoaId });
        
        // Update user document
        await db.collection('users').doc(uid).set({
            role: invite.role,
            hoaId: invite.hoaId
        }, { merge: true });

        // Update invite status
        await inviteDoc.ref.update({ status: 'accepted', acceptedAt: Timestamp.now(), acceptedBy: uid });
        
        await trackEvent('invite_accepted', {
            hoaId: invite.hoaId,
            userId: uid,
            inviteId: inviteDoc.id,
        });

        return { success: true, hoaId: invite.hoaId };
    } catch (error: any) {
        return { success: false, error: error.message };
    }
}


export async function signOut() {
  cookies().delete('session');
  return { success: true };
}

export async function createSessionCookie(idToken: string) {
    // Prevent crash if admin SDK is not initialized
    if (!auth || typeof auth.createSessionCookie !== 'function') {
        console.warn('Firebase Admin not initialized. Skipping session cookie creation.');
        return;
    }
    const expiresIn = 60 * 60 * 24 * 5 * 1000; // 5 days
    const sessionCookie = await auth.createSessionCookie(idToken, { expiresIn });
    cookies().set('session', sessionCookie, { maxAge: expiresIn, httpOnly: true, secure: true });
}

export async function getUserFromSession() {
    const sessionCookie = cookies().get('session')?.value;
    if (!sessionCookie) {
        return null;
    }
    try {
        // Prevent crash if admin SDK is not initialized
        if (!auth || typeof auth.verifySessionCookie !== 'function') {
            return null;
        }
        const decodedClaims = await auth.verifySessionCookie(sessionCookie, true);
        return decodedClaims;
    } catch (error) {
        return null;
    }
}


import { query, where, Timestamp } from 'firebase/firestore';
import { trackEvent } from '@/lib/analytics';
