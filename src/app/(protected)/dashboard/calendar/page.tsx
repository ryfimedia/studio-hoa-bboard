
import { Button } from '@/components/ui/button';
import { Calendar } from '@/components/ui/calendar';
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';
import { PlusCircle } from 'lucide-react';

const events = [
  { title: 'Board Meeting', date: '2024-07-15', time: '7:00 PM', description: 'Quarterly board meeting to discuss budget and community projects.' },
  { title: 'Community Pool Party', date: '2024-07-20', time: '1:00 PM - 4:00 PM', description: 'Join us for a fun day at the pool with music and food.' },
  { title: 'Landscaping Committee Meeting', date: '2024-08-02', time: '6:00 PM', description: 'Discussion on fall planting and garden maintenance.' },
  { title: 'Annual General Meeting', date: '2024-08-18', time: '6:30 PM', description: 'Review of the year and election of new board members.' },
];

export default function CalendarPage() {
  return (
    <div className="space-y-8">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold font-headline">Community Calendar</h1>
          <p className="text-muted-foreground">Stay up-to-date with community events and meetings.</p>
        </div>
        <Button>
          <PlusCircle className="mr-2 h-4 w-4" />
          Add Event
        </Button>
      </div>

      <div className="grid gap-8 md:grid-cols-3">
        <div className="md:col-span-2">
          <Card className="shadow-md">
            <CardContent className="p-0">
                <Calendar
                    mode="single"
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
          {events.map((event, index) => (
            <Card key={index} className="shadow-sm hover:shadow-lg transition-shadow">
              <CardHeader>
                <CardTitle>{event.title}</CardTitle>
                <CardDescription>{event.date} at {event.time}</CardDescription>
              </CardHeader>
              <CardContent>
                <p className="text-sm">{event.description}</p>
              </CardContent>
            </Card>
          ))}
        </div>
      </div>
    </div>
  );
}
