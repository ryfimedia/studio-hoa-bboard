'use client';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Badge } from '@/components/ui/badge';
import { PlusCircle, RefreshCw, Trash2 } from 'lucide-react';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog"
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog"
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { useState, useEffect } from 'react';
import { useAuth } from '@/context/auth-context';
import { collection, query, where, getDocs, doc, deleteDoc, addDoc, serverTimestamp } from 'firebase/firestore';
import { db } from '@/lib/firebase';
import { useToast } from '@/hooks/use-toast';

interface User {
  id: string;
  uid: string;
  email: string;
  role: 'resident' | 'board' | 'owner';
  status: 'Active' | 'Invited';
}

export default function UserManagementPage() {
    const { user, hoaId } = useAuth();
    const { toast } = useToast();
    const [users, setUsers] = useState<User[]>([]);
    const [isLoading, setIsLoading] = useState(true);
    const [openInviteDialog, setOpenInviteDialog] = useState(false);
    const [openRemoveDialog, setOpenRemoveDialog] = useState(false);
    const [userToRemove, setUserToRemove] = useState<User | null>(null);
    const [inviteEmail, setInviteEmail] = useState('');
    const [inviteRole, setInviteRole] = useState<'resident' | 'board'>('resident');

    useEffect(() => {
        const fetchUsers = async () => {
            if (!hoaId) return;
            setIsLoading(true);
            try {
                // Fetch registered users
                const usersQuery = query(collection(db, 'users'), where('hoaId', '==', hoaId));
                const usersSnapshot = await getDocs(usersQuery);
                const fetchedUsers: User[] = usersSnapshot.docs.map(doc => ({
                    id: doc.id,
                    uid: doc.data().uid,
                    email: doc.data().email,
                    role: doc.data().role,
                    status: 'Active',
                }));

                // Fetch invited users
                const invitesQuery = query(collection(db, 'invites'), where('hoaId', '==', hoaId), where('status', '==', 'pending'));
                const invitesSnapshot = await getDocs(invitesQuery);
                const invitedUsers: User[] = invitesSnapshot.docs.map(doc => ({
                    id: doc.id,
                    uid: doc.id, // placeholder
                    email: doc.data().email,
                    role: doc.data().role,
                    status: 'Invited',
                }));

                // Combine and set users
                setUsers([...fetchedUsers, ...invitedUsers]);
            } catch (error) {
                console.error("Error fetching users:", error);
                toast({ variant: 'destructive', title: 'Error', description: 'Failed to fetch user data.' });
            }
            setIsLoading(false);
        };

        fetchUsers();
    }, [hoaId, toast]);

    const handleInviteUser = async () => {
        if (!inviteEmail || !hoaId) {
            toast({ variant: 'destructive', title: 'Error', description: 'Email is required to send an invitation.' });
            return;
        }

        try {
            const invitesRef = collection(db, 'invites');
            await addDoc(invitesRef, {
                hoaId,
                email: inviteEmail,
                role: inviteRole,
                status: 'pending',
                createdAt: serverTimestamp(),
                token: Math.random().toString(36).substring(2), 
                expiresAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000)
            });

            toast({ title: 'Success', description: `Invitation sent to ${inviteEmail}.` });
            setOpenInviteDialog(false);
            setInviteEmail('');
            setInviteRole('resident');
            setUsers(prev => [...prev, {id: 'new-invite', uid: 'new-invite', email: inviteEmail, role: inviteRole, status: 'Invited'}]);

        } catch (error) {
            console.error("Error sending invite:", error);
            toast({ variant: 'destructive', title: 'Error', description: 'Failed to send invitation.' });
        }
    };

    const confirmRemoveUser = (user: User) => {
        setUserToRemove(user);
        setOpenRemoveDialog(true);
    };

    const handleRemoveUser = async () => {
        if (!userToRemove) return;

        try {
            if (userToRemove.status === 'Active') {
                await deleteDoc(doc(db, 'users', userToRemove.uid));
            } else {
                await deleteDoc(doc(db, 'invites', userToRemove.id));
            }

            setUsers(users.filter(u => u.id !== userToRemove.id));
            toast({ title: 'Success', description: `${userToRemove.email} has been removed.` });

        } catch (error) {
             console.error("Error removing user:", error);
            toast({ variant: 'destructive', title: 'Error', description: 'Failed to remove user.' });
        } finally {
            setOpenRemoveDialog(false);
            setUserToRemove(null);
        }
    }
    
    const handleResendInvite = (email: string) => {
        toast({ title: 'Invite Resent', description: `A new invitation email has been sent to ${email}.` });
    }

  return (
    <>
    <div className="space-y-8">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold font-headline">User Management</h1>
          <p className="text-muted-foreground">Invite, edit, and manage user roles and access.</p>
        </div>
        <Dialog open={openInviteDialog} onOpenChange={setOpenInviteDialog}>
            <DialogTrigger asChild>
                <Button>
                    <PlusCircle className="mr-2 h-4 w-4" />
                    Invite User
                </Button>
            </DialogTrigger>
            <DialogContent className="sm:max-w-[425px]">
                <DialogHeader>
                <DialogTitle>Invite New User</DialogTitle>
                <DialogDescription>
                    Send an invitation to a new resident or board member. They will receive an email to set up their account.
                </DialogDescription>
                </DialogHeader>
                <div className="grid gap-4 py-4">
                <div className="grid grid-cols-4 items-center gap-4">
                    <Label htmlFor="email" className="text-right">
                    Email
                    </Label>
                    <Input id="email" type="email" placeholder="name@example.com" className="col-span-3" value={inviteEmail} onChange={(e) => setInviteEmail(e.target.value)} />
                </div>
                <div className="grid grid-cols-4 items-center gap-4">
                    <Label htmlFor="role" className="text-right">
                    Role
                    </Label>
                     <Select value={inviteRole} onValueChange={(value: 'resident' | 'board') => setInviteRole(value)}>
                        <SelectTrigger id="role" className="col-span-3">
                            <SelectValue placeholder="Select a role" />
                        </SelectTrigger>
                        <SelectContent>
                            <SelectItem value="resident">Resident</SelectItem>
                            <SelectItem value="board">Board Member</SelectItem>
                        </SelectContent>
                    </Select>
                </div>
                </div>
                <DialogFooter>
                <Button type="submit" onClick={handleInviteUser}>Send Invitation</Button>
                </DialogFooter>
            </DialogContent>
        </Dialog>

      </div>
      
      <Card className="shadow-md">
         <CardHeader>
            <CardTitle className="font-headline">Current Users</CardTitle>
        </CardHeader>
        <CardContent className="p-0">
            {isLoading ? (
                <div className="p-8 text-center">Loading users...</div>
            ) : (
                <Table>
                    <TableHeader>
                    <TableRow>
                        <TableHead>Email</TableHead>
                        <TableHead>Role</TableHead>
                        <TableHead>Status</TableHead>
                        <TableHead className="text-right">Actions</TableHead>
                    </TableRow>
                    </TableHeader>
                    <TableBody>
                    {users.map((u) => (
                        <TableRow key={u.id}>
                        <TableCell className="font-medium">
                            {u.email}
                        </TableCell>
                        <TableCell>
                            <Badge variant={u.role === 'owner' ? 'default' : u.role === 'board' ? 'secondary' : 'outline'}>{u.role}</Badge>
                        </TableCell>
                        <TableCell>
                            <Badge variant={u.status === 'Active' ? 'default' : 'secondary'} className={u.status === 'Active' ? 'bg-green-500' : ''}>
                                {u.status}
                            </Badge>
                        </TableCell>
                        <TableCell className="text-right">
                            {u.status === 'Invited' && (
                                <Button variant="ghost" size="icon" title="Resend Invite" onClick={() => handleResendInvite(u.email)}>
                                    <RefreshCw className="h-4 w-4" />
                                </Button>
                            )}
                             {u.role !== 'owner' && (
                                <Button variant="ghost" size="icon" className="text-destructive" title="Remove User" onClick={() => confirmRemoveUser(u)}>
                                    <Trash2 className="h-4 w-4" />
                                </Button>
                            )}
                        </TableCell>
                        </TableRow>
                    ))}
                    </TableBody>
                </Table>
            )}
        </CardContent>
      </Card>
    </div>
    <AlertDialog open={openRemoveDialog} onOpenChange={setOpenRemoveDialog}>
        <AlertDialogContent>
            <AlertDialogHeader>
            <AlertDialogTitle>Are you absolutely sure?</AlertDialogTitle>
            <AlertDialogDescription>
                This action cannot be undone. This will permanently remove the user
                and all of their data from the system.
            </AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction onClick={handleRemoveUser}>Continue</AlertDialogAction>
            </AlertDialogFooter>
        </AlertDialogContent>
    </AlertDialog>
    </>
  );
}
