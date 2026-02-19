import { getAuth } from '../config/firebase.js';

export const verifyToken = async (req, res, next) => {
    try {
        const authHeader = req.headers.authorization;

        if (!authHeader || !authHeader.startsWith('Bearer ')) {
            return res.status(401).json({ error: 'No token provided' });
        }

        const token = authHeader.split('Bearer ')[1];
        const auth = getAuth();

        const decodedToken = await auth.verifyIdToken(token);
        req.user = {
            uid: decodedToken.uid,
            email: decodedToken.email
        };

        next();
    } catch (error) {
        console.error('Token verification error:', error);
        res.status(401).json({ error: 'Invalid or expired token' });
    }
};

// API Key Cache: { apiKey: { project, expires } }
const apiKeyCache = new Map();
const CACHE_TTL = 60 * 60 * 1000; // 1 hour

// API Key verification for monitoring script
export const verifyApiKey = async (req, res, next) => {
    try {
        const apiKey = req.headers['x-api-key'] || req.body.apiKey;

        if (!apiKey) {
            return res.status(401).json({ error: 'API key required' });
        }

        // Check Cache
        const cached = apiKeyCache.get(apiKey);
        if (cached && cached.expires > Date.now()) {
            req.project = cached.project;
            return next();
        }

        // Verify API key exists in projects (Firestore Read)
        const { getFirestore } = await import('../config/firebase.js');
        const db = getFirestore();

        const projectsSnapshot = await db.collection('projects')
            .where('apiKey', '==', apiKey)
            .limit(1)
            .get();

        if (projectsSnapshot.empty) {
            return res.status(401).json({ error: 'Invalid API key' });
        }

        const projectDoc = projectsSnapshot.docs[0];
        const projectData = {
            id: projectDoc.id,
            ...projectDoc.data()
        };

        // Update Cache
        apiKeyCache.set(apiKey, {
            project: projectData,
            expires: Date.now() + CACHE_TTL
        });

        req.project = projectData;
        next();
    } catch (error) {
        console.error('API key verification error:', error);
        res.status(500).json({ error: 'Authentication failed' });
    }
};
