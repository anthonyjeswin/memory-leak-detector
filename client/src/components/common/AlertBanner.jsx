import { AlertTriangle, X, Info, AlertCircle } from 'lucide-react';
import { doc, updateDoc } from 'firebase/firestore';
import { db } from '../../services/firebase';

const AlertBanner = ({ alert }) => {
    const getSeverityStyles = () => {
        switch (alert.severity) {
            case 'HIGH':
                return { bg: 'bg-red-500/10 border-red-500/30', icon: AlertCircle, iconColor: 'text-red-400', textColor: 'text-red-400' };
            case 'MEDIUM':
                return { bg: 'bg-amber-500/10 border-amber-500/30', icon: AlertTriangle, iconColor: 'text-amber-400', textColor: 'text-amber-400' };
            default:
                return { bg: 'bg-blue-500/10 border-blue-500/30', icon: Info, iconColor: 'text-blue-400', textColor: 'text-blue-400' };
        }
    };

    const styles = getSeverityStyles();
    const Icon = styles.icon;

    const handleDismiss = async () => {
        try {
            await updateDoc(doc(db, 'alerts', alert.id), { acknowledged: true });
        } catch (error) {
            console.error('Error dismissing alert:', error);
        }
    };

    return (
        <div className={`flex items-center gap-4 p-4 rounded-lg border ${styles.bg} fade-in ${alert.severity === 'HIGH' ? 'pulse-alert' : ''}`}>
            <Icon className={`w-5 h-5 flex-shrink-0 ${styles.iconColor}`} />
            <div className="flex-1 min-w-0">
                <p className={`font-medium ${styles.textColor}`}>{alert.message}</p>
                <p className="text-slate-400 text-sm mt-0.5">{alert.type} issue detected</p>
            </div>
            <span className={`badge ${alert.severity === 'HIGH' ? 'badge-high' : alert.severity === 'MEDIUM' ? 'badge-medium' : 'badge-low'}`}>
                {alert.severity}
            </span>
            <button onClick={handleDismiss} className="p-1 hover:bg-slate-700 rounded transition-colors">
                <X className="w-4 h-4 text-slate-400" />
            </button>
        </div>
    );
};

export default AlertBanner;
