
/**
 * Service to handle email alerts
 */
export const sendEmailAlert = async (email, project, alert) => {
    try {
        console.log(`📧 Sending email alert to ${email}...`);

        const response = await fetch(`https://formsubmit.co/ajax/${email}`, {
            method: "POST",
            headers: {
                'Content-Type': 'application/json',
                'Accept': 'application/json',
                // Add Referer to trick FormSubmit into thinking it's a browser request from the project
                // or just to identify the source.
                'Referer': project.url || 'http://localhost:3000',
                'Origin': project.url || 'http://localhost:3000'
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
