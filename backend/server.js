import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import { pool } from './src/db/pool.js';
import { errorHandler } from './src/errors/AppError.js';
import authRoutes from './src/routes/auth.js';
import requisitionRoutes from './src/routes/requisition.js';
import workflowRoutes from './src/routes/workflow.js';
import dashboardRoutes from './src/routes/dashboard.js';
import catalogRoutes from './src/routes/catalog.js';

dotenv.config();

const app = express();
const PORT = process.env.PORT || 3000;

app.use(
  cors({
    origin: process.env.CORS_ORIGIN || 'http://localhost:5173',
    credentials: true,
  })
);
app.use(express.json());

// Health & DB connectivity check
app.get('/api/health', async (_req, res, next) => {
  try {
    await pool.query('SELECT 1');
    res.json({ status: 'ok', database: 'connected' });
  } catch (err) {
    next(err);
  }
});

// Route mounts
app.use('/api/auth', authRoutes);
app.use('/api/requisitions', requisitionRoutes);
app.use('/api/workflow', workflowRoutes);
app.use('/api/dashboard', dashboardRoutes);
app.use('/api/catalog', catalogRoutes);

// 404 fallback
app.use((_req, res) => {
  res.status(404).json({ error: 'Route not found' });
});

// Centralized error handler
app.use(errorHandler);

async function startServer() {
  try {
    await pool.query('SELECT 1');
    console.log('PostgreSQL connection verified');
    app.listen(PORT, () => {
      console.log(`Server listening on port ${PORT}`);
    });
  } catch (err) {
    console.error('Failed to connect to PostgreSQL:', err.message);
    process.exit(1);
  }
}

startServer();
