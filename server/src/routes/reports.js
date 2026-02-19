import express from 'express';
import { getFirestore } from '../config/firebase.js';
import { verifyToken } from '../middleware/auth.js';
import { generateReport } from '../services/reportService.js';

const router = express.Router();
router.use(verifyToken);

// GET /api/reports/:projectId - Get reports for a project
router.get('/:projectId', async (req, res) => {
    try {
        const { projectId } = req.params;
        const db = getFirestore();

        // Verify ownership
        const projectDoc = await db.collection('projects').doc(projectId).get();
        if (!projectDoc.exists || projectDoc.data().userId !== req.user.uid) {
            return res.status(403).json({ error: 'Access denied' });
        }

        const snapshot = await db.collection('reports')
            .where('projectId', '==', projectId)
            .orderBy('generatedAt', 'desc')
            .limit(20)
            .get();

        const reports = snapshot.docs.map(doc => ({
            id: doc.id,
            ...doc.data(),
            generatedAt: doc.data().generatedAt?.toDate?.() || null
        }));

        res.json({ reports });
    } catch (error) {
        console.error('Get reports error:', error);
        res.status(500).json({ error: 'Failed to fetch reports' });
    }
});

// POST /api/reports/:projectId/generate - Generate new report
router.post('/:projectId/generate', async (req, res) => {
    try {
        const { projectId } = req.params;
        const { timeRange = '24h' } = req.body;
        const db = getFirestore();

        // Verify ownership
        const projectDoc = await db.collection('projects').doc(projectId).get();
        if (!projectDoc.exists || projectDoc.data().userId !== req.user.uid) {
            return res.status(403).json({ error: 'Access denied' });
        }

        const report = await generateReport(projectId, req.user.uid, timeRange, false);

        if (!report) {
            return res.status(404).json({ error: 'No data available to generate report' });
        }

        res.status(201).json(report);
    } catch (error) {
        console.error('Generate report error:', error);
        res.status(500).json({ error: 'Failed to generate report' });
    }
});

export default router;
