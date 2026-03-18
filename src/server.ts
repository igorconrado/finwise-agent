import 'dotenv/config';
import express from 'express';
import authRoutes from './auth/auth.routes';
import uploadRoutes from './upload/upload.routes';
import analysisRoutes from './analysis/analysis.routes';
import reportRoutes from './report/report.routes';
import { errorHandler } from './middleware/error.middleware';

const app = express();
const PORT = process.env.PORT || 3000;

app.use(express.json());

app.get('/health', (_req, res) => {
  res.json({ status: 'ok', service: 'finwise-agent' });
});

app.use('/api/auth', authRoutes);
app.use('/api/upload', uploadRoutes);
app.use('/api/analysis', analysisRoutes);
app.use('/api/analysis', reportRoutes);

app.use(errorHandler);

app.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
});
