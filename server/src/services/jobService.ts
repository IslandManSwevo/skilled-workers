import { randomBytes } from 'node:crypto';
import { query } from '../db/pool.js';
import { Job, JobStatus, TechnicianResponse } from '../types.js';
import { findTechnician } from './technicianService.js';
import { roundCurrency } from '../utils/currency.js';
import { findServiceRateById } from './serviceRateService.js';

export interface JobWithRelations extends Job {
  customer_name: string;
  customer_phone: string;
  customer_address: string;
  directions_landmarks: string;
  gate_code: string | null;
  technician_name: string | null;
  technician_phone: string | null;
  technician_specialty: string | null;
  service_rate_name: string | null;
  service_area: string | null;
  service_base_price: number | null;
  technician_accepted: boolean;
  response_history: TechnicianResponse[];
}

const baseSelect = `
  SELECT
    jobs.id,
    jobs.customer_id,
    jobs.technician_id,
    jobs.service_rate_id,
    jobs.status,
    jobs.description,
    jobs.quoted_price::float8 AS quoted_price,
    jobs.admin_fee::float8 AS admin_fee,
    jobs.tech_payout::float8 AS tech_payout,
    jobs.scheduled_date,
    jobs.photo_proof_url,
    jobs.payment_received,
    jobs.technician_accepted,
    jobs.technician_assigned_at,
    jobs.last_decline_reason,
    jobs.last_decline_at,
    jobs.created_at,
    jobs.updated_at,
    jobs.share_token,
    c.name AS customer_name,
    c.phone_number AS customer_phone,
    c.physical_address AS customer_address,
    c.directions_landmarks,
    c.gate_code,
    t.name AS technician_name,
    t.phone_number AS technician_phone,
    t.specialty AS technician_specialty,
    sr.name AS service_rate_name,
    sr.service_area,
    sr.base_price::float8 AS service_base_price,
    COALESCE(
      (
        SELECT json_agg(
          json_build_object(
            'id', tr.id,
            'job_id', tr.job_id,
            'technician_id', tr.technician_id,
            'response_type', tr.response_type,
            'reason', tr.reason,
            'response_at', tr.response_at,
            'technician_name', t2.name
          )
          ORDER BY tr.response_at DESC
        )
        FROM technician_responses tr
        LEFT JOIN technicians t2 ON t2.id = tr.technician_id
        WHERE tr.job_id = jobs.id
      ),
      '[]'::json
    ) AS response_history
  FROM jobs
  JOIN customers c ON c.id = jobs.customer_id
  LEFT JOIN technicians t ON t.id = jobs.technician_id
  LEFT JOIN service_rates sr ON sr.id = jobs.service_rate_id
`;

const normalizeResponseHistory = <T extends { response_history?: TechnicianResponse[] | null }>(row: T): T & { response_history: TechnicianResponse[] } => ({
  ...row,
  response_history: Array.isArray(row.response_history) ? row.response_history : []
});

const getJobWithRelations = async (jobId: string): Promise<JobWithRelations> => {
  const result = await query<JobWithRelations>(`${baseSelect} WHERE jobs.id = $1`, [jobId]);
  if (!result.rowCount) {
    throw new Error('Job not found');
  }
  return normalizeResponseHistory(result.rows[0]);
};

const getJobByToken = async (jobId: string, token: string) => {
  const result = await query<Job>('SELECT * FROM jobs WHERE id = $1 AND share_token = $2', [jobId, token]);
  return result.rows[0] ?? null;
};

export const listJobs = async (): Promise<JobWithRelations[]> => {
  const result = await query<JobWithRelations>(`${baseSelect} ORDER BY jobs.created_at DESC LIMIT 200`);
  return result.rows.map((row) => normalizeResponseHistory(row));
};

export interface CreateJobInput {
  customer_id: string;
  description: string;
  quoted_price?: number | null;
  scheduled_date?: string | null;
  service_rate_id?: string | null;
}

