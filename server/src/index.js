import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import dotenv from 'dotenv';
import rateLimit from 'express-rate-limit';
import path from 'path';
import { fileURLToPath } from 'url';

import metricsRoutes from './routes/metrics.js';
import projectsRoutes from './routes/projects.js';
import alertsRoutes from './routes/alerts.js';
import reportsRoutes from './routes/reports.js';
import analysisRoutes from './routes/analysis.js';
import { errorHandler } from './middleware/errorHandler.js';
import { initializeFirebase } from './config/firebase.js';
import { initScheduler } from './services/scheduler.js';

dotenv.config();

const app = express();
const PORT = process.env.PORT || 5000;

// trust proxy is needed for express-rate-limit to work correctly on Render
app.set('trust proxy', 1);

// Initialize Firebase Admin
initializeFirebase();

// Initialize Automated AI Reporting Scheduler
initScheduler();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const publicPath = path.join(__dirname, '../public');

// Security middleware
app.use(helmet({
    crossOriginResourcePolicy: { policy: "cross-origin" }
}));
// CORS for general API
const allowedOrigins = [
    process.env.CLIENT_URL?.replace(/\/$/, ''), // Remove trailing slash if exists
    'http://localhost:5173',
    'https://proactiveperformancesystem.vercel.app'
].filter(Boolean);

const corsOptions = {
    origin: (origin, callback) => {
        // Allow requests with no origin (like mobile apps or curl requests)
        if (!origin) return callback(null, true);
        if (allowedOrigins.indexOf(origin) !== -1 || allowedOrigins.includes(origin)) {
            callback(null, true);
        } else {
            console.log('CORS Blocked for origin:', origin);
            callback(new Error('Not allowed by CORS'));
        }
    },
    credentials: true,
    allowedHeaders: ['Content-Type', 'Authorization', 'x-api-key']
};

// Permissive CORS for monitoring metrics endpoint
app.use('/api/metrics', cors((req, callback) => {
    callback(null, { origin: true }); // Allow all origins for metrics
}));

// Serve static files from public folder (like the monitoring script)
app.use(express.static(publicPath, {
    setHeaders: (res) => {
        res.set('Access-Control-Allow-Origin', '*'); // Allow all origins to load the script
        res.set('Cross-Origin-Resource-Policy', 'cross-origin'); // Fix NotSameOrigin block
    }
}));

// Apply restrictive CORS only to management API routes
const restrictiveCors = cors(corsOptions);
app.use('/api/projects', restrictiveCors);
app.use('/api/alerts', restrictiveCors);
app.use('/api/reports', restrictiveCors);
app.use('/api/analysis', restrictiveCors);

// Rate limiting
const limiter = rateLimit({
    windowMs: 15 * 60 * 1000, // 15 minutes
    max: 100, // limit each IP to 100 requests per windowMs
    message: { error: 'Too many requests, please try again later' }
});
app.use('/api/', limiter);

// Metrics endpoint has higher rate limit for monitoring data
const metricsLimiter = rateLimit({
    windowMs: 60 * 1000, // 1 minute
    max: 60, // 1 request per second average
    message: { error: 'Too many metric submissions' }
});
app.use('/api/metrics', metricsLimiter);

// Body parsing
app.use(express.json({ limit: '10kb' }));

// API Routes
app.use('/api/metrics', metricsRoutes);
app.use('/api/projects', projectsRoutes);
app.use('/api/alerts', alertsRoutes);
app.use('/api/reports', reportsRoutes);
app.use('/api/analysis', analysisRoutes);

// Health check
app.get('/api/health', (req, res) => {
    res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

// Error handling
app.use(errorHandler);

// 404 handler
app.use((req, res) => {
    res.status(404).json({ error: 'Endpoint not found' });
});

app.listen(PORT, () => {
    console.log(`🚀 Server running on port ${PORT}`);
});

export default app;
