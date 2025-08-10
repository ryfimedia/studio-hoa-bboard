
'use client';

import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Badge } from '@/components/ui/badge';
import { PlusCircle, Search } from 'lucide-react';
import { Input } from '@/components/ui/input';

const announcements = [
  { id: 'AN-001', title: 'Pool Maintenance Closure', audience: 'Residents', date: '2024-07-28', status: 'Sent' },
  { id: 'AN-002', title: 'Quarterly Board Meeting', audience: 'Board', date: '2024-08-01', status: 'Scheduled' },
  { id: 'AN-003', title: 'Community Yard Sale Event!', audience: 'Public', date: '2024-08-15', status: 'Draft' },
  { id: 'AN-004', title: 'New Landscaping Proposal', audience: 'Board', date: '2024-07-25', status: 'Sent' },
];

export default function AnnouncementsPage() {
  return (
    <div className="space-y-8">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold font-headline">Announcements</h1>
          <p className="text-muted-foreground">Create, schedule, and view community announcements.</p>
        </div>
        <Button>
          <PlusCircle className="mr-2 h-4 w-4" />
          New Announcement
        </Button>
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
