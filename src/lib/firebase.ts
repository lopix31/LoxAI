import type { Conversation } from '@/types/loxai';

export interface LoxAIUser {
  uid: string;
  email: string | null;
  displayName: string | null;
  photoURL: string | null;
}

const config = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY,
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN,
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID,
  storageBucket: import.meta.env.VITE_FIREBASE_STORAGE_BUCKET,
  messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID,
  appId: import.meta.env.VITE_FIREBASE_APP_ID,
};

let initialized = false;

function loadFirebaseScript(src: string): Promise<void> {
  return new Promise((resolve, reject) => {
    const existing = document.querySelector<HTMLScriptElement>(`script[data-firebase-sdk="${src}"]`);
    if (existing?.dataset.loaded === 'true') return resolve();
    const script = existing ?? document.createElement('script');
    script.addEventListener('load', () => {
      script.dataset.loaded = 'true';
      resolve();
    }, { once: true });
    script.addEventListener('error', () => reject(new Error('Firebase SDK yüklenemedi.')), { once: true });
    if (!existing) {
      script.src = src;
      script.async = true;
      script.dataset.firebaseSdk = src;
      document.head.appendChild(script);
    }
  });
}

export async function initializeFirebase(): Promise<boolean> {
  if (initialized) return true;
  if (!config.apiKey || !config.authDomain || !config.projectId || !config.appId) return false;
  try {
    if (!window.firebase) {
      await loadFirebaseScript('https://www.gstatic.com/firebasejs/11.10.0/firebase-app-compat.js');
    }
    if (!window.firebase?.auth) {
      await loadFirebaseScript('https://www.gstatic.com/firebasejs/11.10.0/firebase-auth-compat.js');
    }
    if (!window.firebase?.firestore) {
      await loadFirebaseScript('https://www.gstatic.com/firebasejs/11.10.0/firebase-firestore-compat.js');
    }
    if (!window.firebase.apps.length) window.firebase.initializeApp(config);
    initialized = true;
    return true;
  } catch (error) {
    console.error('Firebase başlatılamadı:', error);
    return false;
  }
}

export function observeFirebaseAuth(callback: (user: LoxAIUser | null) => void): () => void {
  return window.firebase.auth().onAuthStateChanged((user: any) => {
    callback(user ? {
      uid: user.uid,
      email: user.email ?? null,
      displayName: user.displayName ?? null,
      photoURL: user.photoURL ?? null,
    } : null);
  });
}

export async function signInWithGoogle(): Promise<void> {
  const provider = new window.firebase.auth.GoogleAuthProvider();
  provider.setCustomParameters({ prompt: 'select_account' });
  await window.firebase.auth().signInWithPopup(provider);
}

export async function signOutFirebase(): Promise<void> {
  await window.firebase.auth().signOut();
}

export async function loadCloudConversations(uid: string): Promise<Conversation[]> {
  const snapshot = await window.firebase.firestore()
    .collection('users').doc(uid).collection('conversations').get();
  return snapshot.docs
    .map((doc: any) => doc.data()?.conversation as Conversation)
    .filter((item: unknown): item is Conversation => Boolean(item && typeof item === 'object' && 'id' in item));
}

export async function saveCloudConversations(uid: string, conversations: Conversation[]): Promise<void> {
  const db = window.firebase.firestore();
  const collection = db.collection('users').doc(uid).collection('conversations');
  const existing = await collection.get();
  const keep = new Set(conversations.map((item) => item.id));
  const batch = db.batch();
  existing.docs.forEach((doc: any) => {
    if (!keep.has(doc.id)) batch.delete(doc.ref);
  });
  conversations.forEach((conversation) => {
    batch.set(collection.doc(conversation.id), {
      conversation,
      updatedAt: window.firebase.firestore.FieldValue.serverTimestamp(),
    });
  });
  await batch.commit();
}
