
import { NextResponse, type NextRequest } from 'next/server';
import { stripe } from '@/lib/stripe';
import { getUserFromSession } from '@/app/auth/actions';
import { db } from '@/lib/firebase-admin';

export async function POST(req: NextRequest) {
    const user = await getUserFromSession();
    if (!user || user.role !== 'owner' || !user.hoaId) {
        return new NextResponse('Unauthorized', { status: 401 });
    }

    const { return_url } = await req.json();

    if (!return_url) {
        return new NextResponse('Missing return_url', { status: 400 });
    }

    try {
        const hoaRef = db.collection('hoas').doc(user.hoaId);
        const hoaDoc = await hoaRef.get();

        if (!hoaDoc.exists || !hoaDoc.data()?.stripeCustomerId) {
            return new NextResponse('Stripe customer not found for this HOA.', { status: 404 });
        }

        const stripeCustomerId = hoaDoc.data()?.stripeCustomerId;

        const portalSession = await stripe.billingPortal.sessions.create({
            customer: stripeCustomerId,
            return_url,
        });

        return NextResponse.json({ url: portalSession.url });

    } catch (error) {
        console.error('Stripe portal error:', error);
        return new NextResponse('Internal Server Error', { status: 500 });
    }
}
