import { query } from '../db/pool.js';
import { ServiceRate, Specialty } from '../types.js';

interface ServiceRateFilters {
  trade_type?: Specialty;
  service_area?: string;
}

export const listServiceRates = async (
  filters: ServiceRateFilters = {},
  opts: { includeInactive?: boolean } = {}
): Promise<ServiceRate[]> => {
  const clauses: string[] = [];
  const values: unknown[] = [];

  if (filters.trade_type) {
    clauses.push(`trade_type = $${values.length + 1}`);
    values.push(filters.trade_type);
  }

  if (filters.service_area) {
    clauses.push(`service_area = $${values.length + 1}`);
    values.push(filters.service_area);
  }

  if (!opts.includeInactive) {
    clauses.push(`is_active = TRUE`);
  }

  const sql = `SELECT id,
                      name,
                      trade_type,
                      service_area,
                      base_price::float8 AS base_price,
                      description,
                      is_active
               FROM service_rates
               ${clauses.length ? `WHERE ${clauses.join(' AND ')}` : ''}
               ORDER BY trade_type, service_area, base_price`;

  const result = await query<ServiceRate>(sql, values);
  return result.rows;
};

export const findServiceRateById = async (id: string): Promise<ServiceRate | null> => {
  const result = await query<ServiceRate>(
    `SELECT id,
            name,
            trade_type,
            service_area,
            base_price::float8 AS base_price,
            description,
            is_active
     FROM service_rates
     WHERE id = $1`,
    [id]
  );
  return result.rows[0] ?? null;
};

export const updateServiceRateStatus = async (id: string, isActive: boolean): Promise<ServiceRate> => {
  const result = await query<ServiceRate>(
    `UPDATE service_rates
     SET is_active = $2,
         updated_at = NOW()
     WHERE id = $1
     RETURNING id,
               name,
               trade_type,
               service_area,
               base_price::float8 AS base_price,
               description,
               is_active`,
    [id, isActive]
  );
  if (!result.rowCount) {
    throw new Error('Service rate not found');
  }
  return result.rows[0];
};
