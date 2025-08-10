
import { collection, getDocs, query, where, orderBy, limit, Timestamp } from 'firebase/firestore';
import { db } from '@/lib/firebase-admin';
import { notFound } from 'next/navigation';
import { Announcement, HOA } from '@/lib/types';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Building2 } from 'lucide-react';
import { format } from 'date-fns';
import { Badge } from '@/components/ui/badge';

async function getHoaAndAnnouncements(slug: string): Promise<{ hoa: HOA, announcements: Announcement[] }> {
    const hoasRef = collection(db, 'hoas');
    const q = query(hoasRef, where('domain', '==', slug), limit(1));
    const querySnapshot = await getDocs(q);

    if (querySnapshot.empty) {
        notFound();
    }

    const hoaDoc = querySnapshot.docs[0];
    const hoa = { id: hoaDoc.id, ...hoaDoc.data() } as HOA;

    const announcementsRef = collection(db, 'announcements');
    const announcementsQuery = query(
        announcementsRef,
        where('hoaId', '==', hoa.id),
        where('audience', '==', 'public'),
        where('sent', '==', true),
        orderBy('createdAt', 'desc')
    );
    
    const announcementsSnapshot = await getDocs(announcementsQuery);
    const announcements = announcementsSnapshot.docs.map(doc => {
        const data = doc.data();
        return {
            id: doc.id,
            ...data,
            createdAt: (data.createdAt as Timestamp).toDate(), // Convert Timestamp to Date
        } as Announcement;
    });

    return { hoa, announcements };
}


export default async function HoaPublicPage({ params }: { params: { slug: string } }) {
    const { hoa, announcements } = await getHoaAndAnnouncements(params.slug);

    return (
        <main className="flex min-h-screen flex-col items-center p-4 md:p-8 bg-background">
            <div className="w-full max-w-4xl space-y-8">
                <header className="flex flex-col items-center text-center p-8 rounded-lg bg-card border">
                    <Building2 className="h-16 w-16 text-primary mb-4" />
                    <h1 className="text-4xl md:text-5xl font-bold font-headline text-foreground">{hoa.name}</h1>
                    <p className="text-lg text-muted-foreground mt-2">Public Announcements</p>
                </header>

                <div className="space-y-6">
                    {announcements.length > 0 ? (
                        announcements.map(ann => (
                            <Card key={ann.id} className="shadow-md">
                                <CardHeader>
                                    <CardTitle>{ann.title}</CardTitle>
                                    <CardDescription>
                                        Posted on {format(new Date(ann.createdAt as any), 'PPP')}
                                    </CardDescription>
                                </CardHeader>
                                <CardContent>
                                    {/* SECURITY: This is vulnerable to XSS if `ann.body` contains malicious HTML.
                                        In a production app, the content should be sanitized before being stored
                                        or before being rendered here. Use a library like DOMPurify. */}
                                    <div 
                                        className="prose dark:prose-invert max-w-none" 
                                        dangerouslySetInnerHTML={{ __html: ann.body }}
                                    />
                                     {ann.pinned && <Badge className="mt-4">Pinned</Badge>}
                                </CardContent>
                            </Card>
                        ))
                    ) : (
                        <Card className="text-center p-8">
                            <CardContent>
                                <p className="text-muted-foreground">There are no public announcements at this time.</p>
                            </CardContent>
                        </Card>
                    )}
                </div>
                 <footer className="text-center text-muted-foreground text-sm py-4">
                    <p>Powered by HOA Board Portal</p>
                </footer>
            </div>
        </main>
    );
}

// Revalidate the page every 5 minutes
export const revalidate = 300;
