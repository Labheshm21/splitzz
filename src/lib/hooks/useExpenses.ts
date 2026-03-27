"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import type {
  Expense,
  ExpensesApiResponse,
  NormalizedExpense,
  NormalizedExpenseSplit,
  WeekNumber,
} from "@/types/expense";

const MS_PER_DAY = 1000 * 60 * 60 * 24;

function getWeekFromDaysOverdue(daysOverdue: number): WeekNumber {
  if (daysOverdue < 0) return 0;
  if (daysOverdue < 7) return 1;
  if (daysOverdue < 14) return 2;
  return 3;
}

function getCurrentWeek(dueDate: string | null, nudgeWeek: number | null): WeekNumber {
  if (typeof nudgeWeek === "number") {
    if (nudgeWeek >= 3) return 3;
    if (nudgeWeek === 2) return 2;
    if (nudgeWeek === 1) return 1;
  }

  if (!dueDate) return 0;
  const nowMs = Date.now();
  const dueMs = new Date(dueDate).getTime();
  const daysOverdue = Math.floor((nowMs - dueMs) / MS_PER_DAY);
  return getWeekFromDaysOverdue(daysOverdue);
}

function getLatestScoreChange(reason: string | null): number | null {
  if (!reason) return null;

  if (reason === "overdue_3_weeks") return -25;

  const inlineDelta = reason.match(/(-?\d+)/);
  if (inlineDelta) {
    const parsed = Number.parseInt(inlineDelta[1], 10);
    return Number.isNaN(parsed) ? null : parsed;
  }

  return null;
}

function normalizeSplit(split: Expense["splits"][number]): NormalizedExpenseSplit {
  const currentWeek = getCurrentWeek(split.due_date, split.nudge?.week_number ?? null);
  const isOverdue = currentWeek > 0 && !split.is_settled;
  const hasPenalty = Boolean(split.nudge?.penalty_applied);
  const latestScoreChange = getLatestScoreChange(split.trust_event?.reason ?? null);

  return {
    ...split,
    meta: {
      isOverdue,
      currentWeek,
      hasPenalty,
      latestScoreChange,
    },
  };
}

function normalizeExpenses(expenses: Expense[]): NormalizedExpense[] {
  return expenses.map((expense) => ({
    ...expense,
    splits: expense.splits.map(normalizeSplit),
  }));
}

export function useExpenses() {
  const [expenses, setExpenses] = useState<NormalizedExpense[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);

  const fetchExpenses = useCallback(async () => {
    setLoading(true);
    setError(null);

    try {
      const response = await fetch("/api/expenses", {
        method: "GET",
        headers: { "Content-Type": "application/json" },
        cache: "no-store",
      });

      const payload = (await response.json()) as ExpensesApiResponse;

      if (!response.ok || !payload.ok) {
        const message =
          "error" in payload ? payload.error : "Failed to fetch expenses metadata";
        throw new Error(message);
      }

      const normalized = normalizeExpenses(payload.expenses);
      setExpenses(normalized);
    } catch (err) {
      const message =
        err instanceof Error ? err.message : "Unknown expenses fetch error";
      setError(message);
      setExpenses([]);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void fetchExpenses();
  }, [fetchExpenses]);

  return useMemo(
    () => ({
      expenses,
      loading,
      error,
      refetch: fetchExpenses,
    }),
    [expenses, loading, error, fetchExpenses]
  );
}
