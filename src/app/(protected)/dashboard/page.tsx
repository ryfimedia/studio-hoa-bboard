
'use client';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Badge } from '@/components/ui/badge';
import { Calendar, CheckCircle, FileWarning, Wrench, Mail } from 'lucide-react';
import { useAuth } from '@/context/auth-context';
import { useEffect, useState } from 'react';
import { collection, query, where, orderBy, limit, getDocs } from 'firebase/firestore';
import { db } from '@/lib/firebase';
import { Announcement, MaintenanceRequest } from '@/lib/types';
import { format } from 'date-fns';
import { Skeleton } from '@/components/ui/skeleton';

interface ActivityItem {
    id: string;
    item: string;
    status: string;
    date: string;
    type: 'announcement' | 'maintenance';
}

export default function DashboardPage() {
    const { user, hoaId } = useAuth();
    const [summary, setSummary] = useState({
        upcomingEvents: 0,
        openMaintenance: 0,
        newDocuments: 0,
        recentAnnouncements: 0,
    });
    const [recentActivity, setRecentActivity] = useState<ActivityItem[]>([]);
    const [isLoading, setIsLoading] = useState(true);

    useEffect(() => {
        if (!hoaId) {
            console.log('[Dashboard] Waiting for hoaId...');
            return;
        };

        console.log(`[Dashboard] hoaId found: ${hoaId}. Fetching data...`);

        const fetchData = async () => {
            setIsLoading(true);
            try {
                // Fetch announcements
                const announcementsQuery = query(
                    collection(db, 'announcements'),
                    where('hoaId', '==', hoaId),
                    orderBy('createdAt', 'desc'),
                    limit(4)
                );
                const announcementSnap = await getDocs(announcementsQuery);
                const announcements = announcementSnap.docs.map(doc => ({ id: doc.id, ...doc.data() } as Announcement));
                console.log(`[Dashboard] Fetched ${announcementSnap.size} announcements.`);

                // Fetch maintenance requests
                const maintenanceQuery = query(
                    collection(db, 'maintenanceRequests'),
                    where('hoaId', '==', hoaId),
                    orderBy('createdAt', 'desc'),
                    limit(4)
                );
                const maintenanceSnap = await getDocs(maintenanceQuery);
                const maintenanceRequests = maintenanceSnap.docs.map(doc => ({ id: doc.id, ...doc.data() } as MaintenanceRequest));
                console.log(`[Dashboard] Fetched ${maintenanceSnap.size} maintenance requests.`);
                
                const openMaintenanceCount = maintenanceRequests.filter(r => r.status !== 'closed').length;

                setSummary({
                    upcomingEvents: 0, // Placeholder
                    openMaintenance: openMaintenanceCount,
                    newDocuments: 0, // Placeholder
                    recentAnnouncements: announcements.length,
                });
                
                const combinedActivity: ActivityItem[] = [
                    ...announcements.map(a => ({
                        id: a.id,
                        item: a.title,
                        status: a.sent ? 'Sent' : 'Draft',
                        date: format(a.createdAt.toDate(), 'yyyy-MM-dd'),
                        type: 'announcement' as const
                    })),
                    ...maintenanceRequests.map(m => ({
                        id: m.id,
                        item: m.description.substring(0, 50) + '...',
                        status: m.status,
                        date: format(m.createdAt.toDate(), 'yyyy-MM-dd'),
                        type: 'maintenance' as const
                    }))
                ].sort((a,b) => new Date(b.date).getTime() - new Date(a.date).getTime()).slice(0, 4);

                setRecentActivity(combinedActivity);

            } catch (error) {
                console.error("[Dashboard] Error fetching data:", error);
            } finally {
                setIsLoading(false);
            }
        };

        fetchData();
    }, [hoaId]);

    const summaryCards = [
        { title: 'Recent Announcements', value: summary.recentAnnouncements, icon: Mail, color: 'text-blue-500' },
        { title: 'Open Maintenance', value: summary.openMaintenance, icon: Wrench, color: 'text-orange-500' },
        { title: 'Upcoming Events', value: summary.upcomingEvents, icon: Calendar, color: 'text-green-500' },
        { title: 'New Documents', value: summary.newDocuments, icon: FileWarning, color: 'text-purple-500' },
    ]

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-3xl font-bold font-headline">Dashboard</h1>
        <p className="text-muted-foreground">Welcome back {user?.displayName || user?.email}, here's a summary of your community.</p>
      </div>

      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        {isLoading ? (
            Array.from({length: 4}).map((_, i) => (
                <Card key={i}><CardHeader><Skeleton className="h-5 w-24"/></CardHeader><CardContent><Skeleton className="h-8 w-12"/></CardContent></Card>
            ))
        ) : (
            summaryCards.map((card, index) => (
                <Card key={index} className="shadow-md hover:shadow-lg transition-shadow">
                    <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                        <CardTitle className="text-sm font-medium">{card.title}</CardTitle>
                        <card.icon className={`h-5 w-5 ${card.color}`} />
                    </CardHeader>
                    <CardContent>
                        <div className="text-2xl font-bold">{card.value}</div>
                    </CardContent>
                </Card>
            ))
        )}
      </div>

      <Card className="shadow-md">
        <CardHeader>
            <CardTitle className="font-headline">Recent Activity</CardTitle>
        </CardHeader>
        <CardContent>
            <Table>
                <TableHeader>
                    <TableRow>
                        <TableHead>Item</TableHead>
                        <TableHead>Status</TableHead>
                        <TableHead>Date</TableHead>
                    </TableRow>
                </TableHeader>
                <TableBody>
                    {isLoading ? (
                        Array.from({length: 4}).map((_, i) => (
                           <TableRow key={i}>
                               <TableCell><Skeleton className="h-5 w-full" /></TableCell>
                               <TableCell><Skeleton className="h-5 w-20" /></TableCell>
                               <TableCell><Skeleton className="h-5 w-24" /></TableCell>
                           </TableRow>
                        ))
                    ) : (
                        recentActivity.map((activity) => (
                            <TableRow key={activity.id}>
                                <TableCell className="font-medium">{activity.item}</TableCell>
                                <TableCell>
                                    <Badge variant="outline">{activity.status}</Badge>
                                </TableCell>
                                <TableCell>{activity.date}</TableCell>
                            </TableRow>
                        ))
                    )}
                </TableBody>
            </Table>
        </CardContent>
      </Card>

    </div>
  )
}
