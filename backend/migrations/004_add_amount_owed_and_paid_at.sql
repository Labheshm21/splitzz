-- Add missing columns to match application code

-- 1. Add amount_owed to expense_splits (tracks how much each person owes for that split)
ALTER TABLE IF EXISTS public.expense_splits
  ADD COLUMN IF NOT EXISTS amount_owed NUMERIC NOT NULL DEFAULT 0;

-- 2. Add paid_at to settlements (tracks when settlement was actually paid)
ALTER TABLE IF EXISTS public.settlements
  ADD COLUMN IF NOT EXISTS paid_at TIMESTAMP DEFAULT now();

-- Index for settlements queries
CREATE INDEX IF NOT EXISTS idx_settlements_paid_at
  ON public.settlements (paid_at);
