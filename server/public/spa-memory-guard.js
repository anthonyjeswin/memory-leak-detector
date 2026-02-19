/**
 * SPA Memory Guard - Monitoring Script
 * Embed this script in your Single Page Application to collect and send
 * performance metrics to the Memory Guard dashboard.
 * 
 * Usage:
 * <script src="spa-memory-guard.js"></script>
 * <script>
 *   SPAMemoryGuard.init({
 *     projectId: 'your-project-id',
 *     apiKey: 'your-api-key',
 *     interval: 5000, // optional, default 5000ms
 *     endpoint: 'https://your-api.com/api/metrics' // optional
 *   });
 * </script>
 */

(function (window) {
    'use strict';

    const SPAMemoryGuard = {
        config: {
            projectId: null,
            apiKey: null,
            interval: 5000,
            endpoint: '/api/metrics',
            debug: false
        },
        intervalId: null,
        isRunning: false,
        stats: {
            longTasks: 0,
            maxLongTask: 0,
            totalLongTaskTime: 0
        },

        /**
         * Initialize the monitoring script
         * @param {Object} options - Configuration options
         */
        init: function (options) {
            if (!options.projectId || !options.apiKey) {
                console.error('[SPAMemoryGuard] projectId and apiKey are required');
                return;
            }

            this.config = { ...this.config, ...options };
            this.setupLongTaskObserver();
            this.start();

            if (this.config.debug) {
                console.log('[SPAMemoryGuard] Initialized with config:', this.config);
            }
        },

        setupLongTaskObserver: function () {
            try {
                const self = this;
                const observer = new PerformanceObserver((list) => {
                    list.getEntries().forEach((entry) => {
                        self.stats.longTasks++;
                        self.stats.totalLongTaskTime += entry.duration;
                        self.stats.maxLongTask = Math.max(self.stats.maxLongTask, entry.duration);
                    });
                });
                observer.observe({ entryTypes: ['longtask'] });
            } catch (e) {
                // Feature not supported
            }
        },

        /**
         * Start collecting and sending metrics
         */
        start: function () {
            if (this.isRunning) {
                console.warn('[SPAMemoryGuard] Already running');
                return;
            }

            this.isRunning = true;

            // Send initial metrics
            this.collectAndSend();

            // Set up interval
            this.intervalId = setInterval(() => {
                this.collectAndSend();
            }, this.config.interval);

            // Clean up on page unload
            window.addEventListener('beforeunload', () => {
                this.stop();
            });

            if (this.config.debug) {
                console.log('[SPAMemoryGuard] Started monitoring');
            }
        },

        /**
         * Stop monitoring
         */
        stop: function () {
            if (this.intervalId) {
                clearInterval(this.intervalId);
                this.intervalId = null;
            }
            this.isRunning = false;

            if (this.config.debug) {
                console.log('[SPAMemoryGuard] Stopped monitoring');
            }
        },

        /**
         * Collect current metrics
         * @returns {Object} Current performance metrics
         */
        collectMetrics: function () {
            const metrics = {
                timestamp: new Date().toISOString(),
                projectId: this.config.projectId,
                apiKey: this.config.apiKey,
                route: window.location.pathname,
                performance: {
                    longTasks: this.stats.longTasks || 0,
                    maxLongTask: this.stats.maxLongTask || 0,
                    totalLongTaskTime: this.stats.totalLongTaskTime || 0
                }
            };

            // Reset long task stats after collection
            this.stats.longTasks = 0;
            this.stats.maxLongTask = 0;
            this.stats.totalLongTaskTime = 0;

            // Memory metrics (Chrome/Edge only)
            if (performance.memory) {
                metrics.heapUsed = performance.memory.usedJSHeapSize;
                metrics.heapTotal = performance.memory.totalJSHeapSize;
            } else {
                // Fallback for browsers that don't support performance.memory
                metrics.heapUsed = 0;
                metrics.heapTotal = 0;
            }

            // DOM node count
            metrics.domNodes = document.getElementsByTagName('*').length;

            // Count active timers (approximate)
            metrics.activeTimers = this.countActiveTimers();

            // Count event listeners (approximate)
            metrics.eventListeners = this.countEventListeners();

            return metrics;
        },

        /**
         * Approximate count of active timers
         * This is a best-effort estimation
         */
        countActiveTimers: function () {
            // We can't directly count timers, but we can track them if wrapped
            return window.__spaMemoryGuard_timerCount || 0;
        },

        /**
         * Approximate count of event listeners
         */
        countEventListeners: function () {
            let count = 0;

            // Count on common elements
            const elements = document.querySelectorAll('*');
            elements.forEach(el => {
                // Check for inline event handlers
                const attrs = el.attributes;
                for (let i = 0; i < attrs.length; i++) {
                    if (attrs[i].name.startsWith('on')) {
                        count++;
                    }
                }
            });

            // Add tracked listeners
            count += window.__spaMemoryGuard_listenerCount || 0;

            return count;
        },

        /**
         * Send metrics to the API
         * @param {Object} metrics - Metrics to send
         */
        sendMetrics: function (metrics) {
            var self = this;
            fetch(this.config.endpoint, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'X-API-Key': this.config.apiKey
                },
                body: JSON.stringify(metrics)
            })
                .then(function (response) {
                    if (!response.ok) {
                        throw new Error('HTTP ' + response.status);
                    }
                    return response.json();
                })
                .then(function (data) {
                    if (self.config.debug) {
                        console.log('[SPAMemoryGuard] Metrics sent:', metrics);
                        if (data.analysis && data.analysis.hasIssues) {
                            console.warn('[SPAMemoryGuard] Issues detected:', data.analysis);
                        }
                    }
                })
                .catch(function (error) {
                    if (self.config.debug) {
                        console.error('[SPAMemoryGuard] Failed to send metrics:', error);
                    }
                });
        },

        /**
         * Collect and send metrics
         */
        collectAndSend: function () {
            const metrics = this.collectMetrics();
            this.sendMetrics(metrics);
        },

        /**
         * Get current metrics without sending
         * @returns {Object} Current metrics
         */
        getCurrentMetrics: function () {
            return this.collectMetrics();
        },

        /**
         * Update configuration
         * @param {Object} options - New options
         */
        updateConfig: function (options) {
            this.config = { ...this.config, ...options };

            // Restart if interval changed
            if (options.interval && this.isRunning) {
                this.stop();
                this.start();
            }
        }
    };

    // Timer tracking wrapper
    const originalSetTimeout = window.setTimeout;
    const originalClearTimeout = window.clearTimeout;
    const originalSetInterval = window.setInterval;
    const originalClearInterval = window.clearInterval;

    window.__spaMemoryGuard_timerCount = 0;

    window.setTimeout = function () {
        window.__spaMemoryGuard_timerCount++;
        const id = originalSetTimeout.apply(this, arguments);
        return id;
    };

    window.clearTimeout = function (id) {
        if (id) window.__spaMemoryGuard_timerCount = Math.max(0, window.__spaMemoryGuard_timerCount - 1);
        return originalClearTimeout.apply(this, arguments);
    };

    window.setInterval = function () {
        window.__spaMemoryGuard_timerCount++;
        return originalSetInterval.apply(this, arguments);
    };

    window.clearInterval = function (id) {
        if (id) window.__spaMemoryGuard_timerCount = Math.max(0, window.__spaMemoryGuard_timerCount - 1);
        return originalClearInterval.apply(this, arguments);
    };

    // Event listener tracking
    const originalAddEventListener = EventTarget.prototype.addEventListener;
    const originalRemoveEventListener = EventTarget.prototype.removeEventListener;

    window.__spaMemoryGuard_listenerCount = 0;

    EventTarget.prototype.addEventListener = function () {
        window.__spaMemoryGuard_listenerCount++;
        return originalAddEventListener.apply(this, arguments);
    };

    EventTarget.prototype.removeEventListener = function () {
        window.__spaMemoryGuard_listenerCount = Math.max(0, window.__spaMemoryGuard_listenerCount - 1);
        return originalRemoveEventListener.apply(this, arguments);
    };

    // Expose to global scope
    window.SPAMemoryGuard = SPAMemoryGuard;

})(window);
