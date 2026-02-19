import express from 'express';
import { getFirestore } from '../config/firebase.js';
import { verifyToken } from '../middleware/auth.js';
import { analyzeMetrics } from '../services/leakDetection.js';

const router = express.Router();
router.use(verifyToken);

// GET /api/analysis/:projectId - Get leak analysis for a project
router.get('/:projectId', async (req, res) => {
    try {
        const { projectId } = req.params;
        const db = getFirestore();

        // Verify ownership
        const projectDoc = await db.collection('projects').doc(projectId).get();
        if (!projectDoc.exists || projectDoc.data().userId !== req.user.uid) {
            return res.status(403).json({ error: 'Access denied' });
        }

        const analysis = await analyzeMetrics(projectId, req.user.uid);

        res.json(analysis);
    } catch (error) {
        console.error('Analysis error:', error);
        res.status(500).json({ error: 'Failed to perform analysis' });
    }
});

export default router;
