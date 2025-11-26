// lib/firebaseAdmin.ts
import 'dotenv/config'; // <--- carrega o .env automaticamente

import { cert, getApps, initializeApp } from 'firebase-admin/app';
import { getStorage } from 'firebase-admin/storage';

const serviceAccount = {
    projectId: process.env.FIREBASE_PROJECT_ID,
    clientEmail: process.env.FIREBASE_CLIENT_EMAIL,
    privateKey: process.env.FIREBASE_PRIVATE_KEY?.replace(/\\n/g, '\n'),
};

if (
    !serviceAccount.projectId ||
    !serviceAccount.clientEmail ||
    !serviceAccount.privateKey
) {
    console.error('FIREBASE ENV ERROR:', serviceAccount);
    throw new Error('Faltam variáveis FIREBASE_* no .env');
}

const app =
    getApps().length > 0
        ? getApps()[0]
        : initializeApp({
              credential: cert(serviceAccount),
              storageBucket: process.env.FIREBASE_STORAGE_BUCKET,
          });

export const storage = getStorage(app);
export const bucket = storage.bucket();
