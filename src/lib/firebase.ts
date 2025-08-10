import { initializeApp, getApps, getApp, App } from 'firebase/app';
import { getAuth, connectAuthEmulator } from 'firebase/auth';
import { getFirestore, connectFirestoreEmulator } from 'firebase/firestore';
import { getStorage, connectStorageEmulator } from 'firebase/storage';

const firebaseConfig = {
  projectId: "hoa-board-portal",
  appId: "1:630681364488:web:153f2825c1ca713dec09bd",
  storageBucket: "hoa-board-portal.firebasestorage.app",
  apiKey: "AIzaSyDBXF96mwYHFOCRwZvNIjL9IhlclotQrdE",
  authDomain: "hoa-board-portal.firebaseapp.com",
  messagingSenderId: "630681364488"
};

let app: App;

if (!getApps().length) {
  app = initializeApp(firebaseConfig);
} else {
  app = getApp();
}

const auth = getAuth(app);
const db = getFirestore(app);
const storage = getStorage(app);

// NOTE: Make sure to clear the indexedDB in your browser for the emulators to work
if (typeof window !== 'undefined' && window.location.hostname === "localhost" && process.env.NODE_ENV === 'development') {
    // To connect to the running emulators, call connectAuthEmulator, connectFirestoreEmulator, etc.
    // running on `localhost`.
    connectAuthEmulator(auth, 'http://127.0.0.1:9099', { disableWarnings: true });
    connectFirestoreEmulator(db, '127.0.0.1', 8080);
    connectStorageEmulator(storage, '127.0.0.1', 9199);
}


export { app, auth, db, storage };
