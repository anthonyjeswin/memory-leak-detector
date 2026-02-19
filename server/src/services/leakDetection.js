import { getFirestore } from '../config/firebase.js';

// Enhanced leak detection configuration with early warning thresholds
const LEAK_RULES = {
    memoryGrowth: {
        warningThreshold: 10 * 1024 * 1024,    // Early warning: 10MB increase
        criticalThreshold: 50 * 1024 * 1024,   // Critical: 50MB increase
        timeWindow: 60000,                     // 1 minute
        rapidTimeWindow: 15000,                // 15 seconds for rapid detection
        severity: 'HIGH',
        cause: 'Continuous allocation without proper garbage collection.',
        solution: 'Review component lifecycles, check for unsubscribed observers, and inspect large data structures.'
    },
    memoryUtilization: {
        warningThreshold: 0.8,                 // 80% of max heap
        criticalThreshold: 0.9,                // 90% of max heap
        severity: 'HIGH',
        cause: 'Memory consumption approaching browser limits.',
        solution: 'Implement memory optimizations and consider pagination/infinite scroll for large datasets.'
    },
    domGrowth: {
        warningThreshold: 300,                 // 300 nodes increase
        criticalThreshold: 800,                // 800 nodes increase
        timeWindow: 30000,                     // 30 seconds
        severity: 'MEDIUM',
        cause: 'DOM elements accumulating without cleanup.',
        solution: 'Ensure proper unmounting and use React DevTools to check for detached DOM trees.'
    },
    highDomCount: {
        warningThreshold: 3000,                // Early warning
        criticalThreshold: 5000,               // Critical
        severity: 'MEDIUM',
        cause: 'Excessive DOM nodes impacting performance.',
        solution: 'Implement virtualization, code splitting, and lazy loading.'
    },
    rapidMemoryGrowth: {
        threshold: 15 * 1024 * 1024,          // 15MB in 15 seconds
        timeWindow: 15000,
        severity: 'CRITICAL',
        cause: 'Potential infinite loop or massive data fetching.',
        solution: 'Immediate investigation required. Check recursive functions and API response sizes.'
    },
    timerAccumulation: {
        warningThreshold: 20,                 // 20+ active timers
        criticalThreshold: 50,                // 50+ active timers
        severity: 'MEDIUM',
        cause: 'Timers accumulating without cleanup.',
        solution: 'Use useRef for timer IDs and clear in useEffect cleanup.'
    },
    listenerAccumulation: {
        warningThreshold: 100,                // 100+ listeners
        criticalThreshold: 200,               // 200+ listeners
        severity: 'MEDIUM',
        cause: 'Event listeners not being removed.',
        solution: 'Use event delegation or ensure removeEventListener in cleanup.'
    },
    longTaskPerformance: {
        warningThreshold: 50,                 // 50ms average
        criticalThreshold: 100,               // 100ms average
        severity: 'MEDIUM',
        cause: 'Main thread blocked by long-running tasks.',
        solution: 'Optimize expensive calculations, use Web Workers, or implement chunking.'
    }
};

/**
 * Analyze metrics with enhanced early warning detection
 * @param {string} projectId - The project ID to analyze
 * @param {string} userId - The user ID who owns the project
 * @returns {Object} Comprehensive analysis with early warnings
 */
export const analyzeMetrics = async (projectId, userId) => {
    const db = getFirestore();
    const issues = [];
    const warnings = [];

    try {
        // Get comprehensive metrics (last 10 minutes for better trend analysis)
        const tenMinutesAgo = new Date(Date.now() - 10 * 60 * 1000);
        const snapshot = await db.collection('metrics')
            .where('projectId', '==', projectId)
            .where('userId', '==', userId)
            .where('timestamp', '>=', tenMinutesAgo)
            .orderBy('timestamp', 'asc')
            .get();

        if (snapshot.empty) {
            return {
                issues: [],
                warnings: [],
                status: 'no_data',
                message: 'No recent metrics available for analysis'
            };
        }

        const metrics = snapshot.docs.map(doc => ({
            id: doc.id,
            ...doc.data(),
            timestamp: doc.data().timestamp?.toDate?.() || new Date()
        }));

        // Enhanced detection with early warnings
        detectMemoryIssues(metrics, issues, warnings);
        detectDomIssues(metrics, issues, warnings);
        detectPerformanceIssues(metrics, issues, warnings);
        detectResourceIssues(metrics, issues, warnings);

        // Trend analysis with pattern recognition
        const trends = analyzeTrendsWithPatterns(metrics);
        
        // Smart baseline with adaptive learning
        const baseline = await getAdaptiveBaseline(projectId, userId, trends);
        
        // Risk assessment with predictive scoring
        const riskAssessment = calculateAdvancedRisk(issues, warnings, trends, baseline);
        
        // Pattern recognition for recurring issues
        const patterns = detectPatterns(metrics, issues);
        
        // Generate actionable insights
        const insights = generateInsights(issues, warnings, trends, baseline);

        return {
            issues,
            warnings,
            trends,
            baseline,
            patterns,
            insights,
            status: getOverallStatus(issues, warnings, riskAssessment),
            healthScore: calculateHealthScore(issues, warnings),
            riskScore: riskAssessment.score,
            riskLevel: riskAssessment.level,
            earlyWarningCount: warnings.length,
            criticalIssueCount: issues.filter(i => i.severity === 'CRITICAL' || i.severity === 'HIGH').length,
            performanceRegression: riskAssessment.regression,
            metricsAnalyzed: metrics.length,
            analyzedAt: new Date().toISOString(),
            nextCheckRecommendation: getNextCheckTime(riskAssessment.level)
        };
    } catch (error) {
        console.error('Leak detection error:', error);
        return {
            issues: [],
            warnings: [],
            trends: { 
                memoryGrowthRate: 0, 
                domGrowthRate: 0, 
                avgLongTask: 0, 
                riskyRoutes: [],
                patterns: [],
                latestMemoryMB: 0,
                latestDomNodes: 0
            },
            baseline: { 
                avgMemoryGrowth: 0, 
                avgDomGrowth: 0, 
                avgLongTask: 0,
                adaptiveThresholds: {}
            },
            patterns: [],
            insights: [],
            status: 'error',
            message: error.message || 'An error occurred during analysis',
            healthScore: 100,
            riskScore: 0,
            riskLevel: 'LOW',
            earlyWarningCount: 0,
            criticalIssueCount: 0,
            performanceRegression: false,
            metricsAnalyzed: 0,
            analyzedAt: new Date().toISOString()
        };
    }
};

