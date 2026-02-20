
/**
 * Service to handle email alerts
 */
export const sendEmailAlert = async (email, project, alert) => {
    try {
        const apiKey = process.env.RESEND_API_KEY;
        if (!apiKey || apiKey === 're_your_api_key_here') {
            console.warn('⚠️ RESEND_API_KEY is missing or not set in .env. Email alert skipped.');
            return false;
        }

        console.log(`📧 Sending email alert via Resend API to ${email}...`);

        const response = await fetch("https://api.resend.com/emails", {
            method: "POST",
            headers: {
                "Content-Type": "application/json",
                "Authorization": `Bearer ${apiKey}`
            },
            body: JSON.stringify({
                from: "Memory Guard <onboarding@resend.dev>",
                to: email,
                subject: `🚨 ${alert.severity} Alert: ${project.name}`,
                html: `
                    <div style="font-family: sans-serif; padding: 20px; color: #333; border: 1px solid #eee; border-radius: 8px;">
                        <h2 style="color: #d32f2f;">🚨 ${alert.severity} Memory Alert</h2>
                        <hr style="border: 0; border-top: 1px solid #eee; margin: 20px 0;">
                        <p><strong>Project:</strong> ${project.name}</p>
                        <p><strong>URL:</strong> <a href="${project.url}">${project.url}</a></p>
                        <p><strong>Issue:</strong> ${alert.message}</p>
                        <p><strong>Severity:</strong> <span style="padding: 2px 6px; background: #ffebee; color: #c62828; border-radius: 4px;">${alert.severity}</span></p>
                        <p><strong>Timestamp:</strong> ${new Date().toLocaleString()}</p>
                        <hr style="border: 0; border-top: 1px solid #eee; margin: 20px 0;">
                        <p style="font-size: 12px; color: #666;">This is an automated alert from your Memory Leak Detector system.</p>
                    </div>
                `
            })
        });

        if (!response.ok) {
            const errorData = await response.json();
            throw new Error(`Resend API Error: ${JSON.stringify(errorData)}`);
        }

        const data = await response.json();
        console.log('✅ Email alert sent successfully via Resend:', data.id);
        return true;
    } catch (error) {
        console.error('❌ Failed to send email alert via Resend:', error.message);
        return false;
    }
};

export default { sendEmailAlert };
