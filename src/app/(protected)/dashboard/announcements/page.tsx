

'use client';

import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Badge } from '@/components/ui/badge';
import { Mail, PlusCircle, Pin, PinOff, Search } from 'lucide-react';
import { Input } from '@/components/ui/input';
import { useAuth } from '@/context/auth-context';
import { useToast } from '@/hooks/use-toast';
import { sendTestAnnouncementEmailFlow, createAnnouncementFlow } from '@/ai/flows/announcements-flow';
import { useEffect, useState } from 'react';
import { collection, query, where, orderBy, getDocs, limit, startAfter, doc, updateDoc, DocumentSnapshot, onSnapshot } from 'firebase/firestore';
import { db } from '@/lib/firebase';
import { Announcement } from '@/lib/types';
import { format } from 'date-fns';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { CalendarIcon } from 'lucide-react';
import { Calendar } from '@/components/ui/calendar';
import { cn } from '@/lib/utils';
import { Switch } from '@/components/ui/switch';


const PAGE_SIZE = 20;

export default function AnnouncementsPage() {
  const { user, hoaId, role } = useAuth();
  const { toast } = useToast();
  const [announcements, setAnnouncements] = useState<Announcement[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [lastVisible, setLastVisible] = useState<DocumentSnapshot | null>(null);
  const [hasMore, setHasMore] = useState(true);

  // New announcement state
  const [openNewDialog, setOpenNewDialog] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [newTitle, setNewTitle] = useState('');
  const [newBody, setNewBody] = useState('');
  const [newAudience, setNewAudience] = useState<'public' | 'residents' | 'board'>('residents');
  const [newIsPinned, setNewIsPinned] = useState(false);
  const [newScheduledAt, setNewScheduledAt] = useState<Date | undefined>(undefined);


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

  const handleCreateAnnouncement = async () => {
    if (!hoaId || !user) return;
    setIsSubmitting(true);
    try {
        await createAnnouncementFlow({
            hoaId,
            createdBy: user.uid,
            title: newTitle,
            body: newBody,
            audience: newAudience,
            pinned: newIsPinned,
            scheduledAt: newScheduledAt?.toISOString(),
        });
        toast({ title: 'Success', description: 'Announcement created.'});
        setOpenNewDialog(false);
        // Reset form
        setNewTitle('');
        setNewBody('');
        setNewAudience('residents');
        setNewIsPinned(false);
        setNewScheduledAt(undefined);
    } catch(error: any) {
        toast({ variant: 'destructive', title: 'Error', description: error.message });
    }
    setIsSubmitting(false);
  }

  const getStatus = (ann: Announcement): { text: string; variant: "default" | "secondary" | "outline", className?: string } => {
    if (ann.sent) {
        return { text: 'Sent', variant: 'default', className: 'bg-green-500' };
    }
    if (ann.scheduledAt && ann.scheduledAt > new Date()) {
        return { text: `Scheduled ${format(ann.scheduledAt, 'PPp')}`, variant: 'secondary' };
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
            <Dialog open={openNewDialog} onOpenChange={setOpenNewDialog}>
                <DialogTrigger asChild>
                    <Button>
                        <PlusCircle className="mr-2 h-4 w-4" />
                        New Announcement
                    </Button>
                </DialogTrigger>
                <DialogContent className="sm:max-w-[625px]">
                    <DialogHeader>
                        <DialogTitle>New Announcement</DialogTitle>
                        <DialogDescription>
                            Compose a new message for your community. It can be sent immediately or scheduled for a later time.
                        </DialogDescription>
                    </DialogHeader>
                    <div className="grid gap-4 py-4">
                        <div className="space-y-2">
                            <Label htmlFor="title">Title</Label>
                            <Input id="title" value={newTitle} onChange={(e) => setNewTitle(e.target.value)} />
                        </div>
                        <div className="space-y-2">
                            <Label htmlFor="body">Body</Label>
                            <Textarea id="body" value={newBody} onChange={(e) => setNewBody(e.target.value)} rows={8} />
                        </div>
                        <div className="grid grid-cols-2 gap-4">
                            <div className="space-y-2">
                                <Label htmlFor="audience">Audience</Label>
                                <Select value={newAudience} onValueChange={(v: any) => setNewAudience(v)}>
                                    <SelectTrigger id="audience">
                                        <SelectValue placeholder="Select audience" />
                                    </SelectTrigger>
                                    <SelectContent>
                                        <SelectItem value="residents">Residents Only</SelectItem>
                                        <SelectItem value="board">Board Only</SelectItem>
                                        <SelectItem value="public">Public</SelectItem>
                                    </SelectContent>
                                </Select>
                            </div>
                            <div className="space-y-2">
                               <Label htmlFor="schedule">Schedule</Label>
                                <Popover>
                                    <PopoverTrigger asChild>
                                    <Button
                                        variant={"outline"}
                                        className={cn(
                                        "w-full justify-start text-left font-normal",
                                        !newScheduledAt && "text-muted-foreground"
                                        )}
                                    >
                                        <CalendarIcon className="mr-2 h-4 w-4" />
                                        {newScheduledAt ? format(newScheduledAt, "PPP") : <span>Pick a date</span>}
                                    </Button>
                                    </PopoverTrigger>
                                    <PopoverContent className="w-auto p-0">
                                    <Calendar
                                        mode="single"
                                        selected={newScheduledAt}
                                        onSelect={setNewScheduledAt}
                                        initialFocus
                                    />
                                    </PopoverContent>
                                </Popover>
                            </div>
                        </div>
                         <div className="flex items-center space-x-2">
                            <Switch id="pinned" checked={newIsPinned} onCheckedChange={setNewIsPinned} />
                            <Label htmlFor="pinned">Pin this announcement</Label>
                        </div>
                    </div>
                    <DialogFooter>
                        <Button variant="outline" onClick={() => setOpenNewDialog(false)}>Cancel</Button>
                        <Button onClick={handleCreateAnnouncement} disabled={isSubmitting}>
                            {isSubmitting ? 'Submitting...' : 'Create Announcement'}
                        </Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>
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
