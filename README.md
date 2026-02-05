# SPA Memory Guard

> Proactive Memory Leak Detection Tool for Single Page Applications

A full-stack web application that monitors, analyzes, and alerts developers about potential memory leaks in their Single Page Applications in real-time.

![Dashboard Preview](docs/dashboard-preview.png)

## Features

- 🔐 **User Authentication** - Secure login/signup with Firebase Auth
- 📊 **Real-time Monitoring** - Live memory usage and DOM node tracking
- 🚨 **Smart Alerts** - Automatic detection with severity levels (Low/Medium/High)
- 📈 **Historical Analysis** - Track performance trends over time
- 📄 **PDF Reports** - Generate downloadable performance reports
- 🔧 **Easy Integration** - Simple JavaScript snippet for any SPA

## Tech Stack

- **Frontend**: React + Vite + Tailwind CSS
- **Backend**: Node.js + Express
- **Database**: Firebase Firestore
- **Authentication**: Firebase Auth
- **Charts**: Recharts

## Quick Start

### Prerequisites

- Node.js 18+
- npm or yarn
- Firebase project

### 1. Clone and Install

```bash
# Install frontend dependencies
cd client
npm install

# Install backend dependencies
cd ../server
npm install
```

### 2. Configure Firebase

1. Create a Firebase project at [console.firebase.google.com](https://console.firebase.google.com)
2. Enable Authentication (Email/Password)
3. Create a Firestore database
4. Get your configuration:

**Frontend** (`client/.env`):
```env
VITE_FIREBASE_API_KEY=your_api_key
VITE_FIREBASE_AUTH_DOMAIN=your_project.firebaseapp.com
VITE_FIREBASE_PROJECT_ID=your_project_id
VITE_FIREBASE_STORAGE_BUCKET=your_project.appspot.com
VITE_FIREBASE_MESSAGING_SENDER_ID=your_sender_id
VITE_FIREBASE_APP_ID=your_app_id
```

**Backend** - Download service account key from Firebase Console:
- Go to Project Settings > Service Accounts
- Click "Generate new private key"
- Save as `server/serviceAccountKey.json`

Or set as environment variable in `server/.env`:
```env
PORT=5000
FIREBASE_PROJECT_ID=your_project_id
```

### 3. Set Up Firestore Security Rules

In Firebase Console > Firestore > Rules:

```javascript
rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {
    match /users/{userId} {
      allow read, write: if request.auth != null && request.auth.uid == userId;
    }
    
    match /projects/{projectId} {
      allow read, write: if request.auth != null && 
        resource.data.userId == request.auth.uid;
      allow create: if request.auth != null;
    }
    
    match /metrics/{metricId} {
      allow read: if request.auth != null;
      allow write: if true;
    }
    
    match /alerts/{alertId} {
      allow read, write: if request.auth != null && 
        resource.data.userId == request.auth.uid;
      allow create: if request.auth != null;
    }
    
    match /reports/{reportId} {
      allow read, write: if request.auth != null;
    }
  }
}
```

### 4. Run the Application

```bash
# Terminal 1 - Start backend
cd server
npm run dev

# Terminal 2 - Start frontend
cd client
npm run dev
```

Visit `http://localhost:5173`

## Integrating with Your SPA

### 1. Create a Project

1. Log in to the dashboard
2. Click "New Project"
3. Enter your app name and URL
4. Copy the generated API key

### 2. Add the Monitoring Script

Add to your application's HTML:

```html
<script src="https://your-cdn/spa-memory-guard.js"></script>
<script>
  SPAMemoryGuard.init({
    projectId: 'your-project-id',
    apiKey: 'your-api-key',
    endpoint: 'https://your-api.com/api/metrics',
    interval: 5000, // Send metrics every 5 seconds
    debug: false    // Set to true for console logging
  });
</script>
```

Or for development, point to your local server:

```html
<script src="/path/to/spa-memory-guard.js"></script>
<script>
  SPAMemoryGuard.init({
    projectId: 'your-project-id',
    apiKey: 'your-api-key',
    endpoint: 'http://localhost:5000/api/metrics',
    interval: 5000
  });
</script>
```

## API Endpoints

| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/api/metrics` | Receive performance metrics |
| GET | `/api/metrics/:projectId` | Get project metrics |
| GET | `/api/projects` | List user's projects |
| POST | `/api/projects` | Create new project |
| GET | `/api/analysis/:projectId` | Get leak analysis |
| GET | `/api/alerts/:projectId` | Get project alerts |
| POST | `/api/reports/:projectId/generate` | Generate report |

## Leak Detection Rules

| Issue | Threshold | Severity |
|-------|-----------|----------|
| Memory Growth | +50MB in 1 min | HIGH |
| DOM Node Growth | +1000 nodes in 30s | MEDIUM |
| High DOM Count | >10,000 nodes | MEDIUM |
| Excessive Timers | >50 active | LOW |
| Excessive Listeners | >200 active | LOW |

## Project Structure

```
memory-leak-detector/
├── client/                 # React Frontend
│   ├── src/
│   │   ├── components/     # Reusable components
│   │   ├── contexts/       # React contexts
│   │   ├── pages/          # Page components
│   │   └── services/       # API & Firebase services
│   └── package.json
│
├── server/                 # Node.js Backend
│   ├── src/
│   │   ├── config/         # Configuration
│   │   ├── middleware/     # Express middleware
│   │   ├── routes/         # API routes
│   │   └── services/       # Business logic
│   └── package.json
│
├── monitoring-script/      # Embeddable script
│   └── spa-memory-guard.js
│
└── README.md
```

## Development

```bash
# Run frontend in development
cd client && npm run dev

# Run backend in development (with nodemon)
cd server && npm run dev

# Build frontend for production
cd client && npm run build
```

## Contributing

1. Fork the repository
2. Create a feature branch
3. Commit your changes
4. Push to the branch
5. Open a Pull Request

## License

MIT License - see LICENSE file for details.
