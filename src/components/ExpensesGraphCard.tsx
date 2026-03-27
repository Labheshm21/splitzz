"use client";

import { useMemo } from "react";
import { useStore } from "@/lib/store";
import {
  ArcElement,
  CategoryScale,
  Chart as ChartJS,
  Legend,
  LineElement,
  LinearScale,
  PointElement,
  Tooltip,
} from "chart.js";
import { Doughnut, Line } from "react-chartjs-2";

ChartJS.register(
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  ArcElement,
  Tooltip,
  Legend
);

const CATEGORY_LABELS: Record<string, string> = {
  food: "Food",
  transport: "Transport",
  entertainment: "Entertainment",
  utilities: "Utilities",
  rent: "Rent",
  shopping: "Shopping",
  travel: "Travel",
  other: "Other",
};

function getDateKey(date: Date) {
  return date.toISOString().slice(0, 10);
}

export function ExpensesGraphCard() {
  const { expenses, activeGroupId } = useStore();

  const groupExpenses = useMemo(
    () => expenses.filter((expense) => expense.groupId === activeGroupId),
    [expenses, activeGroupId]
  );

  const { trendLabels, trendValues } = useMemo(() => {
    const now = new Date();
    const dayKeys = Array.from({ length: 7 }).map((_, index) => {
      const d = new Date(now);
      d.setDate(now.getDate() - (6 - index));
      return getDateKey(d);
    });

    const totals = new Map(dayKeys.map((key) => [key, 0]));
    for (const expense of groupExpenses) {
      const key = getDateKey(new Date(expense.date));
      if (totals.has(key)) {
        totals.set(key, (totals.get(key) ?? 0) + expense.amount);
      }
    }

    return {
      trendLabels: dayKeys.map((key) =>
        new Date(key).toLocaleDateString("en-US", { weekday: "short" })
      ),
      trendValues: dayKeys.map((key) => Number((totals.get(key) ?? 0).toFixed(2))),
    };
  }, [groupExpenses]);

  const { categoryLabels, categoryValues } = useMemo(() => {
    const categoryTotals = new Map<string, number>();
    for (const expense of groupExpenses) {
      categoryTotals.set(
        expense.category,
        (categoryTotals.get(expense.category) ?? 0) + expense.amount
      );
    }

    const entries = Array.from(categoryTotals.entries())
      .sort((a, b) => b[1] - a[1])
      .slice(0, 5);

    return {
      categoryLabels: entries.map(([category]) => CATEGORY_LABELS[category] ?? category),
      categoryValues: entries.map(([, value]) => Number(value.toFixed(2))),
    };
  }, [groupExpenses]);

  return (
    <div className="rounded-xl border border-border/50 bg-card/50 p-5">
      <div className="mb-4">
        <h3 className="text-sm font-semibold text-foreground">Expense Tracking Dashboard</h3>
        <p className="text-xs text-muted-foreground">
          7-day spending trend and top category split for this group.
        </p>
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        <div className="rounded-lg border border-border/50 bg-secondary/20 p-3">
          <p className="mb-2 text-xs font-medium text-muted-foreground">Daily Spend (Last 7 Days)</p>
          <div className="h-52">
            <Line
              data={{
                labels: trendLabels,
                datasets: [
                  {
                    label: "Spend",
                    data: trendValues,
                    borderColor: "rgba(34, 197, 94, 0.9)",
                    backgroundColor: "rgba(34, 197, 94, 0.15)",
                    tension: 0.35,
                    fill: true,
                  },
                ],
              }}
              options={{
                responsive: true,
                maintainAspectRatio: false,
                plugins: {
                  legend: { display: false },
                },
                scales: {
                  x: {
                    grid: { color: "rgba(255,255,255,0.06)" },
                    ticks: { color: "rgba(255,255,255,0.75)" },
                  },
                  y: {
                    grid: { color: "rgba(255,255,255,0.06)" },
                    ticks: { color: "rgba(255,255,255,0.75)" },
                  },
                },
              }}
            />
          </div>
        </div>

        <div className="rounded-lg border border-border/50 bg-secondary/20 p-3">
          <p className="mb-2 text-xs font-medium text-muted-foreground">Top Spend Categories</p>
          <div className="h-52">
            <Doughnut
              data={{
                labels: categoryLabels,
                datasets: [
                  {
                    data: categoryValues.length > 0 ? categoryValues : [1],
                    backgroundColor:
                      categoryValues.length > 0
                        ? [
                            "rgba(34, 197, 94, 0.85)",
                            "rgba(59, 130, 246, 0.85)",
                            "rgba(245, 158, 11, 0.85)",
                            "rgba(168, 85, 247, 0.85)",
                            "rgba(239, 68, 68, 0.85)",
                          ]
                        : ["rgba(148, 163, 184, 0.35)"],
                    borderWidth: 0,
                  },
                ],
              }}
              options={{
                responsive: true,
                maintainAspectRatio: false,
                plugins: {
                  legend: {
                    position: "bottom",
                    labels: { color: "rgba(255,255,255,0.8)" },
                  },
                },
              }}
            />
          </div>
        </div>
      </div>
    </div>
  );
}
