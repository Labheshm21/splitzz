-- Add due_date to expenses (3-day payment window)
ALTER TABLE expenses
  ADD COLUMN IF NOT EXISTS due_date TIMESTAMP;

-- Add paid_at to settlements (when the payment actually happened)
ALTER TABLE settlements
  ADD COLUMN IF NOT EXISTS paid_at TIMESTAMP DEFAULT now();

-- Backfill: set due_date = created_at + 3 days for existing expenses that have no due_date
-- (Adjust created_at column name if yours differs)
UPDATE expenses
  SET due_date = created_at + INTERVAL '3 days'
  WHERE due_date IS NULL
    AND created_at IS NOT NULL;