/**
 * Enhanced memory issue detection with multiple warning levels
 */
const detectMemoryIssues = (metrics, issues, warnings) => {
    if (metrics.length < 3) return;

    const latestMetric = metrics[metrics.length - 1];
    const heapUsed = latestMetric.heapUsed || 0;
    const heapTotal = latestMetric.heapTotal || heapUsed * 1.5;
    
    // Check memory utilization percentage
    if (heapTotal > 0) {
        const utilization = heapUsed / heapTotal;
        
        if (utilization > LEAK_RULES.memoryUtilization.criticalThreshold) {
            issues.push({
                type: 'memory_utilization',
                severity: 'CRITICAL',
                message: `Memory utilization at ${(utilization * 100).toFixed(1)}% of available heap`,
                cause: LEAK_RULES.memoryUtilization.cause,
                solution: LEAK_RULES.memoryUtilization.solution,
                details: {
                    heapUsedMB: Math.round(heapUsed / (1024 * 1024)),
                    heapTotalMB: Math.round(heapTotal / (1024 * 1024)),
                    utilizationPercentage: Math.round(utilization * 100)
                }
            });
        } else if (utilization > LEAK_RULES.memoryUtilization.warningThreshold) {
            warnings.push({
                type: 'memory_utilization',
                severity: 'MEDIUM',
                message: `Memory utilization high: ${(utilization * 100).toFixed(1)}%`,
                cause: LEAK_RULES.memoryUtilization.cause,
                solution: LEAK_RULES.memoryUtilization.solution,
                details: { utilizationPercentage: Math.round(utilization * 100) }
            });
        }
    }

    // Check rapid memory growth (15 seconds)
    const rapidTimeWindow = LEAK_RULES.rapidMemoryGrowth.timeWindow;
    const recentMetrics = metrics.filter(m => 
        new Date() - m.timestamp <= rapidTimeWindow
    );
    
    if (recentMetrics.length >= 2) {
        const rapidGrowth = (recentMetrics[recentMetrics.length - 1].heapUsed || 0) - 
                           (recentMetrics[0].heapUsed || 0);
        
        if (rapidGrowth > LEAK_RULES.rapidMemoryGrowth.threshold) {
            issues.push({
                type: 'rapid_memory_growth',
                severity: 'CRITICAL',
                message: `Memory grew ${Math.round(rapidGrowth / (1024 * 1024))}MB in 15 seconds`,
                cause: LEAK_RULES.rapidMemoryGrowth.cause,
                solution: LEAK_RULES.rapidMemoryGrowth.solution,
                details: {
                    growthMB: Math.round(rapidGrowth / (1024 * 1024)),
                    timeWindow: '15 seconds'
                }
            });
        }
    }

    // Check sustained memory growth (1 minute)
    const timeWindow = LEAK_RULES.memoryGrowth.timeWindow;
    const windowMetrics = metrics.filter(m => 
        new Date() - m.timestamp <= timeWindow
    );
    
    if (windowMetrics.length >= 2) {
        const growth = (windowMetrics[windowMetrics.length - 1].heapUsed || 0) - 
                      (windowMetrics[0].heapUsed || 0);
        
        if (growth > LEAK_RULES.memoryGrowth.criticalThreshold) {
            issues.push({
                type: 'memory_growth',
                severity: 'HIGH',
                message: `Memory increased ${Math.round(growth / (1024 * 1024))}MB in 1 minute`,
                cause: LEAK_RULES.memoryGrowth.cause,
                solution: LEAK_RULES.memoryGrowth.solution,
                details: {
                    growthMB: Math.round(growth / (1024 * 1024)),
                    timeWindow: '1 minute'
                }
            });
        } else if (growth > LEAK_RULES.memoryGrowth.warningThreshold) {
            warnings.push({
                type: 'memory_growth',
                severity: 'MEDIUM',
                message: `Memory growing: ${Math.round(growth / (1024 * 1024))}MB in 1 minute`,
                cause: LEAK_RULES.memoryGrowth.cause,
                solution: LEAK_RULES.memoryGrowth.solution,
                details: { growthMB: Math.round(growth / (1024 * 1024)) }
            });
        }
    }

    // Check for memory spikes
    const spikeDetection = detectMemorySpikes(metrics);
    if (spikeDetection) {
        warnings.push(spikeDetection);
    }
};

