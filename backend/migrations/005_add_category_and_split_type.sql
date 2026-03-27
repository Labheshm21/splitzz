-- Add category and split_type support to expenses

ALTER TABLE IF EXISTS public.expenses
  ADD COLUMN IF NOT EXISTS category VARCHAR(50) DEFAULT 'other',
  ADD COLUMN IF NOT EXISTS split_type VARCHAR(20) DEFAULT 'equal';

ALTER TABLE IF EXISTS public.expense_splits
  ADD COLUMN IF NOT EXISTS percentage NUMERIC DEFAULT NULL;

-- Create index for category queries
CREATE INDEX IF NOT EXISTS idx_expenses_category
  ON public.expenses (category);

CREATE INDEX IF NOT EXISTS idx_expenses_split_type
  ON public.expenses (split_type);
