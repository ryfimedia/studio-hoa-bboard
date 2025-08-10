
import * as admin from 'firebase-admin';

let auth: admin.auth.Auth;
let db: admin.firestore.Firestore;

// Initialize Firebase Admin SDK
const serviceAccount = process.env.FIREBASE_SERVICE_ACCOUNT_KEY
  ? JSON.parse(process.env.FIREBASE_SERVICE_ACCOUNT_KEY)
  : undefined;

if (!admin.apps.length) {
  if (serviceAccount) {
    admin.initializeApp({
      credential: admin.credential.cert(serviceAccount),
      projectId: "hoa-board-portal",
    });
    auth = admin.auth();
    db = admin.firestore();
  } else {
    // This will prevent a crash if the service account key is missing.
    // Server-side Firebase functionality will not work, but the app won't crash.
    console.warn('FIREBASE_SERVICE_ACCOUNT_KEY is not set. Firebase Admin SDK initialization skipped.');
    // Provide non-functional mocks to avoid crashes in downstream code
    auth = {} as admin.auth.Auth;
    db = {} as admin.firestore.Firestore;
  }
} else {
  // App is already initialized
  auth = admin.auth();
  db = admin.firestore();
}

export { auth, db };