/**
 * Enhanced DOM issue detection
 */
const detectDomIssues = (metrics, issues, warnings) => {
    if (metrics.length < 2) return;

    const latestMetric = metrics[metrics.length - 1];
    const currentDom = latestMetric.domNodes || 0;
    
    // Check high DOM count
    if (currentDom > LEAK_RULES.highDomCount.criticalThreshold) {
        issues.push({
            type: 'high_dom_count',
            severity: 'HIGH',
            message: `Excessive DOM nodes: ${currentDom}`,
            cause: LEAK_RULES.highDomCount.cause,
            solution: LEAK_RULES.highDomCount.solution,
            details: { domNodes: currentDom }
        });
    } else if (currentDom > LEAK_RULES.highDomCount.warningThreshold) {
        warnings.push({
            type: 'high_dom_count',
            severity: 'MEDIUM',
            message: `High DOM node count: ${currentDom}`,
            cause: LEAK_RULES.highDomCount.cause,
            solution: LEAK_RULES.highDomCount.solution,
            details: { domNodes: currentDom }
        });
    }

    // Check DOM growth rate
    const timeWindow = LEAK_RULES.domGrowth.timeWindow;
    const recentMetrics = metrics.filter(m => 
        new Date() - m.timestamp <= timeWindow
    );
    
    if (recentMetrics.length >= 2) {
        const domGrowth = (recentMetrics[recentMetrics.length - 1].domNodes || 0) - 
                         (recentMetrics[0].domNodes || 0);
        
        if (domGrowth > LEAK_RULES.domGrowth.criticalThreshold) {
            issues.push({
                type: 'dom_growth',
                severity: 'MEDIUM',
                message: `DOM nodes increased by ${domGrowth} in 30 seconds`,
                cause: LEAK_RULES.domGrowth.cause,
                solution: LEAK_RULES.domGrowth.solution,
                details: {
                    growth: domGrowth,
                    startNodes: recentMetrics[0].domNodes || 0,
                    endNodes: recentMetrics[recentMetrics.length - 1].domNodes || 0
                }
            });
        } else if (domGrowth > LEAK_RULES.domGrowth.warningThreshold) {
            warnings.push({
                type: 'dom_growth',
                severity: 'LOW',
                message: `DOM nodes growing: +${domGrowth} in 30 seconds`,
                cause: LEAK_RULES.domGrowth.cause,
                solution: LEAK_RULES.domGrowth.solution,
                details: { growth: domGrowth }
            });
        }
    }
};

/**
 * Performance issue detection
 */
const detectPerformanceIssues = (metrics, issues, warnings) => {
    if (metrics.length === 0) return;

    // Calculate average long task duration
    const avgLongTask = metrics.reduce((sum, m) => 
        sum + (m.totalLongTaskTime || 0), 0) / metrics.length;
    
    if (avgLongTask > LEAK_RULES.longTaskPerformance.criticalThreshold) {
        issues.push({
            type: 'long_task_performance',
            severity: 'HIGH',
            message: `Average long task duration: ${avgLongTask.toFixed(1)}ms`,
            cause: LEAK_RULES.longTaskPerformance.cause,
            solution: LEAK_RULES.longTaskPerformance.solution,
            details: { avgLongTaskMs: avgLongTask.toFixed(1) }
        });
    } else if (avgLongTask > LEAK_RULES.longTaskPerformance.warningThreshold) {
        warnings.push({
            type: 'long_task_performance',
            severity: 'MEDIUM',
            message: `Long tasks affecting performance: ${avgLongTask.toFixed(1)}ms average`,
            cause: LEAK_RULES.longTaskPerformance.cause,
            solution: LEAK_RULES.longTaskPerformance.solution,
            details: { avgLongTaskMs: avgLongTask.toFixed(1) }
        });
    }

    // Check FPS drops
    const lowFpsMetrics = metrics.filter(m => m.fps && m.fps < 30);
    if (lowFpsMetrics.length > metrics.length * 0.3) { // 30% of metrics have low FPS
        warnings.push({
            type: 'low_fps',
            severity: 'MEDIUM',
            message: 'Frequently low FPS detected',
            cause: 'Heavy rendering or JavaScript execution blocking the main thread',
            solution: 'Optimize rendering, use requestAnimationFrame, reduce paint complexity'
        });
    }
};

/**
 * Resource accumulation detection
 */
