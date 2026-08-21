import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import authRoutes from './routes/auth.routes';
import experimentsRoutes from './routes/experiments.routes';
import attemptsRoutes from './routes/attempts.routes';
import teacherRoutes from './routes/teacher.routes';
import { errorHandler } from './middleware/errorHandler';

const app = express();

app.use(cors({ origin: process.env.CLIENT_ORIGIN || 'http://localhost:5173' }));
app.use(express.json());

app.get('/api/health', (_req, res) => res.json({ ok: true }));

app.use('/api/auth', authRoutes);
app.use('/api/experiments', experimentsRoutes);
app.use('/api/attempts', attemptsRoutes);
app.use('/api/teacher', teacherRoutes);

app.use(errorHandler);

const port = Number(process.env.PORT) || 4000;
app.listen(port, () => {
  console.log(`Chemistry Virtual Lab API listening on http://localhost:${port}`);
});
