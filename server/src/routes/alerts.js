import express from 'express';
import { getFirestore } from '../config/firebase.js';
import { verifyToken } from '../middleware/auth.js';

const router = express.Router();
router.use(verifyToken);

// GET /api/alerts/:projectId - Get alerts for a project
router.get('/:projectId', async (req, res) => {
    try {
        const { projectId } = req.params;
        const { acknowledged, limit: queryLimit = 50 } = req.query;
        const db = getFirestore();

        // Verify project ownership
        const projectDoc = await db.collection('projects').doc(projectId).get();
        if (!projectDoc.exists || projectDoc.data().userId !== req.user.uid) {
            return res.status(403).json({ error: 'Access denied' });
        }

        let query = db.collection('alerts')
            .where('projectId', '==', projectId)
            .orderBy('createdAt', 'desc')
            .limit(Number(queryLimit));

        if (acknowledged !== undefined) {
            query = query.where('acknowledged', '==', acknowledged === 'true');
        }

        const snapshot = await query.get();
        const alerts = snapshot.docs.map(doc => ({
            id: doc.id,
            ...doc.data(),
            createdAt: doc.data().createdAt?.toDate?.() || null
        }));

        res.json({ alerts });
    } catch (error) {
        console.error('Get alerts error:', error);
        res.status(500).json({ error: 'Failed to fetch alerts' });
    }
});

// POST /api/alerts - Create alert (usually done internally)
router.post('/', async (req, res) => {
    try {
        const { projectId, type, severity, message } = req.body;
        const db = getFirestore();

        // Verify project ownership
        const projectDoc = await db.collection('projects').doc(projectId).get();
        if (!projectDoc.exists || projectDoc.data().userId !== req.user.uid) {
            return res.status(403).json({ error: 'Access denied' });
        }

        const alertData = {
            projectId,
            userId: req.user.uid,
            type: type || 'manual',
            severity: severity || 'LOW',
            message: message || 'Manual alert created',
            acknowledged: false,
            createdAt: new Date()
        };

        const docRef = await db.collection('alerts').add(alertData);

        // Update project alert count
        await db.collection('projects').doc(projectId).update({
            alertCount: (projectDoc.data().alertCount || 0) + 1
        });

        res.status(201).json({ id: docRef.id, ...alertData });
    } catch (error) {
        console.error('Create alert error:', error);
        res.status(500).json({ error: 'Failed to create alert' });
    }
});

// PUT /api/alerts/:id/acknowledge - Acknowledge alert
router.put('/:id/acknowledge', async (req, res) => {
    try {
        const db = getFirestore();
        const alertDoc = await db.collection('alerts').doc(req.params.id).get();

        if (!alertDoc.exists) {
            return res.status(404).json({ error: 'Alert not found' });
        }
        if (alertDoc.data().userId !== req.user.uid) {
            return res.status(403).json({ error: 'Access denied' });
        }

        await db.collection('alerts').doc(req.params.id).update({
            acknowledged: true,
            acknowledgedAt: new Date()
        });

        // Decrease project alert count
        const projectId = alertDoc.data().projectId;
        const projectDoc = await db.collection('projects').doc(projectId).get();
        if (projectDoc.exists) {
            const currentCount = projectDoc.data().alertCount || 0;
            await db.collection('projects').doc(projectId).update({
                alertCount: Math.max(0, currentCount - 1)
            });
        }

        res.json({ success: true });
    } catch (error) {
        console.error('Acknowledge alert error:', error);
        res.status(500).json({ error: 'Failed to acknowledge alert' });
    }
});

// DELETE /api/alerts/:id - Delete alert
router.delete('/:id', async (req, res) => {
    try {
        const db = getFirestore();
        const alertDoc = await db.collection('alerts').doc(req.params.id).get();

        if (!alertDoc.exists) {
            return res.status(404).json({ error: 'Alert not found' });
        }
        if (alertDoc.data().userId !== req.user.uid) {
            return res.status(403).json({ error: 'Access denied' });
        }

        await db.collection('alerts').doc(req.params.id).delete();
        res.json({ success: true });
    } catch (error) {
        console.error('Delete alert error:', error);
        res.status(500).json({ error: 'Failed to delete alert' });
    }
});

export default router;