const detectResourceIssues = (metrics, issues, warnings) => {
    if (metrics.length === 0) return;

    const latest = metrics[metrics.length - 1];
    
    // Check timers
    const activeTimers = latest.activeTimers || 0;
    if (activeTimers > LEAK_RULES.timerAccumulation.criticalThreshold) {
        issues.push({
            type: 'timer_accumulation',
            severity: 'MEDIUM',
            message: `${activeTimers} active timers detected`,
            cause: LEAK_RULES.timerAccumulation.cause,
            solution: LEAK_RULES.timerAccumulation.solution,
            details: { activeTimers }
        });
    } else if (activeTimers > LEAK_RULES.timerAccumulation.warningThreshold) {
        warnings.push({
            type: 'timer_accumulation',
            severity: 'LOW',
            message: `Multiple active timers: ${activeTimers}`,
            cause: LEAK_RULES.timerAccumulation.cause,
            solution: LEAK_RULES.timerAccumulation.solution,
            details: { activeTimers }
        });
    }
    
    // Check event listeners
    const eventListeners = latest.eventListeners || 0;
    if (eventListeners > LEAK_RULES.listenerAccumulation.criticalThreshold) {
        issues.push({
            type: 'listener_accumulation',
            severity: 'MEDIUM',
            message: `${eventListeners} event listeners detected`,
            cause: LEAK_RULES.listenerAccumulation.cause,
            solution: LEAK_RULES.listenerAccumulation.solution,
            details: { eventListeners }
        });
    } else if (eventListeners > LEAK_RULES.listenerAccumulation.warningThreshold) {
        warnings.push({
            type: 'listener_accumulation',
            severity: 'LOW',
            message: `High event listener count: ${eventListeners}`,
            cause: LEAK_RULES.listenerAccumulation.cause,
            solution: LEAK_RULES.listenerAccumulation.solution,
            details: { eventListeners }
        });
    }
    
    // Check for Observers and other resources
    if (latest.mutationObservers && latest.mutationObservers > 10) {
        warnings.push({
            type: 'observer_accumulation',
            severity: 'LOW',
            message: `Multiple mutation observers active: ${latest.mutationObservers}`,
            cause: 'Mutation observers not being disconnected',
            solution: 'Always disconnect observers in cleanup functions'
        });
    }
};

/**
 * Detect memory spikes (sudden increases followed by decreases)
 */
const detectMemorySpikes = (metrics) => {
    if (metrics.length < 5) return null;
    
    const windowSize = 3;
    let spikeCount = 0;
    
    for (let i = windowSize; i < metrics.length; i++) {
        const prevAvg = (metrics[i-3].heapUsed + metrics[i-2].heapUsed + metrics[i-1].heapUsed) / 3;
        const current = metrics[i].heapUsed;
        
        // Spike: 30% increase followed by decrease
        if (current > prevAvg * 1.3) {
            spikeCount++;
        }
    }
    
    if (spikeCount > 2) {
        return {
            type: 'memory_spikes',
            severity: 'MEDIUM',
            message: `Multiple memory spikes detected (${spikeCount} occurrences)`,
            cause: 'Intermittent memory allocation patterns',
            solution: 'Investigate periodic operations or animations that create objects'
        };
    }
    
    return null;
};

/**
 * Advanced trend analysis with pattern recognition
 */
const analyzeTrendsWithPatterns = (metrics) => {
    if (metrics.length < 5) {
        const lastMetric = metrics.length > 0 ? metrics[metrics.length - 1] : {};
        return {
            memoryGrowthRate: 0,
            domGrowthRate: 0,
            avgLongTask: 0,
            riskyRoutes: [],
            patterns: [],
            stabilityScore: 100,
            latestMemoryMB: Math.round((lastMetric.heapUsed || 0) / (1024 * 1024)),
            latestDomNodes: lastMetric.domNodes || 0,
            latestActiveTimers: lastMetric.activeTimers || 0,
            latestEventListeners: lastMetric.eventListeners || 0
        };
    }

    // Calculate growth rates using linear regression
    const memoryGrowth = calculateLinearRegression(
        metrics.map((m, i) => ({ x: i, y: m.heapUsed || 0 }))
    );
    
    const domGrowth = calculateLinearRegression(
        metrics.map((m, i) => ({ x: i, y: m.domNodes || 0 }))
    );

    // Route-based analysis
    const routeMetrics = {};
    metrics.forEach(m => {
        if (!m.route) return;
        if (!routeMetrics[m.route]) {
            routeMetrics[m.route] = [];
        }
        routeMetrics[m.route].push(m);
    });

    const riskyRoutes = Object.entries(routeMetrics)
        .filter(([_, routeMets]) => routeMets.length >= 3)
        .map(([route, routeMets]) => {
            const growth = calculateLinearRegression(
                routeMets.map((m, i) => ({ x: i, y: m.heapUsed || 0 }))
            );
            return {
                route,
                memoryGrowthRate: growth.slope,
                avgMemoryMB: Math.round(routeMets.reduce((s, m) => s + (m.heapUsed || 0), 0) / routeMets.length / (1024 * 1024)),
                samples: routeMets.length
            };
        })
        .filter(r => r.memoryGrowthRate > 0.1)
        .sort((a, b) => b.memoryGrowthRate - a.memoryGrowthRate)
        .slice(0, 5);

    // Detect patterns
    const patterns = detectMetricPatterns(metrics);

    // Calculate stability score
    const stabilityScore = calculateStabilityScore(metrics);

    // Get latest values
    const lastMetric = metrics[metrics.length - 1];

    return {
        memoryGrowthRate: memoryGrowth.slope,
        memoryGrowthConfidence: memoryGrowth.r2,
        domGrowthRate: domGrowth.slope,
        avgLongTask: metrics.reduce((s, m) => s + (m.totalLongTaskTime || 0), 0) / metrics.length,
        riskyRoutes,
        patterns,
        stabilityScore,
        latestMemoryMB: Math.round((lastMetric.heapUsed || 0) / (1024 * 1024)),
        latestDomNodes: lastMetric.domNodes || 0,
        latestActiveTimers: lastMetric.activeTimers || 0,
        latestEventListeners: lastMetric.eventListeners || 0
    };
};

