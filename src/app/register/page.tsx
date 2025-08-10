
'use client';

import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Building2 } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { useToast } from '@/hooks/use-toast';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { useAuth } from '@/context/auth-context';

export default function RegisterPage() {
  const router = useRouter();
  const { toast } = useToast();
  const { signUp, signInWithGoogle } = useAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [role, setRole] = useState<'owner' | 'resident'>('owner');
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);
    if (password !== confirmPassword) {
      toast({
        variant: 'destructive',
        title: 'Error',
        description: 'Passwords do not match.',
      });
      setIsSubmitting(false);
      return;
    }

    if (role !== 'owner') {
        toast({
            variant: 'destructive',
            title: 'Registration Error',
            description: 'Residents and Board Members must join through an email invitation. Please ask your HOA administrator to invite you.'
        });
        setIsSubmitting(false);
        return;
    }

    const result = await signUp(email, password, role);

    if (result.success) {
      toast({
        title: 'Registration Successful',
        description: 'Welcome! Your account has been created.',
      });
      router.push('/dashboard');
    } else {
      toast({
        variant: 'destructive',
        title: 'Registration Failed',
        description: result.error,
      });
    }
    setIsSubmitting(false);
  };
  
  const handleGoogleSignUp = async () => {
    setIsSubmitting(true);
    const result = await signInWithGoogle();
    if (result.success) {
        toast({
            title: 'Registration Successful',
            description: 'Welcome! Your account has been created.',
        });
        router.push('/dashboard');
    } else {
        toast({
            variant: 'destructive',
            title: 'Sign Up Failed',
            description: result.error,
        });
    }
    setIsSubmitting(false);
  }

  return (
    <main className="flex min-h-screen flex-col items-center justify-center p-4">
       <div className="absolute inset-0 -z-10 h-full w-full bg-background bg-[radial-gradient(#e5e7eb_1px,transparent_1px)] [background-size:16px_16px]"></div>
      <Card className="w-full max-w-sm shadow-2xl">
        <CardHeader className="text-center">
          <div className="flex justify-center mb-4">
            <Building2 className="h-10 w-10 text-primary" />
          </div>
          <CardTitle className="text-3xl font-headline">Create an Account</CardTitle>
          <CardDescription>Get started with your own HOA portal.</CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleRegister} className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="email">Email</Label>
              <Input id="email" type="email" placeholder="m@example.com" required value={email} onChange={(e) => setEmail(e.target.value)} disabled={isSubmitting} />
            </div>
            <div className="space-y-2">
              <Label htmlFor="password">Password</Label>
              <Input id="password" type="password" required value={password} onChange={(e) => setPassword(e.target.value)} disabled={isSubmitting} />
            </div>
            <div className="space-y-2">
              <Label htmlFor="confirm-password">Confirm Password</Label>
              <Input id="confirm-password" type="password" required value={confirmPassword} onChange={(e) => setConfirmPassword(e.target.value)} disabled={isSubmitting} />
            </div>
            <div className="space-y-2">
                <Label htmlFor="role">I am a...</Label>
                <Select onValueChange={(value: 'resident' | 'owner') => setRole(value)} defaultValue={role} disabled={isSubmitting}>
                    <SelectTrigger id="role">
                    <SelectValue placeholder="Select a role" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="owner">Community Manager / HOA Owner</SelectItem>
                      <SelectItem value="resident">Resident / Board Member (joining an existing HOA)</SelectItem>
                    </SelectContent>
                </Select>
            </div>
            <Button type="submit" className="w-full" disabled={isSubmitting}>
              {isSubmitting ? 'Creating Account...' : 'Create Account'}
            </Button>
          </form>

            <div className="relative my-6">
                <div className="absolute inset-0 flex items-center">
                    <span className="w-full border-t" />
                </div>
                <div className="relative flex justify-center text-xs uppercase">
                    <span className="bg-background px-2 text-muted-foreground">
                    Or continue with
                    </span>
                </div>
            </div>

            <Button variant="outline" className="w-full" onClick={handleGoogleSignUp} disabled={isSubmitting}>
                 <svg className="mr-2 h-4 w-4" aria-hidden="true" focusable="false" data-prefix="fab" data-icon="google" role="img" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 488 512"><path fill="currentColor" d="M488 261.8C488 403.3 391.1 504 248 504 110.8 504 0 393.2 0 256S110.8 8 248 8c66.8 0 126 21.5 173.5 58.2l-67.4 67.4C313.5 99.5 282.2 84 248 84c-80.9 0-146.5 65.7-146.5 146.6s65.7 146.6 146.5 146.6c96.1 0 132.2-69.8 135-105.7H248v-85.3h236.2c2.4 12.9 3.8 26.4 3.8 40.5z"></path></svg>
                Sign Up with Google
            </Button>

            <div className="mt-4 text-center text-sm">
              Already have an account?{' '}
              <a href="/login" className="underline">
                Login
              </a>
            </div>
        </CardContent>
      </Card>
    </main>
  );
}
