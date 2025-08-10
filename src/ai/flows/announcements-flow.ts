
'use server';

import {ai} from '@/ai/genkit';
import {z} from 'genkit';
import {
  collection,
  query,
  where,
  getDocs,
  doc,
  getDoc,
  addDoc,
  updateDoc,
  serverTimestamp,
  Timestamp,
} from 'firebase/firestore';
import {db} from '@/lib/firebase-admin';
import {
  Announcement,
  HOA,
  UserProfile,
} from '@/lib/types';
import { sendEmail } from '@/lib/email';
import { trackEvent } from '@/lib/analytics';

const CreateAnnouncementInputSchema = z.object({
  hoaId: z.string(),
  title: z.string(),
  body: z.string(),
  createdBy: z.string(), // UID
  audience: z.enum(['public', 'residents', 'board']),
  attachments: z.array(z.string()).optional(),
  scheduledAt: z
    .string()
    .datetime()
    .optional()
    .describe('ISO 8601 datetime string'),
  pinned: z.boolean().optional(),
});
export type CreateAnnouncementInput = z.infer<
  typeof CreateAnnouncementInputSchema
>;

const AnnouncementOutputSchema = z.object({
  id: z.string(),
  ...CreateAnnouncementInputSchema.shape,
  sent: z.boolean(),
  createdAt: z.string().datetime(),
});
export type AnnouncementOutput = z.infer<typeof AnnouncementOutputSchema>;


async function canUserManageHoa(userId: string, hoaId: string): Promise<boolean> {
    const userRef = doc(db, 'users', userId);
    const userSnap = await userRef.get();
    if (!userSnap.exists()) return false;
    const user = userSnap.data() as UserProfile;
    return user.hoaId === hoaId && (user.role === 'board' || user.role === 'owner');
}

// Note: This flow is designed for server-side execution.
// It uses the Firebase Admin SDK and is not intended to be called directly from the client.
export const createAnnouncementFlow = ai.defineFlow(
  {
    name: 'createAnnouncementFlow',
    inputSchema: CreateAnnouncementInputSchema,
    outputSchema: z.string(),
  },
  async (input) => {
    // Security Check: Verify user has rights to create an announcement for this HOA
    const canManage = await canUserManageHoa(input.createdBy, input.hoaId);
    if (!canManage) {
        throw new Error('User does not have permission to create announcements for this HOA.');
    }

    let scheduledTimestamp: Timestamp | undefined = undefined;
    if (input.scheduledAt) {
        const scheduledDate = new Date(input.scheduledAt);
        // Security Check: Prevent scheduling in the past
        if (scheduledDate < new Date()) {
            throw new Error('Scheduled date cannot be in the past.');
        }
        scheduledTimestamp = Timestamp.fromDate(scheduledDate);
    }

    const announcementData: Omit<Announcement, 'id'> = {
      ...input,
      createdAt: Timestamp.now(),
      sent: false,
      attachments: input.attachments || [],
      scheduledAt: scheduledTimestamp,
      pinned: input.pinned || false,
    };
    const docRef = await addDoc(collection(db, 'announcements'), announcementData);
    
    await trackEvent('announcement_created', { 
        hoaId: input.hoaId, 
        userId: input.createdBy, 
        announcementId: docRef.id 
    });
    
    // If not scheduled, dispatch immediately.
    if (!scheduledTimestamp) {
        await dispatchAnnouncementFlow({ announcementId: docRef.id });
    }

    return docRef.id;
  }
);


const DispatchAnnouncementInputSchema = z.object({
    announcementId: z.string(),
});
export type DispatchAnnouncementInput = z.infer<typeof DispatchAnnouncementInputSchema>;

