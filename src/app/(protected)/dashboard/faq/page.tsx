
'use client';

import { useState } from 'react';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Search, Sparkles, Loader2 } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { useAuth } from '@/context/auth-context';
import { useToast } from '@/hooks/use-toast';
import { askQuestionAboutDocsFlow } from '@/ai/flows/rag-flow';

export default function FaqPage() {
    const { hoaId } = useAuth();
    const { toast } = useToast();
    const [query, setQuery] = useState('');
    const [answer, setAnswer] = useState('');
    const [isLoading, setIsLoading] = useState(false);

    const handleSearch = async () => {
        if (!query || !hoaId) {
            toast({ variant: 'destructive', title: 'Error', description: 'Please enter a question.' });
            return;
        }
        setIsLoading(true);
        setAnswer('');
        try {
            const result = await askQuestionAboutDocsFlow({ hoaId, query });
            setAnswer(result);
        } catch (error: any) {
            console.error("Error asking question:", error);
            toast({ variant: 'destructive', title: 'Error', description: error.message || 'Failed to get an answer.' });
        } finally {
            setIsLoading(false);
        }
    };

  return (
    <div className="space-y-8">
       <div>
        <h1 className="text-3xl font-bold font-headline">Frequently Asked Questions</h1>
        <p className="text-muted-foreground">Have a question? Ask our AI assistant. It has access to all public and resident-visible HOA documents.</p>
      </div>

      <div className="flex w-full max-w-2xl items-center space-x-2">
        <div className="relative flex-grow">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-5 w-5 text-muted-foreground" />
            <Input 
                placeholder="Ask a question about bylaws, community rules, etc..." 
                className="pl-10 text-base py-6"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && handleSearch()}
            />
        </div>
        <Button size="lg" onClick={handleSearch} disabled={isLoading}>
            {isLoading ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Sparkles className="mr-2 h-4 w-4" />}
            Ask AI
        </Button>
      </div>

        {isLoading && (
             <Card className="shadow-md">
                <CardHeader>
                    <CardTitle className="font-headline">Answer</CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                    <div className="h-4 bg-muted rounded w-3/4 animate-pulse"></div>
                    <div className="h-4 bg-muted rounded w-full animate-pulse"></div>
                    <div className="h-4 bg-muted rounded w-full animate-pulse"></div>
                    <div className="h-4 bg-muted rounded w-1/2 animate-pulse"></div>
                </CardContent>
            </Card>
        )}
        
        {answer && (
             <Card className="shadow-md">
                <CardHeader>
                    <CardTitle className="font-headline">Answer</CardTitle>
                </CardHeader>
                <CardContent>
                   <div className="prose dark:prose-invert max-w-none" dangerouslySetInnerHTML={{ __html: answer.replace(/\n/g, '<br />') }} />
                </CardContent>
            </Card>
        )}
    </div>
  );
}
