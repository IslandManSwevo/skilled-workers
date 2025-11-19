DO $$
BEGIN
    IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'technician_response_type') THEN
        CREATE TYPE technician_response_type AS ENUM ('accepted', 'declined');
    END IF;
END$$;

CREATE TABLE IF NOT EXISTS technician_responses (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    job_id UUID NOT NULL REFERENCES jobs(id) ON DELETE CASCADE,
    technician_id UUID REFERENCES technicians(id),
    response_type technician_response_type NOT NULL,
    reason TEXT,
    response_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

ALTER TABLE technician_responses
  ADD CONSTRAINT technician_responses_reason_check CHECK (
    (response_type = 'declined' AND reason IS NOT NULL AND length(trim(reason)) > 0)
    OR response_type = 'accepted'
  );

CREATE INDEX IF NOT EXISTS idx_technician_responses_job ON technician_responses(job_id);
CREATE INDEX IF NOT EXISTS idx_technician_responses_tech ON technician_responses(technician_id);

INSERT INTO technician_responses (job_id, technician_id, response_type, reason, response_at)
SELECT id, technician_id, 'declined', last_decline_reason, COALESCE(last_decline_at, NOW())
FROM jobs
WHERE last_decline_reason IS NOT NULL AND last_decline_reason <> '';
