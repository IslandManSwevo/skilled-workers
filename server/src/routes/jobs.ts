import { Router, Request, Response, NextFunction } from 'express';
import { z } from 'zod';
import {
  assignTechnicianToJob,
  createJob,
  approvePhotoProof,
  requestNewPhotoProof,
  listJobs,
  updateJob
} from '../services/jobService.js';
import { createCustomer } from '../services/customerService.js';

const router = Router();

const customerInput = z.object({
  name: z.string().min(2),
  phone_number: z.string().min(8),
  physical_address: z.string().min(3),
  directions_landmarks: z.string().min(5),
  gate_code: z.string().optional().nullable(),
  notes: z.string().optional().nullable()
});

const createJobBase = z.object({
  customer_id: z.string().uuid().optional(),
  customer: customerInput.optional(),
  description: z.string().min(5),
  quoted_price: z.number().nonnegative().optional(),
  scheduled_date: z.string().datetime().optional().nullable(),
  service_rate_id: z.string().uuid().optional().nullable()
});

const createJobSchema = createJobBase.superRefine(
  (data: z.infer<typeof createJobBase>, ctx: z.RefinementCtx) => {
    if (!data.customer_id && !data.customer) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['customer'],
        message: 'Either customer_id or customer payload is required'
      });
    }
    if (typeof data.quoted_price === 'undefined' && !data.service_rate_id) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['quoted_price'],
        message: 'Provide quoted_price or pick a service rate'
      });
    }
  }
);

const assignSchema = z.object({
  technician_id: z.string().uuid()
});

const updateSchema = z.object({
  status: z
    .enum(['New', 'Scheduled', 'In_Progress', 'Review', 'Awaiting_Payment', 'Completed', 'Cancelled'])
    .optional(),
  quoted_price: z.number().nonnegative().optional(),
  payment_received: z.boolean().optional(),
  scheduled_date: z.string().datetime().optional().nullable()
});

router.get('/', async (_req: Request, res: Response, next: NextFunction) => {
  try {
    const jobs = await listJobs();
    res.json(jobs);
  } catch (error) {
    next(error);
  }
});

router.post('/', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const payload = createJobSchema.parse(req.body);
    let customerId = payload.customer_id ?? null;
    if (!customerId && payload.customer) {
      const customer = await createCustomer(payload.customer);
      customerId = customer.id;
    }
    if (!customerId) {
      throw new Error('Customer is required');
    }
    const job = await createJob({
      customer_id: customerId,
      description: payload.description,
      quoted_price: payload.quoted_price ?? null,
      scheduled_date: payload.scheduled_date ?? null,
      service_rate_id: payload.service_rate_id ?? null
    });
    res.status(201).json(job);
  } catch (error) {
    next(error);
  }
});

router.post('/:id/assign', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const payload = assignSchema.parse(req.body);
    const job = await assignTechnicianToJob(req.params.id, payload.technician_id);
    res.json(job);
  } catch (error) {
    next(error);
  }
});

router.patch('/:id', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const payload = updateSchema.parse(req.body);
    const job = await updateJob(req.params.id, payload);
    res.json(job);
  } catch (error) {
    next(error);
  }
});

router.post('/:id/approve-proof', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const job = await approvePhotoProof(req.params.id);
    res.json(job);
  } catch (error) {
    next(error);
  }
});

router.post('/:id/request-proof', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const job = await requestNewPhotoProof(req.params.id);
    res.json(job);
  } catch (error) {
    next(error);
  }
});

export default router;
