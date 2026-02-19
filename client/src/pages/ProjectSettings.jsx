import { useState, useEffect } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { doc, getDoc, updateDoc, deleteDoc } from 'firebase/firestore';
import { db } from '../services/firebase';
import { useAuth } from '../contexts/AuthContext';
import {
    ArrowLeft,
    Save,
    Trash2,
    AlertTriangle,
    Globe,
    Layout,
    Check,
    Copy,
    RefreshCw,
    Bell,
    ShieldAlert
} from 'lucide-react';
import { cn } from '../lib/utils';
import { requestNotificationPermission } from '../services/notificationService';

const ProjectSettings = () => {
    const { id } = useParams();
    const { user } = useAuth();
    const navigate = useNavigate();

    const [project, setProject] = useState(null);
    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);
    const [deleting, setDeleting] = useState(false);
    const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
    const [copied, setCopied] = useState(false);

    const [formData, setFormData] = useState({
        name: '',
        url: '',
        criticalOnly: false,
        pushEnabled: false
    });

    useEffect(() => {
        const fetchProject = async () => {
            if (!id) return;
            try {
                const docRef = doc(db, 'projects', id);
                const docSnap = await getDoc(docRef);

                if (docSnap.exists()) {
                    const data = docSnap.data();
                    // Security check: ensure user owns the project
                    if (data.userId !== user.uid) {
                        navigate('/dashboard');
                        return;
                    }
                    setProject({ id: docSnap.id, ...data });
                    setFormData({
                        name: data.name || '',
                        url: data.url || '',
                        criticalOnly: data.settings?.criticalOnly || false,
                        pushEnabled: data.settings?.pushEnabled || false
                    });
                } else {
                    navigate('/dashboard');
                }
            } catch (error) {
                console.error('Error fetching project:', error);
            } finally {
                setLoading(false);
            }
        };

        fetchProject();
    }, [id, user.uid, navigate]);

    const handleSave = async (e) => {
        e.preventDefault();
        if (saving) return;

        setSaving(true);
        try {
            await updateDoc(doc(db, 'projects', id), {
                name: formData.name,
                url: formData.url,
                settings: {
                    criticalOnly: formData.criticalOnly,
                    pushEnabled: formData.pushEnabled
                },
                updatedAt: new Date().toISOString()
            });
            // Show success briefly
            setSaving('success');
            setTimeout(() => setSaving(false), 2000);
        } catch (error) {
            console.error('Error updating project:', error);
            setSaving(false);
        }
    };

    const handleDelete = async () => {
        if (deleting) return;
        setDeleting(true);
        try {
            await deleteDoc(doc(db, 'projects', id));
            navigate('/dashboard');
        } catch (error) {
            console.error('Error deleting project:', error);
            setDeleting(false);
        }
    };

    const copyApiKey = () => {
        if (project?.apiKey) {
            navigator.clipboard.writeText(project.apiKey);
            setCopied(true);
            setTimeout(() => setCopied(false), 2000);
        }
    };

    if (loading) {
        return (
            <div className="flex h-[50vh] items-center justify-center">
                <div className="spinner"></div>
            </div>
        );
    }

    return (
        <div className="animate-fade-in max-w-4xl mx-auto space-y-8">
            {/* Header */}
            <div className="flex items-center gap-4 mb-8">
                <Link
                    to={`/projects/${id}`}
                    className="p-2 rounded-lg bg-slate-800 hover:bg-slate-700 transition-colors"
                >
                    <ArrowLeft className="w-5 h-5 text-slate-400" />
                </Link>
                <div>
                    <h1 className="text-2xl font-bold text-white">Project Settings</h1>
                    <p className="text-slate-400 mt-1">Manage configuration for {project?.name}</p>
                </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
                {/* Main Settings */}
                <div className="lg:col-span-2 space-y-6">
                    <form onSubmit={handleSave} className="glass rounded-xl p-6 space-y-6 text-slate-300">
                        <div className="space-y-4">
                            <div>
                                <label className="block text-sm font-medium text-slate-400 mb-1.5 flex items-center gap-2">
                                    <Layout className="w-4 h-4 text-indigo-400" />
                                    Project Name
                                </label>
                                <input
                                    type="text"
                                    value={formData.name}
                                    onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                                    className="w-full bg-slate-900/50 border border-slate-700/50 rounded-lg px-4 py-2.5 text-white focus:outline-none focus:ring-2 focus:ring-indigo-500/50 transition-all"
                                    placeholder="My Web App"
                                    required
                                />
                            </div>

                            <div>
                                <label className="block text-sm font-medium text-slate-400 mb-1.5 flex items-center gap-2">
                                    <Globe className="w-4 h-4 text-emerald-400" />
                                    Project URL
                                </label>
                                <input
                                    type="url"
                                    value={formData.url}
                                    onChange={(e) => setFormData({ ...formData, url: e.target.value })}
                                    className="w-full bg-slate-900/50 border border-slate-700/50 rounded-lg px-4 py-2.5 text-white focus:outline-none focus:ring-2 focus:ring-emerald-500/50 transition-all"
                                    placeholder="https://example.com"
                                    required
                                />
                            </div>
                        </div>

                        <div className="pt-4 border-t border-slate-800 flex justify-end">
                            <button
                                type="submit"
                                disabled={saving === true}
                                className={cn(
                                    "flex items-center gap-2 px-6 py-2.5 rounded-lg font-medium transition-all shadow-lg",
                                    saving === 'success'
                                        ? "bg-emerald-500 text-white"
                                        : "bg-indigo-600 hover:bg-indigo-500 text-white hover:shadow-indigo-500/20 disabled:opacity-50"
                                )}
                            >
                                {saving === 'success' ? (
                                    <>
                                        <Check className="w-4 h-4" />
                                        Changes Saved!
                                    </>
                                ) : (
                                    <>
                                        <Save className="w-4 h-4" />
                                        {saving ? 'Saving...' : 'Save Changes'}
                                    </>
                                )}
                            </button>
                        </div>
                    </form>

                    {/* Notifications Settings */}
                    <div className="glass rounded-xl p-6 space-y-6">
                        <h3 className="text-lg font-semibold text-white flex items-center gap-2">
                            <Bell className="w-5 h-5 text-indigo-400" />
                            Notification Preferences
                        </h3>

                        <div className="space-y-4">
                            <div className="flex items-center justify-between p-4 bg-slate-900/50 rounded-lg border border-slate-800">
                                <div>
                                    <p className="text-sm font-medium text-white flex items-center gap-2">
                                        Critical Alerts Only
                                        <ShieldAlert className="w-3.5 h-3.5 text-amber-500" />
                                    </p>
                                    <p className="text-xs text-slate-500 mt-0.5">Only notify for high severity issues.</p>
                                </div>
                                <button
                                    onClick={() => setFormData({ ...formData, criticalOnly: !formData.criticalOnly })}
                                    className={cn(
                                        "w-12 h-6 rounded-full transition-all relative",
                                        formData.criticalOnly ? "bg-indigo-600" : "bg-slate-700"
                                    )}
                                >
                                    <div className={cn(
                                        "absolute top-1 w-4 h-4 rounded-full bg-white transition-all",
                                        formData.criticalOnly ? "left-7" : "left-1"
                                    )} />
                                </button>
                            </div>

                            <div className="flex items-center justify-between p-4 bg-slate-900/50 rounded-lg border border-slate-800">
                                <div>
                                    <p className="text-sm font-medium text-white mb-0.5">Browser Push Notifications</p>
                                    <p className="text-xs text-slate-500">Receive real-time alerts in your browser.</p>
                                </div>
                                <button
                                    onClick={async () => {
                                        if (!formData.pushEnabled) {
                                            const granted = await requestNotificationPermission();
                                            if (!granted) return;
                                        }
                                        setFormData({ ...formData, pushEnabled: !formData.pushEnabled });
                                    }}
                                    className={cn(
                                        "w-12 h-6 rounded-full transition-all relative",
                                        formData.pushEnabled ? "bg-indigo-600" : "bg-slate-700"
                                    )}
                                >
                                    <div className={cn(
                                        "absolute top-1 w-4 h-4 rounded-full bg-white transition-all",
                                        formData.pushEnabled ? "left-7" : "left-1"
                                    )} />
                                </button>
                            </div>
                        </div>
                    </div>

                    {/* API Key Section */}
                    <div className="glass rounded-xl p-6 space-y-4">
                        <h3 className="text-lg font-semibold text-white flex items-center gap-2">
                            Credentials
                        </h3>
                        <p className="text-slate-400 text-sm">
                            Your Project ID and API Key are used to authenticate tracking requests.
                        </p>

                        <div className="space-y-3">
                            <div>
                                <label className="block text-xs font-medium text-slate-500 mb-1 uppercase tracking-wider">
                                    Project ID
                                </label>
                                <div className="flex gap-2">
                                    <input
                                        type="text"
                                        readOnly
                                        value={project?.id || ''}
                                        className="flex-1 bg-slate-900 border border-slate-700 rounded-lg px-4 py-2 text-sm text-slate-400 font-mono focus:outline-none"
                                    />
                                </div>
                            </div>

                            <div>
                                <label className="block text-xs font-medium text-slate-500 mb-1 uppercase tracking-wider">
                                    API Key
                                </label>
                                <div className="flex gap-2">
                                    <input
                                        type="password"
                                        readOnly
                                        value={project?.apiKey || ''}
                                        className="flex-1 bg-slate-900 border border-slate-700 rounded-lg px-4 py-2 text-sm text-slate-400 font-mono focus:outline-none"
                                    />
                                    <button
                                        onClick={copyApiKey}
                                        className="p-2 bg-slate-800 hover:bg-slate-700 rounded-lg text-slate-400 hover:text-white transition-all border border-slate-700"
                                    >
                                        {copied ? <Check className="w-5 h-5 text-emerald-400" /> : <Copy className="w-5 h-5" />}
                                    </button>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>

                {/* Sidebar / Dangerous Zone */}
                <div className="space-y-6">
                    <div className="glass border-red-500/20 bg-red-500/5 rounded-xl p-6 space-y-4">
                        <h3 className="text-lg font-semibold text-red-400 flex items-center gap-2">
                            <AlertTriangle className="w-5 h-5" />
                            Danger Zone
                        </h3>
                        <p className="text-slate-400 text-sm">
                            Deleting a project will permanently remove all associated metrics and alerts. This action cannot be undone.
                        </p>

                        {!showDeleteConfirm ? (
                            <button
                                onClick={() => setShowDeleteConfirm(true)}
                                className="w-full flex items-center justify-center gap-2 px-4 py-2.5 bg-red-500/10 hover:bg-red-500/20 text-red-500 border border-red-500/20 rounded-lg transition-all font-medium"
                            >
                                <Trash2 className="w-4 h-4" />
                                Delete Project
                            </button>
                        ) : (
                            <div className="space-y-3 pt-2">
                                <p className="text-white text-sm font-medium">Are you absolutely sure?</p>
                                <div className="flex gap-2">
                                    <button
                                        onClick={handleDelete}
                                        disabled={deleting}
                                        className="flex-1 px-4 py-2 bg-red-600 hover:bg-red-500 text-white rounded-lg text-sm font-medium transition-all shadow-lg shadow-red-500/20 disabled:opacity-50"
                                    >
                                        {deleting ? 'Deleting...' : 'Yes, Delete'}
                                    </button>
                                    <button
                                        onClick={() => setShowDeleteConfirm(false)}
                                        className="flex-1 px-4 py-2 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded-lg text-sm font-medium transition-all"
                                    >
                                        Cancel
                                    </button>
                                </div>
                            </div>
                        )}
                    </div>

                    <div className="glass rounded-xl p-6 space-y-4">
                        <h3 className="text-sm font-semibold text-slate-300 uppercase tracking-wider">
                            Project Status
                        </h3>
                        <div className="flex items-center justify-between p-3 bg-slate-900/50 rounded-lg border border-slate-800">
                            <span className="text-sm text-slate-400">Current Status</span>
                            <span className={cn(
                                "badge",
                                project?.status === 'active' ? 'badge-success' : 'badge-secondary'
                            )}>
                                {project?.status === 'active' ? 'Active' : 'Paused'}
                            </span>
                        </div>
                        <p className="text-xs text-slate-500">
                            You can pause or resume monitoring from the project dashboard main view.
                        </p>
                    </div>
                </div>
            </div>
        </div>
    );
};

export default ProjectSettings;
