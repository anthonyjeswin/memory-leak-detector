/**
 * Service to handle browser push notifications for Proactive Performance alerts
 */

export const requestNotificationPermission = async () => {
    if (!('Notification' in window)) {
        console.warn('This browser does not support desktop notifications');
        return false;
    }

    if (Notification.permission === 'granted') {
        return true;
    }

    if (Notification.permission !== 'denied') {
        const permission = await Notification.requestPermission();
        return permission === 'granted';
    }

    return false;
};

export const sendNotification = (title, options = {}) => {
    if (!('Notification' in window) || Notification.permission !== 'granted') {
        return;
    }

    const defaultOptions = {
        icon: '/logo192.png', // Fallback to a default icon
        badge: '/logo192.png',
        silent: false,
        ...options
    };

    try {
        const notification = new Notification(title, defaultOptions);

        notification.onclick = function (event) {
            event.preventDefault();
            window.focus();
            if (options.url) {
                window.location.href = options.url;
            }
            notification.close();
        };
    } catch (error) {
        console.error('Error sending notification:', error);
    }
};

/**
 * Send email alert using FormSubmit
 */
const sendEmailAlert = async (email, project, alert) => {
    try {
        await fetch(`https://formsubmit.co/ajax/${email}`, {
            method: "POST",
            headers: {
                'Content-Type': 'application/json',
                'Accept': 'application/json'
            },
            body: JSON.stringify({
                _subject: `🚨 Memory Leak Alert: ${project.name}`,
                project: project.name,
                url: project.url,
                severity: alert.severity,
                message: alert.message,
                timestamp: new Date().toLocaleString(),
                _template: 'table'
            })
        });
        console.log('Email alert sent to', email);
    } catch (error) {
        console.error('Failed to send email alert:', error);
    }
};

/**
 * Listener to monitor real-time alerts for projects with push enabled
 */
import { collection, query, where, onSnapshot, orderBy, limit } from 'firebase/firestore';
import { db } from './firebase';

export const setupAlertListener = (user, projects = []) => {
    if (!user || !user.uid || projects.length === 0) return () => { };

    const userId = user.uid;
    const email = user.email;
    const emailEnabled = user.settings?.emailAlerts ?? true;
    const globalCriticalOnly = user.settings?.criticalOnly ?? false;

    // Monitor all projects to allow for email alerts even if push is disabled
    const monitoredProjectIds = projects.map(p => p.id);

    if (monitoredProjectIds.length === 0) return () => { };

    // Only listen for new alerts (created after now)
    const startTime = new Date();

    const q = query(
        collection(db, 'alerts'),
        where('userId', '==', userId),
        where('projectId', 'in', monitoredProjectIds),
        where('createdAt', '>', startTime),
        orderBy('createdAt', 'desc'),
        limit(5)
    );

    const unsubscribe = onSnapshot(q, (snapshot) => {
        snapshot.docChanges().forEach((change) => {
            if (change.type === 'added') {
                const alert = change.doc.data();
                const project = projects.find(p => p.id === alert.projectId);

                // 1. Project-Level Critical Only Filter
                // If the project allows ONLY critical alerts, we stop here for non-critical ones.
                // This applies to BOTH Push and Email.
                if (project?.settings?.criticalOnly && alert.severity !== 'HIGH') {
                    return;
                }

                // 2. Browser Notifications
                // Send if: Project Push is Enabled AND (Global Setting allows it OR It's Critical)
                const shouldSendPush = project?.settings?.pushEnabled &&
                    (!globalCriticalOnly || alert.severity === 'HIGH');

                if (shouldSendPush) {
                    sendNotification(`Proactive Performance Alert - ${project?.name || 'Project'}`, {
                        body: alert.message,
                        url: `/projects/${alert.projectId}/alerts`,
                        tag: alert.projectId
                    });
                }

                // 3. Email Alerts
                // Send if: Global Email is Enabled AND User has Email
                if (emailEnabled && email) {
                    sendEmailAlert(email, project, alert);
                }
            }
        });
    });

    return unsubscribe;
};
