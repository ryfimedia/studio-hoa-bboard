// Flows will be imported for their side effects in this file.
import './flows/announcements-flow';
import { ai } from './genkit';
import { db, auth } from '@/lib/firebase-admin';
import { collection, doc, setDoc, query, where, getDocs, addDoc, Timestamp } from 'firebase/firestore';
import { z } from 'zod';
import bcrypt from 'bcryptjs';

const SEED_HOA_NAME = 'Pine Ridge Estates';
const SEED_HOA_SLUG = 'pine-ridge';

export const seedDatabaseFlow = ai.defineFlow(
  {
    name: 'seedDatabaseFlow',
    inputSchema: z.void(),
    outputSchema: z.object({
      success: z.boolean(),
      message: z.string(),
      hoaId: z.string().optional(),
    }),
  },
  async () => {
    try {
      // 1. Check if HOA already exists to prevent re-seeding
      const hoasRef = collection(db, 'hoas');
      const q = query(hoasRef, where('name', '==', SEED_HOA_NAME));
      const existingHoas = await getDocs(q);

      if (!existingHoas.empty) {
        return {
          success: false,
          message: `HOA "${SEED_HOA_NAME}" already exists. Seeding aborted.`,
          hoaId: existingHoas.docs[0].id
        };
      }

      // 2. Create sample HOA
      const newHoaRef = doc(collection(db, 'hoas'));
      const hoaId = newHoaRef.id;
      const ownerUser = { email: 'owner@pineridge.com', password: 'password123', role: 'owner' };
      
      const ownerRecord = await auth.createUser({
          email: ownerUser.email,
          password: ownerUser.password,
          displayName: 'Alex Owner',
      });
      await auth.setCustomUserClaims(ownerRecord.uid, { role: 'owner', hoaId });


      await setDoc(newHoaRef, {
        name: SEED_HOA_NAME,
        domain: SEED_HOA_SLUG,
        createdAt: Timestamp.now(),
        createdBy: ownerRecord.uid,
        plan: 'growth',
        seats: 200,
        stripeSubscriptionStatus: 'active'
      });

      // 3. Create users
      const usersToCreate = [
        { ...ownerUser, uid: ownerRecord.uid, name: 'Alex Owner' },
        { email: 'board1@pineridge.com', password: 'password123', role: 'board', name: 'Brenda Board' },
        { email: 'board2@pineridge.com', password: 'password123', role: 'board', name: 'Brian Board' },
        { email: 'res1@pineridge.com', password: 'password123', role: 'resident', name: 'Rita Resident' },
        { email: 'res2@pineridge.com', password: 'password123', role: 'resident', name: 'Randy Resident' },
        { email: 'res3@pineridge.com', password: 'password123', role: 'resident', name: 'Rachel Resident' },
        { email: 'res4@pineridge.com', password: 'password123', role: 'resident', name: 'Robert Resident' },
        { email: 'res5@pineridge.com', password: 'password123', role: 'resident', name: 'Rosie Resident' },
      ];

      for (const userData of usersToCreate) {
        let uid = userData.uid;
        if (!uid) {
            const userRecord = await auth.createUser({
                email: userData.email,
                password: userData.password,
                displayName: userData.name
            });
            await auth.setCustomUserClaims(userRecord.uid, { role: userData.role, hoaId });
            uid = userRecord.uid;
        }

        await setDoc(doc(db, 'users', uid), {
          uid,
          email: userData.email,
          role: userData.role,
          hoaId,
        });
      }

      // 4. Generate announcements
      const announcementsRef = collection(db, 'announcements');
      await addDoc(announcementsRef, {
        hoaId, title: 'Welcome to the Neighborhood!', body: 'A big welcome to all new residents. We are happy to have you.',
        createdAt: Timestamp.now(), createdBy: ownerRecord.uid, audience: 'public', sent: true, pinned: true
      });
      await addDoc(announcementsRef, {
        hoaId, title: 'Quarterly Board Meeting', body: 'The next board meeting is scheduled for next month. Agenda to follow.',
        createdAt: Timestamp.now(), createdBy: ownerRecord.uid, audience: 'board', sent: true
      });
      await addDoc(announcementsRef, {
        hoaId, title: 'Pool Maintenance Closure', body: 'The community pool will be closed for maintenance this weekend.',
        createdAt: Timestamp.now(), createdBy: ownerRecord.uid, audience: 'residents', sent: true
      });
      await addDoc(announcementsRef, {
        hoaId, title: 'Community Yard Sale', body: 'Get ready for the annual community yard sale next Saturday!',
        createdAt: Timestamp.now(), createdBy: ownerRecord.uid, audience: 'public', sent: true
      });
      await addDoc(announcementsRef, {
        hoaId, title: 'Upcoming Roadwork', body: 'Please be aware of roadwork starting on Main St in two hours.',
        createdAt: Timestamp.now(), createdBy: ownerRecord.uid, audience: 'residents', sent: false,
        scheduledAt: Timestamp.fromMillis(Date.now() + 2 * 60 * 60 * 1000) // 2 hours from now
      });

      // 5. Upload documents
      const docsRef = collection(db, 'documents');
      await addDoc(docsRef, {
        hoaId, title: 'Community Bylaws', filePath: 'seeds/bylaws.pdf', fileType: 'application/pdf', fileSize: 1024 * 300,
        uploadedAt: Timestamp.now(), uploadedBy: ownerRecord.uid, tags: ['legal'], visibility: 'residents'
      });
      await addDoc(docsRef, {
        hoaId, title: '2024 Budget Proposal', filePath: 'seeds/budget.xlsx', fileType: 'application/vnd.ms-excel', fileSize: 1024 * 120,
        uploadedAt: Timestamp.now(), uploadedBy: ownerRecord.uid, tags: ['finance'], visibility: 'board'
      });
      
      return { success: true, message: 'Database seeded successfully.', hoaId };
    } catch (error: any) {
      console.error('Seeding failed:', error);
      return { success: false, message: `Seeding failed: ${error.message}` };
    }
  }
);
