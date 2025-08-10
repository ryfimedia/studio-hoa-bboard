
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from '@/components/ui/accordion';
import { Input } from '@/components/ui/input';
import { Search } from 'lucide-react';

const faqs = [
  {
    question: 'How do I pay my HOA fees?',
    answer:
      'You can pay your HOA fees online through the resident portal, by mail, or by setting up automatic bank drafts. Please refer to the "Payments" section for more details and instructions.',
  },
  {
    question: 'What are the pool hours?',
    answer:
      'The community pool is open from 9:00 AM to 8:00 PM, Tuesday through Sunday. It is closed on Mondays for maintenance. Hours may vary during holidays.',
  },
  {
    question: 'How can I report a maintenance issue?',
    answer:
      'To report a maintenance issue, please use the "Maintenance Requests" form in the resident portal. Provide a detailed description and location of the issue. You can also attach photos.',
  },
  {
    question: 'Can I make changes to the exterior of my home?',
    answer:
      'All exterior modifications, including painting, landscaping, and structural changes, require approval from the Architectural Review Committee (ARC). Please submit an ARC request form before starting any work.',
  },
  {
    question: 'What is the policy on trash and recycling bins?',
    answer:
      'Trash and recycling bins should be stored out of public view except on collection days. Bins may be placed at the curb no earlier than 6:00 PM the evening before collection and must be retrieved by 8:00 PM on collection day.',
  },
];

export default function FaqPage() {
  return (
    <div className="space-y-8">
       <div>
        <h1 className="text-3xl font-bold font-headline">Frequently Asked Questions</h1>
        <p className="text-muted-foreground">Find answers to common questions. Can't find what you're looking for? Try the search.</p>
      </div>

      <div className="relative">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-5 w-5 text-muted-foreground" />
        <Input placeholder="Ask a question..." className="pl-10 text-lg py-6" />
      </div>

      <Card className="shadow-md">
        <CardHeader>
            <CardTitle className="font-headline">Common Questions</CardTitle>
        </CardHeader>
        <CardContent>
            <Accordion type="single" collapsible className="w-full">
                {faqs.map((faq, index) => (
                <AccordionItem value={`item-${index}`} key={index}>
                    <AccordionTrigger className="text-left">{faq.question}</AccordionTrigger>
                    <AccordionContent className="text-base">{faq.answer}</AccordionContent>
                </AccordionItem>
                ))}
            </Accordion>
        </CardContent>
      </Card>
    </div>
  );
}

// Dummy Card component to resolve compilation error
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
