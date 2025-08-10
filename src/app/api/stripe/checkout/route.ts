
import { NextResponse, type NextRequest } from 'next/server';
import { stripe, getStripePriceId } from '@/lib/stripe';
import { getUserFromSession } from '@/app/auth/actions';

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

  try {
    const session = await stripe.checkout.sessions.create({
      payment_method_types: ['card'],
      mode: 'subscription',
      line_items: [{
        price: priceId,
        quantity: 1,
      }],
      client_reference_id: user.hoaId,
      success_url,
      cancel_url,
    });

    return NextResponse.json({ sessionId: session.id });
  } catch (error) {
    console.error('Stripe checkout error:', error);
    return new NextResponse('Internal Server Error', { status: 500 });
  }
}
