import { getFirestore } from '../config/firebase.js';
import { analyzeMetrics } from './leakDetection.js';

/**
 * Core service for generating AI-powered reports
 */
export const generateReport = async (projectId, userId, timeRange = '24h', isImmediate = false) => {
    const db = getFirestore();
    try {
        // 1. Calculate time range
        const now = new Date();
        let startTime;
        switch (timeRange) {
            case '1h': startTime = new Date(now - 60 * 60 * 1000); break;
            case '2h': startTime = new Date(now - 2 * 60 * 60 * 1000); break;
            case '6h': startTime = new Date(now - 6 * 60 * 60 * 1000); break;
            case '7d': startTime = new Date(now - 7 * 24 * 60 * 60 * 1000); break;
            default: startTime = new Date(now - 24 * 60 * 60 * 1000);
        }

        // 2. Fetch metrics
        let metricsSnapshot;
        try {
            metricsSnapshot = await db.collection('metrics')
                .where('projectId', '==', projectId)
                .where('timestamp', '>=', startTime)
                .orderBy('timestamp', 'asc')
                .get();
        } catch (dbError) {
            console.error('[PDF Service] Firestore query failed. Check your indexes:', dbError.message);
            throw new Error(`Database query failed: ${dbError.message}`);
        }

        const metrics = metricsSnapshot.docs.map(doc => doc.data());

        if (metrics.length === 0 && !isImmediate) {
            return null; // Don't generate empty scheduled reports
        }

        // 3a. Fetch Alerts for the period
        const alertsSnapshot = await db.collection('alerts')
            .where('projectId', '==', projectId)
            .where('createdAt', '>=', startTime)
            .get();

        const totalAlerts = alertsSnapshot.size;

        // 3b. Run AI Analysis
        const analysis = await analyzeMetrics(projectId, userId);

        // 4. Calculate Summary Stats
        let memoryChange = 0;
        if (metrics.length >= 2) {
            // Compare first 20% avg with last 20% avg to handle fluctuations
            const sampleSize = Math.max(1, Math.floor(metrics.length * 0.2));
            const startMetrics = metrics.slice(0, sampleSize);
            const endMetrics = metrics.slice(-sampleSize);

            const startAvg = startMetrics.reduce((sum, m) => sum + (m.heapUsed || 0), 0) / sampleSize;
            const endAvg = endMetrics.reduce((sum, m) => sum + (m.heapUsed || 0), 0) / sampleSize;

            if (startAvg > 0) {
                memoryChange = Math.round(((endAvg - startAvg) / startAvg) * 100);
            }
        }

        const summary = {
            avgMemory: metrics.length > 0
                ? Math.round(metrics.reduce((sum, m) => sum + (m.heapUsed || 0), 0) / metrics.length / (1024 * 1024))
                : 0,
            peakMemory: metrics.length > 0
                ? Math.round(Math.max(...metrics.map(m => m.heapUsed || 0)) / (1024 * 1024))
                : 0,
            avgDomNodes: metrics.length > 0
                ? Math.round(metrics.reduce((sum, m) => sum + (m.domNodes || 0), 0) / metrics.length)
                : 0,
            totalAlerts,
            memoryChange,
            healthScore: analysis.healthScore || 100
        };

        // 5. Aggregate Findings (Cause & Solutions)
        const findings = analysis.issues.map(issue => ({
            type: issue.type,
            severity: issue.severity,
            message: issue.message,
            cause: issue.cause,
            solution: issue.solution
        }));

        const predictiveInsights = [];
        if (analysis.riskScore > 40) {
            const growthPercent = Math.round(analysis.trends.memoryGrowthRate * 100);
            if (growthPercent > 0) {
                const minsToCritical = Math.round(5 / (analysis.trends.memoryGrowthRate || 0.01));
                predictiveInsights.push({
                    prediction: `Application memory is growing at ${growthPercent}% per window.`,
                    timeToCritical: minsToCritical > 0 && minsToCritical < 1000 ? `${minsToCritical} minutes` : 'Indeterminate',
                    riskLevel: analysis.riskLevel
                });
            }
        }

        // 7. Production Grade Analysis (Regressions & Responsiveness)
        const productionInsights = [];
        if (analysis.performanceRegression) {
            productionInsights.push({
                type: 'REGRESSION',
                message: 'Performance Regression Detected: Resource growth is significantly higher than your 7-day baseline.',
                severity: 'HIGH'
            });
        }

        if (analysis.trends.avgLongTask > 50) {
            productionInsights.push({
                type: 'RESPONSIVENESS',
                message: `UI Responsiveness Warning: Average Main Thread block time is ${Math.round(analysis.trends.avgLongTask)}ms. Users may experience lag.`,
                severity: analysis.trends.avgLongTask > 200 ? 'HIGH' : 'MEDIUM'
            });
        }

        const riskyRoutes = analysis.trends.riskyRoutes || [];

        // 7. Generate Recommendations
        const recommendations = findings.map(f => f.solution);
        if (riskyRoutes.length > 0) {
            recommendations.push(`Optimize resource management on the following high-growth routes: ${riskyRoutes.map(r => r.route).join(', ')}`);
        }
        if (recommendations.length === 0) {
            recommendations.push('Application is healthy. No immediate actions required.');
        }

        // 8. Store Report
        const reportData = {
            projectId,
            userId,
            generatedAt: new Date(),
            type: isImmediate ? 'IMMEDIATE_CRASH' : 'PERIODIC_AI',
            timeRange,
            summary,
            findings,
            predictiveInsights: predictiveInsights.map(pi => ({
                ...pi,
                prediction: pi.prediction || 'Unknown insight',
                timeToCritical: pi.timeToCritical || 'Indeterminate'
            })),
            productionInsights,
            riskyRoutes,
            riskScore: Number.isFinite(analysis.riskScore) ? analysis.riskScore : 0,
            riskLevel: analysis.riskLevel || 'LOW',
            performanceRegression: !!analysis.performanceRegression,
            recommendations: [...new Set(recommendations)],
            metricsCount: metrics.length,
            status: isImmediate ? 'CRITICAL' : (analysis.riskLevel === 'MEDIUM' ? 'WARNING' : 'ROUTINE')
        };

        // Safety check: Remove any NaN or Infinity values before saving to Firestore
        Object.keys(reportData.summary).forEach(key => {
            if (!Number.isFinite(reportData.summary[key])) {
                reportData.summary[key] = 0;
            }
        });

        const docRef = await db.collection('reports').add(reportData);

        return { id: docRef.id, ...reportData };
    } catch (error) {
        console.error(`[PDF Service] Error generating report for project ${projectId}:`, error);
        throw error;
    }
};

export default { generateReport };
