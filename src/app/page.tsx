
'use client';

import { useRouter } from 'next/navigation';
import { useEffect } from 'react';
import { useAuth } from '@/context/auth-context';
import { AuthGate } from '@/components/auth/auth-gate';

export default function HomePage() {
  const router = useRouter();
  const { user, loading } = useAuth();

  useEffect(() => {
    if (!loading) {
      if (user) {
        router.replace('/dashboard');
      } else {
        router.replace('/login');
      }
    }
  }, [router, user, loading]);

  // Use the AuthGate to show a consistent loading state
  return (
    <AuthGate>
        <div>Loading...</div>
    </AuthGate>
  )
}
