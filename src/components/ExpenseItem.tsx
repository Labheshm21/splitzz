"use client";

import { useStore } from "@/lib/store";
import { Expense } from "@/lib/types";
import {
  cn,
  formatCurrency,
  formatDate,
  getCategoryEmoji,
  getInitials,
} from "@/lib/utils";
import { Check, ChevronRight, Clock, Send } from "lucide-react";
import { Button } from "./ui/button";
import { useState } from "react";

interface ExpenseItemProps {
  expense: Expense;
}

const splitTypeLabel: Record<NonNullable<Expense["splitType"]>, string> = {
  equal: "equal",
  percentage: "percentage",
  exact: "exact",
  shares: "shares",
  itemized: "itemized",
};

function getShareForUser(expense: Expense, userId: string): number {
  if (!expense.splitBetweenIds.includes(userId)) return 0;
  if (typeof expense.splitAmounts?.[userId] === "number") {
    return expense.splitAmounts[userId];
  }
  return expense.amount / Math.max(expense.splitBetweenIds.length, 1);
}

export function ExpenseItem({ expense }: ExpenseItemProps) {
  const { getUserById, currentUserId, settleExpense, createNudge, getNudgeLevelForExpense } = useStore();
  const paidByUser = getUserById(expense.paidById);
  const [settling, setSettling] = useState(false);
  const [settled, setSettled] = useState(expense.settled);

  const isCurrentUserPayer = expense.paidById === currentUserId;
  const currentUserShare = getShareForUser(expense, currentUserId);
  const payerShare = getShareForUser(expense, expense.paidById);
  const splitType = expense.splitType ?? "equal";
  const nudgeLevel = getNudgeLevelForExpense(expense);

  const handleSettle = () => {
    setSettling(true);
    setTimeout(() => {
      settleExpense(expense.id);
      setSettled(true);
      setSettling(false);
    }, 600);
  };

  const handleNudge = (userId: string) => {
    createNudge(expense.id, userId);
  };

  const nudgeBorderColor = !expense.settled
    ? {
        friendly: "border-l-blue-400",
        warning: "border-l-yellow-400",
        critical: "border-l-red-400",
      }[nudgeLevel]
    : "border-l-transparent";

  return (
    <div
      className={cn(
        "group relative rounded-xl border border-border/50 bg-card/50 p-4 transition-all duration-300 hover:bg-card hover:shadow-md border-l-[3px]",
        settled ? "border-l-emerald-500/50 opacity-60" : nudgeBorderColor,
        "animate-slide-up"
      )}
    >
      <div className="flex items-center gap-4">
        <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-secondary text-lg">
          {getCategoryEmoji(expense.category)}
        </div>

        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-2">
            <h4 className="truncate font-semibold text-foreground">
              {expense.title}
            </h4>
            {settled && (
              <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/10 px-2 py-0.5 text-[10px] font-medium text-emerald-400">
                <Check className="h-3 w-3" /> Settled
              </span>
            )}
            {!settled && nudgeLevel === "critical" && (
              <span className="inline-flex items-center gap-1 rounded-full bg-red-500/10 px-2 py-0.5 text-[10px] font-medium text-red-400">
                <Clock className="h-3 w-3" /> Overdue
              </span>
            )}
          </div>
          <div className="mt-0.5 flex items-center gap-2 text-xs text-muted-foreground">
            <span>
              Paid by{" "}
              <span className="font-medium text-foreground/80">
                {isCurrentUserPayer ? "You" : paidByUser?.name.split(" ")[0]}
              </span>
            </span>
            <span>·</span>
            <span>{formatDate(expense.date)}</span>
            <span>·</span>
            <span>
              Split {expense.splitBetweenIds.length} ways ({splitTypeLabel[splitType]})
            </span>
          </div>
        </div>

        <div className="w-28 shrink-0 text-right">
          <p className="text-lg font-bold tabular-nums text-foreground">
            {formatCurrency(expense.amount)}
          </p>
          {!settled && (
            <p
              className={cn(
                "text-xs font-medium tabular-nums",
                isCurrentUserPayer ? "text-emerald-400" : "text-red-400"
              )}
            >
              {isCurrentUserPayer
                ? `+${formatCurrency(expense.amount - payerShare)}`
                : `-${formatCurrency(currentUserShare)}`}
            </p>
          )}
        </div>

        <div className="w-32 shrink-0 sm:w-44">
          {!settled && (
            <div className="flex items-center justify-end gap-1.5 opacity-0 transition-opacity group-hover:opacity-100">
              {!isCurrentUserPayer ? (
                <Button
                  size="sm"
                  onClick={handleSettle}
                  disabled={settling}
                  className="gap-1.5"
                >
                  {settling ? (
                    <div className="h-3.5 w-3.5 animate-spin rounded-full border-2 border-current border-t-transparent" />
                  ) : (
                    <Check className="h-3.5 w-3.5" />
                  )}
                  Settle
                </Button>
              ) : (
                <div className="flex -space-x-1">
                  {expense.splitBetweenIds
                    .filter((id) => id !== currentUserId)
                    .slice(0, 3)
                    .map((uid) => {
                      const user = getUserById(uid);
                      return (
                        <button
                          key={uid}
                          onClick={() => handleNudge(uid)}
                          title={`Nudge ${user?.name}`}
                          className="flex h-7 w-7 items-center justify-center rounded-full bg-secondary text-[10px] font-bold ring-2 ring-card transition-all hover:scale-110 hover:bg-primary hover:text-primary-foreground cursor-pointer"
                        >
                          {user ? getInitials(user.name) : "?"}
                        </button>
                      );
                    })}
                  <button
                    onClick={() =>
                      expense.splitBetweenIds
                        .filter((id) => id !== currentUserId)
                        .forEach((uid) => handleNudge(uid))
                    }
                    className="flex h-7 items-center gap-1 rounded-full bg-secondary px-2 text-[10px] font-medium ring-2 ring-card transition-all hover:bg-primary hover:text-primary-foreground cursor-pointer"
                  >
                    <Send className="h-3 w-3" /> Nudge All
                  </button>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
