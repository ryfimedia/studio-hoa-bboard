
'use client';

import { Button } from '@/components/ui/button';
import { Calendar } from '@/components/ui/calendar';
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';
import { PlusCircle } from 'lucide-react';
import { useAuth } from '@/context/auth-context';
import { useToast } from '@/hooks/use-toast';
import { useState, useEffect } from 'react';
import { collection, query, where, onSnapshot, addDoc, serverTimestamp, orderBy } from 'firebase/firestore';
import { db } from '@/lib/firebase';
import { format } from 'date-fns';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter, DialogTrigger } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';

interface CommunityEvent {
    id: string;
    title: string;
    description: string;
    date: Date;
    createdBy: string;
}

export default function CalendarPage() {
    const { user, hoaId, role } = useAuth();
    const { toast } = useToast();
    const [events, setEvents] = useState<CommunityEvent[]>([]);
    const [isLoading, setIsLoading] = useState(true);
    const [openNewEventDialog, setOpenNewEventDialog] = useState(false);
    const [isSubmitting, setIsSubmitting] = useState(false);

    // Form state
    const [newEventTitle, setNewEventTitle] = useState('');
    const [newEventDate, setNewEventDate] = useState<Date | undefined>(new Date());
    const [newEventDescription, setNewEventDescription] = useState('');

    const canManage = role === 'board' || role === 'owner';

    useEffect(() => {
        if (!hoaId) return;
        setIsLoading(true);
        const today = new Date();
        today.setHours(0, 0, 0, 0);

        const eventsQuery = query(
            collection(db, 'events'),
            where('hoaId', '==', hoaId),
            where('date', '>=', today),
            orderBy('date', 'asc')
        );

        const unsubscribe = onSnapshot(eventsQuery, (snapshot) => {
            const fetchedEvents = snapshot.docs.map(doc => ({
                id: doc.id,
                ...doc.data(),
                date: doc.data().date.toDate(),
            })) as CommunityEvent[];
            setEvents(fetchedEvents);
            setIsLoading(false);
        });

        return () => unsubscribe();

    }, [hoaId]);

    const handleCreateEvent = async () => {
        if (!newEventTitle || !newEventDate || !hoaId || !user) {
            toast({ variant: 'destructive', title: 'Error', description: 'Title and date are required.' });
            return;
        }
        setIsSubmitting(true);
        try {
            await addDoc(collection(db, 'events'), {
                hoaId,
                title: newEventTitle,
                description: newEventDescription,
                date: newEventDate,
                createdAt: serverTimestamp(),
                createdBy: user.uid,
            });
            toast({ title: 'Success', description: 'New event has been added to the calendar.' });
            setOpenNewEventDialog(false);
            // Reset form
            setNewEventTitle('');
            setNewEventDate(new Date());
            setNewEventDescription('');
        } catch (error) {
            console.error("Error creating event:", error);
            toast({ variant: 'destructive', title: 'Error', description: 'Could not create the event.' });
        } finally {
            setIsSubmitting(false);
        }
    };


  return (
    <div className="space-y-8">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold font-headline">Community Calendar</h1>
          <p className="text-muted-foreground">Stay up-to-date with community events and meetings.</p>
        </div>
        {canManage && (
            <Dialog open={openNewEventDialog} onOpenChange={setOpenNewEventDialog}>
                <DialogTrigger asChild>
                    <Button>
                        <PlusCircle className="mr-2 h-4 w-4" />
                        Add Event
                    </Button>
                </DialogTrigger>
                <DialogContent>
                    <DialogHeader>
                        <DialogTitle>Add New Community Event</DialogTitle>
                        <DialogDescription>Fill out the details for the new event below.</DialogDescription>
                    </DialogHeader>
                    <div className="space-y-4 py-4">
                        <div className="space-y-2">
                            <Label htmlFor="title">Event Title</Label>
                            <Input id="title" value={newEventTitle} onChange={(e) => setNewEventTitle(e.target.value)} />
                        </div>
                        <div className="space-y-2">
                            <Label>Event Date</Label>
                            <Calendar
                                mode="single"
                                selected={newEventDate}
                                onSelect={setNewEventDate}
                                className="rounded-md border"
                            />
                        </div>
                         <div className="space-y-2">
                            <Label htmlFor="description">Event Description (Optional)</Label>
                            <Textarea id="description" value={newEventDescription} onChange={(e) => setNewEventDescription(e.target.value)} />
                        </div>
                    </div>
                    <DialogFooter>
                        <Button variant="outline" onClick={() => setOpenNewEventDialog(false)}>Cancel</Button>
                        <Button onClick={handleCreateEvent} disabled={isSubmitting}>
                            {isSubmitting ? 'Adding...' : 'Add Event'}
                        </Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>
        )}
      </div>

      <div className="grid gap-8 md:grid-cols-3">
        <div className="md:col-span-2">
          <Card className="shadow-md">
            <CardContent className="p-0">
                <Calendar
                    mode="single"
                    selected={new Date()}
                    className="p-3 w-full"
                    classNames={{
                        head_cell: 'w-full',
                        cell: 'w-full',
                    }}
                />
            </CardContent>
          </Card>
        </div>

        <div className="md:col-span-1 space-y-4">
          <h2 className="text-xl font-bold font-headline">Upcoming Events</h2>
          {isLoading ? (
            <p>Loading events...</p>
          ) : events.length === 0 ? (
            <p className="text-muted-foreground">No upcoming events scheduled.</p>
          ) : (
            events.map((event) => (
                <Card key={event.id} className="shadow-sm hover:shadow-lg transition-shadow">
                <CardHeader>
                    <CardTitle>{event.title}</CardTitle>
                    <CardDescription>{format(event.date, 'PPPP')}</CardDescription>
                </CardHeader>
                <CardContent>
                    <p className="text-sm">{event.description}</p>
                </CardContent>
                </Card>
            ))
          )}
        </div>
      </div>
    </div>
  );
}
