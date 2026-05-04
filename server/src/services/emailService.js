import nodemailer from 'nodemailer';

const buildAlertHtml = (project, alert) => `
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
`;

const sendViaGmailSmtp = async(email, project, alert) => {
    const smtpUser = process.env.SMTP_USER || process.env.GMAIL_USER;
    const smtpPass = process.env.SMTP_PASS || process.env.GMAIL_APP_PASSWORD;

    if (!smtpUser || !smtpPass) {
        return false;
    }

    const fromEmail = process.env.SMTP_FROM_EMAIL || smtpUser;
    const fromName = process.env.SMTP_FROM_NAME || 'Memory Guard';
    const ccEmail = process.env.ALERT_CC_EMAIL; // Optional: CC your own email for testing

    const transporter = nodemailer.createTransport({
        service: 'gmail',
        auth: {
            user: smtpUser,
            pass: smtpPass
        }
    });

    // Build recipient list
    let toList = [email];
    if (ccEmail && ccEmail !== email) {
        toList.push(ccEmail);
    }

    console.log(`📧 Sending email alert via Gmail SMTP to ${toList.join(', ')}...`);

    await transporter.sendMail({
        from: `${fromName} <${fromEmail}>`,
        to: toList.join(', '),
        subject: `🚨 ${alert.severity} Alert: ${project.name}`,
        html: buildAlertHtml(project, alert)
    });

    console.log('✅ Email alert sent successfully via Gmail SMTP');
    return true;
};

const sendViaResend = async(email, project, alert) => {
    const apiKey = process.env.RESEND_API_KEY;
    if (!apiKey || apiKey === 're_your_api_key_here') {
        return false;
    }

    const fromName = process.env.RESEND_FROM_NAME || 'Memory Guard';
    const fromEmail = process.env.RESEND_FROM_EMAIL || 'onboarding@resend.dev';
    const fromAddress = `${fromName} <${fromEmail}>`;

    console.log(`📧 Sending email alert via Resend API to ${email}...`);

    const response = await fetch('https://api.resend.com/emails', {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${apiKey}`
        },
        body: JSON.stringify({
            from: fromAddress,
            to: email,
            subject: `🚨 ${alert.severity} Alert: ${project.name}`,
            html: buildAlertHtml(project, alert)
        })
    });

    if (!response.ok) {
        const errorData = await response.json();
        throw new Error(`Resend API Error: ${JSON.stringify(errorData)}`);
    }

    const data = await response.json();
    console.log('✅ Email alert sent successfully via Resend:', data.id);
    return true;
};

/**
 * Service to handle email alerts
 */
export const sendEmailAlert = async(email, project, alert) => {
    try {
        const gmailSent = await sendViaGmailSmtp(email, project, alert);
        if (gmailSent) {
            return true;
        }

        console.warn('⚠️ Gmail SMTP is not configured. Falling back to Resend.');
        const resendSent = await sendViaResend(email, project, alert);
        if (resendSent) {
            return true;
        }

        console.warn('⚠️ No email provider is configured. Email alert skipped.');
        return false;
    } catch (error) {
        console.error('❌ Failed to send email alert:', error.message);
        return false;
    }
};

export default { sendEmailAlert };