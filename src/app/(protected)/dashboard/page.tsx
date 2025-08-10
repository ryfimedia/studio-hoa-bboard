
'use client';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Badge } from '@/components/ui/badge';
import { Calendar, CheckCircle, FileWarning, Wrench } from 'lucide-react';
import { useAuth } from '@/context/auth-context';

const summaryCards = [
    { title: 'Upcoming Events', value: '3', icon: Calendar, color: 'text-blue-500' },
    { title: 'Open Maintenance', value: '5', icon: Wrench, color: 'text-orange-500' },
    { title: 'New Documents', value: '2', icon: FileWarning, color: 'text-green-500' },
    { title: 'Completed Tasks', value: '12', icon: CheckCircle, color: 'text-purple-500' },
]

const recentActivity = [
    { id: 'M-0012', item: 'Maintenance Request', status: 'Completed', date: '2023-10-26' },
    { id: 'D-0005', item: 'New Document Added', status: 'Published', date: '2023-10-25' },
    { id: 'E-0008', item: 'Community BBQ', status: 'Scheduled', date: '2023-10-24' },
    { id: 'M-0011', item: 'Maintenance Request', status: 'In Progress', date: '2023-10-23' },
]

export default function DashboardPage() {
    const { user } = useAuth();
  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-3xl font-bold font-headline">Dashboard</h1>
        <p className="text-muted-foreground">Welcome back {user?.displayName || user?.email}, here's a summary of your community.</p>
      </div>

      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        {summaryCards.map((card, index) => (
            <Card key={index} className="shadow-md hover:shadow-lg transition-shadow">
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                    <CardTitle className="text-sm font-medium">{card.title}</CardTitle>
                    <card.icon className={`h-5 w-5 ${card.color}`} />
                </CardHeader>
                <CardContent>
                    <div className="text-2xl font-bold">{card.value}</div>
                </CardContent>
            </Card>
        ))}
      </div>

      <Card className="shadow-md">
        <CardHeader>
            <CardTitle className="font-headline">Recent Activity</CardTitle>
        </CardHeader>
        <CardContent>
            <Table>
                <TableHeader>
                    <TableRow>
                        <TableHead>ID</TableHead>
                        <TableHead>Item</TableHead>
                        <TableHead>Status</TableHead>
                        <TableHead>Date</TableHead>
                    </TableRow>
                </TableHeader>
                <TableBody>
                    {recentActivity.map((activity) => (
                        <TableRow key={activity.id}>
                            <TableCell className="font-medium">{activity.id}</TableCell>
                            <TableCell>{activity.item}</TableCell>
                            <TableCell>
                                <Badge variant={
                                    activity.status === 'Completed' ? 'default' :
                                    activity.status === 'Published' ? 'secondary' :
                                    activity.status === 'Scheduled' ? 'outline' : 'destructive'
                                }>{activity.status}</Badge>
                            </TableCell>
                            <TableCell>{activity.date}</TableCell>
                        </TableRow>
                    ))}
                </TableBody>
            </Table>
        </CardContent>
      </Card>

    </div>
  )
}
