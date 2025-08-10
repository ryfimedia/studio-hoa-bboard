
'use client';

import { AppShell } from '@/components/app-shell';
import { AuthGate } from '@/components/auth/auth-gate';

export default function ProtectedLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <AuthGate requireAuth>
      <AppShell>{children}</AppShell>
    </AuthGate>
  );
}
