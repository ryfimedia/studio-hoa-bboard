

'use client';

import { useState, useEffect } from 'react';
import { useAuth } from '@/context/auth-context';
import { useToast } from '@/hooks/use-toast';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { doc, getDoc, updateDoc, onSnapshot } from 'firebase/firestore';
import { db } from '@/lib/firebase';
import { Badge } from '@/components/ui/badge';
import { Sparkles, CheckCircle, ExternalLink } from 'lucide-react';

interface HoaData {
    name: string;
    address?: string;
    domain?: string;
    plan?: 'starter' | 'growth' | 'enterprise';
    seats?: number;
    stripeSubscriptionStatus?: string;
}

export default function HoaSettingsPage() {
    const { hoaId, role, user } = useAuth();
    const { toast } = useToast();
    const [hoaData, setHoaData] = useState<HoaData | null>(null);
    const [isLoading, setIsLoading] = useState(true);
    const [isSaving, setIsSaving] = useState(false);
    const [isPortalLoading, setIsPortalLoading] = useState(false);

    useEffect(() => {
        if (!hoaId) return;
        setIsLoading(true);
        const hoaRef = doc(db, 'hoas', hoaId);
        const unsubscribe = onSnapshot(hoaRef, (docSnap) => {
            if (docSnap.exists()) {
                setHoaData(docSnap.data() as HoaData);
            } else {
                toast({ variant: 'destructive', title: 'Error', description: 'HOA data not found.' });
            }
            setIsLoading(false);
        });

        return () => unsubscribe();
    }, [hoaId, toast]);

    const handleSave = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!hoaId || !hoaData) return;
        setIsSaving(true);
        try {
            const hoaRef = doc(db, 'hoas', hoaId);
            await updateDoc(hoaRef, {
                name: hoaData.name,
                address: hoaData.address,
                domain: hoaData.domain,
            });
            toast({ title: 'Success', description: 'HOA settings saved.' });
        } catch (error) {
            console.error("Error saving HOA settings:", error);
            toast({ variant: 'destructive', title: 'Error', description: 'Failed to save settings.' });
        }
        setIsSaving(false);
    }
    
    const handlePlanChange = async (plan: 'starter' | 'growth' | 'enterprise') => {
        try {
            const res = await fetch('/api/stripe/checkout', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    plan,
                    success_url: window.location.href,
                    cancel_url: window.location.href,
                }),
            });
            const { sessionId } = await res.json();
            const stripe = (await import('@stripe/stripe-js')).loadStripe(process.env.NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY!);
            (await stripe)?.redirectToCheckout({ sessionId });
        } catch (error) {
            console.error("Error redirecting to checkout:", error);
            toast({ variant: 'destructive', title: 'Error', description: 'Could not connect to Stripe.' });
        }
    }
    
    const handleManageBilling = async () => {
        setIsPortalLoading(true);
        try {
             const res = await fetch('/api/stripe/portal', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ return_url: window.location.href }),
            });

            if(!res.ok) throw new Error(await res.text());

            const { url } = await res.json();
            window.location.href = url;
        } catch(error) {
            console.error("Error redirecting to billing portal:", error);
            toast({ variant: 'destructive', title: 'Error', description: 'Could not connect to billing portal.' });
        }
        setIsPortalLoading(false);
    }


    if (isLoading) {
        return <div>Loading settings...</div>;
    }

    if (!hoaData) {
        return <div>HOA data could not be loaded.</div>;
    }

    const isOwner = role === 'owner';

    return (
        <div className="space-y-8">
            <div>
                <h1 className="text-3xl font-bold font-headline">HOA Settings</h1>
                <p className="text-muted-foreground">Manage your Homeowners Association's details and subscription plan.</p>
            </div>

            <div className="grid gap-8 lg:grid-cols-3">
                <div className="lg:col-span-2">
                    <Card className="shadow-md">
                        <CardHeader>
                            <CardTitle>General Information</CardTitle>
                            <CardDescription>Update your HOA's name and address.</CardDescription>
                        </CardHeader>
                        <CardContent>
                            <form onSubmit={handleSave} className="space-y-4">
                                <div className="space-y-2">
                                    <Label htmlFor="hoaName">HOA Name</Label>
                                    <Input id="hoaName" value={hoaData.name || ''} onChange={(e) => setHoaData({ ...hoaData, name: e.target.value })} readOnly={!isOwner} />
                                </div>
                                <div className="space-y-2">
                                    <Label htmlFor="address">Address</Label>
                                    <Input id="address" value={hoaData.address || ''} onChange={(e) => setHoaData({ ...hoaData, address: e.target.value })} readOnly={!isOwner}/>
                                </div>
                                <div className="space-y-2">
                                    <Label htmlFor="domain">Public Page Slug</Label>
                                    <Input id="domain" value={hoaData.domain || ''} onChange={(e) => setHoaData({ ...hoaData, domain: e.target.value })} readOnly={!isOwner} placeholder="e.g., sunnyvale-hoa"/>
                                    {hoaData.domain && (
                                        <p className="text-sm text-muted-foreground">
                                            Your public page is available at: <a href={`/h/${hoaData.domain}`} target="_blank" rel="noopener noreferrer" className="underline">{`/h/${hoaData.domain}`}</a>
                                        </p>
                                    )}
                                </div>
                                {isOwner && <Button type="submit" disabled={isSaving}>{isSaving ? 'Saving...' : 'Save Changes'}</Button>}
                            </form>
                        </CardContent>
                    </Card>
                </div>

                <div className="lg:col-span-1">
                    <Card className="shadow-md">
                        <CardHeader>
                            <CardTitle>Subscription Plan</CardTitle>
                            <CardDescription>Manage your billing and plan details.</CardDescription>
                        </CardHeader>
                        <CardContent className="space-y-6">
                            <div className="space-y-4">
                                <div className="p-4 bg-muted rounded-lg">
                                    <p className="text-sm font-medium">Current Plan</p>
                                    <p className="text-2xl font-bold capitalize flex items-center gap-2">{hoaData.plan || 'None'} 
                                        <Badge variant={hoaData.stripeSubscriptionStatus === 'active' ? 'default' : 'destructive'} className={hoaData.stripeSubscriptionStatus === 'active' ? 'bg-green-500' : ''}>
                                            {hoaData.stripeSubscriptionStatus || 'Inactive'}
                                        </Badge>
                                    </p>
                                    <p className="text-xs text-muted-foreground">Up to {hoaData.seats} residents</p>
                                </div>
                                {isOwner && (
                                    <Button className="w-full" onClick={handleManageBilling} disabled={isPortalLoading}>
                                        <ExternalLink className="mr-2 h-4 w-4"/>
                                        {isPortalLoading ? 'Loading...' : 'Manage Billing'}
                                    </Button>
                                )}
                            </div>

                            {isOwner && (
                                <div className="space-y-2">
                                    <h4 className="font-semibold">Upgrade Plan</h4>
                                    <div className="flex flex-col gap-2">
                                        <Button variant="outline" onClick={() => handlePlanChange('starter')} disabled={hoaData.plan === 'starter'}>
                                            {hoaData.plan === 'starter' && <CheckCircle className="mr-2 text-green-500"/> } Starter Plan
                                        </Button>
                                         <Button variant="outline" onClick={() => handlePlanChange('growth')} disabled={hoaData.plan === 'growth'}>
                                            {hoaData.plan === 'growth' && <CheckCircle className="mr-2 text-green-500"/> } Growth Plan
                                        </Button>
                                         <Button variant="outline" onClick={() => handlePlanChange('enterprise')} disabled={hoaData.plan === 'enterprise'}>
                                            {hoaData.plan === 'enterprise' && <CheckCircle className="mr-2 text-green-500"/> } Enterprise Plan
                                        </Button>
                                    </div>
                                </div>
                            )}

                        </CardContent>
                    </Card>
                </div>
            </div>
        </div>
    );
}
