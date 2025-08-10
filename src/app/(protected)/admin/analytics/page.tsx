

'use client';
import { useState, useEffect } from 'react';
import { useAuth } from '@/context/auth-context';
import { db } from '@/lib/firebase';
import { collection, query, where, getCountFromServer, Timestamp } from 'firebase/firestore';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { BarChart2, Mail, FileText, UserPlus, CheckCircle } from 'lucide-react';
import { subDays } from 'date-fns';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';

type EventName = 'announcement_created' | 'announcement_sent' | 'document_uploaded' | 'invite_sent' | 'invite_accepted';

const eventIcons: Record<EventName, React.ElementType> = {
    announcement_created: Mail,
    announcement_sent: Mail,
    document_uploaded: FileText,
    invite_sent: UserPlus,
    invite_accepted: CheckCircle,
};

const eventLabels: Record<EventName, string> = {
    announcement_created: 'Announcements Created',
    announcement_sent: 'Announcements Sent',
    document_uploaded: 'Documents Uploaded',
    invite_sent: 'Invites Sent',
    invite_accepted: 'Invites Accepted',
};

interface AnalyticsData {
    eventName: EventName;
    count: number;
}

export default function AnalyticsPage() {
    const { hoaId } = useAuth();
    const [stats, setStats] = useState<AnalyticsData[]>([]);
    const [timeframe, setTimeframe] = useState<30 | 90>(30);
    const [isLoading, setIsLoading] = useState(true);

    useEffect(() => {
        if (!hoaId) return;

        const fetchAnalytics = async () => {
            setIsLoading(true);
            const eventNames: EventName[] = [
                'announcement_created',
                'announcement_sent',
                'document_uploaded',
                'invite_sent',
                'invite_accepted',
            ];

            const startDate = subDays(new Date(), timeframe);
            const startTimestamp = Timestamp.fromDate(startDate);

            const promises = eventNames.map(async (eventName) => {
                const q = query(
                    collection(db, '_analytics'),
                    where('hoaId', '==', hoaId),
                    where('event', '==', eventName),
                    where('timestamp', '>=', startTimestamp)
                );
                const snapshot = await getCountFromServer(q);
                return { eventName, count: snapshot.data().count };
            });

            const results = await Promise.all(promises);
            setStats(results);
            setIsLoading(false);
        };

        fetchAnalytics();
    }, [hoaId, timeframe]);
    
    return (
        <div className="space-y-8">
             <div>
                <h1 className="text-3xl font-bold font-headline">Usage Analytics</h1>
                <p className="text-muted-foreground">Key metrics for your community portal.</p>
            </div>

            <Tabs defaultValue="30" onValueChange={(value) => setTimeframe(parseInt(value) as 30 | 90)}>
                <TabsList>
                    <TabsTrigger value="30">Last 30 Days</TabsTrigger>
                    <TabsTrigger value="90">Last 90 Days</TabsTrigger>
                </TabsList>
            </Tabs>
            
            {isLoading ? (
                <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
                    {[...Array(4)].map((_, i) => (
                        <Card key={i} className="animate-pulse">
                            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                                <div className="h-5 w-24 bg-muted rounded-md" />
                                <div className="h-6 w-6 bg-muted rounded-full" />
                            </CardHeader>
                            <CardContent>
                                <div className="h-8 w-12 bg-muted rounded-md" />
                            </CardContent>
                        </Card>
                    ))}
                </div>
            ) : (
                <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
                    {stats.map(({ eventName, count }) => {
                        const Icon = eventIcons[eventName] || BarChart2;
                        const label = eventLabels[eventName] || 'Event';
                        return (
                             <Card key={eventName}>
                                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                                    <CardTitle className="text-sm font-medium">{label}</CardTitle>
                                    <Icon className="h-5 w-5 text-muted-foreground" />
                                </CardHeader>
                                <CardContent>
                                    <div className="text-2xl font-bold">{count}</div>
                                </CardContent>
                            </Card>
                        )
                    })}
                </div>
            )}
        </div>
    );
}

