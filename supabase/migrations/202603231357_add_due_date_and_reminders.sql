-- Phase 1: due date + reminder tracking for automated nudges

-- Add due-date tracking to expense_splits
ALTER TABLE IF EXISTS public.expense_splits
  ADD COLUMN IF NOT EXISTS due_date TIMESTAMPTZ NULL,
  ADD COLUMN IF NOT EXISTS reminder_count INT NOT NULL DEFAULT 0;

-- Index due_date for overdue scans
CREATE INDEX IF NOT EXISTS idx_expense_splits_due_date
  ON public.expense_splits (due_date);

-- Ensure nudges table contains required fields
ALTER TABLE IF EXISTS public.nudges
  ADD COLUMN IF NOT EXISTS user_id UUID,
  ADD COLUMN IF NOT EXISTS expense_split_id UUID,
  ADD COLUMN IF NOT EXISTS week_number INT,
  ADD COLUMN IF NOT EXISTS sent_at TIMESTAMPTZ,
  ADD COLUMN IF NOT EXISTS email_content TEXT;
