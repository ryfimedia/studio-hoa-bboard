
import { Timestamp } from "firebase/firestore";

export interface HOA {
  id: string;
  name: string;
  address?: string;
  domain?: string;
  createdAt: Timestamp;
  createdBy: string; // uid
  seats: number;
  plan: 'starter' | 'growth' | 'enterprise';
  slug?: string;
  stripeSubscriptionStatus: 'active' | 'incomplete' | 'canceled' | 'past_due';
}

export interface UserProfile {
  uid: string;
  name?: string;
  email: string;
  role: 'resident' | 'board' | 'owner';
  hoaId: string;
  createdAt: Timestamp;
  invited?: boolean;
}

export interface Announcement {
  id: string;
  hoaId: string;
  title: string;
  body: string;
  createdAt: Timestamp;
  createdBy: string; // uid
  audience: 'public' | 'residents' | 'board';
  attachments: string[]; // URLs to files in Firebase Storage
  scheduledAt?: Timestamp;
  sent: boolean;
  pinned?: boolean;
}

export interface Document {
  id: string;
  hoaId: string;
  title: string;
  filePath: string; // Path in Firebase Storage
  fileType: string;
  fileSize: number;
  uploadedAt: Timestamp;
  uploadedBy: string; // uid
  tags: string[];
  visibility: 'residents' | 'board';
}

export interface Invite {
  id:string;
  hoaId: string;
  email: string;
  role: 'resident' | 'board';
  status: 'pending' | 'accepted' | 'expired';
  token: string;
  createdAt: Timestamp;
  expiresAt: Timestamp;
}

export interface MaintenanceRequest {
  id: string;
  hoaId: string;
  category: string;
  description: string;
  createdBy: string; // uid
  createdAt: Timestamp;
  status: 'open' | 'in_progress' | 'closed';
  photos: string[]; // URLs to photos in Firebase Storage
  assignedTo?: string; // uid of a board member
}
