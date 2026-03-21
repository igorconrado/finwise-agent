import express from 'express';
import cors from 'cors';
import authRoutes from './auth/auth.routes';
import uploadRoutes from './upload/upload.routes';
import analysisRoutes from './analysis/analysis.routes';
import reportRoutes from './report/report.routes';
import { errorHandler } from './middleware/error.middleware';

const app = express();

app.use(cors());
app.use(express.json());

app.get('/health', (_req, res) => {
  res.json({ status: 'ok', service: 'finwise-agent' });
});

app.use('/api/auth', authRoutes);
app.use('/api/upload', uploadRoutes);
app.use('/api/analysis', analysisRoutes);
app.use('/api/analysis', reportRoutes);

app.use(errorHandler);

export default app;
