import { getFirestore } from '../config/firebase.js';
import admin from '../config/firebase.js';
import { sendEmailAlert } from './emailService.js';

/**
 * Create a new alert for a project
 * @param {Object} alertData - Alert data
 * @returns {Object} Created alert
 */
export const createAlert = async (alertData) => {
    const db = getFirestore();

    try {
        const { projectId, userId, type, severity, message } = alertData;

        // Check for recent similar alerts to avoid duplicates
        const tenMinutesAgo = new Date(Date.now() - 10 * 60 * 1000);
        const existingAlerts = await db.collection('alerts')
            .where('projectId', '==', projectId)
            .where('type', '==', type)
            .where('acknowledged', '==', false)
            .where('createdAt', '>=', tenMinutesAgo)
            .limit(1)
            .get();

        if (!existingAlerts.empty) {
            // Similar unacknowledged alert exists, skip creating duplicate
            return { skipped: true, reason: 'Similar alert already exists' };
        }

        // Create the alert
        const newAlert = {
            projectId,
            userId,
            type,
            severity,
            message,
            acknowledged: false,
            createdAt: new Date()
        };

        const docRef = await db.collection('alerts').add(newAlert);

        // Update project alert count
        const projectRef = db.collection('projects').doc(projectId);
        const projectDoc = await projectRef.get();

        if (projectDoc.exists) {
            const currentCount = projectDoc.data().alertCount || 0;
            const currentOpenCount = projectDoc.data().openAlertCount || 0;
            await projectRef.update({
                alertCount: currentCount + 1,
                openAlertCount: currentOpenCount + 1
            });
        }

        console.log(`🚨 Alert created: ${severity} - ${type} - ${message}`);

        // --- EMAIL ALERT LOGIC ---
        try {
            // 1. Fetch Project & User Settings
            // Need to get the user email and settings. 
            // We can get user data from 'users' collection or Auth.
            // Let's assume user settings are in 'users/{userId}' based on previous context.

            const userDoc = await db.collection('users').doc(userId).get();
            let userSettings = {};
            let userEmail = null;

            if (userDoc.exists) {
                const userData = userDoc.data();
                userSettings = userData.settings || {};
                userEmail = userData.email;
            } else {
                // Fallback: Fetch email from Auth if not in Firestore
                const userRecord = await admin.auth().getUser(userId);
                userEmail = userRecord.email;
                // Default settings if user doc doesn't exist
                userSettings = {
                    emailAlerts: true,
                    criticalOnly: false
                };
            }

            // 2. Check Conditions
            const emailEnabled = userSettings.emailAlerts ?? true;
            const criticalOnly = userSettings.criticalOnly ?? false;

            if (emailEnabled && userEmail) {
                // Check Critical Only logic
                if (criticalOnly && severity !== 'HIGH') {
                    console.log(`Skipping email for ${severity} alert (Critical Only enabled)`);
                } else {
                    // Send Email
                    // We need project details (name, url) for the email.
                    // We already fetched projectDoc above to update alertCount.
                    const projectData = projectDoc.exists ? projectDoc.data() : { name: 'Unknown Project', url: '' };

                    await sendEmailAlert(userEmail, { name: projectData.name, url: projectData.url }, { severity, message });
                }
            }
        } catch (emailError) {
            console.error('Failed to process email alert:', emailError);
            // Don't fail the alert creation if email fails
        }
        // -------------------------

        return {
            id: docRef.id,
            ...newAlert
        };
    } catch (error) {
        console.error('Create alert error:', error);
        throw error;
    }
};

/**
 * Acknowledge multiple alerts
 * @param {string[]} alertIds - Array of alert IDs
 * @param {string} userId - User ID for authorization
 */
export const acknowledgeAlerts = async (alertIds, userId) => {
    const db = getFirestore();
    const batch = db.batch();

    try {
        for (const alertId of alertIds) {
            const alertRef = db.collection('alerts').doc(alertId);
            const alertDoc = await alertRef.get();

            if (alertDoc.exists && alertDoc.data().userId === userId && !alertDoc.data().acknowledged) {
                batch.update(alertRef, {
                    acknowledged: true,
                    acknowledgedAt: new Date()
                });

                // Decrement openAlertCount on project
                const projectRef = db.collection('projects').doc(alertDoc.data().projectId);
                batch.update(projectRef, {
                    openAlertCount: admin.firestore.FieldValue.increment(-1)
                });
            }
        }

        await batch.commit();
        return { success: true, acknowledgedCount: alertIds.length };
    } catch (error) {
        console.error('Acknowledge alerts error:', error);
        throw error;
    }
};

/**
 * Get alert statistics for a project
 * @param {string} projectId - Project ID
 * @returns {Object} Alert statistics
 */
export const getAlertStats = async (projectId) => {
    const db = getFirestore();

    try {
        const alertsSnapshot = await db.collection('alerts')
            .where('projectId', '==', projectId)
            .get();

        const alerts = alertsSnapshot.docs.map(doc => doc.data());

        const stats = {
            total: alerts.length,
            unacknowledged: alerts.filter(a => !a.acknowledged).length,
            bySeverity: {
                HIGH: alerts.filter(a => a.severity === 'HIGH').length,
                MEDIUM: alerts.filter(a => a.severity === 'MEDIUM').length,
                LOW: alerts.filter(a => a.severity === 'LOW').length
            },
            byType: {
                memory: alerts.filter(a => a.type === 'memory').length,
                dom: alerts.filter(a => a.type === 'dom').length,
                timer: alerts.filter(a => a.type === 'timer').length,
                listener: alerts.filter(a => a.type === 'listener').length
            }
        };

        return stats;
    } catch (error) {
        console.error('Get alert stats error:', error);
        throw error;
    }
};

export default { createAlert, acknowledgeAlerts, getAlertStats };