/**
 * Linear regression calculation
 */
const calculateLinearRegression = (points) => {
    const n = points.length;
    let sumX = 0, sumY = 0, sumXY = 0, sumX2 = 0;
    
    points.forEach(p => {
        sumX += p.x;
        sumY += p.y;
        sumXY += p.x * p.y;
        sumX2 += p.x * p.x;
    });
    
    const slope = (n * sumXY - sumX * sumY) / (n * sumX2 - sumX * sumX);
    const intercept = (sumY - slope * sumX) / n;
    
    // Calculate R-squared
    let ssRes = 0, ssTot = 0;
    const meanY = sumY / n;
    
    points.forEach(p => {
        const predicted = slope * p.x + intercept;
        ssRes += Math.pow(p.y - predicted, 2);
        ssTot += Math.pow(p.y - meanY, 2);
    });
    
    const r2 = ssTot === 0 ? 1 : 1 - (ssRes / ssTot);
    
    return { slope, intercept, r2 };
};

/**
 * Detect patterns in metrics
 */
const detectMetricPatterns = (metrics) => {
    const patterns = [];
    
    // Detect cyclic patterns (hourly, etc.)
    if (metrics.length > 20) {
        const timeSeries = metrics.map(m => m.heapUsed);
        const periodicity = detectPeriodicity(timeSeries);
        if (periodicity) {
            patterns.push({
                type: 'cyclic_memory_pattern',
                period: periodicity,
                description: `Memory usage shows cyclic pattern every ${periodicity} samples`
            });
        }
    }
    
    // Detect step changes
    for (let i = 1; i < metrics.length; i++) {
        const change = metrics[i].heapUsed - metrics[i-1].heapUsed;
        const changeMB = Math.abs(change) / (1024 * 1024);
        
        if (changeMB > 20) { // 20MB step change
            patterns.push({
                type: 'step_change',
                magnitude: Math.round(changeMB),
                direction: change > 0 ? 'increase' : 'decrease',
                timestamp: metrics[i].timestamp
            });
            break; // Just report first significant step
        }
    }
    
    return patterns;
};

/**
 * Simple periodicity detection
 */
const detectPeriodicity = (series) => {
    if (series.length < 30) return null;
    
    // Simple autocorrelation for period detection
    const maxLag = Math.min(20, Math.floor(series.length / 2));
    let maxCorrelation = 0;
    let detectedPeriod = null;
    
    for (let lag = 1; lag <= maxLag; lag++) {
        let correlation = 0;
        let count = 0;
        
        for (let i = lag; i < series.length; i++) {
            correlation += series[i] * series[i - lag];
            count++;
        }
        
        correlation /= count;
        
        if (correlation > maxCorrelation && correlation > 0.7) {
            maxCorrelation = correlation;
            detectedPeriod = lag;
        }
    }
    
    return detectedPeriod;
};

/**
 * Adaptive baseline with machine learning-like adjustments
 */
