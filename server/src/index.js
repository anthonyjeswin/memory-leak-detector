import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import dotenv from 'dotenv';
import rateLimit from 'express-rate-limit';

import metricsRoutes from './routes/metrics.js';
import projectsRoutes from './routes/projects.js';
import alertsRoutes from './routes/alerts.js';
import reportsRoutes from './routes/reports.js';
import analysisRoutes from './routes/analysis.js';
import { errorHandler } from './middleware/errorHandler.js';
import { initializeFirebase } from './config/firebase.js';

dotenv.config();

const app = express();
const PORT = process.env.PORT || 5000;

// Initialize Firebase Admin
initializeFirebase();

// Security middleware
app.use(helmet());
app.use(cors({
    origin: process.env.CLIENT_URL || 'http://localhost:5173',
    credentials: true
}));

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
