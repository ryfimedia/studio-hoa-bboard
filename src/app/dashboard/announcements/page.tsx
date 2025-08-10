
'use client';

import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Badge } from '@/components/ui/badge';
import { Mail, PlusCircle, Search } from 'lucide-react';
import { Input } from '@/components/ui/input';
import { useAuth } from '@/context/auth-context';
import { useToast } from '@/hooks/use-toast';
import { sendTestAnnouncementEmailFlow } from '@/ai/flows/announcements-flow';

const announcements = [
  { id: 'AN-001', title: 'Pool Maintenance Closure', audience: 'Residents', date: '2024-07-28', status: 'Sent' },
  { id: 'AN-002', title: 'Quarterly Board Meeting', audience: 'Board', date: '2024-08-01', status: 'Scheduled' },
  { id: 'AN-003', title: 'Community Yard Sale Event!', audience: 'Public', date: '2024-08-15', status: 'Draft' },
  { id: 'AN-004', title: 'New Landscaping Proposal', audience: 'Board', date: '2024-07-25', status: 'Sent' },
];

export default function AnnouncementsPage() {
  const { user, hoaId, role } = useAuth();
  const { toast } = useToast();

  const handleSendTestEmail = async () => {
    if (!user?.email || !hoaId) {
      toast({ variant: 'destructive', title: 'Error', description: 'Could not send test email. User or HOA not found.' });
      return;
    }
    const { success, message } = await sendTestAnnouncementEmailFlow({ to: user.email, hoaId });
    if (success) {
      toast({ title: 'Success', description: message });
    } else {
      toast({ variant: 'destructive', title: 'Error', description: message });
    }
  }

  return (
    <div className="space-y-8">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold font-headline">Announcements</h1>
          <p className="text-muted-foreground">Create, schedule, and view community announcements.</p>
        </div>
        <div className="flex gap-2">
           {(role === 'board' || role === 'owner') && (
            <Button variant="outline" onClick={handleSendTestEmail}>
              <Mail className="mr-2 h-4 w-4" />
              Send Test Email
            </Button>
          )}
          <Button>
            <PlusCircle className="mr-2 h-4 w-4" />
            New Announcement
          </Button>
        </div>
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
                <TableHead>Title</TableHead>
                <TableHead>Audience</TableHead>
                <TableHead>Date</TableHead>
                <TableHead>Status</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {announcements.map((ann) => (
                <TableRow key={ann.id}>
                  <TableCell className="font-medium">{ann.title}</TableCell>
                  <TableCell>
                    <Badge variant="outline">{ann.audience}</Badge>
                  </TableCell>
                  <TableCell>{ann.date}</TableCell>
                  <TableCell>
                     <Badge variant={ann.status === 'Sent' ? 'default' : 'secondary'} className={ann.status === 'Sent' ? 'bg-green-500' : ''}>
                        {ann.status}
                    </Badge>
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
