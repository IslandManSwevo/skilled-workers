import { Router, Request, Response, NextFunction } from 'express';
import { parseISO, startOfMonth, endOfMonth } from 'date-fns';
import { getFinancialSummary } from '../services/financialService.js';

const router = Router();

router.get('/', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const fromParam = req.query.from as string | undefined;
    const toParam = req.query.to as string | undefined;
    const start = fromParam ? parseISO(fromParam) : startOfMonth(new Date());
    const end = toParam ? parseISO(toParam) : endOfMonth(new Date());
    const data = await getFinancialSummary(start, end);
    res.json(data);
  } catch (error) {
    next(error);
  }
});

export default router;
