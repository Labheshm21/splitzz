import { getSupabaseServiceClient } from "@/lib/supabase-server";

type ExpenseRow = {
  id: string;
  title: string;
  amount: number | null;
  created_at: string | null;
};

type ExpenseSplitRow = {
  id: string;
  expense_id: string;
  user_id: string;
  amount: number | null;
  is_settled: boolean | null;
  due_date: string | null;
};

type UserRow = {
  id: string;
  name: string | null;
  email: string | null;
  trust_score: number | null;
};

type NudgeRow = {
  id: string;
  expense_split_id: string;
  week_number: number | null;
  sent_at: string | null;
  penalty_applied: boolean | null;
};

type TrustHistoryRow = {
  id: string;
  user_id: string;
  score: number | null;
  reason: string | null;
  created_at: string | null;
};

export type ExpenseSplitMeta = {
  split_id: string;
  user_id: string;
  user_name: string | null;
  user_email: string | null;
  user_trust_score: number | null;
  amount: number;
  is_settled: boolean;
  due_date: string | null;
  nudge: {
    week_number: number | null;
    sent_at: string | null;
    penalty_applied: boolean;
  } | null;
  trust_event: {
    score: number | null;
    reason: string | null;
    created_at: string | null;
  } | null;
};

export type ExpenseWithMeta = {
  expense_id: string;
  title: string;
  amount: number;
  created_at: string | null;
  splits: ExpenseSplitMeta[];
};

function getLatestNudgeBySplit(nudges: NudgeRow[]): Map<string, NudgeRow> {
  const latestBySplit = new Map<string, NudgeRow>();

  for (const nudge of nudges) {
    const current = latestBySplit.get(nudge.expense_split_id);
    if (!current) {
      latestBySplit.set(nudge.expense_split_id, nudge);
      continue;
    }

    const currentWeek = current.week_number ?? -1;
    const nextWeek = nudge.week_number ?? -1;
    if (nextWeek > currentWeek) {
      latestBySplit.set(nudge.expense_split_id, nudge);
      continue;
    }

    if (nextWeek === currentWeek) {
      const currentTime = new Date(current.sent_at ?? 0).getTime();
      const nextTime = new Date(nudge.sent_at ?? 0).getTime();
      if (nextTime > currentTime) {
        latestBySplit.set(nudge.expense_split_id, nudge);
      }
    }
  }

  return latestBySplit;
}

function getLatestTrustEventByUser(
  historyRows: TrustHistoryRow[]
): Map<string, TrustHistoryRow> {
  const latestByUser = new Map<string, TrustHistoryRow>();

  for (const row of historyRows) {
    const current = latestByUser.get(row.user_id);
    if (!current) {
      latestByUser.set(row.user_id, row);
      continue;
    }

    const currentTime = new Date(current.created_at ?? 0).getTime();
    const nextTime = new Date(row.created_at ?? 0).getTime();
    if (nextTime > currentTime) {
      latestByUser.set(row.user_id, row);
    }
  }

  return latestByUser;
}

export async function getExpensesWithMeta(): Promise<ExpenseWithMeta[]> {
  const supabase = getSupabaseServiceClient();

  const { data: expensesData, error: expensesError } = await supabase
    .from("expenses")
    .select("id, title, amount, created_at")
    .order("created_at", { ascending: false });

  if (expensesError) {
    throw new Error(`Failed to fetch expenses: ${expensesError.message}`);
  }

  const expenses = (expensesData ?? []) as ExpenseRow[];
  if (expenses.length === 0) return [];

  const expenseIds = expenses.map((e) => e.id);

  const { data: splitsData, error: splitsError } = await supabase
    .from("expense_splits")
    .select("id, expense_id, user_id, amount, is_settled, due_date")
    .in("expense_id", expenseIds);

  if (splitsError) {
    throw new Error(`Failed to fetch expense splits: ${splitsError.message}`);
  }

  const splits = (splitsData ?? []) as ExpenseSplitRow[];
  const splitIds = splits.map((s) => s.id);
  const userIds = [...new Set(splits.map((s) => s.user_id))];

  const [{ data: usersData, error: usersError }, { data: nudgesData, error: nudgesError }, { data: trustData, error: trustError }] =
    await Promise.all([
      userIds.length
        ? supabase
            .from("users")
            .select("id, name, email, trust_score")
            .in("id", userIds)
        : Promise.resolve({ data: [], error: null }),
      splitIds.length
        ? supabase
            .from("nudges")
            .select("id, expense_split_id, week_number, sent_at, penalty_applied")
            .in("expense_split_id", splitIds)
        : Promise.resolve({ data: [], error: null }),
      userIds.length
        ? supabase
            .from("trust_score_history")
            .select("id, user_id, score, reason, created_at")
            .in("user_id", userIds)
        : Promise.resolve({ data: [], error: null }),
    ]);

  if (usersError) {
    throw new Error(`Failed to fetch users: ${usersError.message}`);
  }
  if (nudgesError) {
    throw new Error(`Failed to fetch nudges: ${nudgesError.message}`);
  }
  if (trustError) {
    throw new Error(`Failed to fetch trust score history: ${trustError.message}`);
  }

  const users = (usersData ?? []) as UserRow[];
  const nudges = (nudgesData ?? []) as NudgeRow[];
  const trustHistory = (trustData ?? []) as TrustHistoryRow[];

  const usersById = new Map(users.map((u) => [u.id, u]));
  const latestNudgeBySplit = getLatestNudgeBySplit(nudges);
  const latestTrustEventByUser = getLatestTrustEventByUser(trustHistory);

  const splitsByExpense = new Map<string, ExpenseSplitMeta[]>();

  for (const split of splits) {
    const user = usersById.get(split.user_id);
    const latestNudge = latestNudgeBySplit.get(split.id);
    const latestTrust = latestTrustEventByUser.get(split.user_id);

    const splitMeta: ExpenseSplitMeta = {
      split_id: split.id,
      user_id: split.user_id,
      user_name: user?.name ?? null,
      user_email: user?.email ?? null,
      user_trust_score: user?.trust_score ?? null,
      amount: split.amount ?? 0,
      is_settled: split.is_settled ?? false,
      due_date: split.due_date,
      nudge: latestNudge
        ? {
            week_number: latestNudge.week_number,
            sent_at: latestNudge.sent_at,
            penalty_applied: latestNudge.penalty_applied ?? false,
          }
        : null,
      trust_event: latestTrust
        ? {
            score: latestTrust.score,
            reason: latestTrust.reason,
            created_at: latestTrust.created_at,
          }
        : null,
    };

    const expenseSplits = splitsByExpense.get(split.expense_id) ?? [];
    expenseSplits.push(splitMeta);
    splitsByExpense.set(split.expense_id, expenseSplits);
  }

  return expenses.map((expense) => ({
    expense_id: expense.id,
    title: expense.title,
    amount: expense.amount ?? 0,
    created_at: expense.created_at,
    splits: splitsByExpense.get(expense.id) ?? [],
  }));
}
