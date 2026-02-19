import express from 'express';
import { getFirestore } from '../config/firebase.js';
import { verifyApiKey } from '../middleware/auth.js';
import { analyzeMetrics } from '../services/leakDetection.js';
import { createAlert } from '../services/alertService.js';
import { generateReport } from '../services/reportService.js';

const router = express.Router();

// POST /api/metrics - Receive metrics from monitoring script
router.post('/', verifyApiKey, async (req, res) => {
    try {
        const { heapUsed, heapTotal, domNodes, activeTimers, eventListeners } = req.body;
        const db = getFirestore();

        // Validate required fields
        if (heapUsed === undefined || domNodes === undefined) {
            return res.status(400).json({ error: 'Missing required fields: heapUsed, domNodes' });
        }

        // Store metric
        const metricRef = await db.collection('metrics').add({
            projectId: req.project.id,
            userId: req.project.userId,
            heapUsed: Number(heapUsed),
            heapTotal: Number(heapTotal) || 0,
            domNodes: Number(domNodes),
            activeTimers: Number(activeTimers) || 0,
            eventListeners: Number(eventListeners) || 0,
            route: req.body.route || '/',
            longTasks: Number(req.body.performance?.longTasks) || 0,
            maxLongTask: Number(req.body.performance?.maxLongTask) || 0,
            totalLongTaskTime: Number(req.body.performance?.totalLongTaskTime) || 0,
            timestamp: new Date()
        });

        // Update project's last known values
        await db.collection('projects').doc(req.project.id).update({
            lastMemory: Math.round(Number(heapUsed) / (1024 * 1024)),
            lastDomNodes: Number(domNodes),
            lastUpdated: new Date()
        });

        // Run leak detection analysis
        const analysis = await analyzeMetrics(req.project.id, req.project.userId);

        // Create alerts if issues detected
        if (analysis.issues.length > 0) {
            let hasCriticalIssue = false;
            for (const issue of analysis.issues) {
                if (issue.severity === 'HIGH') hasCriticalIssue = true;
                await createAlert({
                    projectId: req.project.id,
                    userId: req.project.userId,
                    type: issue.type,
                    severity: issue.severity,
                    message: issue.message
                });
            }

            // Immediately generate a detailed report for critical issues
            if (hasCriticalIssue) {
                // Check if we already generated a critical report recently to avoid spam (e.g., last 15 mins)
                const recentReport = await db.collection('reports')
                    .where('projectId', '==', req.project.id)
                    .where('type', '==', 'IMMEDIATE_CRASH')
                    .where('generatedAt', '>=', new Date(Date.now() - 15 * 60 * 1000))
                    .get();

                if (recentReport.empty) {
                    await generateReport(req.project.id, req.project.userId, '1h', true);
                    console.log(`🚀 Immediate critical report generated for ${req.project.id}`);
                }
            }
        }

        res.status(201).json({
            success: true,
            metricId: metricRef.id,
            analysis: {
                hasIssues: analysis.issues.length > 0,
                issueCount: analysis.issues.length
            }
        });
    } catch (error) {
        console.error('Metrics error:', error);
        res.status(500).json({ error: 'Failed to store metrics' });
    }
});

// GET /api/metrics/:projectId - Get metrics for a project
router.get('/:projectId', async (req, res) => {
    try {
        const { projectId } = req.params;
        const { limit: queryLimit = 100, startTime, endTime } = req.query;
        const db = getFirestore();

        let query = db.collection('metrics')
            .where('projectId', '==', projectId)
            .orderBy('timestamp', 'desc')
            .limit(Number(queryLimit));

        if (startTime) {
            query = query.where('timestamp', '>=', new Date(startTime));
        }
        if (endTime) {
            query = query.where('timestamp', '<=', new Date(endTime));
        }

        const snapshot = await query.get();
        const metrics = snapshot.docs.map(doc => ({
            id: doc.id,
            ...doc.data(),
            timestamp: doc.data().timestamp?.toDate?.() || null
        }));

        res.json({ metrics });
    } catch (error) {
        console.error('Get metrics error:', error);
        res.status(500).json({ error: 'Failed to fetch metrics' });
    }
});

export default router;