const getAdaptiveBaseline = async (projectId, userId, currentTrends) => {
    const db = getFirestore();
    const sevenDaysAgo = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000);

    try {
        const snapshot = await db.collection('metrics')
            .where('projectId', '==', projectId)
            .where('userId', '==', userId)
            .where('timestamp', '>=', sevenDaysAgo)
            .orderBy('timestamp', 'desc')
            .limit(500) // Larger sample for better baseline
            .get();

        if (snapshot.empty) {
            return {
                avgMemoryGrowth: 0,
                avgDomGrowth: 0,
                avgLongTask: 0,
                adaptiveThresholds: {},
                confidence: 'low'
            };
        }

        const metrics = snapshot.docs.map(doc => doc.data());
        
        // Calculate percentiles for adaptive thresholds
        const memoryValues = metrics.map(m => m.heapUsed || 0).sort((a, b) => a - b);
        const domValues = metrics.map(m => m.domNodes || 0).sort((a, b) => a - b);
        
        const p95Memory = memoryValues[Math.floor(memoryValues.length * 0.95)];
        const p95Dom = domValues[Math.floor(domValues.length * 0.95)];
        
        // Calculate growth patterns from historical data
        const growthPatterns = calculateGrowthPatterns(metrics);
        
        // Adjust thresholds based on historical performance
        const adaptiveThresholds = {
            memory: p95Memory * 1.2, // 20% above historical 95th percentile
            dom: p95Dom * 1.2,
            longTask: 75, // Adjusted based on typical values
            timers: 30,
            listeners: 120
        };

        return {
            avgMemoryGrowth: growthPatterns.avgMemoryGrowth,
            avgDomGrowth: growthPatterns.avgDomGrowth,
            avgLongTask: metrics.reduce((s, m) => s + (m.totalLongTaskTime || 0), 0) / metrics.length,
            adaptiveThresholds,
            percentiles: {
                memory: {
                    p50: memoryValues[Math.floor(memoryValues.length * 0.5)],
                    p95: p95Memory,
                    p99: memoryValues[Math.floor(memoryValues.length * 0.99)]
                },
                dom: {
                    p50: domValues[Math.floor(domValues.length * 0.5)],
                    p95: p95Dom,
                    p99: domValues[Math.floor(domValues.length * 0.99)]
                }
            },
            confidence: metrics.length > 100 ? 'high' : 'medium'
        };
    } catch (error) {
        console.error('Error getting adaptive baseline:', error);
        return {
            avgMemoryGrowth: 0,
            avgDomGrowth: 0,
            avgLongTask: 0,
            adaptiveThresholds: {},
            confidence: 'low'
        };
    }
};

/**
 * Calculate growth patterns from historical data
 */
const calculateGrowthPatterns = (metrics) => {
    if (metrics.length < 10) return { avgMemoryGrowth: 0, avgDomGrowth: 0 };
    
    let totalMemoryGrowth = 0;
    let totalDomGrowth = 0;
    let samples = 0;
    
    // Analyze growth between consecutive periods
    for (let i = 1; i < metrics.length; i++) {
        const timeDiff = metrics[i-1].timestamp?.seconds 
            ? (metrics[i].timestamp.seconds - metrics[i-1].timestamp.seconds) * 1000
            : 60000; // Default 1 minute if timestamps not available
        
        if (timeDiff > 0 && timeDiff < 300000) { // Between 0 and 5 minutes
            const memoryGrowth = (metrics[i].heapUsed || 0) - (metrics[i-1].heapUsed || 0);
            const domGrowth = (metrics[i].domNodes || 0) - (metrics[i-1].domNodes || 0);
            
            totalMemoryGrowth += memoryGrowth / timeDiff * 60000; // Normalize to per minute
            totalDomGrowth += domGrowth / timeDiff * 60000;
            samples++;
        }
    }
    
    return {
        avgMemoryGrowth: samples > 0 ? totalMemoryGrowth / samples : 0,
        avgDomGrowth: samples > 0 ? totalDomGrowth / samples : 0
    };
};

/**
 * Advanced risk calculation with both trend-based AND absolute value risk assessment
 * This is the FIXED version that addresses the "200MB flatline is fine" bug
 */
