
'use client';

import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Badge } from '@/components/ui/badge';
import { Mail, PlusCircle, Pin, PinOff, Search } from 'lucide-react';
import { Input } from '@/components/ui/input';
import { useAuth } from '@/context/auth-context';
import { useToast } from '@/hooks/use-toast';
import { sendTestAnnouncementEmailFlow } from '@/ai/flows/announcements-flow';
import { useEffect, useState } from 'react';
import { collection, query, where, orderBy, getDocs, limit, startAfter, doc, updateDoc, DocumentSnapshot, onSnapshot } from 'firebase/firestore';
import { db } from '@/lib/firebase';
import { Announcement } from '@/lib/types';
import { format } from 'date-fns';

const PAGE_SIZE = 20;

export default function AnnouncementsPage() {
  const { user, hoaId, role } = useAuth();
  const { toast } = useToast();
  const [announcements, setAnnouncements] = useState<Announcement[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [lastVisible, setLastVisible] = useState<DocumentSnapshot | null>(null);
  const [hasMore, setHasMore] = useState(true);

  const canManage = role === 'board' || role === 'owner';

  useEffect(() => {
    if (!hoaId) return;
    
    setIsLoading(true);
    const announcementsRef = collection(db, 'announcements');
    const q = query(
        announcementsRef, 
        where('hoaId', '==', hoaId), 
        orderBy('pinned', 'desc'),
        orderBy('createdAt', 'desc'),
        limit(PAGE_SIZE)
    );

    const unsubscribe = onSnapshot(q, (snapshot) => {
      const fetchedAnnouncements = snapshot.docs.map(doc => ({
          id: doc.id,
          ...doc.data(),
          createdAt: doc.data().createdAt.toDate(),
          scheduledAt: doc.data().scheduledAt?.toDate(),
      })) as Announcement[];

      setAnnouncements(fetchedAnnouncements);
      setLastVisible(snapshot.docs[snapshot.docs.length - 1]);
      setHasMore(snapshot.docs.length === PAGE_SIZE);
      setIsLoading(false);
    });

    return () => unsubscribe();
  }, [hoaId]);

  const fetchMoreAnnouncements = async () => {
    if (!hoaId || !lastVisible) return;

    const announcementsRef = collection(db, 'announcements');
    const q = query(
      announcementsRef,
      where('hoaId', '==', hoaId),
      orderBy('pinned', 'desc'),
      orderBy('createdAt', 'desc'),
      startAfter(lastVisible),
      limit(PAGE_SIZE)
    );

    const snapshot = await getDocs(q);
    const newAnnouncements = snapshot.docs.map(doc => ({
      id: doc.id,
      ...doc.data(),
      createdAt: doc.data().createdAt.toDate(),
      scheduledAt: doc.data().scheduledAt?.toDate(),
    })) as Announcement[];

    setAnnouncements(prev => [...prev, ...newAnnouncements]);
    setLastVisible(snapshot.docs[snapshot.docs.length - 1]);
    setHasMore(snapshot.docs.length === PAGE_SIZE);
  };


  const handleSendTestEmail = async () => {
    if (!user?.email || !hoaId || !user) {
      toast({ variant: 'destructive', title: 'Error', description: 'Could not send test email. User or HOA not found.' });
      return;
    }
    const { success, message } = await sendTestAnnouncementEmailFlow({ to: user.email, hoaId, userId: user.uid });
    if (success) {
      toast({ title: 'Success', description: message });
    } else {
      toast({ variant: 'destructive', title: 'Error', description: message });
    }
  }

  const getStatus = (ann: Announcement): { text: string; variant: "default" | "secondary" | "outline", className?: string } => {
    if (ann.sent) {
        return { text: 'Sent', variant: 'default', className: 'bg-green-500' };
    }
    if (ann.scheduledAt && ann.scheduledAt > new Date()) {
        return { text: 'Scheduled', variant: 'secondary' };
    }
    return { text: 'Draft', variant: 'outline' };
  };

  const togglePin = async (ann: Announcement) => {
    if (ann.sent) {
        toast({ variant: 'destructive', title: 'Error', description: 'Cannot modify a sent announcement.'});
        return;
    }
    const annRef = doc(db, 'announcements', ann.id);
    try {
        await updateDoc(annRef, { pinned: !ann.pinned });
        toast({ title: 'Success', description: `Announcement ${ann.pinned ? 'unpinned' : 'pinned'}.`});
    } catch (error) {
        toast({ variant: 'destructive', title: 'Error', description: 'Could not update pin status.'});
    }
  };

  return (
    <div className="space-y-8">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold font-headline">Announcements</h1>
          <p className="text-muted-foreground">Create, schedule, and view community announcements.</p>
        </div>
        {canManage && (
          <div className="flex gap-2">
              <Button variant="outline" onClick={handleSendTestEmail}>
                <Mail className="mr-2 h-4 w-4" />
                Send Test Email
              </Button>
            <Button>
              <PlusCircle className="mr-2 h-4 w-4" />
              New Announcement
            </Button>
          </div>
        )}
      </div>

       <div className="relative">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-5 w-5 text-muted-foreground" />
        <Input placeholder="Search announcements..." className="pl-10" />
      </div>

      <Card className="shadow-md">
        <CardContent className="p-0">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead></TableHead>
                <TableHead>Title</TableHead>
                <TableHead>Audience</TableHead>
                <TableHead>Date</TableHead>
                <TableHead>Status</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {isLoading ? (
                  <TableRow><TableCell colSpan={5} className="text-center">Loading announcements...</TableCell></TableRow>
              ) : announcements.length === 0 ? (
                  <TableRow><TableCell colSpan={5} className="text-center">No announcements found.</TableCell></TableRow>
              ) : (
                announcements.map((ann) => {
                    const status = getStatus(ann);
                    return (
                        <TableRow key={ann.id}>
                          <TableCell>
                            {canManage && (
                                <Button variant="ghost" size="icon" onClick={() => togglePin(ann)} title={ann.pinned ? 'Unpin' : 'Pin'} disabled={ann.sent}>
                                    {ann.pinned ? <PinOff className="h-4 w-4 text-primary" /> : <Pin className="h-4 w-4" />}
                                </Button>
                            )}
                          </TableCell>
                          <TableCell className="font-medium">{ann.title}</TableCell>
                          <TableCell>
                            <Badge variant="outline">{ann.audience}</Badge>
                          </TableCell>
                          <TableCell>{format(ann.createdAt, 'PPp')}</TableCell>
                          <TableCell>
                            <Badge variant={status.variant} className={status.className}>
                                {status.text}
                            </Badge>
                          </TableCell>
                        </TableRow>
                    )
                })
              )}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
      {hasMore && (
        <div className="text-center">
            <Button onClick={fetchMoreAnnouncements} disabled={isLoading}>Load More</Button>
        </div>
      )}
    </div>
  );
}
