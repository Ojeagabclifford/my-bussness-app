

import { initializeApp } from 'firebase/app';
import { getAuth } from 'firebase/auth'; // <--- Standard Auth
import { getFirestore } from 'firebase/firestore';
import { getStorage } from 'firebase/storage';

const firebaseConfig = {
  apiKey: "AIzaSyCiOhrie12s0BjLEcZo6WUMyf2r5DN7EPs",
  authDomain: "mybusinessapp-6e078.firebaseapp.com",
  projectId: "mybusinessapp-6e078",
  storageBucket: "mybusinessapp-6e078.firebasestorage.app",
  messagingSenderId: "34868859116",
  appId: "1:34868859116:web:ed9a6fe4100962f65495c9"
};


const app = initializeApp(firebaseConfig);
export const auth = getAuth(app); // <--- MUST HAVE THIS LINE
export const db = getFirestore(app);
export const storage = getStorage(app);