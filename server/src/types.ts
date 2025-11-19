export type Specialty = 'AC' | 'Plumbing' | 'Electrical' | 'General';

export type JobStatus =
  | 'New'
  | 'Scheduled'
  | 'In_Progress'
  | 'Review'
  | 'Awaiting_Payment'
  | 'Completed'
  | 'Cancelled';

export type TechnicianResponseType = 'accepted' | 'declined';

export interface TechnicianResponse {
  id: string;
  job_id: string;
  technician_id?: string | null;
  technician_name?: string | null;
  response_type: TechnicianResponseType;
  reason?: string | null;
  response_at: string;
}

export interface Customer {
  id: string;
  name: string;
  phone_number: string;
  physical_address: string;
  directions_landmarks: string;
  gate_code?: string | null;
  notes?: string | null;
}

export interface Technician {
  id: string;
  name: string;
  phone_number: string;
  specialty: Specialty;
  commission_rate: number;
  active_status: boolean;
}

export interface Job {
  id: string;
  customer_id: string;
  technician_id?: string | null;
  service_rate_id?: string | null;
  status: JobStatus;
  description: string;
  quoted_price: number;
  admin_fee: number;
  tech_payout: number;
  scheduled_date: string | null;
  photo_proof_url?: string | null;
  payment_received: boolean;
  share_token: string;
  created_at: string;
  technician_accepted?: boolean;
  technician_assigned_at?: string | null;
  last_decline_reason?: string | null;
  last_decline_at?: string | null;
  response_history?: TechnicianResponse[];
}

export interface ServiceRate {
  id: string;
  name: string;
  trade_type: Specialty;
  service_area: string;
  base_price: number;
  description: string | null;
  is_active: boolean;
}

export interface FinancialSummary {
  rangeStart: string;
  rangeEnd: string;
  totalRevenue: number;
  totalTechPayout: number;
  adminNet: number;
}
