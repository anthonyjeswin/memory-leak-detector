import cron from 'node-cron';
import { getFirestore } from '../config/firebase.js';
import { generateReport } from './reportService.js';
import { performDatabaseCleanup } from './cleanupService.js';

/**
 * Initializes the automated reporting schedule
 */
export const initScheduler = () => {
    // Run every 2 hours at the start of the hour
    // Pattern: 0 */2 * * *
    // Run every 12 hours
    cron.schedule('0 */12 * * *', async () => {
        console.log('🕒 Running scheduled 12-hour AI Report generation...');
        const db = getFirestore();

        try {
            // Get all active projects
            const projectsSnapshot = await db.collection('projects')
                .where('status', '==', 'active')
                .get();

            if (projectsSnapshot.empty) {
                console.log('No active projects found for scheduled reporting.');
                return;
            }

            console.log(`Found ${projectsSnapshot.size} active projects. Generating reports...`);

            for (const doc of projectsSnapshot.docs) {
                const project = doc.data();
                const projectId = doc.id;

                try {
                    await generateReport(projectId, project.userId, '12h', false);
                    console.log(`✅ Automated report generated for project: ${project.name}`);
                } catch (err) {
                    console.error(`❌ Failed to generate automated report for ${project.name}:`, err);
                }
            }
        } catch (error) {
            console.error('Error in scheduled reporting job:', error);
        }
    });

    // 2. Database Cleanup (Daily at 3:00 AM)
    cron.schedule('0 3 * * *', async () => {
        console.log('🕒 Running scheduled daily database cleanup...');
        await performDatabaseCleanup();
    });

    console.log('⏲️ Automated AI Reporting Scheduler initialized (Every 12 hours)');
    console.log('🧹 Database Cleanup Task initialized (Daily at 3 AM)');
};

export default { initScheduler };
