
import { NextResponse, type NextRequest } from 'next/server';
import { stripe, getStripePriceId } from '@/lib/stripe';
import { getUserFromSession } from '@/app/auth/actions';
import { db } from '@/lib/firebase-admin';

export async function POST(req: NextRequest) {
  const user = await getUserFromSession();
  if (!user || !user.hoaId) {
    return new NextResponse('Unauthorized', { status: 401 });
  }

  const { plan, success_url, cancel_url } = await req.json();

  if (!plan || !success_url || !cancel_url) {
    return new NextResponse('Missing parameters', { status: 400 });
  }
  
  const priceId = getStripePriceId(plan);
  
  const hoaRef = db.collection('hoas').doc(user.hoaId);
  const hoaDoc = await hoaRef.get();
  const stripeCustomerId = hoaDoc.data()?.stripeCustomerId;

  try {
    const session = await stripe.checkout.sessions.create({
      payment_method_types: ['card'],
      mode: 'subscription',
      customer: stripeCustomerId, // pre-fill customer if it exists
      line_items: [{
        price: priceId,
        quantity: 1,
      }],
      metadata: {
        hoaId: user.hoaId,
      },
      success_url,
      cancel_url,
    });

    return NextResponse.json({ sessionId: session.id });
  } catch (error) {
    console.error('Stripe checkout error:', error);
    return new NextResponse('Internal Server Error', { status: 500 });
  }
}
