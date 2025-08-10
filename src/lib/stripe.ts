import Stripe from 'stripe';

export const stripe = new Stripe(process.env.STRIPE_SECRET_KEY!, {
  apiVersion: '2024-06-20',
  typescript: true,
});

export const getStripePriceId = (plan: 'starter' | 'growth' | 'enterprise'): string => {
    switch (plan) {
        case 'starter':
            return process.env.STRIPE_PRICE_ID_STARTER!;
        case 'growth':
            return process.env.STRIPE_PRICE_ID_GROWTH!;
        case 'enterprise':
            return process.env.STRIPE_PRICE_ID_ENTERPRISE!;
        default:
            throw new Error(`Invalid plan: ${plan}`);
    }
}

export const getPlanFromPriceId = (priceId: string): 'starter' | 'growth' | 'enterprise' => {
    if (priceId === process.env.STRIPE_PRICE_ID_STARTER) return 'starter';
    if (priceId === process.env.STRIPE_PRICE_ID_GROWTH) return 'growth';
    if (priceId === process.env.STRIPE_PRICE_ID_ENTERPRISE) return 'enterprise';
    throw new Error(`Unknown price ID: ${priceId}`);
}

export const getSeatsForPlan = (plan: 'starter' | 'growth' | 'enterprise'): number => {
    switch (plan) {
        case 'starter': return 50;
        case 'growth': return 200;
        case 'enterprise': return Infinity;
        default: return 0;
    }
}
