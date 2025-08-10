
'use server';

import {ai} from '@/ai/genkit';
import {z} from 'genkit';
import {
  collection,
  query,
  where,
  getDocs,
  doc,
  addDoc,
  updateDoc,
  serverTimestamp,
  Timestamp,
} from 'firebase/firestore';
import {db} from '@/lib/firebase-admin';
import {
  Announcement,
  UserProfile,
} from '@/lib/types';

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

// Note: This flow is designed for server-side execution.
// It uses the Firebase Admin SDK and is not intended to be called directly from the client.
export const createAnnouncementFlow = ai.defineFlow(
  {
    name: 'createAnnouncementFlow',
    inputSchema: CreateAnnouncementInputSchema,
    outputSchema: z.string(),
  },
  async (input) => {
    const announcementData: Omit<Announcement, 'id'> = {
      ...input,
      createdAt: Timestamp.now(),
      sent: false,
      attachments: input.attachments || [],
      scheduledAt: input.scheduledAt
        ? Timestamp.fromDate(new Date(input.scheduledAt))
        : undefined,
      pinned: input.pinned || false,
    };
    const docRef = await addDoc(collection(db, 'announcements'), announcementData);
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
        
        if (announcement.audience === 'public') {
             await updateDoc(announcementRef, {
                sent: true,
                sentAt: serverTimestamp(),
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
            await addDoc(deliveriesRef, { 
                uid: user.uid,
                status: 'queued', // Placeholder for email sending status
             });
            // TODO: Integrate with SendGrid to send email to user.email
            // For now, we'll just log it.
            console.log(`Sending email for announcement ${announcementId} to ${user.email}`);
        }

        await updateDoc(announcementRef, {
            sent: true,
            sentAt: serverTimestamp(),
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
