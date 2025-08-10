import { AppShell } from '@/components/app-shell';
import { getUserFromSession } from '@/app/auth/actions';

export default async function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const user = await getUserFromSession();

  return (
    <AppShell user={user}>
        {children}
    </AppShell>
  );
}
