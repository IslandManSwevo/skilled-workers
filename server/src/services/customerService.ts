import { query } from '../db/pool.js';
import { Customer } from '../types.js';

export const listCustomers = async (): Promise<Customer[]> => {
  const result = await query<Customer>(
    'SELECT * FROM customers ORDER BY created_at DESC LIMIT 200'
  );
  return result.rows;
};

export interface CreateCustomerInput {
  name: string;
  phone_number: string;
  physical_address: string;
  directions_landmarks: string;
  gate_code?: string | null;
  notes?: string | null;
}

export const createCustomer = async (input: CreateCustomerInput): Promise<Customer> => {
  const result = await query<Customer>(
    `INSERT INTO customers (name, phone_number, physical_address, directions_landmarks, gate_code, notes)
     VALUES ($1,$2,$3,$4,$5,$6)
     RETURNING *`,
    [
      input.name,
      input.phone_number,
      input.physical_address,
      input.directions_landmarks,
      input.gate_code ?? null,
      input.notes ?? null
    ]
  );
  return result.rows[0];
};
