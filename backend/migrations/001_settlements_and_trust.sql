-- Run this against your PostgreSQL (AWS RDS) database

-- 1. Create settlements table
CREATE TABLE IF NOT EXISTS settlements (
  id UUID PRIMARY KEY,
  from_user UUID NOT NULL,
  to_user UUID NOT NULL,
  group_id UUID NOT NULL,
  amount NUMERIC NOT NULL,
  status TEXT DEFAULT 'completed',
  created_at TIMESTAMP DEFAULT now()
);

-- 2. Add trust-score related columns to users (if not present)
ALTER TABLE users
  ADD COLUMN IF NOT EXISTS last_activity TIMESTAMP DEFAULT now(),
  ADD COLUMN IF NOT EXISTS outstanding_balance NUMERIC DEFAULT 0;

-- 3. Index for fast lookups
CREATE INDEX IF NOT EXISTS idx_settlements_group ON settlements(group_id);
CREATE INDEX IF NOT EXISTS idx_settlements_from ON settlements(from_user);
CREATE INDEX IF NOT EXISTS idx_settlements_to ON settlements(to_user);
