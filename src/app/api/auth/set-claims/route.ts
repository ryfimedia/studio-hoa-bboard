// src/app/api/auth/set-claims/route.ts
import { NextResponse, type NextRequest } from 'next/server';
import { auth } from '@/lib/firebase-admin';

export async function POST(req: NextRequest) {
  try {
    const { uid, claims } = await req.json();

    if (!uid || !claims) {
      return new NextResponse('Missing parameters: uid and claims are required.', { status: 400 });
    }
    
    // Ensure you have logic to verify that the request is authorized
    // For instance, check if the caller is an admin or the user themselves.
    // This is a simplified example.

    await auth.setCustomUserClaims(uid, claims);

    return NextResponse.json({ success: true, message: `Custom claims set for user ${uid}` });
  } catch (error) {
    console.error('Error setting custom claims:', error);
    const errorMessage = error instanceof Error ? error.message : 'An unknown error occurred.';
    return new NextResponse(JSON.stringify({ success: false, error: errorMessage }), { status: 500 });
  }
}
