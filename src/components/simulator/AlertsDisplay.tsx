import React from 'react';
import { Bell, AlertTriangle, Info, AlertCircle } from 'lucide-react';
import { Alert as AlertType } from '../../services/alertService';

interface AlertsDisplayProps {
    alerts: AlertType[];
}

const AlertsDisplay: React.FC<AlertsDisplayProps> = ({ alerts }) => {
    if (alerts.length === 0) return null;

    const getSeverityStyles = (severity: AlertType['severity']) => {
        switch (severity) {
            case 'critical':
                return {
                    bg: 'bg-red-50 dark:bg-red-900/20',
                    border: 'border-red-200 dark:border-red-800',
                    text: 'text-red-900 dark:text-red-200',
                    icon: 'text-red-600 dark:text-red-400',
                    Icon: AlertCircle
                };
            case 'warning':
                return {
                    bg: 'bg-amber-50 dark:bg-amber-900/20',
                    border: 'border-amber-200 dark:border-amber-800',
                    text: 'text-amber-900 dark:text-amber-200',
                    icon: 'text-amber-600 dark:text-amber-400',
                    Icon: AlertTriangle
                };
            case 'info':
                return {
                    bg: 'bg-blue-50 dark:bg-blue-900/20',
                    border: 'border-blue-200 dark:border-blue-800',
                    text: 'text-blue-900 dark:text-blue-200',
                    icon: 'text-blue-600 dark:text-blue-400',
                    Icon: Info
                };
        }
    };

    return (
        <div className="premium-card p-6 space-y-4">
            <div className="flex items-center gap-2 mb-4">
                <Bell className="h-5 w-5 text-emerald-600 dark:text-emerald-400" />
                <h4 className="text-sm font-black uppercase tracking-widest text-slate-900 dark:text-white">
                    Alertes Agronomiques ({alerts.length})
                </h4>
            </div>

            <div className="space-y-3">
                {alerts.map((alert) => {
                    const styles = getSeverityStyles(alert.severity);
                    const IconComponent = styles.Icon;

                    return (
                        <div
                            key={alert.id}
                            className={`p-4 rounded-xl border ${styles.bg} ${styles.border}`}
                        >
                            <div className="flex items-start gap-3">
                                <IconComponent className={`h-5 w-5 ${styles.icon} shrink-0 mt-0.5`} />
                                <div className="flex-1">
                                    <h5 className={`font-bold text-sm ${styles.text}`}>
                                        {alert.title}
                                    </h5>
                                    <p className={`text-xs ${styles.text} mt-1 opacity-90`}>
                                        {alert.message}
                                    </p>
                                    {alert.actionable && alert.action && (
                                        <div className="mt-2 pt-2 border-t border-current/10">
                                            <p className={`text-xs font-bold ${styles.text} uppercase tracking-wider`}>
                                                ✓ Action recommandée
                                            </p>
                                            <p className={`text-xs ${styles.text} mt-1`}>
                                                {alert.action}
                                            </p>
                                        </div>
                                    )}
                                </div>
                            </div>
                        </div>
                    );
                })}
            </div>
        </div>
    );
};

export default AlertsDisplay;
