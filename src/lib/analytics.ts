
'use server';

import { db } from '@/lib/firebase-admin';
import { Timestamp } from 'firebase/firestore';

export type AnalyticsEvent = 
  | 'announcement_created'
  | 'announcement_sent'
  | 'document_uploaded'
  | 'invite_sent'
  | 'invite_accepted'
  | 'user_registered';

interface EventData {
  hoaId: string;
  userId?: string; // The user who performed the action
  [key: string]: any;
}

export async function trackEvent(eventName: AnalyticsEvent, data: EventData) {
  if (!data.hoaId) {
    console.warn('Analytics event tracking requires an hoaId.');
    return;
  }
  
  try {
    const analyticsRef = db.collection('_analytics');
    await analyticsRef.add({
      event: eventName,
      timestamp: Timestamp.now(),
      ...data,
    });
  } catch (error) {
    console.error(`Failed to track event "${eventName}":`, error);
  }
}
