export type WeekNumber = 0 | 1 | 2 | 3;

export interface NudgeMeta {
  /** Server may return any week index; UI normalizes to WeekNumber where needed */
  week_number: number | null;
  sent_at: string | null;
  penalty_applied: boolean;
}

export interface TrustEvent {
  score: number | null;
  reason: string | null;
  created_at: string | null;
}

export interface ExpenseSplit {
  split_id: string;
  user_id: string;
  user_name: string | null;
  user_email: string | null;
  user_trust_score: number | null;
  amount: number;
  is_settled: boolean;
  due_date: string | null;
  nudge: NudgeMeta | null;
  trust_event: TrustEvent | null;
}

export interface Expense {
  expense_id: string;
  title: string;
  amount: number;
  created_at: string | null;
  splits: ExpenseSplit[];
}

export interface NormalizedSplitMeta {
  isOverdue: boolean;
  currentWeek: WeekNumber;
  hasPenalty: boolean;
  latestScoreChange: number | null;
}

export interface NormalizedExpenseSplit extends ExpenseSplit {
  meta: NormalizedSplitMeta;
}

export interface NormalizedExpense extends Omit<Expense, "splits"> {
  splits: NormalizedExpenseSplit[];
}

export interface ExpensesApiSuccess {
  ok: true;
  /** Matches `getExpensesWithMeta()` payload */
  expenses: Expense[];
}

export interface ExpensesApiError {
  ok: false;
  error: string;
}

export type ExpensesApiResponse = ExpensesApiSuccess | ExpensesApiError;
