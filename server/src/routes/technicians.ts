import { Router, Request, Response, NextFunction } from 'express';
import { z } from 'zod';
import { createTechnician, listTechnicians, updateTechnician } from '../services/technicianService.js';

const router = Router();

const baseSchema = z.object({
  name: z.string().min(2),
  phone_number: z.string().min(8),
  specialty: z.enum(['AC', 'Plumbing', 'Electrical', 'General']).default('General'),
  commission_rate: z.number().min(0.1).max(1).optional(),
  active_status: z.boolean().optional()
});

router.get('/', async (_req: Request, res: Response, next: NextFunction) => {
  try {
    const technicians = await listTechnicians();
    res.json(technicians);
  } catch (error) {
    next(error);
  }
});

router.post('/', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const payload = baseSchema.parse(req.body);
    const technician = await createTechnician(payload);
    res.status(201).json(technician);
  } catch (error) {
    next(error);
  }
});

router.patch('/:id', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const payload = baseSchema.partial().parse(req.body);
    const technician = await updateTechnician(req.params.id, payload);
    res.json(technician);
  } catch (error) {
    next(error);
  }
});

export default router;
