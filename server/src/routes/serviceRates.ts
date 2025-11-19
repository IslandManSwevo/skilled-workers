import { Router, Request, Response, NextFunction } from 'express';
import { z } from 'zod';
import { listServiceRates, updateServiceRateStatus } from '../services/serviceRateService.js';

const router = Router();

const querySchema = z.object({
  trade_type: z.enum(['AC', 'Plumbing', 'Electrical', 'General']).optional(),
  service_area: z.string().min(2).optional(),
  includeInactive: z.literal('true').optional()
});

router.get('/', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const filters = querySchema.parse(req.query);
    const { includeInactive, ...searchFilters } = filters;
    const rates = await listServiceRates(searchFilters, { includeInactive: Boolean(includeInactive) });
    res.json(rates);
  } catch (error) {
    next(error);
  }
});

const toggleSchema = z.object({
  is_active: z.boolean()
});

router.patch('/:id/status', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const payload = toggleSchema.parse(req.body);
    const rate = await updateServiceRateStatus(req.params.id, payload.is_active);
    res.json(rate);
  } catch (error) {
    next(error);
  }
});

export default router;
