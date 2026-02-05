import { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import { doc, onSnapshot, collection, query, where, orderBy, limit } from 'firebase/firestore';
import { db } from '../services/firebase';
import { useAuth } from '../contexts/AuthContext';
import { cn } from '../lib/utils';


import MemoryChart from '../components/charts/MemoryChart';
import AlertBanner from '../components/common/AlertBanner';
import {
    ArrowLeft,
    Copy,
    Check,
    Settings,
    Activity,
    Cpu,
    Box,
    Clock,
    AlertTriangle,
    TrendingUp,
    TrendingDown,
    Pause,
    Play
} from 'lucide-react';

const ProjectDetails = () => {
    const { id } = useParams();
    const { user } = useAuth();
    const [project, setProject] = useState(null);
    const [metrics, setMetrics] = useState([]);
    const [alerts, setAlerts] = useState([]);
    const [loading, setLoading] = useState(true);
    const [copied, setCopied] = useState(false);
    const [timeRange, setTimeRange] = useState('1h'); // 1h, 6h, 24h, 7d

    // Fetch project details
    useEffect(() => {
        if (!id) return;

        const unsubscribe = onSnapshot(doc(db, 'projects', id), (doc) => {
            if (doc.exists()) {
                setProject({ id: doc.id, ...doc.data() });
            }
            setLoading(false);
        });

        return () => unsubscribe();
    }, [id]);

    // Fetch metrics
    useEffect(() => {
        if (!id) return;

        const metricsQuery = query(
            collection(db, 'metrics'),
            where('projectId', '==', id),
            orderBy('timestamp', 'desc'),
            limit(100)
        );

        const unsubscribe = onSnapshot(metricsQuery, (snapshot) => {
            const metricsData = snapshot.docs.map(doc => ({
                id: doc.id,
                ...doc.data(),
                timestamp: doc.data().timestamp?.toDate?.() || new Date()
            }));
            setMetrics(metricsData.reverse());
        });

        return () => unsubscribe();
    }, [id]);

    // Fetch alerts
    useEffect(() => {
        if (!id) return;

        const alertsQuery = query(
            collection(db, 'alerts'),
            where('projectId', '==', id),
            orderBy('createdAt', 'desc'),
            limit(10)
        );

        const unsubscribe = onSnapshot(alertsQuery, (snapshot) => {
            const alertsData = snapshot.docs.map(doc => ({
                id: doc.id,
                ...doc.data()
            }));
            setAlerts(alertsData);
        });

        return () => unsubscribe();
    }, [id]);

    const copyApiKey = () => {
        if (project?.apiKey) {
            navigator.clipboard.writeText(project.apiKey);
            setCopied(true);
            setTimeout(() => setCopied(false), 2000);
        }
    };

    const copyScript = () => {
        const script = `<script src="https://cdn.example.com/spa-memory-guard.min.js"></script>
<script>
  SPAMemoryGuard.init({
    projectId: '${project?.id}',
    apiKey: '${project?.apiKey}',
    interval: 5000
  });
</script>`;
        navigator.clipboard.writeText(script);
        setCopied(true);
        setTimeout(() => setCopied(false), 2000);
    };

    // Calculate current stats
    const currentStats = metrics.length > 0 ? {
        heapUsed: Math.round((metrics[metrics.length - 1]?.heapUsed || 0) / (1024 * 1024)),
        domNodes: metrics[metrics.length - 1]?.domNodes || 0,
        activeTimers: metrics[metrics.length - 1]?.activeTimers || 0,
        eventListeners: metrics[metrics.length - 1]?.eventListeners || 0,
    } : { heapUsed: 0, domNodes: 0, activeTimers: 0, eventListeners: 0 };

    // Calculate trends
    const calculateTrend = (key) => {
        if (metrics.length < 2) return 0;
        const recent = metrics.slice(-10);
        const older = metrics.slice(-20, -10);
        if (older.length === 0) return 0;

        const recentAvg = recent.reduce((sum, m) => sum + (m[key] || 0), 0) / recent.length;
        const olderAvg = older.reduce((sum, m) => sum + (m[key] || 0), 0) / older.length;

        return ((recentAvg - olderAvg) / olderAvg * 100).toFixed(1);
    };

    const memoryTrend = calculateTrend('heapUsed');

    if (loading) {
        return (
            <div className="flex h-[50vh] items-center justify-center">
                <div className="spinner"></div>
            </div>
        );
    }

    if (!project) {
        return (
            <div className="flex h-[50vh] items-center justify-center flex-col text-center">
                <h2 className="text-xl font-semibold text-white mb-2">Project not found</h2>
                <Link to="/dashboard" className="text-indigo-400 hover:text-indigo-300">
                    Return to Dashboard
                </Link>
            </div>
        );
    }

    return (
        <div className="animate-fade-in space-y-6">
            {/* Header */}
            <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4 mb-8">
                <div className="flex items-center gap-4">
                    <Link
                        to="/dashboard"
                        className="p-2 rounded-lg bg-slate-800 hover:bg-slate-700 transition-colors"
                    >
                        <ArrowLeft className="w-5 h-5 text-slate-400" />
                    </Link>
                    <div>
                        <div className="flex items-center gap-3">
                            <h1 className="text-2xl font-bold text-white">{project.name}</h1>
                            <span className={cn(
                                "badge",
                                project.status === 'active' ? 'badge-success' : 'badge-secondary'
                            )}>
                                {project.status === 'active' ? 'Active' : 'Paused'}
                            </span>
                        </div>
                        <p className="text-slate-400 mt-1">{project.url}</p>
                    </div>
                </div>

                <div className="flex items-center gap-3">
                    <button className="flex items-center gap-2 px-4 py-2 bg-slate-800 text-slate-300 rounded-lg hover:bg-slate-700 transition-colors">
                        {project.status === 'active' ? (
                            <>
                                <Pause className="w-4 h-4" />
                                Pause
                            </>
                        ) : (
                            <>
                                <Play className="w-4 h-4" />
                                Resume
                            </>
                        )}
                    </button>
                    <Link
                        to={`/projects/${id}/settings`}
                        className="p-2 rounded-lg bg-slate-800 hover:bg-slate-700 transition-colors"
                    >
                        <Settings className="w-5 h-5 text-slate-400" />
                    </Link>
                </div>
            </div>

            {/* Alerts */}
            {alerts.filter(a => !a.acknowledged).length > 0 && (
                <div className="mb-6 space-y-3">
                    {alerts.filter(a => !a.acknowledged).slice(0, 2).map(alert => (
                        <AlertBanner key={alert.id} alert={alert} />
                    ))}
                </div>
            )}

            {/* Stats Cards */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
                <div className="glass rounded-xl p-5">
                    <div className="flex items-center justify-between mb-3">
                        <div className="w-10 h-10 rounded-lg bg-indigo-500/20 flex items-center justify-center">
                            <Cpu className="w-5 h-5 text-indigo-400" />
                        </div>
                        {memoryTrend != 0 && (
                            <div className={`flex items-center gap-1 text-sm ${memoryTrend > 0 ? 'text-red-400' : 'text-emerald-400'
                                }`}>
                                {memoryTrend > 0 ? (
                                    <TrendingUp className="w-4 h-4" />
                                ) : (
                                    <TrendingDown className="w-4 h-4" />
                                )}
                                {Math.abs(memoryTrend)}%
                            </div>
                        )}
                    </div>
                    <p className="text-2xl font-bold text-white">{currentStats.heapUsed} MB</p>
                    <p className="text-slate-400 text-sm">Heap Memory</p>
                </div>

                <div className="glass rounded-xl p-5">
                    <div className="flex items-center justify-between mb-3">
                        <div className="w-10 h-10 rounded-lg bg-emerald-500/20 flex items-center justify-center">
                            <Box className="w-5 h-5 text-emerald-400" />
                        </div>
                    </div>
                    <p className="text-2xl font-bold text-white">{currentStats.domNodes.toLocaleString()}</p>
                    <p className="text-slate-400 text-sm">DOM Nodes</p>
                </div>

                <div className="glass rounded-xl p-5">
                    <div className="flex items-center justify-between mb-3">
                        <div className="w-10 h-10 rounded-lg bg-amber-500/20 flex items-center justify-center">
                            <Clock className="w-5 h-5 text-amber-400" />
                        </div>
                    </div>
                    <p className="text-2xl font-bold text-white">{currentStats.activeTimers}</p>
                    <p className="text-slate-400 text-sm">Active Timers</p>
                </div>

                <div className="glass rounded-xl p-5">
                    <div className="flex items-center justify-between mb-3">
                        <div className="w-10 h-10 rounded-lg bg-purple-500/20 flex items-center justify-center">
                            <Activity className="w-5 h-5 text-purple-400" />
                        </div>
                    </div>
                    <p className="text-2xl font-bold text-white">{currentStats.eventListeners}</p>
                    <p className="text-slate-400 text-sm">Event Listeners</p>
                </div>
            </div>

            {/* Charts */}
            <div className="grid grid-cols-1 xl:grid-cols-2 gap-6 mb-8">
                <div className="glass rounded-xl p-6">
                    <div className="flex items-center justify-between mb-6">
                        <h3 className="text-lg font-semibold text-white">Memory Usage</h3>
                        <select
                            value={timeRange}
                            onChange={(e) => setTimeRange(e.target.value)}
                            className="bg-slate-800 border-slate-600 rounded-lg text-sm px-3 py-1.5"
                        >
                            <option value="1h">Last 1 hour</option>
                            <option value="6h">Last 6 hours</option>
                            <option value="24h">Last 24 hours</option>
                            <option value="7d">Last 7 days</option>
                        </select>
                    </div>
                    <MemoryChart data={metrics} height={250} />
                </div>

                <div className="glass rounded-xl p-6">
                    <div className="flex items-center justify-between mb-6">
                        <h3 className="text-lg font-semibold text-white">DOM Nodes</h3>
                    </div>
                    <MemoryChart data={metrics} dataKey="domNodes" height={250} color="#10b981" />
                </div>
            </div>

            {/* Integration Code */}
            <div className="glass rounded-xl p-6 mb-8">
                <h3 className="text-lg font-semibold text-white mb-4">Integration Script</h3>
                <p className="text-slate-400 text-sm mb-4">
                    Add this script to your application to start collecting metrics:
                </p>
                <div className="bg-slate-800 rounded-lg p-4 font-mono text-sm text-slate-300 overflow-x-auto">
                    <pre>{`<script src="https://cdn.example.com/spa-memory-guard.min.js"></script>
<script>
  SPAMemoryGuard.init({
    projectId: '${project.id}',
    apiKey: '${project.apiKey}',
    interval: 5000
  });
</script>`}</pre>
                </div>
                <button
                    onClick={copyScript}
                    className="mt-4 flex items-center gap-2 px-4 py-2 bg-slate-800 text-slate-300 rounded-lg hover:bg-slate-700 transition-colors"
                >
                    {copied ? <Check className="w-4 h-4 text-emerald-400" /> : <Copy className="w-4 h-4" />}
                    {copied ? 'Copied!' : 'Copy Script'}
                </button>
            </div>

            {/* Recent Alerts */}
            <div className="glass rounded-xl p-6">
                <div className="flex items-center justify-between mb-4">
                    <h3 className="text-lg font-semibold text-white">Recent Alerts</h3>
                    <Link
                        to={`/projects/${id}/alerts`}
                        className="text-indigo-400 hover:text-indigo-300 text-sm font-medium"
                    >
                        View all
                    </Link>
                </div>

                {alerts.length === 0 ? (
                    <div className="text-center py-8">
                        <AlertTriangle className="w-12 h-12 text-slate-600 mx-auto mb-3" />
                        <p className="text-slate-400">No alerts yet</p>
                    </div>
                ) : (
                    <div className="space-y-3">
                        {alerts.slice(0, 5).map(alert => (
                            <div
                                key={alert.id}
                                className={`flex items-center gap-4 p-4 rounded-lg ${alert.acknowledged ? 'bg-slate-800/50' : 'bg-slate-800'
                                    }`}
                            >
                                <div className={`w-2 h-2 rounded-full ${alert.severity === 'HIGH' ? 'bg-red-500' :
                                    alert.severity === 'MEDIUM' ? 'bg-amber-500' : 'bg-emerald-500'
                                    }`}></div>
                                <div className="flex-1">
                                    <p className="text-white font-medium">{alert.message}</p>
                                    <p className="text-slate-400 text-sm">
                                        {alert.createdAt?.toDate?.()?.toLocaleString() || 'Unknown time'}
                                    </p>
                                </div>
                                <span className={cn(
                                    "badge",
                                    alert.severity === 'HIGH' ? 'badge-high' :
                                        alert.severity === 'MEDIUM' ? 'badge-medium' : 'badge-low'
                                )}>
                                    {alert.severity}
                                </span>
                            </div>
                        ))}
                    </div>
                )}
            </div>
        </div>
    );
};

export default ProjectDetails;