const calculateAdvancedRisk = (issues, warnings, trends, baseline) => {
    let score = 0;
    let regression = false;
    const factors = [];

    // === TREND-BASED FACTORS (Predictive intelligence) ===
    
    // Factor 1: Critical issues (30% weight)
    const criticalIssues = issues.filter(i => 
        i.severity === 'CRITICAL' || i.severity === 'HIGH'
    ).length;
    score += Math.min(criticalIssues * 15, 30);
    if (criticalIssues > 0) factors.push(`Critical issues: ${criticalIssues}`);

    // Factor 2: Warning accumulation (15% weight)
    score += Math.min(warnings.length * 3, 15);
    if (warnings.length > 5) factors.push(`Multiple warnings: ${warnings.length}`);

    // Factor 3: Growth rates vs baseline (15% weight)
    if (baseline.avgMemoryGrowth > 0 && 
        trends.memoryGrowthRate > baseline.avgMemoryGrowth * 2) {
        score += 15;
        regression = true;
        factors.push(`Memory growth 2x above baseline`);
    }

    // Factor 4: Performance degradation (10% weight)
    if (trends.avgLongTask > 100) {
        score += 10;
        factors.push(`Long tasks >100ms`);
    } else if (trends.avgLongTask > 50) {
        score += 5;
        factors.push(`Long tasks >50ms`);
    }

    // Factor 5: Pattern recognition (10% weight)
    if (trends.patterns && trends.patterns.some(p => 
        p.type === 'cyclic_memory_pattern' || p.type === 'step_change')) {
        score += 10;
        factors.push(`Unusual patterns detected`);
    }

    // === ABSOLUTE VALUE FACTORS (THE FIX - Reactive safety) ===
    
    // Get current values
    const currentMemoryMB = trends.latestMemoryMB || 0;
    const currentDomNodes = trends.latestDomNodes || 0;
    const currentTimers = trends.latestActiveTimers || 0;
    const currentListeners = trends.latestEventListeners || 0;

    // Factor 6: Absolute memory size (20% weight)
    if (currentMemoryMB > 300) {
        score += 20;
        factors.push(`Memory CRITICAL: ${currentMemoryMB}MB (≥300MB)`);
    } else if (currentMemoryMB > 200) {
        score += 15;
        factors.push(`Memory HIGH: ${currentMemoryMB}MB (≥200MB)`);
    } else if (currentMemoryMB > 150) {
        score += 10;
        factors.push(`Memory ELEVATED: ${currentMemoryMB}MB (≥150MB)`);
    } else if (currentMemoryMB > 120) {
        score += 8;
        factors.push(`Memory WARNING: ${currentMemoryMB}MB (≥120MB)`);
    } else if (currentMemoryMB > 80) {
        score += 4;
        factors.push(`Memory MONITORING: ${currentMemoryMB}MB (≥80MB)`);
    }

    // Factor 7: Absolute DOM size (15% weight)
    if (currentDomNodes > 8000) {
        score += 15;
        factors.push(`DOM CRITICAL: ${currentDomNodes} nodes (≥8000)`);
    } else if (currentDomNodes > 5000) {
        score += 10;
        factors.push(`DOM HIGH: ${currentDomNodes} nodes (≥5000)`);
    } else if (currentDomNodes > 3000) {
        score += 7;
        factors.push(`DOM ELEVATED: ${currentDomNodes} nodes (≥3000)`);
    } else if (currentDomNodes > 2000) {
        score += 4;
        factors.push(`DOM MONITORING: ${currentDomNodes} nodes (≥2000)`);
    }

    // Factor 8: Absolute resource counts (10% weight)
    if (currentTimers > 80) {
        score += 6;
        factors.push(`Excessive timers: ${currentTimers} (≥80)`);
    } else if (currentTimers > 50) {
        score += 4;
        factors.push(`Many timers: ${currentTimers} (≥50)`);
    }
    
    if (currentListeners > 300) {
        score += 6;
        factors.push(`Excessive listeners: ${currentListeners} (≥300)`);
    } else if (currentListeners > 200) {
        score += 4;
        factors.push(`Many listeners: ${currentListeners} (≥200)`);
    }

    // Factor 9: Stability deduction (can reduce risk if stable)
    if (trends.stabilityScore > 80) {
        // Stable systems get a slight risk reduction
        score = Math.max(0, score - 5);
        factors.push(`System stability high: ${trends.stabilityScore}/100`);
    } else if (trends.stabilityScore < 50) {
        // Unstable systems get additional risk
        score += 8;
        factors.push(`System unstable: ${trends.stabilityScore}/100`);
    }

    // Cap score at 100
    score = Math.min(100, Math.max(0, score));

    // Determine risk level based on comprehensive scoring
    let level = 'LOW';
    if (score >= 70) level = 'CRITICAL';
    else if (score >= 50) level = 'HIGH';
    else if (score >= 30) level = 'MEDIUM';
    else if (score >= 10) level = 'LOW';

    return { 
        score: Math.round(score), 
        level, 
        regression,
        factors,
        confidence: baseline.confidence || 'medium'
    };
};

/**
 * Calculate stability score (0-100)
 */
const calculateStabilityScore = (metrics) => {
    if (metrics.length < 5) return 100;
    
    const memoryValues = metrics.map(m => m.heapUsed || 0);
    const mean = memoryValues.reduce((a, b) => a + b) / memoryValues.length;
    const variance = memoryValues.reduce((a, b) => a + Math.pow(b - mean, 2), 0) / memoryValues.length;
    const stdDev = Math.sqrt(variance);
    
    // Convert to score (lower stdDev = higher stability)
    const coefficientOfVariation = mean > 0 ? stdDev / mean : 0;
    const stability = Math.max(0, 100 - (coefficientOfVariation * 1000));
    
    return Math.round(Math.min(100, stability));
};

/**
 * Detect recurring patterns
 */
const detectPatterns = (metrics, issues) => {
    const patterns = [];
    
    // Group issues by type
    const issueTypes = {};
    issues.forEach(issue => {
        if (!issueTypes[issue.type]) issueTypes[issue.type] = 0;
        issueTypes[issue.type]++;
    });
    
    // Detect frequent issue types
    Object.entries(issueTypes).forEach(([type, count]) => {
        if (count >= 3) {
            patterns.push({
                type: 'recurring_issue',
                issueType: type,
                frequency: count,
                description: `Issue '${type}' occurred ${count} times`
            });
        }
    });
    
    // Detect time-based patterns
    if (metrics.length > 10) {
        const recentIssues = issues.filter(issue => 
            new Date() - new Date(issue.timestamp || new Date()) < 3600000 // Last hour
        );
        
        if (recentIssues.length > 5) {
            patterns.push({
                type: 'issue_clustering',
                count: recentIssues.length,
                timeWindow: '1 hour',
                description: 'Multiple issues clustered in recent hour'
            });
        }
    }
    
    return patterns;
};

/**
 * Generate actionable insights
 */
