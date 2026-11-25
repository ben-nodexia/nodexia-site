import { initializeApp } from 'firebase/app';
import { getFirestore, collection, addDoc, serverTimestamp } from 'firebase/firestore';

// Projet Firebase NODEXIA (nodexiabuild). Ces valeurs sont publiques par conception :
// la sécurité des données repose sur firestore.rules.
const firebaseConfig = {
  apiKey: "AIzaSyCvDxgCbiO3o7Fleu98xCnAu67XcTC-LkI",
  authDomain: "nodexiabuild.firebaseapp.com",
  projectId: "nodexiabuild",
  storageBucket: "nodexiabuild.firebasestorage.app",
  messagingSenderId: "592568250376",
  appId: "1:592568250376:web:26a60371e6f4c23ebce1bd",
  measurementId: "G-FD94BPF944"
};

const app = initializeApp(firebaseConfig);
export const db = getFirestore(app);

export async function registerNewsletter(email: string): Promise<boolean> {
  try {
    await addDoc(collection(db, "newsletter"), {
      email: email.trim().toLowerCase(),
      sent: false,
      timestamp: serverTimestamp()
    });
    return true;
  } catch (error) {
    console.error("Erreur newsletter:", error);
    return false;
  }
}
