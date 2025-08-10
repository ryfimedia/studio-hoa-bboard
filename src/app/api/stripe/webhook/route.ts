
import { type NextRequest, NextResponse } from 'next/server';
import { headers } from 'next/headers';
import Stripe from 'stripe';
import { stripe, getPlanFromPriceId, getSeatsForPlan } from '@/lib/stripe';
import { db } from '@/lib/firebase-admin';

const webhookSecret = process.env.STRIPE_WEBHOOK_SECRET!;

export async function POST(req: NextRequest) {
  const buf = await req.text();
  const sig = headers().get('stripe-signature')!;

  let event: Stripe.Event;

  try {
    event = stripe.webhooks.constructEvent(buf, sig, webhookSecret);
  } catch (err) {
    const errorMessage = err instanceof Error ? err.message : 'Unknown error';
    console.warn(`Webhook signature verification failed: ${errorMessage}`);
    return NextResponse.json({ error: 'Webhook error' }, { status: 400 });
  }

  try {
    switch (event.type) {
      case 'checkout.session.completed':
        const session = event.data.object as Stripe.Checkout.Session;
        if (session.mode === 'subscription' && session.metadata?.hoaId) {
          const hoaId = session.metadata.hoaId;
          const stripeCustomerId = session.customer as string;
          const stripeSubscriptionId = session.subscription as string;
          
          const lineItem = (await stripe.checkout.sessions.listLineItems(session.id)).data[0];
          if (!lineItem || !lineItem.price) {
             throw new Error('Could not find price in checkout session');
          }

          const plan = getPlanFromPriceId(lineItem.price.id);
          const seats = getSeatsForPlan(plan);

          await db.collection('hoas').doc(hoaId).update({
            plan: plan,
            seats: seats,
            stripeCustomerId: stripeCustomerId,
            stripeSubscriptionId: stripeSubscriptionId,
            stripeSubscriptionStatus: 'active'
          });
        }
        break;

      case 'customer.subscription.updated':
      case 'customer.subscription.deleted':
        const subscription = event.data.object as Stripe.Subscription;
        const stripeCustomerIdForUpdate = subscription.customer as string;
        
        const hoasQuery = await db.collection('hoas')
            .where('stripeCustomerId', '==', stripeCustomerIdForUpdate)
            .limit(1)
            .get();

        if (!hoasQuery.empty) {
            const hoaDoc = hoasQuery.docs[0];
            const priceId = subscription.items.data[0].price.id;
            const plan = getPlanFromPriceId(priceId);
            const seats = getSeatsForPlan(plan);

            await hoaDoc.ref.update({
                plan: plan,
                seats: seats,
                stripeSubscriptionStatus: subscription.status
            });
        }
        break;

      default:
        // console.warn(`Unhandled event type: ${event.type}`);
    }
  } catch (error) {
    console.error('Webhook handler error:', error);
    return NextResponse.json({ error: 'Webhook handler failed.' }, { status: 500 });
  }

  return NextResponse.json({ received: true });
}
