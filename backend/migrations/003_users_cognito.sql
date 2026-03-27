-- Ensure users table exists with cognito_id
CREATE TABLE IF NOT EXISTS users (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  cognito_id TEXT UNIQUE,
  email TEXT NOT NULL,
  name TEXT,
  trust_score INTEGER DEFAULT 65,
  last_activity TIMESTAMP DEFAULT NOW(),
  outstanding_balance NUMERIC DEFAULT 0,
  created_at TIMESTAMP DEFAULT NOW()
);

-- If users table already exists but doesn't have cognito_id column, add it
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'users' AND column_name = 'cognito_id'
  ) THEN
    ALTER TABLE users ADD COLUMN cognito_id TEXT;
  END IF;
END $$;

-- Ensure UNIQUE constraint exists on cognito_id
-- (handles case where column was added without constraint)
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint
    WHERE conname = 'users_cognito_id_key'
  ) THEN
    ALTER TABLE users ADD CONSTRAINT users_cognito_id_key UNIQUE (cognito_id);
  END IF;
END $$;
