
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

        // Use form-urlencoded as it's often more reliable for server-side submissions
        const formData = new URLSearchParams();
        formData.append("access_key", accessKey);
        formData.append("subject", `🚨 ${alert.severity} Alert: ${project.name}`);
        formData.append("from_name", "Memory Guard AI");
        formData.append("Project", project.name);
        formData.append("Severity", alert.severity);
        formData.append("Message", alert.message);
        formData.append("Timestamp", new Date().toLocaleString());
        formData.append("Project URL", project.url);
        formData.append("botcheck", "false");

        const response = await fetch("https://api.web3forms.com/submit", {
            method: "POST",
            headers: {
                "Content-Type": "application/x-www-form-urlencoded",
                "Accept": "application/json"
            },
            body: formData.toString()
        });

        if (!response.ok) {
            const errorText = await response.text();
            // If we get HTML but the status is ok, it might still have worked (Web3Forms quirk)
            // But if it's Not OK, it's a real failure
            throw new Error(`Web3Forms API Error (${response.status}): ${errorText.substring(0, 500)}`);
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
