import { useState, useEffect } from 'react';
import { collection, query, where, orderBy, onSnapshot, limit } from 'firebase/firestore';
import { auth, db } from '../services/firebase';
import { useAuth } from '../contexts/AuthContext';
import { reportsApi } from '../services/api';

import ReportViewer from '../components/reports/ReportViewer';
import { FileText, Calendar, Filter, ChevronRight, Clock, TrendingUp, AlertTriangle, Download } from 'lucide-react';
import { format } from 'date-fns';

const Reports = () => {
    const { user } = useAuth();
    const [projects, setProjects] = useState([]);
    const [reports, setReports] = useState([]);
    const [selectedReport, setSelectedReport] = useState(null);
    const [selectedProject, setSelectedProject] = useState('all');
    const [loading, setLoading] = useState(true);
    const [generating, setGenerating] = useState(false);

    // Fetch projects for filter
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
        });

        return () => unsubscribe();
    }, [user]);

    // Fetch reports
    useEffect(() => {
        if (!user || projects.length === 0) {
            setLoading(false);
            return;
        }

        const projectIds = selectedProject === 'all'
            ? projects.map(p => p.id).slice(0, 10)
            : [selectedProject];

        if (projectIds.length === 0) {
            setLoading(false);
            return;
        }

        const reportsQuery = query(
            collection(db, 'reports'),
            where('userId', '==', user.uid),
            where('projectId', 'in', projectIds),
            orderBy('generatedAt', 'desc'),
            limit(20)
        );

        const unsubscribe = onSnapshot(reportsQuery, (snapshot) => {
            const reportsData = snapshot.docs.map(doc => ({
                id: doc.id,
                ...doc.data(),
                generatedAt: doc.data().generatedAt?.toDate?.() || new Date()
            }));
            setReports(reportsData);
            setLoading(false);
        });

        return () => unsubscribe();
    }, [user, projects, selectedProject]);

    const getProjectName = (projectId) => {
        return projects.find(p => p.id === projectId)?.name || 'Unknown Project';
    };

    const handleGenerateReport = async () => {
        if (selectedProject === 'all') {
            alert('Please select a specific project to generate a report.');
            return;
        }

        setGenerating(true);
        try {
            const response = await reportsApi.generate(selectedProject, { timeRange: '24h' });

            const newReport = response.data;
            setSelectedReport({
                ...newReport,
                generatedAt: new Date(newReport.generatedAt)
            });
            // Snapshot will pick it up, but we select it immediately
        } catch (error) {
            console.error('Error generating report:', error);
            const message = error.response?.data?.error || error.message;
            alert(message);
        } finally {
            setGenerating(false);
        }
    };

    const getSeverityColor = (score) => {
        if (score >= 80) return 'text-emerald-400';
        if (score >= 50) return 'text-amber-400';
        return 'text-red-400';
    };

    return (
        <div className="animate-fade-in space-y-6">
            <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
                <div>
                    <h1 className="text-2xl lg:text-3xl font-bold bg-gradient-to-r from-white to-slate-400 bg-clip-text text-transparent">Reports</h1>
                    <p className="text-slate-400 mt-1">View performance reports and insights</p>
                </div>

                <div className="flex items-center gap-3">
                    <div className="relative group">
                        <Filter className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400 group-focus-within:text-indigo-400 transition-colors" />
                        <select
                            value={selectedProject}
                            onChange={(e) => setSelectedProject(e.target.value)}
                            className="pl-10 pr-4 py-2.5 bg-slate-800/50 border border-slate-700 rounded-xl text-white appearance-none cursor-pointer min-w-[200px] outline-none focus:border-indigo-500 transition-colors"
                        >
                            <option value="all">All Projects</option>
                            {projects.map(project => (
                                <option key={project.id} value={project.id}>{project.name}</option>
                            ))}
                        </select>
                    </div>

                    {selectedProject !== 'all' && (
                        <button
                            onClick={handleGenerateReport}
                            disabled={generating}
                            className="btn btn-primary h-[42px] px-6"
                        >
                            {generating ? (
                                <>
                                    <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                                    Analyzing...
                                </>
                            ) : (
                                <>
                                    <TrendingUp className="w-4 h-4" />
                                    Generate Report
                                </>
                            )}
                        </button>
                    )}
                </div>
            </div>

            {/* Quick Stats - MOVED TO TOP */}
            {reports.length > 0 && (
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                    <div className="glass-card p-5 group">
                        <div className="flex items-center gap-4">
                            <div className="w-12 h-12 rounded-xl bg-indigo-500/10 flex items-center justify-center group-hover:bg-indigo-500/20 transition-colors">
                                <FileText className="w-6 h-6 text-indigo-400" />
                            </div>
                            <div>
                                <p className="text-slate-400 text-sm font-medium">Total Reports</p>
                                <p className="text-2xl font-bold text-white group-hover:text-indigo-400 transition-colors">{reports.length}</p>
                            </div>
                        </div>
                    </div>
                    <div className="glass-card p-5 group">
                        <div className="flex items-center gap-4">
                            <div className="w-12 h-12 rounded-xl bg-emerald-500/10 flex items-center justify-center group-hover:bg-emerald-500/20 transition-colors">
                                <TrendingUp className="w-6 h-6 text-emerald-400" />
                            </div>
                            <div>
                                <p className="text-slate-400 text-sm font-medium">Avg Memory</p>
                                <p className="text-2xl font-bold text-white group-hover:text-emerald-400 transition-colors">
                                    {Math.round(reports.reduce((sum, r) => sum + (r.summary?.avgMemory || 0), 0) / reports.length)} MB
                                </p>
                            </div>
                        </div>
                    </div>
                    <div className="glass-card p-5 group">
                        <div className="flex items-center gap-4">
                            <div className="w-12 h-12 rounded-xl bg-amber-500/10 flex items-center justify-center group-hover:bg-amber-500/20 transition-colors">
                                <AlertTriangle className="w-6 h-6 text-amber-400" />
                            </div>
                            <div>
                                <p className="text-slate-400 text-sm font-medium">Total Alerts</p>
                                <p className="text-2xl font-bold text-white group-hover:text-amber-400 transition-colors">
                                    {reports.reduce((sum, r) => sum + (r.summary?.totalAlerts || 0), 0)}
                                </p>
                            </div>
                        </div>
                    </div>
                </div>
            )}

            <div className="grid lg:grid-cols-2 gap-6">
                {/* Reports List */}
                <div className="space-y-4">
                    <div className="glass-card overflow-hidden flex flex-col h-[600px]">
                        <div className="p-4 border-b border-slate-700/50 flex items-center justify-between bg-slate-800/30">
                            <h2 className="font-semibold text-white flex items-center gap-2">
                                <FileText className="w-5 h-5 text-indigo-400" />
                                Recent Reports
                            </h2>
                            <span className="badge badge-secondary">{reports.length} reports</span>
                        </div>

                        <div className="flex-1 overflow-y-auto custom-scrollbar">
                            {loading ? (
                                <div className="flex items-center justify-center h-full">
                                    <div className="spinner"></div>
                                </div>
                            ) : reports.length === 0 ? (
                                <div className="h-full flex flex-col items-center justify-center p-8 text-center">
                                    <div className="w-16 h-16 rounded-full bg-slate-800/50 flex items-center justify-center mb-4">
                                        <FileText className="w-8 h-8 text-slate-500" />
                                    </div>
                                    <h3 className="font-medium text-white mb-2">No reports yet</h3>
                                    <p className="text-slate-400 text-sm max-w-[200px]">
                                        Reports are generated automatically based on your project metrics
                                    </p>
                                </div>
                            ) : (
                                <div className="divide-y divide-slate-800/50">
                                    {reports.map((report, index) => (
                                        <button
                                            key={report.id}
                                            onClick={() => setSelectedReport(report)}
                                            className={`w-full p-4 text-left hover:bg-slate-800/40 transition-all duration-200 group ${selectedReport?.id === report.id
                                                ? 'bg-indigo-500/10 border-l-4 border-l-indigo-500'
                                                : 'border-l-4 border-l-transparent'
                                                }`}
                                        >
                                            <div className="flex items-start justify-between gap-4">
                                                <div className="min-w-0 flex-1">
                                                    <h3 className={`font-medium truncate transition-colors ${selectedReport?.id === report.id ? 'text-indigo-300' : 'text-slate-200 group-hover:text-white'
                                                        }`}>
                                                        {getProjectName(report.projectId)}
                                                    </h3>
                                                    <div className="flex items-center gap-3 mt-1.5 text-xs font-medium text-slate-500 group-hover:text-slate-400 transition-colors">
                                                        <span className="flex items-center gap-1">
                                                            <Calendar className="w-3.5 h-3.5" />
                                                            {format(report.generatedAt, 'MMM d, yyyy')}
                                                        </span>
                                                        <span className="flex items-center gap-1">
                                                            <Clock className="w-3.5 h-3.5" />
                                                            {format(report.generatedAt, 'h:mm a')}
                                                        </span>
                                                    </div>
                                                </div>
                                                <div className="flex items-center gap-4">
                                                    {report.summary && (
                                                        <div className="text-right">
                                                            <span className={`text-lg font-bold tracking-tight ${getSeverityColor(100 - (report.summary.totalAlerts * 10))}`}>
                                                                {report.summary.avgMemory || 0}
                                                            </span>
                                                            <span className="text-[10px] uppercase tracking-wider text-slate-500 block font-medium">MB Avg</span>
                                                        </div>
                                                    )}
                                                    <ChevronRight className={`w-5 h-5 transition-all ${selectedReport?.id === report.id ? 'text-indigo-400 translate-x-1' : 'text-slate-600 group-hover:text-slate-400'
                                                        }`} />
                                                </div>
                                            </div>
                                        </button>
                                    ))}
                                </div>
                            )}
                        </div>
                    </div>
                </div>

                {/* Report Viewer */}
                <div className="h-[600px]">
                    {selectedReport ? (
                        <ReportViewer
                            report={selectedReport}
                            projectName={getProjectName(selectedReport.projectId)}
                        />
                    ) : (
                        <div className="glass-card h-full flex flex-col items-center justify-center p-12 text-center border-dashed border-2 border-slate-700/50 bg-slate-900/20">
                            <div className="w-20 h-20 rounded-full bg-slate-800/50 flex items-center justify-center mb-6 shadow-inner">
                                <TrendingUp className="w-10 h-10 text-slate-500" />
                            </div>
                            <h3 className="text-xl font-semibold text-white mb-2">Select a Report</h3>
                            <p className="text-slate-400 max-w-sm text-lg leading-relaxed">
                                Choose a report from the list to view detailed analytics and performance recommendations
                            </p>
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
};

export default Reports;