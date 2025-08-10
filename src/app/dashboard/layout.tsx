import { AppShell } from '@/components/app-shell';
import { AuthProvider } from '@/context/auth-context';
import { getUserFromSession } from '@/app/auth/actions';

export default async function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const user = await getUserFromSession();

  return (
    <AuthProvider user={user}>
      <AppShell>{children}</AppShell>
    </AuthProvider>
  );
}
