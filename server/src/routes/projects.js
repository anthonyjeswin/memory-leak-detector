import express from 'express';
import { getFirestore } from '../config/firebase.js';
import { verifyToken } from '../middleware/auth.js';
import { v4 as uuidv4 } from 'uuid';

const router = express.Router();

// All routes require authentication
router.use(verifyToken);

// GET /api/projects - List user's projects
router.get('/', async (req, res) => {
    try {
        const db = getFirestore();
        const snapshot = await db.collection('projects')
            .where('userId', '==', req.user.uid)
            .orderBy('createdAt', 'desc')
            .get();

        const projects = snapshot.docs.map(doc => ({
            id: doc.id,
            ...doc.data(),
            createdAt: doc.data().createdAt?.toDate?.() || null
        }));

        res.json({ projects });
    } catch (error) {
        console.error('Get projects error:', error);
        res.status(500).json({ error: 'Failed to fetch projects' });
    }
});

// GET /api/projects/:id - Get single project
router.get('/:id', async (req, res) => {
    try {
        const db = getFirestore();
        const doc = await db.collection('projects').doc(req.params.id).get();

        if (!doc.exists) {
            return res.status(404).json({ error: 'Project not found' });
        }

        const project = doc.data();
        if (project.userId !== req.user.uid) {
            return res.status(403).json({ error: 'Access denied' });
        }

        res.json({
            id: doc.id,
            ...project,
            createdAt: project.createdAt?.toDate?.() || null
        });
    } catch (error) {
        console.error('Get project error:', error);
        res.status(500).json({ error: 'Failed to fetch project' });
    }
});

// POST /api/projects - Create new project
router.post('/', async (req, res) => {
    try {
        const { name, url } = req.body;

        if (!name || !url) {
            return res.status(400).json({ error: 'Name and URL are required' });
        }

        const db = getFirestore();
        const projectData = {
            name,
            url,
            userId: req.user.uid,
            apiKey: uuidv4(),
            status: 'active',
            createdAt: new Date(),
            lastMemory: 0,
            lastDomNodes: 0,
            alertCount: 0
        };

        const docRef = await db.collection('projects').add(projectData);

        res.status(201).json({
            id: docRef.id,
            ...projectData
        });
    } catch (error) {
        console.error('Create project error:', error);
        res.status(500).json({ error: 'Failed to create project' });
    }
});

// PUT /api/projects/:id - Update project
router.put('/:id', async (req, res) => {
    try {
        const { name, url, status } = req.body;
        const db = getFirestore();

        const doc = await db.collection('projects').doc(req.params.id).get();
        if (!doc.exists) {
            return res.status(404).json({ error: 'Project not found' });
        }
        if (doc.data().userId !== req.user.uid) {
            return res.status(403).json({ error: 'Access denied' });
        }

        const updates = {};
        if (name) updates.name = name;
        if (url) updates.url = url;
        if (status) updates.status = status;
        updates.updatedAt = new Date();

        await db.collection('projects').doc(req.params.id).update(updates);

        res.json({ success: true, ...updates });
    } catch (error) {
        console.error('Update project error:', error);
        res.status(500).json({ error: 'Failed to update project' });
    }
});

// DELETE /api/projects/:id - Delete project
router.delete('/:id', async (req, res) => {
    try {
        const db = getFirestore();

        const doc = await db.collection('projects').doc(req.params.id).get();
        if (!doc.exists) {
            return res.status(404).json({ error: 'Project not found' });
        }
        if (doc.data().userId !== req.user.uid) {
            return res.status(403).json({ error: 'Access denied' });
        }

        // Delete associated data
        const batch = db.batch();

        // Delete metrics
        const metricsSnapshot = await db.collection('metrics').where('projectId', '==', req.params.id).get();
        metricsSnapshot.docs.forEach(doc => batch.delete(doc.ref));

        // Delete alerts
        const alertsSnapshot = await db.collection('alerts').where('projectId', '==', req.params.id).get();
        alertsSnapshot.docs.forEach(doc => batch.delete(doc.ref));

        // Delete project
        batch.delete(db.collection('projects').doc(req.params.id));

        await batch.commit();

        res.json({ success: true });
    } catch (error) {
        console.error('Delete project error:', error);
        res.status(500).json({ error: 'Failed to delete project' });
    }
});

// POST /api/projects/:id/regenerate-key - Regenerate API key
router.post('/:id/regenerate-key', async (req, res) => {
    try {
        const db = getFirestore();

        const doc = await db.collection('projects').doc(req.params.id).get();
        if (!doc.exists) {
            return res.status(404).json({ error: 'Project not found' });
        }
        if (doc.data().userId !== req.user.uid) {
            return res.status(403).json({ error: 'Access denied' });
        }

        const newApiKey = uuidv4();
        await db.collection('projects').doc(req.params.id).update({ apiKey: newApiKey });

        res.json({ apiKey: newApiKey });
    } catch (error) {
        console.error('Regenerate key error:', error);
        res.status(500).json({ error: 'Failed to regenerate API key' });
    }
});

export default router;
