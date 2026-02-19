import { getFirestore } from '../config/firebase.js';

/**
 * Cleanup Service
 * Automatically deletes old metrics, alerts, and reports to stay within Firestore quotas.
 */
export const performDatabaseCleanup = async () => {
    const db = getFirestore();
    const now = Date.now();

    // Retention periods
    const METRICS_RETENTION_MS = 7 * 24 * 60 * 60 * 1000; // 7 days
    const GENERAL_RETENTION_MS = 30 * 24 * 60 * 60 * 1000; // 30 days

    const metricsThreshold = new Date(now - METRICS_RETENTION_MS);
    const generalThreshold = new Date(now - GENERAL_RETENTION_MS);

    console.log('🧹 Starting Database Cleanup...');

    try {
        // 1. Cleanup Metrics (> 7 days)
        await deleteOldDocuments(db, 'metrics', 'timestamp', metricsThreshold);

        // 2. Cleanup Alerts (> 30 days)
        await deleteOldDocuments(db, 'alerts', 'createdAt', generalThreshold);

        // 3. Cleanup Reports (> 30 days)
        await deleteOldDocuments(db, 'reports', 'generatedAt', generalThreshold);

        console.log('✅ Database Cleanup Completed Successfully');
    } catch (error) {
        console.error('❌ Database Cleanup Failed:', error);
    }
};

/**
 * Generic function to delete documents based on a timestamp field
 */
async function deleteOldDocuments(db, collectionName, timestampField, threshold) {
    let deletedCount = 0;
    let hasMore = true;

    while (hasMore) {
        const snapshot = await db.collection(collectionName)
            .where(timestampField, '<', threshold)
            .limit(500) // Firestore batch limit recommendation
            .get();

        if (snapshot.empty) {
            hasMore = false;
            break;
        }

        const batch = db.batch();
        snapshot.docs.forEach((doc) => {
            batch.delete(doc.ref);
            deletedCount++;
        });

        await batch.commit();

        // If we got fewer than 500, we're likely done
        if (snapshot.size < 500) {
            hasMore = false;
        }
    }

    if (deletedCount > 0) {
        console.log(`- Deleted ${deletedCount} documents from '${collectionName}'`);
    }
}

export default { performDatabaseCleanup };
