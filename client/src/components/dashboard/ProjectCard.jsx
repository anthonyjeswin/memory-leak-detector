import { Link } from 'react-router-dom';
import { Activity, AlertTriangle, ChevronRight, Globe, Clock, Server, CheckCircle2 } from 'lucide-react';
import { format } from 'date-fns';
import { cn } from '../../lib/utils';

const ProjectCard = ({ project, viewMode = 'grid' }) => {
    const isActive = project.status === 'active';
    const createdDate = project.createdAt?.toDate?.() || new Date();

    const openAlerts = project.openAlertCount || 0;

    if (viewMode === 'list') {
        return (
            <Link
                to={`/projects/${project.id}`}
                className="glass-card p-4 group flex items-center gap-4 hover:bg-slate-800/80 transition-all border border-slate-800/50"
            >
                <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-indigo-500/20 to-purple-500/20 flex items-center justify-center flex-shrink-0 group-hover:scale-105 transition-transform">
                    <Activity className="w-6 h-6 text-indigo-400" />
                </div>

                <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 mb-1">
                        <h3 className="font-semibold text-white truncate group-hover:text-indigo-400 transition-colors">
                            {project.name}
                        </h3>
                        <span className={cn(
                            "badge",
                            isActive ? "badge-success" : "badge-secondary"
                        )}>
                            {isActive ? 'Active' : 'Paused'}
                        </span>
                    </div>
                    <div className="flex items-center gap-4 text-sm text-slate-400">
                        <span className="flex items-center gap-1.5 truncate">
                            <Globe className="w-3.5 h-3.5" />
                            {project.url}
                        </span>
                        <span className="flex items-center gap-1.5 hidden sm:flex">
                            <Clock className="w-3.5 h-3.5" />
                            {format(createdDate, 'MMM d')}
                        </span>
                    </div>
                </div>

                <div className="flex items-center gap-8 flex-shrink-0 hidden md:flex">
                    <div className="text-center min-w-[60px]">
                        <p className="text-lg font-bold text-white">{project.lastMemory || 0}</p>
                        <p className="text-xs text-slate-500 uppercase tracking-wider font-medium">MB</p>
                    </div>
                    <div className="text-center min-w-[60px]">
                        <p className="text-lg font-bold text-white">{project.lastDomNodes?.toLocaleString() || 0}</p>
                        <p className="text-xs text-slate-500 uppercase tracking-wider font-medium">Nodes</p>
                    </div>
                </div>

                <div className="flex items-center gap-4 flex-shrink-0 ml-4">
                    {openAlerts > 0 ? (
                        <div className="flex items-center gap-1.5 text-amber-400 bg-amber-500/10 px-2.5 py-1 rounded-full border border-amber-500/20">
                            <AlertTriangle className="w-4 h-4" />
                            <span className="font-medium text-sm">{openAlerts}</span>
                        </div>
                    ) : (
                        <div className="w-8 h-8 rounded-full bg-emerald-500/10 flex items-center justify-center border border-emerald-500/20">
                            <CheckCircle2 className="w-4 h-4 text-emerald-500" />
                        </div>
                    )}
                    <ChevronRight className="w-5 h-5 text-slate-600 group-hover:text-indigo-400 group-hover:translate-x-1 transition-all" />
                </div>
            </Link>
        );
    }

    return (
        <Link to={`/projects/${project.id}`} className="glass-card p-5 group block h-full">
            <div className="flex items-start justify-between mb-5">
                <div className="flex items-center gap-3 min-w-0">
                    <div className="w-11 h-11 rounded-xl bg-gradient-to-br from-indigo-500/20 to-purple-500/20 flex items-center justify-center group-hover:scale-110 transition-transform">
                        <Activity className="w-5 h-5 text-indigo-400" />
                    </div>
                    <div className="min-w-0">
                        <h3 className="font-semibold text-white group-hover:text-indigo-400 transition-colors truncate">
                            {project.name}
                        </h3>
                        <p className="text-slate-400 text-sm truncate max-w-[140px] opacity-80">
                            {project.url}
                        </p>
                    </div>
                </div>
                <div className={cn(
                    "w-2.5 h-2.5 rounded-full ring-2 ring-slate-900",
                    isActive ? "bg-emerald-500 animate-pulse shadow-lg shadow-emerald-500/50" : "bg-slate-600"
                )} />
            </div>

            <div className="grid grid-cols-2 gap-3 mb-5">
                <div className="bg-slate-900/40 rounded-xl p-3 border border-slate-700/30">
                    <div className="flex items-center gap-1.5 mb-1 text-slate-400">
                        <Server className="w-3.5 h-3.5" />
                        <span className="text-xs font-medium uppercase tracking-wide">Memory</span>
                    </div>
                    <p className="text-white font-bold text-lg tracking-tight">
                        {project.lastMemory || 0}
                        <span className="text-sm font-normal text-slate-500 ml-1">MB</span>
                    </p>
                </div>

                <div className="bg-slate-900/40 rounded-xl p-3 border border-slate-700/30">
                    <div className="flex items-center gap-1.5 mb-1 text-slate-400">
                        <Globe className="w-3.5 h-3.5" />
                        <span className="text-xs font-medium uppercase tracking-wide">DOM</span>
                    </div>
                    <p className="text-white font-bold text-lg tracking-tight">
                        {project.lastDomNodes?.toLocaleString() || 0}
                    </p>
                </div>
            </div>

            <div className="flex items-center justify-between pt-4 border-t border-slate-800/50">
                {openAlerts > 0 ? (
                    <div className="flex items-center gap-2 text-amber-400 bg-amber-500/5 px-2 py-0.5 rounded-md">
                        <AlertTriangle className="w-3.5 h-3.5" />
                        <span className="text-xs font-medium">
                            {openAlerts} alert{openAlerts > 1 ? 's' : ''}
                        </span>
                    </div>
                ) : (
                    <div className="flex items-center gap-1.5 text-emerald-400/80">
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        <span className="text-xs font-medium">Healthy</span>
                    </div>
                )}

                <div className="flex items-center gap-1 text-xs font-medium text-slate-500">
                    <Clock className="w-3 h-3" />
                    {format(createdDate, 'MMM d')}
                </div>
            </div>
        </Link>
    );
};

export default ProjectCard;
