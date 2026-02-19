import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { collection, query, where, orderBy, limit, onSnapshot } from 'firebase/firestore';
import { db } from '../services/firebase';
import { useAuth } from '../contexts/AuthContext';

import ProjectCard from '../components/dashboard/ProjectCard';
import MemoryChart from '../components/charts/MemoryChart';
import AlertBanner from '../components/common/AlertBanner';
import CreateProjectModal from '../components/dashboard/CreateProjectModal';
import {
    Plus,
    Activity,
    AlertTriangle,
    Cpu,
    TrendingUp,
    Bell
} from 'lucide-react';

const Dashboard = () => {
    const { user } = useAuth();
    const [projects, setProjects] = useState([]);
    const [alerts, setAlerts] = useState([]);
    const [metrics, setMetrics] = useState([]);
    const [loading, setLoading] = useState(true);
    const [showCreateModal, setShowCreateModal] = useState(false);

    // Fetch projects
    useEffect(() => {
        if (!user) return;

        const projectsQuery = query(
            collection(db, 'projects'),
            where('userId', '==', user.uid),
            orderBy('createdAt', 'desc')
        );

        const unsubscribe = onSnapshot(projectsQuery, (snapshot) => {
            const projectsData = snapshot.docs.map(doc => ({
                id: doc.id,
                ...doc.data()
            }));
            setProjects(projectsData);
            setLoading(false);
        });

        return () => unsubscribe();
    }, [user]);

    // Fetch recent alerts
    useEffect(() => {
        if (!user) return;

        const alertsQuery = query(
            collection(db, 'alerts'),
            where('userId', '==', user.uid),
            where('acknowledged', '==', false),
            orderBy('createdAt', 'desc'),
            limit(5)
        );

        const unsubscribe = onSnapshot(alertsQuery, (snapshot) => {
            const alertsData = snapshot.docs.map(doc => ({
                id: doc.id,
                ...doc.data()
            }));
            setAlerts(alertsData);
        });

        return () => unsubscribe();
    }, [user]);

    // Fetch recent metrics for overview chart
    useEffect(() => {
        if (!user || projects.length === 0) return;

        const projectIds = projects.map(p => p.id);
        if (projectIds.length === 0) return;

        const metricsQuery = query(
            collection(db, 'metrics'),
            where('userId', '==', user.uid),
            where('projectId', 'in', projectIds.slice(0, 10)), // Firestore limit
            orderBy('timestamp', 'desc'),
            limit(50)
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
    }, [user, projects]);

    // Calculate stats
    const stats = {
        totalProjects: projects.length,
        activeProjects: projects.filter(p => p.status === 'active').length,
        totalAlerts: alerts.length,
        avgMemory: metrics.length > 0
            ? Math.round(metrics.reduce((sum, m) => sum + (m.heapUsed || 0), 0) / metrics.length / (1024 * 1024))
            : 0
    };

    return (
        <div className="animate-fade-in space-y-6">
            {/* Header */}
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
                <div>
                    <h1 className="text-2xl lg:text-3xl font-bold bg-gradient-to-r from-white to-slate-400 bg-clip-text text-transparent">
                        Welcome back, {user?.displayName || 'Developer'}
                    </h1>
                    <p className="text-slate-400 mt-1">Monitor your applications' memory health</p>
                </div>
                <button
                    onClick={() => setShowCreateModal(true)}
                    className="btn-primary"
                >
                    <Plus className="w-5 h-5" />
                    New Project
                </button>
            </div>

            {/* Alerts Section */}
            {alerts.length > 0 && (
                <div className="mb-6 space-y-3">
                    {alerts.slice(0, 3).map(alert => (
                        <AlertBanner key={alert.id} alert={alert} />
                    ))}
                </div>
            )}

            {/* Stats Cards */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                <div className="glass-card p-5 group">
                    <div className="flex items-center justify-between">
                        <div>
                            <p className="text-slate-400 text-sm font-medium">Total Projects</p>
                            <p className="text-2xl font-bold text-white mt-1 group-hover:text-indigo-400 transition-colors">{stats.totalProjects}</p>
                        </div>
                        <div className="w-12 h-12 rounded-xl bg-indigo-500/10 flex items-center justify-center group-hover:bg-indigo-500/20 transition-colors">
                            <Activity className="w-6 h-6 text-indigo-400" />
                        </div>
                    </div>
                </div>

                <div className="glass-card p-5 group">
                    <div className="flex items-center justify-between">
                        <div>
                            <p className="text-slate-400 text-sm font-medium">Active Monitoring</p>
                            <p className="text-2xl font-bold text-white mt-1 group-hover:text-emerald-400 transition-colors">{stats.activeProjects}</p>
                        </div>
                        <div className="w-12 h-12 rounded-xl bg-emerald-500/10 flex items-center justify-center group-hover:bg-emerald-500/20 transition-colors">
                            <Cpu className="w-6 h-6 text-emerald-400" />
                        </div>
                    </div>
                </div>

                <div className="glass-card p-5 group">
                    <div className="flex items-center justify-between">
                        <div>
                            <p className="text-slate-400 text-sm font-medium">Active Alerts</p>
                            <p className="text-2xl font-bold text-white mt-1 group-hover:text-amber-400 transition-colors">{stats.totalAlerts}</p>
                        </div>
                        <div className="w-12 h-12 rounded-xl bg-amber-500/10 flex items-center justify-center group-hover:bg-amber-500/20 transition-colors">
                            <AlertTriangle className="w-6 h-6 text-amber-400" />
                        </div>
                    </div>
                </div>

                <div className="glass-card p-5 group">
                    <div className="flex items-center justify-between">
                        <div>
                            <p className="text-slate-400 text-sm font-medium">Avg Memory (MB)</p>
                            <p className="text-2xl font-bold text-white mt-1 group-hover:text-purple-400 transition-colors">{stats.avgMemory}</p>
                        </div>
                        <div className="w-12 h-12 rounded-xl bg-purple-500/10 flex items-center justify-center group-hover:bg-purple-500/20 transition-colors">
                            <TrendingUp className="w-6 h-6 text-purple-400" />
                        </div>
                    </div>
                </div>
            </div>

            {/* Memory Overview Chart */}
            {metrics.length > 0 && (
                <div className="glass rounded-xl p-6 mb-8">
                    <div className="flex items-center justify-between mb-6">
                        <h2 className="text-lg font-semibold text-white">Memory Overview</h2>
                        <span className="text-sm text-slate-400">Last 50 data points</span>
                    </div>
                    <MemoryChart data={metrics} height={300} />
                </div>
            )}

            {/* Projects Grid */}
            <div className="space-y-4">
                <div className="flex items-center justify-between">
                    <h2 className="text-lg font-semibold text-white">Your Projects</h2>
                    {projects.length > 0 && (
                        <Link to="/projects" className="text-indigo-400 hover:text-indigo-300 text-sm font-medium hover:underline">
                            View all
                        </Link>
                    )}
                </div>

                {loading ? (
                    <div className="flex items-center justify-center h-48">
                        <div className="spinner"></div>
                    </div>
                ) : projects.length === 0 ? (
                    <div className="glass-card p-12 text-center border-dashed border-2 border-slate-700 bg-slate-900/30">
                        <div className="w-16 h-16 rounded-full bg-slate-800 flex items-center justify-center mx-auto mb-4">
                            <Activity className="w-8 h-8 text-slate-500" />
                        </div>
                        <h3 className="text-lg font-medium text-white mb-2">No projects yet</h3>
                        <p className="text-slate-400 mb-6 max-w-sm mx-auto">Create your first project to start monitoring memory usage and detecting leaks.</p>
                        <button
                            onClick={() => setShowCreateModal(true)}
                            className="btn-primary"
                        >
                            <Plus className="w-5 h-5" />
                            Create Project
                        </button>
                    </div>
                ) : (
                    <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6">
                        {projects.slice(0, 6).map(project => (
                            <ProjectCard key={project.id} project={project} />
                        ))}
                    </div>
                )}
            </div>

            {/* Create Project Modal */}
            {showCreateModal && (
                <CreateProjectModal onClose={() => setShowCreateModal(false)} />
            )}
        </div>
    );
};

export default Dashboard;
