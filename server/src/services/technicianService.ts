import { query } from '../db/pool.js';
import { Technician } from '../types.js';

export const listTechnicians = async (): Promise<Technician[]> => {
  const result = await query<Technician>(
    'SELECT * FROM technicians ORDER BY active_status DESC, name ASC'
  );
  return result.rows;
};

export interface UpsertTechnicianInput {
  name: string;
  phone_number: string;
  specialty: Technician['specialty'];
  commission_rate?: number;
  active_status?: boolean;
}

export const createTechnician = async (input: UpsertTechnicianInput): Promise<Technician> => {
  const result = await query<Technician>(
    `INSERT INTO technicians (name, phone_number, specialty, commission_rate, active_status)
     VALUES ($1,$2,$3,$4,$5)
     RETURNING *`,
    [
      input.name,
      input.phone_number,
      input.specialty,
      input.commission_rate ?? 0.8,
      input.active_status ?? true
    ]
  );
  return result.rows[0];
};

export const updateTechnician = async (
  id: string,
  input: Partial<UpsertTechnicianInput>
): Promise<Technician> => {
  const result = await query<Technician>(
    `UPDATE technicians
     SET name = COALESCE($2, name),
         phone_number = COALESCE($3, phone_number),
         specialty = COALESCE($4, specialty),
         commission_rate = COALESCE($5, commission_rate),
         active_status = COALESCE($6, active_status)
     WHERE id = $1
     RETURNING *`,
    [id, input.name ?? null, input.phone_number ?? null, input.specialty ?? null, input.commission_rate ?? null, input.active_status ?? null]
  );
  if (!result.rowCount) {
    throw new Error('Technician not found');
  }
  return result.rows[0];
};

export const findTechnician = async (id: string): Promise<Technician | null> => {
  const result = await query<Technician>('SELECT * FROM technicians WHERE id = $1', [id]);
  return result.rows[0] ?? null;
};
