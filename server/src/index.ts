import express from 'express';
import helmet from 'helmet';
import cors from 'cors';
import compression from 'compression';
import morgan from 'morgan';
import path from 'node:path';
import fs from 'node:fs';
import { config } from './config.js';
import healthRouter from './routes/health.js';
import adminRouter from './routes/admin.js';
import techRouter from './routes/tech.js';
import { errorHandler } from './middleware/errorHandler.js';

const app = express();

app.use(helmet());
app.use(cors());
app.use(compression());
app.use(express.json({ limit: '1mb' }));
app.use(express.urlencoded({ extended: true }));
app.use(morgan('dev'));

const uploadsPath = path.resolve(process.cwd(), config.uploadDir);
fs.mkdirSync(uploadsPath, { recursive: true });
app.use('/uploads', express.static(uploadsPath, { maxAge: '1d' }));

app.use('/api/health', healthRouter);
app.use('/api/admin', adminRouter);
app.use('/api/tech/jobs', techRouter);

app.use((_req, res) => res.status(404).json({ error: 'Not Found' }));
app.use(errorHandler);

app.listen(config.port, () => {
  console.log(`Cool & Fix API running on port ${config.port}`); // eslint-disable-line no-console
});
