'use client';

import { useRouter, useSearchParams } from 'next/navigation';
import { useEffect, useState } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Building2 } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { useAuth } from '@/context/auth-context';
import { acceptInvite } from '@/app/auth/actions';

export default function AcceptInvitePage() {
    const router = useRouter();
    const searchParams = useSearchParams();
    const { toast } = useToast();
    const { user, loading, signUp } = useAuth();
    
    const [token, setToken] = useState<string | null>(null);
    const [error, setError] = useState<string | null>(null);
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [confirmPassword, setConfirmPassword] = useState('');
    const [isSubmitting, setIsSubmitting] = useState(false);

    useEffect(() => {
        const urlToken = searchParams.get('token');
        if (!urlToken) {
            setError("Invitation token is missing or invalid.");
        } else {
            setToken(urlToken);
        }
    }, [searchParams]);

    useEffect(() => {
        const handleInviteAcceptance = async () => {
            if (user && token && !isSubmitting) {
                setIsSubmitting(true);
                const result = await acceptInvite({ token, uid: user.uid });
                if (result.success) {
                    toast({ title: "Success!", description: "You have successfully joined the HOA." });
                    // Force a reload to get new claims and redirect
                    window.location.href = '/dashboard';
                } else {
                    setError(result.error);
                    toast({ variant: 'destructive', title: 'Failed to join HOA', description: result.error });
                }
                setIsSubmitting(false);
            }
        };
        
        handleInviteAcceptance();
    }, [user, token, toast, router, isSubmitting]);

    const handleRegister = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!token) return;
        if (password !== confirmPassword) {
            toast({ variant: 'destructive', title: 'Error', description: 'Passwords do not match.' });
            return;
        }

        setIsSubmitting(true);
        // We set role to 'resident' here temporarily. The acceptInvite server action will set the true role.
        const result = await signUp(email, password, 'resident');
        if (!result.success) {
            toast({ variant: 'destructive', title: 'Registration Failed', description: result.error });
            setIsSubmitting(false);
        } 
        // If successful, the useEffect hook will handle the invite acceptance
    }

    if (loading) {
        return <div className="flex min-h-screen items-center justify-center">Loading...</div>;
    }

    if (error) {
         return (
            <main className="flex min-h-screen flex-col items-center justify-center p-4">
                <Card className="w-full max-w-sm shadow-2xl">
                    <CardHeader className="text-center">
                        <CardTitle className="text-2xl text-destructive">Invitation Error</CardTitle>
                    </CardHeader>
                    <CardContent>
                        <p className="text-center text-muted-foreground">{error}</p>
                        <Button onClick={() => router.push('/login')} className="w-full mt-4">Go to Login</Button>
                    </CardContent>
                </Card>
            </main>
        );
    }
    
    if (user) {
        return <div className="flex min-h-screen items-center justify-center">Accepting your invitation...</div>;
    }

    return (
        <main className="flex min-h-screen flex-col items-center justify-center p-4">
            <Card className="w-full max-w-sm shadow-2xl">
                <CardHeader className="text-center">
                    <div className="flex justify-center mb-4">
                        <Building2 className="h-10 w-10 text-primary" />
                    </div>
                    <CardTitle className="text-3xl font-headline">Accept Your Invitation</CardTitle>
                    <CardDescription>Create an account to join your HOA portal.</CardDescription>
                </CardHeader>
                <CardContent>
                    <p className="text-sm text-center mb-4 p-2 bg-muted rounded-md">
                        Already have an account? <a href="/login" className="underline font-bold">Sign in</a> to accept your invite.
                    </p>
                    <form onSubmit={handleRegister} className="space-y-4">
                        <div className="space-y-2">
                            <Label htmlFor="email">Email</Label>
                            <Input id="email" type="email" placeholder="m@example.com" required value={email} onChange={(e) => setEmail(e.target.value)} />
                        </div>
                        <div className="space-y-2">
                            <Label htmlFor="password">Password</Label>
                            <Input id="password" type="password" required value={password} onChange={(e) => setPassword(e.target.value)} />
                        </div>
                        <div className="space-y-2">
                            <Label htmlFor="confirm-password">Confirm Password</Label>
                            <Input id="confirm-password" type="password" required value={confirmPassword} onChange={(e) => setConfirmPassword(e.target.value)} />
                        </div>
                        <Button type="submit" className="w-full" disabled={isSubmitting}>
                            {isSubmitting ? 'Creating Account...' : 'Create Account & Join'}
                        </Button>
                    </form>
                </CardContent>
            </Card>
        </main>
    );
}
