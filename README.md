# Proactive Performance System 🛡️

> **The Enterprise-Grade Performance Guardian for modern SPAs and Multi-Page Applications.**

Proactive Performance System is a powerful, real-time diagnostic suite that helps developers identify, track, and eliminate memory leaks and UI lag in all types of web applications—from complex React/Vue/Angular SPAs to traditional Multi-Page sites.

---

## 💎 Production-Grade Features

*   **7-Day Historical Baselining**: AI-driven regression detection against a rolling performance average.
*   **UI Responsiveness (Freeze Prevention)**: Real-time "Long Task" monitoring to catch UI freezes before they happen.
*   **Browser Push Notifications**: Instant critical alerts even when the dashboard is in the background.
*   **Dedicated Alerts Feed**: Professional workspace for managing and auditing historical leak data.
*   **Automated AI Reports**: Periodic and event-driven performance audits with root-cause analysis.

---

## � Email Alerts Setup

For demo/testing, the backend can send alert emails to the user’s registered email using Gmail SMTP.

### Gmail SMTP quick setup
1. Use a Gmail account you control.
2. Turn on 2-Step Verification for that account.
3. Create a Gmail App Password.
4. Add these values to [server/.env](server/.env):

```env
SMTP_USER=yourgmail@gmail.com
SMTP_PASS=your_gmail_app_password
SMTP_FROM_NAME=Memory Guard
SMTP_FROM_EMAIL=yourgmail@gmail.com
ALERT_CC_EMAIL=yourgmail@gmail.com
```

### Notes
- The alert recipient is the registered email stored in Firestore (user email).
- Set `ALERT_CC_EMAIL` to also receive a copy of all alerts (optional, for testing/admin).
- Gmail SMTP is best for demos and small testing.
- If Gmail SMTP is not configured, the backend falls back to Resend if available.

---

## �📖 Documentation

For full technical specifications, architecture diagrams, and high-level abstracts, please refer to our dedicated documentation:

👉 **[DOCUMENTATION.md](./DOCUMENTATION.md)**

---

## 🚀 Quick Start

### 1. Setup Backend
```bash
cd server && npm install && npm run dev
```

### 2. Setup Dashboard
```bash
cd client && npm install && npm run dev
```

### 3. Integrate Agent
Add the integration script from [DOCUMENTATION.md#monitoring-integration](./DOCUMENTATION.md#monitoring-integration) to your website.

---

## 🛠️ Tech Stack

*   **Frontend**: React, Vite, Tailwind CSS, Recharts
*   **Backend**: Node.js, Express, Firebase Admin SDK
*   **Data**: Firestore (Real-time DB), Firebase Auth
*   **Hosting**: Render (Backend), Any Static Host (Frontend)

---

## 📝 License

MIT License - 2026 Proactive Performance System Inc.

cd client
npm run dev
