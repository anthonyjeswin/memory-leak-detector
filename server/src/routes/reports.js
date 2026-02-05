import express from 'express';
import { getFirestore } from '../config/firebase.js';
import { verifyToken } from '../middleware/auth.js';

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

        // Calculate time range
        const now = new Date();
        let startTime;
        switch (timeRange) {
            case '1h': startTime = new Date(now - 60 * 60 * 1000); break;
            case '6h': startTime = new Date(now - 6 * 60 * 60 * 1000); break;
            case '7d': startTime = new Date(now - 7 * 24 * 60 * 60 * 1000); break;
            default: startTime = new Date(now - 24 * 60 * 60 * 1000);
        }

        // Fetch metrics for the period
        const metricsSnapshot = await db.collection('metrics')
            .where('projectId', '==', projectId)
            .where('timestamp', '>=', startTime)
            .orderBy('timestamp', 'asc')
            .get();

        const metrics = metricsSnapshot.docs.map(doc => doc.data());

        // Calculate summary stats
        const summary = {
            avgMemory: metrics.length > 0 ? Math.round(metrics.reduce((sum, m) => sum + (m.heapUsed || 0), 0) / metrics.length / (1024 * 1024)) : 0,
            peakMemory: metrics.length > 0 ? Math.round(Math.max(...metrics.map(m => m.heapUsed || 0)) / (1024 * 1024)) : 0,
            avgDomNodes: metrics.length > 0 ? Math.round(metrics.reduce((sum, m) => sum + (m.domNodes || 0), 0) / metrics.length) : 0,
            totalAlerts: 0,
            memoryChange: 0
        };

        // Count alerts in period
        const alertsSnapshot = await db.collection('alerts')
            .where('projectId', '==', projectId)
            .where('createdAt', '>=', startTime)
            .get();
        summary.totalAlerts = alertsSnapshot.size;

        // Calculate memory trend
        if (metrics.length >= 10) {
            const firstHalf = metrics.slice(0, Math.floor(metrics.length / 2));
            const secondHalf = metrics.slice(Math.floor(metrics.length / 2));
            const firstAvg = firstHalf.reduce((sum, m) => sum + (m.heapUsed || 0), 0) / firstHalf.length;
            const secondAvg = secondHalf.reduce((sum, m) => sum + (m.heapUsed || 0), 0) / secondHalf.length;
            summary.memoryChange = firstAvg > 0 ? Math.round((secondAvg - firstAvg) / firstAvg * 100) : 0;
        }

        // Generate recommendations
        const recommendations = [];
        if (summary.memoryChange > 20) {
            recommendations.push('Memory usage is increasing significantly. Check for memory leaks in components.');
        }
        if (summary.avgDomNodes > 5000) {
            recommendations.push('High DOM node count detected. Consider virtualizing long lists.');
        }
        if (summary.totalAlerts > 5) {
            recommendations.push('Multiple alerts detected. Review your application\'s resource management.');
        }
        if (recommendations.length === 0) {
            recommendations.push('Your application appears to be running healthy. Keep monitoring!');
        }

        // Save report
        const reportData = {
            projectId,
            generatedAt: new Date(),
            timeRange,
            summary,
            recommendations,
            metricsCount: metrics.length
        };

        const docRef = await db.collection('reports').add(reportData);

        res.status(201).json({ id: docRef.id, ...reportData });
    } catch (error) {
        console.error('Generate report error:', error);
        res.status(500).json({ error: 'Failed to generate report' });
    }
});

export default router;
