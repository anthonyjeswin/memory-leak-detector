
/**
 * Service to handle email alerts
 */
export const sendEmailAlert = async (email, project, alert) => {
    try {
        const accessKey = process.env.WEB3FORMS_ACCESS_KEY;
        if (!accessKey || accessKey === 'YOUR_ACCESS_KEY_HERE') {
            console.warn('⚠️ WEB3FORMS_ACCESS_KEY is missing or not set in .env. Email alert skipped.');
            return false;
        }

        console.log(`📧 Sending email alert via Web3Forms...`);

        const response = await fetch("https://api.web3forms.com/submit", {
            method: "POST",
            headers: {
                "Content-Type": "application/json",
                Accept: "application/json",
                // Cloudflare often challenges requests without standard browser headers
                "User-Agent": "MemoryLeakDetector/1.0",
                "Origin": project.url || "http://localhost",
                "Referer": project.url || "http://localhost"
            },
            body: JSON.stringify({
                access_key: accessKey,
                subject: `🚨 ${alert.severity} Alert: ${project.name}`,
                from_name: "Memory Guard AI",
                "Project": project.name,
                "Severity": alert.severity,
                "Message": alert.message,
                "Timestamp": new Date().toLocaleString(),
                "Project URL": project.url,
                // Web3Forms specific fields
                botcheck: false,
            }),
        });

        if (!response.ok) {
            const errorText = await response.text();
            throw new Error(`Web3Forms API Error (${response.status}): ${errorText}`);
        }

        const data = await response.json();

        if (data.success) {
            console.log('✅ Email alert sent successfully:', data);
            return true;
        } else {
            console.error('❌ Failed to send email alert:', data.message);
            return false;
        }
    } catch (error) {
        console.error('❌ Failed to send email alert:', error.message);
        return false;
    }
};

export default { sendEmailAlert };