const generateInsights = (issues, warnings, trends, baseline) => {
    const insights = [];
    
    // Memory insights
    const currentMemoryMB = trends.latestMemoryMB || 0;
    if (currentMemoryMB > 200) {
        insights.push({
            type: 'memory_optimization',
            priority: 'critical',
            title: 'Critical Memory Usage',
            description: `Application is using ${currentMemoryMB}MB of memory, which is very high and may cause crashes.`,
            actions: [
                'Immediately review memory-intensive components',
                'Check for infinite data accumulation',
                'Implement memory profiling with Chrome DevTools',
                'Consider pagination or virtual scrolling for large datasets'
            ]
        });
    } else if (currentMemoryMB > 120) {
        insights.push({
            type: 'memory_optimization',
            priority: 'high',
            title: 'High Memory Usage',
            description: `Memory usage (${currentMemoryMB}MB) is elevated and may impact performance.`,
            actions: [
                'Review component lifecycles for proper cleanup',
                'Implement pagination for large data sets',
                'Use weak references for caches',
                'Monitor for memory growth over time'
            ]
        });
    }
    
    // Performance insights
    if (trends.avgLongTask > 50) {
        insights.push({
            type: 'performance_optimization',
            priority: currentMemoryMB > 150 ? 'high' : 'medium',
            title: 'Long Tasks Impacting UX',
            description: `Main thread is frequently blocked by long-running tasks (${trends.avgLongTask.toFixed(1)}ms average).`,
            actions: [
                'Optimize expensive calculations',
                'Use Web Workers for CPU-intensive tasks',
                'Implement debouncing for frequent updates',
                'Reduce unnecessary re-renders'
            ]
        });
    }
    
    // DOM insights
    const currentDom = trends.latestDomNodes || 0;
    if (currentDom > 5000) {
        insights.push({
            type: 'dom_optimization',
            priority: 'high',
            title: 'Critical DOM Complexity',
            description: `DOM contains ${currentDom} nodes, which severely impacts rendering performance.`,
            actions: [
                'Immediately implement virtualization for long lists',
                'Use React.memo() for expensive components',
                'Lazy load off-screen components',
                'Consider splitting complex pages into multiple routes'
            ]
        });
    } else if (currentDom > 3000) {
        insights.push({
            type: 'dom_optimization',
            priority: 'medium',
            title: 'High DOM Complexity',
            description: `DOM contains ${currentDom} nodes, which can impact rendering performance.`,
            actions: [
                'Implement virtualization for long lists',
                'Use React.Fragment to avoid wrapper divs',
                'Lazy load off-screen components',
                'Review component structure for nesting depth'
            ]
        });
    }
    
    // Baseline regression insights
    if (baseline.avgMemoryGrowth > 0 && 
        trends.memoryGrowthRate > baseline.avgMemoryGrowth * 1.5) {
        insights.push({
            type: 'regression_detected',
            priority: 'high',
            title: 'Performance Regression Detected',
            description: 'Current memory growth exceeds historical patterns by 50% or more.',
            actions: [
                'Compare recent code changes',
                'Check for new dependencies',
                'Review API response sizes',
                'Profile memory allocation patterns'
            ]
        });
    }
    
    // Resource accumulation insights
    const currentTimers = trends.latestActiveTimers || 0;
    if (currentTimers > 50) {
        insights.push({
            type: 'resource_management',
            priority: 'medium',
            title: 'Timer Accumulation',
            description: `${currentTimers} active timers detected. This can impact performance and battery life.`,
            actions: [
                'Ensure all timers are cleared in cleanup functions',
                'Use useRef to store timer IDs',
                'Consider using requestAnimationFrame for animations',
                'Implement a centralized timer manager'
            ]
        });
    }
    
    return insights;
};

/**
 * Calculate comprehensive health score
 */
const calculateHealthScore = (issues, warnings) => {
    if (issues.length === 0 && warnings.length === 0) return 100;
    
    let deduction = 0;
    
    // Deduct for issues
    issues.forEach(issue => {
        switch (issue.severity) {
            case 'CRITICAL': deduction += 35; break;
            case 'HIGH': deduction += 25; break;
            case 'MEDIUM': deduction += 15; break;
            case 'LOW': deduction += 5; break;
        }
    });
    
    // Deduct for warnings (less severe)
    warnings.forEach(warning => {
        switch (warning.severity) {
            case 'MEDIUM': deduction += 8; break;
            case 'LOW': deduction += 3; break;
        }
    });
    
    const score = Math.max(0, 100 - deduction);
    return Math.round(score);
};

/**
 * Determine overall status
 */
const getOverallStatus = (issues, warnings, riskAssessment) => {
    if (riskAssessment.level === 'CRITICAL') return 'critical';
    if (riskAssessment.level === 'HIGH') return 'warning';
    if (issues.length > 0) return 'warning';
    if (warnings.length > 0) return 'monitoring';
    return 'healthy';
};

/**
 * Recommend next check time based on risk level
 */
const getNextCheckTime = (riskLevel) => {
    switch (riskLevel) {
        case 'CRITICAL': return 'immediately';
        case 'HIGH': return 'in 15 minutes';
        case 'MEDIUM': return 'in 1 hour';
        case 'LOW': return 'in 4 hours';
        default: return 'in 1 hour';
    }
};

export default { analyzeMetrics };