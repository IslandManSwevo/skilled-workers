import { Router } from 'express';
import { requireAdmin } from '../middleware/adminAuth.js';
import customersRouter from './customers.js';
import techniciansRouter from './technicians.js';
import jobsRouter from './jobs.js';
import financialsRouter from './financials.js';
import serviceRatesRouter from './serviceRates.js';

const router = Router();

router.use(requireAdmin);
router.use('/customers', customersRouter);
router.use('/technicians', techniciansRouter);
router.use('/jobs', jobsRouter);
router.use('/financials', financialsRouter);
router.use('/service-rates', serviceRatesRouter);

export default router;
