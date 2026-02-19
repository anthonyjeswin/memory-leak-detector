import { Download, TrendingUp, TrendingDown, Minus, CheckCircle, AlertTriangle, XCircle, Lightbulb } from 'lucide-react';
import { format } from 'date-fns';
import jsPDF from 'jspdf';

const ReportViewer = ({ report, projectName }) => {
    const { summary, recommendations, timeRange, generatedAt, metricsCount } = report;

    const getTrendIcon = (change) => {
        if (change > 0) return <TrendingUp className="w-4 h-4 text-red-400" />;
        if (change < 0) return <TrendingDown className="w-4 h-4 text-emerald-400" />;
        return <Minus className="w-4 h-4 text-slate-400" />;
    };

    const getHealthStatus = () => {
        const alertCount = summary?.totalAlerts || 0;
        if (alertCount === 0) return { icon: CheckCircle, color: 'text-emerald-400', bg: 'bg-emerald-500/20', text: 'Healthy' };
        if (alertCount < 5) return { icon: AlertTriangle, color: 'text-amber-400', bg: 'bg-amber-500/20', text: 'Warning' };
        return { icon: XCircle, color: 'text-red-400', bg: 'bg-red-500/20', text: 'Critical' };
    };

    const handleDownloadPDF = () => {
        const doc = new jsPDF();

        // Header
        doc.setFontSize(20);
        doc.setTextColor(99, 102, 241);
        doc.text('Proactive Performance System Report', 20, 20);

        doc.setFontSize(12);
        doc.setTextColor(100);
        doc.text(`Project: ${projectName}`, 20, 35);
        doc.text(`Generated: ${format(generatedAt, 'MMMM d, yyyy h:mm a')}`, 20, 42);
        doc.text(`Time Range: ${timeRange}`, 20, 49);

        // Summary
        doc.setFontSize(14);
        doc.setTextColor(0);
        doc.text('Performance Summary', 20, 65);

        doc.setFontSize(11);
        doc.setTextColor(60);
        const summaryY = 75;
        doc.text(`Average Memory: ${summary?.avgMemory || 0} MB`, 25, summaryY);
        doc.text(`Peak Memory: ${summary?.peakMemory || 0} MB`, 25, summaryY + 8);
        doc.text(`Avg DOM Nodes: ${summary?.avgDomNodes || 0}`, 25, summaryY + 16);
        doc.text(`Total Alerts: ${summary?.totalAlerts || 0}`, 25, summaryY + 24);
        doc.text(`Memory Change: ${summary?.memoryChange || 0}%`, 25, summaryY + 32);

        // Recommendations
        doc.setFontSize(14);
        doc.setTextColor(0);
        doc.text('Recommendations', 20, summaryY + 50);

        doc.setFontSize(10);
        doc.setTextColor(60);
        let recY = summaryY + 60;
        (recommendations || []).forEach((rec, i) => {
            const lines = doc.splitTextToSize(`${i + 1}. ${rec}`, 170);
            doc.text(lines, 25, recY);
            recY += lines.length * 6 + 4;
        });

        doc.save(`memory-report-${projectName}-${format(generatedAt, 'yyyy-MM-dd')}.pdf`);
    };

    const health = getHealthStatus();
    const HealthIcon = health.icon;

    return (
        <div className="glass rounded-xl overflow-hidden fade-in">
            {/* Header */}
            <div className="p-5 border-b border-slate-700 bg-gradient-to-r from-indigo-500/10 to-purple-500/10">
                <div className="flex items-start justify-between">
                    <div>
                        <h2 className="text-lg font-semibold text-white">{projectName}</h2>
                        <p className="text-slate-400 text-sm mt-1">
                            {format(generatedAt, 'MMMM d, yyyy')} at {format(generatedAt, 'h:mm a')}
                        </p>
                    </div>
                    <div className="flex items-center gap-3">
                        <div className={`flex items-center gap-2 px-3 py-1.5 rounded-full ${health.bg}`}>
                            <HealthIcon className={`w-4 h-4 ${health.color}`} />
                            <span className={`text-sm font-medium ${health.color}`}>{health.text}</span>
                        </div>
                        <button
                            onClick={handleDownloadPDF}
                            className="btn btn-secondary p-2.5"
                            title="Download PDF"
                        >
                            <Download className="w-5 h-5" />
                        </button>
                    </div>
                </div>
            </div>

            {/* Stats Grid */}
            <div className="p-5 grid grid-cols-2 gap-4">
                <div className="bg-slate-800/50 rounded-xl p-4 border border-slate-700/50">
                    <p className="text-slate-400 text-xs uppercase tracking-wider">Avg Memory</p>
                    <p className="text-2xl font-bold text-white mt-1">{summary?.avgMemory || 0}<span className="text-sm font-normal text-slate-400 ml-1">MB</span></p>
                </div>
                <div className="bg-slate-800/50 rounded-xl p-4 border border-slate-700/50">
                    <p className="text-slate-400 text-xs uppercase tracking-wider">Peak Memory</p>
                    <p className="text-2xl font-bold text-white mt-1">{summary?.peakMemory || 0}<span className="text-sm font-normal text-slate-400 ml-1">MB</span></p>
                </div>
                <div className="bg-slate-800/50 rounded-xl p-4 border border-slate-700/50">
                    <p className="text-slate-400 text-xs uppercase tracking-wider">DOM Nodes</p>
                    <p className="text-2xl font-bold text-white mt-1">{summary?.avgDomNodes?.toLocaleString() || 0}</p>
                </div>
                <div className="bg-slate-800/50 rounded-xl p-4 border border-slate-700/50">
                    <div className="flex items-center justify-between">
                        <p className="text-slate-400 text-xs uppercase tracking-wider">Memory Change</p>
                        {getTrendIcon(summary?.memoryChange)}
                    </div>
                    <p className={`text-2xl font-bold mt-1 ${(summary?.memoryChange || 0) > 0 ? 'text-red-400' :
                        (summary?.memoryChange || 0) < 0 ? 'text-emerald-400' : 'text-white'
                        }`}>
                        {summary?.memoryChange > 0 ? '+' : ''}{summary?.memoryChange || 0}%
                    </p>
                </div>
            </div>

            {/* Recommendations */}
            {recommendations && recommendations.length > 0 && (
                <div className="p-5 border-t border-slate-700">
                    <h3 className="font-medium text-white flex items-center gap-2 mb-4">
                        <Lightbulb className="w-5 h-5 text-amber-400" />
                        Recommendations
                    </h3>
                    <ul className="space-y-3">
                        {recommendations.map((rec, index) => (
                            <li key={index} className="flex items-start gap-3 text-sm">
                                <span className="w-6 h-6 rounded-full bg-indigo-500/20 text-indigo-400 flex items-center justify-center flex-shrink-0 text-xs font-medium">
                                    {index + 1}
                                </span>
                                <span className="text-slate-300">{rec}</span>
                            </li>
                        ))}
                    </ul>
                </div>
            )}

            {/* Footer */}
            <div className="px-5 py-3 bg-slate-800/30 border-t border-slate-700/50 flex items-center justify-between text-xs text-slate-500">
                <span>Time range: {timeRange || '24h'}</span>
                <span>{metricsCount || 0} data points analyzed</span>
            </div>
        </div>
    );
};

export default ReportViewer;
