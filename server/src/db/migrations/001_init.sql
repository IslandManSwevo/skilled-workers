CREATE EXTENSION IF NOT EXISTS "pgcrypto";

DO $$
BEGIN
    IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'job_status') THEN
        CREATE TYPE job_status AS ENUM (
            'New',
            'Scheduled',
            'In_Progress',
            'Review',
            'Awaiting_Payment',
            'Completed',
            'Cancelled'
        );
    END IF;
END$$;

DO $$
BEGIN
    IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'tech_specialty') THEN
        CREATE TYPE tech_specialty AS ENUM ('AC','Plumbing','Electrical','General');
    END IF;
END$$;

CREATE TABLE IF NOT EXISTS users (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    email TEXT UNIQUE NOT NULL,
    password_hash TEXT NOT NULL,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS technicians (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name TEXT NOT NULL,
    phone_number TEXT NOT NULL,
    specialty tech_specialty NOT NULL DEFAULT 'General',
    commission_rate NUMERIC(5,2) NOT NULL DEFAULT 0.80,
    active_status BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS customers (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name TEXT NOT NULL,
    phone_number TEXT NOT NULL,
    physical_address TEXT NOT NULL,
    directions_landmarks TEXT NOT NULL,
    gate_code TEXT,
    notes TEXT,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS jobs (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    customer_id UUID REFERENCES customers(id) ON DELETE CASCADE,
    technician_id UUID REFERENCES technicians(id),
    status job_status NOT NULL DEFAULT 'New',
    description TEXT NOT NULL,
    quoted_price NUMERIC(10,2) NOT NULL DEFAULT 0,
    admin_fee NUMERIC(10,2) NOT NULL DEFAULT 0,
    tech_payout NUMERIC(10,2) NOT NULL DEFAULT 0,
    scheduled_date TIMESTAMPTZ,
    photo_proof_url TEXT,
    payment_received BOOLEAN NOT NULL DEFAULT FALSE,
    share_token TEXT NOT NULL DEFAULT encode(gen_random_bytes(12), 'hex'),
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE OR REPLACE FUNCTION set_updated_at()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS jobs_updated_at ON jobs;
CREATE TRIGGER jobs_updated_at
BEFORE UPDATE ON jobs
FOR EACH ROW
EXECUTE FUNCTION set_updated_at();

CREATE INDEX IF NOT EXISTS idx_jobs_status ON jobs(status);
CREATE INDEX IF NOT EXISTS idx_jobs_technician ON jobs(technician_id);
CREATE INDEX IF NOT EXISTS idx_jobs_share_token ON jobs(share_token);
