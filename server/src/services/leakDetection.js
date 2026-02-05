import { getFirestore } from '../config/firebase.js';

// Leak detection configuration
const LEAK_RULES = {
    memoryGrowth: {
        threshold: 50 * 1024 * 1024, // 50MB increase
        timeWindow: 60000, // 1 minute
        severity: 'HIGH'
    },
    rapidMemoryGrowth: {
        threshold: 20 * 1024 * 1024, // 20MB increase
        timeWindow: 30000, // 30 seconds
        severity: 'HIGH'
    },
    domGrowth: {
        threshold: 1000, // 1000 nodes increase
        timeWindow: 30000, // 30 seconds
        severity: 'MEDIUM'
    },
    highDomCount: {
        threshold: 10000, // 10000 total nodes
        severity: 'MEDIUM'
    },
    timerCount: {
        maxActive: 50, // simultaneous timers
        severity: 'LOW'
    },
    listenerCount: {
        maxActive: 200, // event listeners
        severity: 'LOW'
    }
};

/**
 * Analyze metrics for a project and detect potential memory leaks
 * @param {string} projectId - The project ID to analyze
 * @returns {Object} Analysis results with detected issues
 */
export const analyzeMetrics = async (projectId) => {
    const db = getFirestore();
    const issues = [];

    try {
        // Get recent metrics (last 5 minutes)
        const fiveMinutesAgo = new Date(Date.now() - 5 * 60 * 1000);
        const snapshot = await db.collection('metrics')
            .where('projectId', '==', projectId)
            .where('timestamp', '>=', fiveMinutesAgo)
            .orderBy('timestamp', 'asc')
            .get();

        if (snapshot.empty) {
            return { issues: [], status: 'no_data', message: 'No recent metrics available' };
        }

        const metrics = snapshot.docs.map(doc => ({
            ...doc.data(),
            timestamp: doc.data().timestamp?.toDate?.() || new Date()
        }));

        // Check for memory growth
        const memoryIssue = detectMemoryGrowth(metrics);
        if (memoryIssue) issues.push(memoryIssue);

        // Check for DOM growth
        const domIssue = detectDomGrowth(metrics);
        if (domIssue) issues.push(domIssue);

        // Check for high DOM count
        const highDomIssue = detectHighDomCount(metrics);
        if (highDomIssue) issues.push(highDomIssue);

        // Check for excessive timers
        const timerIssue = detectExcessiveTimers(metrics);
        if (timerIssue) issues.push(timerIssue);

        // Check for excessive event listeners
        const listenerIssue = detectExcessiveListeners(metrics);
        if (listenerIssue) issues.push(listenerIssue);

        // Calculate health score
        const healthScore = calculateHealthScore(issues);

        return {
            issues,
            status: issues.length === 0 ? 'healthy' : 'warning',
            healthScore,
            metricsAnalyzed: metrics.length,
            analyzedAt: new Date().toISOString()
        };
    } catch (error) {
        console.error('Leak detection error:', error);
        return { issues: [], status: 'error', message: error.message };
    }
};

/**
 * Detect continuous memory growth
 */
const detectMemoryGrowth = (metrics) => {
    if (metrics.length < 5) return null;

    const timeWindow = LEAK_RULES.memoryGrowth.timeWindow;
    const threshold = LEAK_RULES.memoryGrowth.threshold;

    // Get metrics within time window
    const now = new Date();
    const windowStart = new Date(now - timeWindow);
    const recentMetrics = metrics.filter(m => m.timestamp >= windowStart);

    if (recentMetrics.length < 2) return null;

    const firstMemory = recentMetrics[0].heapUsed || 0;
    const lastMemory = recentMetrics[recentMetrics.length - 1].heapUsed || 0;
    const growth = lastMemory - firstMemory;

    if (growth > threshold) {
        const growthMB = Math.round(growth / (1024 * 1024));
        return {
            type: 'memory',
            severity: LEAK_RULES.memoryGrowth.severity,
            message: `Memory increased by ${growthMB}MB in the last minute. Possible memory leak detected.`,
            details: {
                startMemory: Math.round(firstMemory / (1024 * 1024)),
                endMemory: Math.round(lastMemory / (1024 * 1024)),
                growth: growthMB
            }
        };
    }

    return null;
};

/**
 * Detect DOM node growth
 */
const detectDomGrowth = (metrics) => {
    if (metrics.length < 3) return null;

    const timeWindow = LEAK_RULES.domGrowth.timeWindow;
    const threshold = LEAK_RULES.domGrowth.threshold;

    const now = new Date();
    const windowStart = new Date(now - timeWindow);
    const recentMetrics = metrics.filter(m => m.timestamp >= windowStart);

    if (recentMetrics.length < 2) return null;

    const firstDom = recentMetrics[0].domNodes || 0;
    const lastDom = recentMetrics[recentMetrics.length - 1].domNodes || 0;
    const growth = lastDom - firstDom;

    if (growth > threshold) {
        return {
            type: 'dom',
            severity: LEAK_RULES.domGrowth.severity,
            message: `DOM nodes increased by ${growth} in 30 seconds. Check for unmounted component cleanup.`,
            details: {
                startNodes: firstDom,
                endNodes: lastDom,
                growth
            }
        };
    }

    return null;
};

/**
 * Detect constantly high DOM count
 */
const detectHighDomCount = (metrics) => {
    if (metrics.length === 0) return null;

    const latestDom = metrics[metrics.length - 1].domNodes || 0;

    if (latestDom > LEAK_RULES.highDomCount.threshold) {
        return {
            type: 'dom',
            severity: LEAK_RULES.highDomCount.severity,
            message: `High DOM node count: ${latestDom}. Consider virtualizing lists or lazy loading.`,
            details: { currentNodes: latestDom }
        };
    }

    return null;
};

/**
 * Detect excessive active timers
 */
const detectExcessiveTimers = (metrics) => {
    if (metrics.length === 0) return null;

    const latestTimers = metrics[metrics.length - 1].activeTimers || 0;

    if (latestTimers > LEAK_RULES.timerCount.maxActive) {
        return {
            type: 'timer',
            severity: LEAK_RULES.timerCount.severity,
            message: `${latestTimers} active timers detected. Ensure timers are cleared on cleanup.`,
            details: { activeTimers: latestTimers }
        };
    }

    return null;
};

/**
 * Detect excessive event listeners
 */
const detectExcessiveListeners = (metrics) => {
    if (metrics.length === 0) return null;

    const latestListeners = metrics[metrics.length - 1].eventListeners || 0;

    if (latestListeners > LEAK_RULES.listenerCount.maxActive) {
        return {
            type: 'listener',
            severity: LEAK_RULES.listenerCount.severity,
            message: `${latestListeners} event listeners detected. Remove listeners when components unmount.`,
            details: { eventListeners: latestListeners }
        };
    }

    return null;
};

/**
 * Calculate overall health score (0-100)
 */
const calculateHealthScore = (issues) => {
    if (issues.length === 0) return 100;

    let deduction = 0;
    issues.forEach(issue => {
        switch (issue.severity) {
            case 'HIGH': deduction += 30; break;
            case 'MEDIUM': deduction += 15; break;
            case 'LOW': deduction += 5; break;
        }
    });

    return Math.max(0, 100 - deduction);
};

export default { analyzeMetrics };