export const createJob = async (input: CreateJobInput): Promise<JobWithRelations> => {
  let quotedPrice = typeof input.quoted_price === 'number' ? input.quoted_price : null;
  if (input.service_rate_id) {
    const rate = await findServiceRateById(input.service_rate_id);
    if (!rate) {
      throw new Error('Service rate not found');
    }
    if (quotedPrice === null) {
      quotedPrice = rate.base_price;
    }
  }

  if (quotedPrice === null || Number.isNaN(quotedPrice)) {
    throw new Error('Quoted price is required');
  }

  const inserted = await query<Job>(
    `INSERT INTO jobs (customer_id, description, quoted_price, scheduled_date, service_rate_id)
     VALUES ($1,$2,$3,$4,$5)
     RETURNING *`,
    [input.customer_id, input.description, quotedPrice, input.scheduled_date ?? null, input.service_rate_id ?? null]
  );
  const job = inserted.rows[0];
  const defaultRate = 0.8;
  const price = Number(job.quoted_price);
  const adminFee = roundCurrency(price * (1 - defaultRate));
  const techPayout = roundCurrency(price - adminFee);
  await query('UPDATE jobs SET admin_fee = $2, tech_payout = $3, technician_accepted = FALSE WHERE id = $1', [job.id, adminFee, techPayout]);
  return getJobWithRelations(job.id);
};

export const assignTechnicianToJob = async (
  jobId: string,
  technicianId: string
): Promise<JobWithRelations> => {
  const technician = await findTechnician(technicianId);
  if (!technician) {
    throw new Error('Technician not found');
  }

  const jobResult = await query<Job>('SELECT * FROM jobs WHERE id = $1', [jobId]);
  if (!jobResult.rowCount) {
    throw new Error('Job not found');
  }

  const quoted = Number(jobResult.rows[0].quoted_price);
  const adminFee = roundCurrency(quoted * (1 - technician.commission_rate));
  const techPayout = roundCurrency(quoted - adminFee);
  const newShareToken = randomBytes(12).toString('hex');

  await query(
    `UPDATE jobs
     SET technician_id = $2,
         admin_fee = $3,
         tech_payout = $4,
         status = CASE WHEN status = 'New' THEN 'Scheduled' ELSE status END,
         share_token = $5,
         technician_accepted = FALSE,
         technician_assigned_at = NOW(),
         last_decline_reason = NULL,
         last_decline_at = NULL
     WHERE id = $1`,
    [jobId, technicianId, adminFee, techPayout, newShareToken]
  );

  return getJobWithRelations(jobId);
};

export interface UpdateJobInput {
  status?: JobStatus;
  quoted_price?: number;
  payment_received?: boolean;
  scheduled_date?: string | null;
}

export const updateJob = async (jobId: string, input: UpdateJobInput): Promise<JobWithRelations> => {
  await query(
    `UPDATE jobs
     SET status = COALESCE($2, status),
         quoted_price = COALESCE($3, quoted_price),
         payment_received = COALESCE($4, payment_received),
         scheduled_date = COALESCE($5, scheduled_date)
     WHERE id = $1`,
    [jobId, input.status ?? null, input.quoted_price ?? null, input.payment_received ?? null, input.scheduled_date ?? null]
  );

  return getJobWithRelations(jobId);
};

export const approvePhotoProof = async (jobId: string): Promise<JobWithRelations> => {
  await query(
    `UPDATE jobs
     SET status = CASE WHEN status = 'Review' THEN 'Awaiting_Payment' ELSE status END
     WHERE id = $1`,
    [jobId]
  );
  return getJobWithRelations(jobId);
};

export const requestNewPhotoProof = async (jobId: string): Promise<JobWithRelations> => {
  await query(
    `UPDATE jobs
     SET photo_proof_url = NULL,
         status = 'In_Progress'
     WHERE id = $1`,
    [jobId]
  );
  return getJobWithRelations(jobId);
};

