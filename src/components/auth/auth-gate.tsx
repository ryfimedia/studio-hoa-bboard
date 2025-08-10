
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
    if (!loading && requireAuth && !user) {
      const nextUrl = pathname ? `?next=${encodeURIComponent(pathname)}` : '';
      router.replace(`/login${nextUrl}`);
    }
  }, [user, loading, requireAuth, router, pathname]);

  if (loading && requireAuth) {
    // Show a skeleton loader while checking authentication state on protected routes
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
    // Return null, redirect is handled by the useEffect
    return null;
  }

  return <>{children}</>;
}