// This flow dispatches a single announcement. It can be called directly or by the scheduler.
export const dispatchAnnouncementFlow = ai.defineFlow(
    {
        name: 'dispatchAnnouncementFlow',
        inputSchema: DispatchAnnouncementInputSchema,
        outputSchema: z.object({ success: z.boolean(), message: z.string() }),
    },
    async ({ announcementId }) => {
        const announcementRef = doc(db, 'announcements', announcementId);
        const announcementSnap = await announcementRef.get();

        if (!announcementSnap.exists()) {
            return { success: false, message: 'Announcement not found.' };
        }

        const announcement = announcementSnap.data() as Announcement;
        if (announcement.sent) {
            return { success: false, message: 'Announcement already sent.' };
        }
        
        // Fetch HOA details for email branding
        const hoaRef = doc(db, 'hoas', announcement.hoaId);
        const hoaSnap = await hoaRef.get();
        const hoaData = hoaSnap.exists() ? hoaSnap.data() as HOA : { name: 'Your Community' };


        if (announcement.audience === 'public') {
             await updateDoc(announcementRef, {
                sent: true,
                sentAt: serverTimestamp(),
            });
            await trackEvent('announcement_sent', { 
                hoaId: announcement.hoaId,
                announcementId: announcementId,
                audience: 'public'
            });
            return { success: true, message: 'Public announcement posted.' };
        }

        const usersQuery = query(
            collection(db, 'users'),
            where('hoaId', '==', announcement.hoaId),
        );
        const usersSnapshot = await getDocs(usersQuery);

        const recipients: UserProfile[] = [];
        usersSnapshot.forEach(doc => {
            const user = doc.data() as UserProfile;
            if (announcement.audience === 'residents' || (announcement.audience === 'board' && (user.role === 'board' || user.role === 'owner'))) {
                recipients.push(user);
            }
        });

        const deliveriesRef = collection(announcementRef, 'deliveries');
        for (const user of recipients) {
            if (!user.email) continue;
            const deliveryRef = await addDoc(deliveriesRef, { 
                uid: user.uid,
                status: 'queued',
                createdAt: serverTimestamp()
            });

            try {
                await sendEmail({
                    to: user.email,
                    subject: `${hoaData.name}: ${announcement.title}`,
                    body: announcement.body,
                    hoaName: hoaData.name,
                    ctaUrl: `${process.env.NEXT_PUBLIC_APP_URL}/dashboard/announcements/${announcementId}`
                });
                await updateDoc(deliveryRef, { status: 'sent' });
            } catch (error) {
                console.error(`Failed to send email to ${user.email} for announcement ${announcementId}`, error);
                await updateDoc(deliveryRef, { status: 'failed' });
            }
        }

        await updateDoc(announcementRef, {
            sent: true,
            sentAt: serverTimestamp(),
        });
        
        await trackEvent('announcement_sent', { 
            hoaId: announcement.hoaId,
            announcementId: announcementId,
            audience: announcement.audience,
            recipientCount: recipients.length
        });

        return { success: true, message: `Announcement dispatched to ${recipients.length} recipients.` };
    }
);

// This flow is designed to be run on a schedule (e.g., cron job every 15 mins).
// It finds announcements that were scheduled to be sent but haven't been.
export const processScheduledAnnouncementsFlow = ai.defineFlow(
    {
        name: 'processScheduledAnnouncementsFlow',
        inputSchema: z.void(),
        outputSchema: z.object({ dispatched: z.number() }),
    },
    async () => {
        const now = Timestamp.now();
        const q = query(
            collection(db, 'announcements'),
            where('scheduledAt', '<=', now),
            where('sent', '==', false)
        );

        const querySnapshot = await getDocs(q);
        let dispatchedCount = 0;

        for (const doc of querySnapshot.docs) {
            await dispatchAnnouncementFlow({ announcementId: doc.id });
            dispatchedCount++;
        }

        return { dispatched: dispatchedCount };
    }
);

const SendTestEmailInputSchema = z.object({
  to: z.string().email(),
  hoaId: z.string(),
  userId: z.string()
});

export const sendTestAnnouncementEmailFlow = ai.defineFlow({
    name: 'sendTestAnnouncementEmailFlow',
    inputSchema: SendTestEmailInputSchema,
    outputSchema: z.object({ success: z.boolean(), message: z.string() }),
}, async ({ to, hoaId, userId }) => {
    // Security Check: Verify user has rights to this HOA
    const canManage = await canUserManageHoa(userId, hoaId);
    if (!canManage) {
        return { success: false, message: 'You do not have permission to send test emails for this HOA.' };
    }
    
    const hoaRef = doc(db, 'hoas', hoaId);
    const hoaSnap = await hoaRef.get();
    const hoaData = hoaSnap.exists() ? hoaSnap.data() as HOA : { name: 'Test HOA' };
    
    try {
        await sendEmail({
            to,
            subject: `[TEST] ${hoaData.name}: Sample Announcement`,
            body: `<p>This is a test email to verify your SendGrid configuration.</p><p>The announcement content would appear here.</p>`,
            hoaName: hoaData.name,
            ctaUrl: `${process.env.NEXT_PUBLIC_APP_URL}/dashboard/announcements`
        });
        return { success: true, message: `Test email sent successfully to ${to}.`};
    } catch (error) {
        console.error('Failed to send test email', error);
        return { success: false, message: 'Failed to send test email. Check server logs.' };
    }
});
