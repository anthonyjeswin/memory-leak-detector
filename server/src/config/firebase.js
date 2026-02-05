import admin from 'firebase-admin';
import { readFileSync } from 'fs';
import { fileURLToPath } from 'url';
import { dirname, join } from 'path';

let db = null;
let auth = null;

export const initializeFirebase = () => {
    try {
        // Check if already initialized
        if (admin.apps.length > 0) {
            db = admin.firestore();
            auth = admin.auth();
            return;
        }

        // Try to load service account from file or environment
        let serviceAccount;

        if (process.env.FIREBASE_SERVICE_ACCOUNT) {
            serviceAccount = JSON.parse(process.env.FIREBASE_SERVICE_ACCOUNT);
        } else {
            // Try to load from file
            const __dirname = dirname(fileURLToPath(import.meta.url));
            const serviceAccountPath = join(__dirname, '../../serviceAccountKey.json');
            try {
                serviceAccount = JSON.parse(readFileSync(serviceAccountPath, 'utf8'));
            } catch (e) {
                console.warn('⚠️  No Firebase service account found. Using default credentials.');
                // Initialize with default credentials for emulator/testing
                admin.initializeApp({
                    projectId: process.env.FIREBASE_PROJECT_ID || 'demo-project'
                });
                db = admin.firestore();
                auth = admin.auth();
                return;
            }
        }

        admin.initializeApp({
            credential: admin.credential.cert(serviceAccount)
        });

        db = admin.firestore();
        auth = admin.auth();

        console.log('✅ Firebase Admin initialized successfully');
    } catch (error) {
        console.error('❌ Firebase initialization error:', error);
        throw error;
    }
};

export const getFirestore = () => {
    if (!db) {
        throw new Error('Firestore not initialized. Call initializeFirebase first.');
    }
    return db;
};

export const getAuth = () => {
    if (!auth) {
        throw new Error('Auth not initialized. Call initializeFirebase first.');
    }
    return auth;
};

export default admin;
