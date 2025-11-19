import { query } from '../db/pool.js';
import { FinancialSummary } from '../types.js';
import { roundCurrency } from '../utils/currency.js';

export const getFinancialSummary = async (rangeStart: Date, rangeEnd: Date): Promise<FinancialSummary> => {
  const result = await query<{ revenue: string; payout: string }>(
    `SELECT COALESCE(SUM(quoted_price),0) AS revenue,
            COALESCE(SUM(tech_payout),0) AS payout
     FROM jobs
     WHERE created_at >= $1 AND created_at <= $2`,
    [rangeStart, rangeEnd]
  );
  const revenue = Number(result.rows[0]?.revenue ?? 0);
  const payout = Number(result.rows[0]?.payout ?? 0);
  return {
    rangeStart: rangeStart.toISOString(),
    rangeEnd: rangeEnd.toISOString(),
    totalRevenue: roundCurrency(revenue),
    totalTechPayout: roundCurrency(payout),
    adminNet: roundCurrency(revenue - payout)
  };
};
