
'use client';

import * as React from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import {
  Building2,
  CalendarDays,
  FileText,
  LayoutDashboard,
  LogOut,
  MessageCircleQuestion,
  Settings,
  Users,
  Wrench,
  Mail,
  AlertTriangle,
  BarChart2,
} from 'lucide-react';

import {
  SidebarProvider,
  Sidebar,
  SidebarHeader,
  SidebarContent,
  SidebarMenu,
  SidebarMenuItem,
  SidebarMenuButton,
  SidebarFooter,
  SidebarTrigger,
  SidebarInset,
} from '@/components/ui/sidebar';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Button } from './ui/button';
import { AuthProvider, useAuth } from '@/context/auth-context';
import { Alert, AlertDescription, AlertTitle } from './ui/alert';

const menuItems = [
  { href: '/dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { href: '/dashboard/announcements', label: 'Announcements', icon: Mail },
  { href: '/dashboard/documents', label: 'Documents', icon: FileText },
  { href: '/dashboard/calendar', label: 'Calendar', icon: CalendarDays },
  { href: '/dashboard/maintenance', label: 'Maintenance', icon: Wrench },
  { href: '/dashboard/faq', label: 'FAQ', icon: MessageCircleQuestion },
];

const adminMenuItems = [
  { href: '/admin/users', label: 'User Management', icon: Users },
  { href: '/admin/analytics', label: 'Analytics', icon: BarChart2 },
  { href: '/settings/hoa', label: 'HOA Settings', icon: Settings },
]

function AppShellContent({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const { user, role, hoaId, signOut } = useAuth();
  
  const getInitials = (name: string | null | undefined) => {
    if (!name) return 'U';
    return name.split(' ').map(n => n[0]).join('').substring(0,2).toUpperCase();
  }

  const canManage = role === 'board' || role === 'owner';
  const isDevMode = process.env.NODE_ENV !== 'production';


  return (
    <SidebarProvider>
      <Sidebar>
        <SidebarHeader className="p-4">
          <div className="flex items-center gap-2">
            <Building2 className="w-8 h-8 text-sidebar-primary" />
            <div className="flex flex-col group-data-[collapsible=icon]:hidden">
                <span className="text-xl font-headline font-semibold text-sidebar-foreground">
                {hoaId || 'HOA Portal'}
                </span>
                {role && <span className="text-xs text-sidebar-primary uppercase tracking-wider">{role}</span>}
            </div>
          </div>
        </SidebarHeader>
        <SidebarContent>
          <SidebarMenu>
            {menuItems.map((item) => (
              <SidebarMenuItem key={item.href}>
                <Link href={item.href} legacyBehavior={false} passHref>
                  <SidebarMenuButton
                    isActive={pathname === item.href}
                    tooltip={item.label}
                  >
                    <item.icon />
                    <span>{item.label}</span>
                  </SidebarMenuButton>
                </Link>
              </SidebarMenuItem>
            ))}
             {canManage && (
                <>
                    <div className="my-2 border-t border-sidebar-border mx-2" />
                    {adminMenuItems.map((item) => (
                    <SidebarMenuItem key={item.href}>
                        <Link href={item.href} legacyBehavior={false} passHref>
                        <SidebarMenuButton
                            isActive={pathname.startsWith(item.href)}
                            tooltip={item.label}
                        >
                            <item.icon />
                            <span>{item.label}</span>
                        </SidebarMenuButton>
                        </Link>
                    </SidebarMenuItem>
                    ))}
                </>
             )}
          </SidebarMenu>
        </SidebarContent>
        <SidebarFooter className="p-4 flex flex-col gap-4">
           {user && <div className="flex items-center gap-3">
              <Avatar>
                {user.photoURL ? <AvatarImage src={user.photoURL} alt={user.displayName || 'User'} /> : null}
                <AvatarFallback>{getInitials(user.displayName || user.email)}</AvatarFallback>
              </Avatar>
              <div className="flex flex-col group-data-[collapsible=icon]:hidden">
                  <span className="text-sm font-semibold text-sidebar-foreground">{user.displayName || 'User'}</span>
                  <span className="text-xs text-muted-foreground">{user.email}</span>
              </div>
           </div>}
           <Button variant="ghost" className="w-full justify-start gap-2 p-2" onClick={signOut}>
            <LogOut />
            <span className="group-data-[collapsible=icon]:hidden">Logout</span>
          </Button>
        </SidebarFooter>
      </Sidebar>
      <SidebarInset>
        <header className="flex items-center justify-between p-4 border-b md:justify-end">
            <SidebarTrigger className="md:hidden" />
            <div className='font-headline text-lg'>{hoaId}</div>
        </header>
        <main className="p-4 md:p-6 lg:p-8">
            {isDevMode && (
                <Alert variant="destructive" className="mb-6 bg-yellow-500/10 border-yellow-500/50 text-yellow-700 dark:text-yellow-400 [&>svg]:text-yellow-700 dark:[&>svg]:text-yellow-400">
                    <AlertTriangle className="h-4 w-4" />
                    <AlertTitle>Development Mode</AlertTitle>
                    <AlertDescription>
                        You are running the application in a development environment.
                    </AlertDescription>
                </Alert>
            )}
            {children}
        </main>
      </SidebarInset>
    </SidebarProvider>
  );
}

export function AppShell({ children, user }: { children: React.ReactNode, user: any }) {
    return (
        <AuthProvider user={user}>
            <AppShellContent>{children}</AppShellContent>
        </AuthProvider>
    )
}
