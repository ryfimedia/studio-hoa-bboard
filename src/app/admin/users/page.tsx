'use client';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Badge } from '@/components/ui/badge';
import { Mail, PlusCircle, RefreshCw, Trash2 } from 'lucide-react';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog"
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { useState } from 'react';

// Mock data, in a real app this would come from your backend
const users = [
    { id: 'usr_1', email: 'resident1@example.com', role: 'resident', status: 'Active' },
    { id: 'usr_2', email: 'boardmember@example.com', role: 'board', status: 'Active' },
    { id: 'usr_3', email: 'pending.invite@example.com', role: 'resident', status: 'Invited' },
    { id: 'usr_4', email: 'owner@example.com', role: 'owner', status: 'Active' },
]

export default function UserManagementPage() {
    const [open, setOpen] = useState(false);
  return (
    <div className="space-y-8">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold font-headline">User Management</h1>
          <p className="text-muted-foreground">Invite, edit, and manage user roles and access.</p>
        </div>
        <Dialog open={open} onOpenChange={setOpen}>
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
                    <Input id="email" type="email" placeholder="name@example.com" className="col-span-3" />
                </div>
                <div className="grid grid-cols-4 items-center gap-4">
                    <Label htmlFor="role" className="text-right">
                    Role
                    </Label>
                     <Select defaultValue="resident">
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
                <Button type="submit" onClick={() => setOpen(false)}>Send Invitation</Button>
                </DialogFooter>
            </DialogContent>
        </Dialog>

      </div>
      
      <Card className="shadow-md">
         <CardHeader>
            <CardTitle className="font-headline">Current Users</CardTitle>
        </CardHeader>
        <CardContent className="p-0">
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
              {users.map((user) => (
                <TableRow key={user.id}>
                  <TableCell className="font-medium">
                    {user.email}
                  </TableCell>
                  <TableCell>
                      <Badge variant={user.role === 'owner' ? 'default' : user.role === 'board' ? 'secondary' : 'outline'}>{user.role}</Badge>
                  </TableCell>
                  <TableCell>
                     <Badge variant={user.status === 'Active' ? 'default' : 'secondary'} className={user.status === 'Active' ? 'bg-green-500' : ''}>
                        {user.status}
                     </Badge>
                  </TableCell>
                  <TableCell className="text-right">
                    {user.status === 'Invited' && (
                         <Button variant="ghost" size="icon" title="Resend Invite">
                            <RefreshCw className="h-4 w-4" />
                        </Button>
                    )}
                    <Button variant="ghost" size="icon" className="text-destructive" title="Remove User">
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </div>
  );
}
