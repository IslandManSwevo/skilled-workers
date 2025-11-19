import { Router } from 'express';
import { z } from 'zod';
import { createCustomer, listCustomers } from '../services/customerService.js';

const router = Router();

const createSchema = z.object({
  name: z.string().min(2),
  phone_number: z.string().min(8),
  physical_address: z.string().min(3),
  directions_landmarks: z.string().min(5),
  gate_code: z.string().optional().nullable(),
  notes: z.string().optional().nullable()
});

router.get('/', async (_req, res, next) => {
  try {
    const customers = await listCustomers();
    res.json(customers);
  } catch (error) {
    next(error);
  }
});

router.post('/', async (req, res, next) => {
  try {
    const payload = createSchema.parse(req.body);
    const customer = await createCustomer(payload);
    res.status(201).json(customer);
  } catch (error) {
    next(error);
  }
});

export default router;
