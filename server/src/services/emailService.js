
/**
 * Service to handle email alerts
 */
export const sendEmailAlert = async (email, project, alert) => {
    try {
        console.log(`📧 Sending email alert to ${email}...`);

        // Use CLIENT_URL (Render env var) as Referer if available
        // Fallback to project.url, then localhost
        // FormSubmit requires a consistent Referer matching the activation domain
        const referer = process.env.CLIENT_URL || project.url || 'http://localhost:3000';

        const response = await fetch(`https://formsubmit.co/ajax/${email}`, {
            method: "POST",
            headers: {
                'Content-Type': 'application/json',
                'Accept': 'application/json',
                'Referer': referer,
                'Origin': referer
            },
            body: JSON.stringify({
                _subject: `🚨 Memory Leak Alert: ${project.name}`,
                _captcha: "false", // Disable captcha to prevent 403/interactive checks
                project: project.name,
                url: project.url,
                severity: alert.severity,
                message: alert.message,
                timestamp: new Date().toLocaleString(),
                _template: 'table'
            })
        });

        if (!response.ok) {
            throw new Error(`Email service responded with ${response.status} ${response.statusText}`);
        }

        const data = await response.json();
        console.log('✅ Email alert sent successfully:', data);
        return true;
    } catch (error) {
        console.error('❌ Failed to send email alert:', error);
        return false;
    }
};

export default { sendEmailAlert };