export interface TechViewJob {
  id: string;
  description: string;
  job_status: JobStatus;
  customer_address: string;
  directions_landmarks: string;
  scheduled_date: string | null;
  quoted_price: number;
  photo_proof_url: string | null;
  service_rate_name: string | null;
  service_area: string | null;
  service_base_price: number | null;
  technician_accepted: boolean;
}

export const fetchJobForTech = async (jobId: string, token: string): Promise<TechViewJob | null> => {
  const result = await query<TechViewJob>(
    `SELECT jobs.id,
            jobs.description,
            jobs.status AS job_status,
            jobs.quoted_price::float8 AS quoted_price,
            jobs.scheduled_date,
            jobs.photo_proof_url,
          jobs.technician_accepted,
            c.physical_address AS customer_address,
            c.directions_landmarks,
            sr.name AS service_rate_name,
            sr.service_area,
            sr.base_price::float8 AS service_base_price
     FROM jobs
     JOIN customers c ON c.id = jobs.customer_id
     LEFT JOIN service_rates sr ON sr.id = jobs.service_rate_id
     WHERE jobs.id = $1 AND jobs.share_token = $2`,
    [jobId, token]
  );
  return result.rows[0] ?? null;
};

export const savePhotoProof = async (jobId: string, token: string, url: string): Promise<void> => {
  const job = await getJobByToken(jobId, token);
  if (!job) {
    throw new Error('Job token invalid');
  }
  await query(
    `UPDATE jobs
     SET photo_proof_url = $3,
         status = CASE WHEN status IN ('Scheduled','In_Progress') THEN 'Review' ELSE status END
     WHERE id = $1 AND share_token = $2`,
    [jobId, token, url]
  );
};

export const updateStatusAsTech = async (jobId: string, token: string, status: JobStatus): Promise<void> => {
  const allowed: JobStatus[] = ['In_Progress', 'Review', 'Awaiting_Payment', 'Completed'];
  if (!allowed.includes(status)) {
    throw new Error('Status not allowed for technicians');
  }
  const job = await getJobByToken(jobId, token);
  if (!job) {
    throw new Error('Job token invalid');
  }
  if (status === 'Completed' && !job.photo_proof_url) {
    throw new Error('Upload proof photo before completing');
  }
  await query('UPDATE jobs SET status = $3 WHERE id = $1 AND share_token = $2', [jobId, token, status]);
};

export const recordTechnicianAcceptance = async (jobId: string, token: string): Promise<void> => {
  const job = await getJobByToken(jobId, token);
  if (!job) {
    throw new Error('Job token invalid');
  }
  if (!job.technician_id) {
    throw new Error('Technician not assigned');
  }
  if (!job.technician_accepted) {
    await query('UPDATE jobs SET technician_accepted = TRUE WHERE id = $1 AND share_token = $2', [jobId, token]);
    await query(
      `INSERT INTO technician_responses (job_id, technician_id, response_type, reason)
       VALUES ($1, $2, 'accepted', NULL)`,
      [jobId, job.technician_id]
    );
  }
};

export const declineJobAsTechnician = async (jobId: string, token: string, reason: string): Promise<void> => {
  const job = await getJobByToken(jobId, token);
  if (!job) {
    throw new Error('Job token invalid');
  }
  if (!job.technician_id) {
    throw new Error('Technician not assigned');
  }
  const trimmedReason = reason.trim();
  if (!trimmedReason) {
    throw new Error('Decline reason required');
  }
  await query(
    `INSERT INTO technician_responses (job_id, technician_id, response_type, reason)
     VALUES ($1, $2, 'declined', $3)`,
    [jobId, job.technician_id, trimmedReason]
  );
  const newShareToken = randomBytes(12).toString('hex');
  await query(
    `UPDATE jobs
     SET technician_id = NULL,
         technician_accepted = FALSE,
         technician_assigned_at = NULL,
         last_decline_reason = $3,
         last_decline_at = NOW(),
         status = 'New',
         share_token = $4
     WHERE id = $1 AND share_token = $2`,
    [jobId, token, trimmedReason, newShareToken]
  );
};
