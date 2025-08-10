
'use client';

import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Textarea } from '@/components/ui/textarea';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Badge } from '@/components/ui/badge';
import { useAuth } from '@/context/auth-context';
import { useToast } from '@/hooks/use-toast';
import { useState, useEffect } from 'react';
import { collection, query, where, onSnapshot, addDoc, serverTimestamp, orderBy } from 'firebase/firestore';
import { db } from '@/lib/firebase';
import { MaintenanceRequest } from '@/lib/types';
import { format } from 'date-fns';

type MaintenanceRequestWithId = MaintenanceRequest & { id: string };

export default function MaintenancePage() {
    const { user, hoaId } = useAuth();
    const { toast } = useToast();
    const [myRequests, setMyRequests] = useState<MaintenanceRequestWithId[]>([]);
    const [isLoading, setIsLoading] = useState(true);
    const [isSubmitting, setIsSubmitting] = useState(false);

    // Form State
    const [category, setCategory] = useState('');
    const [location, setLocation] = useState('');
    const [description, setDescription] = useState('');
    
    useEffect(() => {
        if (!user || !hoaId) return;

        setIsLoading(true);
        const requestsQuery = query(
            collection(db, 'maintenanceRequests'),
            where('hoaId', '==', hoaId),
            where('createdBy', '==', user.uid),
            orderBy('createdAt', 'desc')
        );

        const unsubscribe = onSnapshot(requestsQuery, (snapshot) => {
            const fetchedRequests = snapshot.docs.map(doc => ({
                id: doc.id,
                ...doc.data(),
                createdAt: doc.data().createdAt.toDate(),
            })) as MaintenanceRequestWithId[];
            setMyRequests(fetchedRequests);
            setIsLoading(false);
        });

        return () => unsubscribe();
    }, [user, hoaId]);
    
    const handleSubmitRequest = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!category || !description || !location || !user || !hoaId) {
            toast({ variant: 'destructive', title: 'Error', description: 'Please fill out all required fields.' });
            return;
        }

        setIsSubmitting(true);
        try {
            await addDoc(collection(db, 'maintenanceRequests'), {
                hoaId,
                createdBy: user.uid,
                createdAt: serverTimestamp(),
                category,
                location,
                description,
                status: 'open',
                photos: [],
            });
            toast({ title: 'Success', description: 'Your maintenance request has been submitted.'});
            // Reset form
            setCategory('');
            setLocation('');
            setDescription('');
        } catch (error) {
            console.error('Error submitting maintenance request:', error);
            toast({ variant: 'destructive', title: 'Error', description: 'Failed to submit your request.' });
        } finally {
            setIsSubmitting(false);
        }
    };


  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-3xl font-bold font-headline">Maintenance Requests</h1>
        <p className="text-muted-foreground">Submit a new request or check the status of existing ones.</p>
      </div>

      <Tabs defaultValue="new-request" className="w-full">
        <TabsList className="grid w-full grid-cols-2 max-w-md">
          <TabsTrigger value="new-request">New Request</TabsTrigger>
          <TabsTrigger value="my-requests">My Requests</TabsTrigger>
        </TabsList>
        <TabsContent value="new-request">
          <Card className="shadow-md">
            <CardHeader>
              <CardTitle className="font-headline">Submit a New Maintenance Request</CardTitle>
              <CardDescription>Please provide as much detail as possible.</CardDescription>
            </CardHeader>
            <CardContent>
              <form onSubmit={handleSubmitRequest} className="space-y-4">
                <div className="grid md:grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="category">Category</Label>
                    <Select onValueChange={setCategory} value={category}>
                      <SelectTrigger id="category">
                        <SelectValue placeholder="Select a category" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="plumbing">Plumbing</SelectItem>
                        <SelectItem value="electrical">Electrical</SelectItem>
                        <SelectItem value="landscaping">Landscaping</SelectItem>
                        <SelectItem value="common-area">Common Area</SelectItem>
                        <SelectItem value="other">Other</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="location">Location</Label>
                    <Input id="location" placeholder="e.g., Unit 123 or Clubhouse Pool" value={location} onChange={e => setLocation(e.target.value)}/>
                  </div>
                </div>
                <div className="space-y-2">
                  <Label htmlFor="description">Description of Issue</Label>
                  <Textarea id="description" placeholder="Describe the issue in detail..." rows={5} value={description} onChange={e => setDescription(e.target.value)} />
                </div>
                <Button type="submit" disabled={isSubmitting}>
                    {isSubmitting ? 'Submitting...' : 'Submit Request'}
                </Button>
              </form>
            </CardContent>
          </Card>
        </TabsContent>
        <TabsContent value="my-requests">
          <Card className="shadow-md">
            <CardHeader>
              <CardTitle className="font-headline">My Submitted Requests</CardTitle>
              <CardDescription>Here is the history of your maintenance requests.</CardDescription>
            </CardHeader>
            <CardContent>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Date Submitted</TableHead>
                    <TableHead>Category</TableHead>
                    <TableHead>Description</TableHead>
                    <TableHead className="text-right">Status</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {isLoading ? (
                    <TableRow><TableCell colSpan={4} className="text-center">Loading your requests...</TableCell></TableRow>
                  ) : myRequests.length === 0 ? (
                    <TableRow><TableCell colSpan={4} className="text-center">You have not submitted any requests.</TableCell></TableRow>
                  ) : (
                    myRequests.map((request) => (
                        <TableRow key={request.id}>
                        <TableCell>{format(request.createdAt, 'PP')}</TableCell>
                        <TableCell>{request.category}</TableCell>
                        <TableCell className="font-medium truncate max-w-xs">{request.description}</TableCell>
                        <TableCell className="text-right">
                            <Badge
                            variant={
                                request.status === 'closed'
                                ? 'default'
                                : request.status === 'in_progress'
                                ? 'secondary'
                                : 'outline'
                            }
                            className={request.status === 'closed' ? 'bg-green-500' : ''}
                            >
                            {request.status}
                            </Badge>
                        </TableCell>
                        </TableRow>
                    ))
                  )}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}
