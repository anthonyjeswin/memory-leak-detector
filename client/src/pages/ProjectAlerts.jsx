import { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import { collection, query, where, orderBy, onSnapshot, doc, updateDoc, writeBatch } from 'firebase/firestore';
import { db } from '../services/firebase';
import { useAuth } from '../contexts/AuthContext';
import { cn } from '../lib/utils';
import {
    ArrowLeft,
    AlertTriangle,
    Bell,
    CheckCircle2,
    Filter,
    Search,
    ChevronRight,
    Trash2
} from 'lucide-react';

const ProjectAlerts = () => {
    const { id } = useParams();
    const { user } = useAuth();
    const [project, setProject] = useState(null);
    const [alerts, setAlerts] = useState([]);
    const [loading, setLoading] = useState(true);
    const [filter, setFilter] = useState('all'); // all, unread, high
    const [searchTerm, setSearchTerm] = useState('');

    useEffect(() => {
        if (!id) return;

        // Fetch project info
        const projectUnsubscribe = onSnapshot(doc(db, 'projects', id), (doc) => {
            if (doc.exists()) {
                setProject({ id: doc.id, ...doc.data() });
            }
        });

        // Fetch alerts
        let alertsQuery = query(
            collection(db, 'alerts'),
            where('projectId', '==', id),
            where('userId', '==', user.uid),
            orderBy('createdAt', 'desc')
        );

        const alertsUnsubscribe = onSnapshot(alertsQuery, (snapshot) => {
            const alertsData = snapshot.docs.map(doc => ({
                id: doc.id,
                ...doc.data(),
                createdAt: doc.data().createdAt?.toDate?.() || new Date()
            }));
            setAlerts(alertsData);
            setLoading(false);
        });

        return () => {
            projectUnsubscribe();
            alertsUnsubscribe();
        };
    }, [id, user.uid]);

    const markAsRead = async (alertId) => {
        try {
            await updateDoc(doc(db, 'alerts', alertId), {
                acknowledged: true
            });
        } catch (error) {
            console.error('Error marking alert as read:', error);
        }
    };

    const markAllAsRead = async () => {
        const unreadAlerts = alerts.filter(a => !a.acknowledged);
        if (unreadAlerts.length === 0) return;

        const batch = writeBatch(db);
        unreadAlerts.forEach(alert => {
            batch.update(doc(db, 'alerts', alert.id), { acknowledged: true });
        });

        try {
            await batch.commit();
        } catch (error) {
            console.error('Error marking all as read:', error);
        }
    };

    const filteredAlerts = alerts.filter(alert => {
        const matchesFilter =
            filter === 'all' ||
            (filter === 'unread' && !alert.acknowledged) ||
            (filter === 'high' && alert.severity === 'HIGH');

        const matchesSearch = alert.message.toLowerCase().includes(searchTerm.toLowerCase());

        return matchesFilter && matchesSearch;
    });

    if (loading) {
        return (
            <div className="flex h-[50vh] items-center justify-center">
                <div className="spinner"></div>
            </div>
        );
    }

    return (
        <div className="animate-fade-in space-y-6">
            {/* Header */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div className="flex items-center gap-4">
                    <Link
                        to={`/projects/${id}`}
                        className="p-2 rounded-lg bg-slate-800 hover:bg-slate-700 transition-colors"
                    >
                        <ArrowLeft className="w-5 h-5 text-slate-400" />
                    </Link>
                    <div>
                        <h1 className="text-2xl font-bold text-white">Alerts Feed</h1>
                        <p className="text-slate-400 text-sm">Monitoring {project?.name}</p>
                    </div>
                </div>

                <button
                    onClick={markAllAsRead}
                    className="flex items-center gap-2 px-4 py-2 bg-indigo-600/20 text-indigo-400 border border-indigo-600/30 rounded-lg hover:bg-indigo-600/30 transition-all text-sm font-medium"
                >
                    <CheckCircle2 className="w-4 h-4" />
                    Mark All as Read
                </button>
            </div>

            {/* Filters and Search */}
            <div className="flex flex-col md:flex-row gap-4">
                <div className="relative flex-1">
                    <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-500" />
                    <input
                        type="text"
                        placeholder="Search alerts..."
                        value={searchTerm}
                        onChange={(e) => setSearchTerm(e.target.value)}
                        className="input-base w-full pl-10"
                    />
                </div>
                <div className="flex gap-2">
                    {['all', 'unread', 'high'].map((f) => (
                        <button
                            key={f}
                            onClick={() => setFilter(f)}
                            className={cn(
                                "px-4 py-2 rounded-lg text-sm font-medium transition-all capitalize",
                                filter === f
                                    ? "bg-indigo-600 text-white shadow-lg shadow-indigo-600/20"
                                    : "bg-slate-800 text-slate-400 hover:bg-slate-700"
                            )}
                        >
                            {f}
                        </button>
                    ))}
                </div>
            </div>

            {/* Alerts List */}
            <div className="space-y-4">
                {filteredAlerts.length === 0 ? (
                    <div className="glass rounded-xl p-12 text-center">
                        <Bell className="w-12 h-12 text-slate-600 mx-auto mb-4" />
                        <h3 className="text-lg font-medium text-white mb-2">No alerts found</h3>
                        <p className="text-slate-500">
                            {searchTerm || filter !== 'all'
                                ? 'Try adjusting your filters or search term'
                                : 'Everything looks good! No alerts recorded for this project.'}
                        </p>
                    </div>
                ) : (
                    filteredAlerts.map((alert) => (
                        <div
                            key={alert.id}
                            className={cn(
                                "glass rounded-xl p-5 border-l-4 transition-all hover:scale-[1.01]",
                                alert.severity === 'HIGH' ? 'border-red-500' :
                                    alert.severity === 'MEDIUM' ? 'border-amber-500' : 'border-emerald-500',
                                !alert.acknowledged && "bg-slate-800/40"
                            )}
                        >
                            <div className="flex items-start justify-between gap-4">
                                <div className="flex gap-4">
                                    <div className={cn(
                                        "p-2 rounded-lg shrink-0",
                                        alert.severity === 'HIGH' ? 'bg-red-500/10' :
                                            alert.severity === 'MEDIUM' ? 'bg-amber-500/10' : 'bg-emerald-500/10'
                                    )}>
                                        <AlertTriangle className={cn(
                                            "w-5 h-5",
                                            alert.severity === 'HIGH' ? 'text-red-400' :
                                                alert.severity === 'MEDIUM' ? 'text-amber-400' : 'text-emerald-400'
                                        )} />
                                    </div>
                                    <div className="space-y-1">
                                        <div className="flex items-center gap-2">
                                            <span className={cn(
                                                "text-[10px] uppercase font-bold tracking-wider px-2 py-0.5 rounded",
                                                alert.severity === 'HIGH' ? 'bg-red-500/20 text-red-400' :
                                                    alert.severity === 'MEDIUM' ? 'bg-amber-500/20 text-amber-400' : 'bg-emerald-500/20 text-emerald-400'
                                            )}>
                                                {alert.severity}
                                            </span>
                                            <span className="text-slate-500 text-xs font-mono">
                                                {alert.createdAt.toLocaleString()}
                                            </span>
                                        </div>
                                        <p className="text-white font-medium leading-relaxed">
                                            {alert.message}
                                        </p>
                                    </div>
                                </div>

                                {!alert.acknowledged && (
                                    <button
                                        onClick={() => markAsRead(alert.id)}
                                        className="p-2 rounded-lg bg-slate-800 text-slate-400 hover:text-emerald-400 hover:bg-emerald-400/10 transition-all shrink-0"
                                        title="Mark as read"
                                    >
                                        <CheckCircle2 className="w-5 h-5" />
                                    </button>
                                )}
                            </div>
                        </div>
                    ))
                )}
            </div>
        </div>
    );
};

export default ProjectAlerts;
