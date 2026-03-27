-- Phase 2: track whether overdue penalty was applied for a nudge
ALTER TABLE IF EXISTS public.nudges
  ADD COLUMN IF NOT EXISTS penalty_applied BOOLEAN NOT NULL DEFAULT FALSE;
