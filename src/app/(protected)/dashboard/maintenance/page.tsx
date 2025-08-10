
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

const myRequests = [
  { id: 'REQ-051', category: 'Plumbing', date: '2024-06-28', status: 'Completed' },
  { id: 'REQ-055', category: 'Common Area', date: '2024-07-10', status: 'In Progress' },
  { id: 'REQ-056', category: 'Landscaping', date: '2024-07-12', status: 'Submitted' },
];

export default function MaintenancePage() {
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
            <CardContent className="space-y-4">
              <div className="grid md:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="category">Category</Label>
                  <Select>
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
                  <Input id="location" placeholder="e.g., Unit 123 or Clubhouse Pool" />
                </div>
              </div>
              <div className="space-y-2">
                <Label htmlFor="description">Description of Issue</Label>
                <Textarea id="description" placeholder="Describe the issue in detail..." rows={5} />
              </div>
              <div className="space-y-2">
                <Label htmlFor="attachment">Attachment (Optional)</Label>
                <Input id="attachment" type="file" />
                <p className="text-xs text-muted-foreground">You can upload a photo of the issue.</p>
              </div>
              <Button type="submit">Submit Request</Button>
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
                    <TableHead>Request ID</TableHead>
                    <TableHead>Category</TableHead>
                    <TableHead>Date Submitted</TableHead>
                    <TableHead className="text-right">Status</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {myRequests.map((request) => (
                    <TableRow key={request.id}>
                      <TableCell className="font-medium">{request.id}</TableCell>
                      <TableCell>{request.category}</TableCell>
                      <TableCell>{request.date}</TableCell>
                      <TableCell className="text-right">
                        <Badge
                          variant={
                            request.status === 'Completed'
                              ? 'default'
                              : request.status === 'In Progress'
                              ? 'secondary'
                              : 'outline'
                          }
                        >
                          {request.status}
                        </Badge>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}
