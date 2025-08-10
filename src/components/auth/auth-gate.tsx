
'use client';

import { useAuth } from '@/context/auth-context';
import { usePathname, useRouter } from 'next/navigation';
import { useEffect } from 'react';
import { Skeleton } from '@/components/ui/skeleton';

interface AuthGateProps {
  children: React.ReactNode;
  requireAuth?: boolean;
}

export function AuthGate({ children, requireAuth = false }: AuthGateProps) {
  const { user, loading } = useAuth();
  const router = useRouter();
  const pathname = usePathname();

  useEffect(() => {
    // Add console logs for debugging
    console.group('[AuthGate] State Update');
    console.log('Loading:', loading);
    console.log('User:', user?.uid);
    console.log('Path:', pathname);
    console.groupEnd();


    if (!loading && requireAuth && !user) {
      console.log('[AuthGate] User not found, redirecting to login.');
      const nextUrl = pathname ? `?next=${encodeURIComponent(pathname)}` : '';
      router.replace(`/login${nextUrl}`);
    }
  }, [user, loading, requireAuth, router, pathname]);

  if (loading) {
    // Show a skeleton loader while checking authentication state
    return (
        <div className="space-y-8 p-8">
            <div className="space-y-2">
                <Skeleton className="h-8 w-1/4" />
                <Skeleton className="h-4 w-1/2" />
            </div>
             <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
                <Skeleton className="h-24 w-full" />
                <Skeleton className="h-24 w-full" />
                <Skeleton className="h-24 w-full" />
                <Skeleton className="h-24 w-full" />
            </div>
            <Skeleton className="h-64 w-full" />
        </div>
    )
  }

  if (requireAuth && !user) {
    // Return null or a loader while redirecting
    return null;
  }

  return <>{children}</>;
}
