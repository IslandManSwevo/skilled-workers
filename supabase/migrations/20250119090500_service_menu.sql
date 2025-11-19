CREATE TABLE IF NOT EXISTS service_rates (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name TEXT NOT NULL,
    trade_type tech_specialty NOT NULL DEFAULT 'General',
    service_area TEXT NOT NULL,
    base_price NUMERIC(10,2) NOT NULL DEFAULT 0,
    description TEXT,
    is_active BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    CONSTRAINT service_rates_unique UNIQUE (name, trade_type, service_area)
);

DROP TRIGGER IF EXISTS service_rates_updated_at ON service_rates;
CREATE TRIGGER service_rates_updated_at
BEFORE UPDATE ON service_rates
FOR EACH ROW
EXECUTE FUNCTION set_updated_at();

ALTER TABLE jobs
  ADD COLUMN IF NOT EXISTS service_rate_id UUID REFERENCES service_rates(id);
ALTER TABLE jobs
  ADD COLUMN IF NOT EXISTS technician_accepted BOOLEAN NOT NULL DEFAULT FALSE;

CREATE INDEX IF NOT EXISTS idx_service_rates_trade ON service_rates(trade_type);
CREATE INDEX IF NOT EXISTS idx_service_rates_area ON service_rates(service_area);
CREATE INDEX IF NOT EXISTS idx_jobs_service_rate ON jobs(service_rate_id);

INSERT INTO service_rates (name, trade_type, service_area, base_price, description)
VALUES
    ('AC Diagnostic', 'AC', 'Nassau City', 80, 'In-town visit including travel and 30 min inspection.'),
    ('AC Diagnostic', 'AC', 'Out of Town/East End', 120, 'Covers long drive plus full diagnostic.'),
    ('Plumbing Leak Assessment', 'Plumbing', 'Nassau City', 90, 'Leak hunt, includes first hour on site.'),
    ('On-Site Assessment', 'General', 'All Islands', 0, 'Free/nominal visit for complex scopes.')
ON CONFLICT (name, trade_type, service_area) DO NOTHING;
