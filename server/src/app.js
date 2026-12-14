import express from 'express';
import cors from 'cors';
import authRoutes from './routes/auth.js';
import accountRoutes from './routes/accounts.js';
import partyRoutes from './routes/parties.js';
import transactionRoutes from './routes/transactions.js';
import budgetRoutes from './routes/budgets.js';
import overviewRoutes from './routes/overview.js';
import analyticsRoutes from './routes/analytics.js';
import { errorHandler, notFound } from './middleware/errorHandler.js';

const app = express();

app.use(
  cors({
    origin: process.env.CLIENT_ORIGIN || 'http://localhost:5173'
  })
);

app.use(express.json({ limit: '1mb' }));

app.get('/api/health', (req, res) =>
  res.json({
    success: true,
    data: { status: 'ok' },
    message: 'Healthy'
  })
);

app.use('/api/auth', authRoutes);
app.use('/api/accounts', accountRoutes);
app.use('/api/parties', partyRoutes);
app.use('/api/transactions', transactionRoutes);
app.use('/api/budgets', budgetRoutes);
app.use('/api/overview', overviewRoutes);
app.use('/api/analytics', analyticsRoutes);

app.use(notFound);
app.use(errorHandler);

export default app;