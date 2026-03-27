"use client";

import { useStore } from "@/lib/store";
import { cn, formatCurrency, getInitials } from "@/lib/utils";
import { TrustScoreBar } from "./TrustScoreBar";
import { ArrowDownRight, ArrowUpRight } from "lucide-react";

export function PeopleList() {
  const { users, currentUserId, getNetBalances } = useStore();
  const balances = getNetBalances();
  const otherUsers = users.filter((u) => u.id !== currentUserId);

  return (
    <div className="space-y-3">
      <h3 className="text-sm font-semibold uppercase tracking-wider text-muted-foreground">
        People
      </h3>
      <div className="space-y-2">
        {otherUsers.map((user, i) => {
          const balance = balances.get(user.id) || 0;
          return (
            <div
              key={user.id}
              className="rounded-xl border border-border/50 bg-card/50 p-4 transition-all duration-300 hover:bg-card hover:shadow-md animate-slide-up"
              style={{ animationDelay: `${i * 60}ms` }}
            >
              <div className="flex items-center gap-3">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-primary/20 to-primary/10 text-sm font-bold text-primary">
                  {getInitials(user.name)}
                </div>
                <div className="min-w-0 flex-1">
                  <p className="truncate font-medium text-foreground">{user.name}</p>
                  <div className="flex items-center gap-1 text-xs">
                    {balance > 0 ? (
                      <>
                        <ArrowUpRight className="h-3 w-3 text-emerald-400" />
                        <span className="text-emerald-400">
                          Owes you {formatCurrency(balance)}
                        </span>
                      </>
                    ) : balance < 0 ? (
                      <>
                        <ArrowDownRight className="h-3 w-3 text-red-400" />
                        <span className="text-red-400">
                          You owe {formatCurrency(Math.abs(balance))}
                        </span>
                      </>
                    ) : (
                      <span className="text-muted-foreground">Settled up</span>
                    )}
                  </div>
                </div>
              </div>
              <div className="mt-3">
                <TrustScoreBar score={user.trustScore} size="sm" showLabel={true} />
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
