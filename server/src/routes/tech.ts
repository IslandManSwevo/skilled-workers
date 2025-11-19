import { Router, Request, Response, NextFunction } from 'express';
import sharp from 'sharp';
import path from 'node:path';
import fs from 'node:fs/promises';
import {
  fetchJobForTech,
  savePhotoProof,
  updateStatusAsTech,
  recordTechnicianAcceptance,
  declineJobAsTechnician
} from '../services/jobService.js';
import { proofUpload } from '../utils/upload.js';
import { config } from '../config.js';
import { z } from 'zod';

const router = Router();

const ensureToken = (req: Request): string => {
  const token = (req.query.token as string | undefined) ?? (req.body?.token as string | undefined);
  if (!token) {
    throw new Error('Share token is required');
  }
  return token;
};

router.get('/:jobId', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const token = ensureToken(req);
    const job = await fetchJobForTech(req.params.jobId, token);
    if (!job) {
      return res.status(404).json({ error: 'Job not found' });
    }
    res.json(job);
  } catch (error) {
    next(error);
  }
});

router.post(
  '/:jobId/photo',
  proofUpload.single('photo'),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const token = ensureToken(req);
      if (!req.file) {
        return res.status(400).json({ error: 'Photo is required' });
      }
      const uploadsPath = path.resolve(process.cwd(), config.uploadDir);
      await fs.mkdir(uploadsPath, { recursive: true });
      const filename = `${req.params.jobId}-${Date.now()}.webp`;
      const targetPath = path.join(uploadsPath, filename);
      await sharp(req.file.buffer)
        .rotate()
        .resize({ width: 1600, height: 1600, fit: 'inside' })
        .webp({ quality: 72 })
        .toFile(targetPath);
      const publicUrl = `/uploads/${filename}`;
      await savePhotoProof(req.params.jobId, token, publicUrl);
      res.json({ url: publicUrl });
    } catch (error) {
      next(error);
    }
  }
);

const statusSchema = z.object({
  status: z.enum(['In_Progress', 'Review', 'Awaiting_Payment', 'Completed'])
});

const declineSchema = z.object({
  reason: z.string().min(3).max(280)
});

router.post('/:jobId/status', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const token = ensureToken(req);
    const payload = statusSchema.parse(req.body);
    await updateStatusAsTech(req.params.jobId, token, payload.status);
    res.json({ ok: true });
  } catch (error) {
    next(error);
  }
});

router.post('/:jobId/accept', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const token = ensureToken(req);
    await recordTechnicianAcceptance(req.params.jobId, token);
    res.json({ ok: true });
  } catch (error) {
    next(error);
  }
});

router.post('/:jobId/decline', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const token = ensureToken(req);
    const payload = declineSchema.parse(req.body);
    await declineJobAsTechnician(req.params.jobId, token, payload.reason);
    res.json({ ok: true });
  } catch (error) {
    next(error);
  }
});

export default router;
