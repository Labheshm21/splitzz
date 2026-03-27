"use client";

import { useState, useEffect, useCallback } from "react";
import { useAuthStore } from "@/lib/auth-store";
import { TrustScoreBar } from "./TrustScoreBar";
import { SummaryCard } from "./SummaryCard";
import {
  ArrowDownRight,
  ArrowUpRight,
  Plus,
  Shield,
  TrendingUp,
  Users,
  Loader2,
  ArrowRight,
  Calendar,
  DollarSign,
} from "lucide-react";
import { Button } from "./ui/button";
import { getGroups, getBalances, getSettlements, type Group as ApiGroup, type Settlement } from "@/lib/api";
import { useRouter } from "next/navigation";

interface DashboardProps {
  onCreateGroup?: () => void;
  groups?: ApiGroup[];
}

interface GroupSummary {
  group: ApiGroup;
  balances: Record<string, number>;
  settlements: Settlement[];
}

export function Dashboard({ onCreateGroup, groups = [] }: DashboardProps) {
  const router = useRouter();
  const authUser = useAuthStore((s) => s.user);
  const trustScore = authUser?.trustScore ?? 0;
  const hasGroups = groups.length > 0;

  const [groupSummaries, setGroupSummaries] = useState<GroupSummary[]>([]);
  const [loadingSummaries, setLoadingSummaries] = useState(false);

  const fetchSummaries = useCallback(async () => {
    if (groups.length === 0) return;
    setLoadingSummaries(true);
    try {
      const summaries = await Promise.all(
        groups.map(async (group) => {
          const [balances, settlements] = await Promise.all([
            getBalances(group.id).catch(() => ({} as Record<string, number>)),
            getSettlements(group.id).catch(() => [] as Settlement[]),
          ]);
          return { group, balances, settlements };
        })
      );
      setGroupSummaries(summaries);
    } catch {
      /* non-critical */
    } finally {
      setLoadingSummaries(false);
    }
  }, [groups]);

  useEffect(() => {
    fetchSummaries();
  }, [fetchSummaries]);

  let totalOwed = 0;
  let totalLent = 0;
  let totalPendingSettlements = 0;

  for (const summary of groupSummaries) {
    for (const bal of Object.values(summary.balances)) {
      if (bal < 0) totalOwed += Math.abs(bal);
      else if (bal > 0) totalLent += bal;
    }
    totalPendingSettlements += summary.settlements.length;
  }
  const netBalance = totalLent - totalOwed;

  if (!hasGroups) {
    return (
      <div className="min-h-screen bg-background">
        <header className="sticky top-14 z-20 border-b border-border/50 bg-background/80 backdrop-blur-xl">
          <div className="flex h-14 items-center justify-between px-4 sm:px-6">
            <h2 className="text-sm font-semibold text-foreground">Dashboard</h2>
            {onCreateGroup && (
              <Button variant="outline" onClick={onCreateGroup} className="gap-2">
                <Users className="h-4 w-4" />
                <span className="hidden sm:inline">Create Group</span>
              </Button>
            )}
          </div>
        </header>

        <main className="mx-auto max-w-2xl px-4 py-16 sm:px-6">
          <div className="flex flex-col items-center text-center animate-slide-up">
            <div className="flex h-20 w-20 items-center justify-center rounded-2xl bg-primary/10 mb-6">
              <Users className="h-10 w-10 text-primary" />
            </div>
            <h1 className="text-2xl font-bold text-foreground">
              Welcome to TrustSplit{authUser ? `, ${authUser.name.split(" ")[0]}` : ""}!
            </h1>
            <p className="mt-2 max-w-md text-sm text-muted-foreground leading-relaxed">
              Create your first group or get invited by a friend to start splitting expenses, tracking balances, and building your trust score.
            </p>
            {onCreateGroup && (
              <Button size="lg" className="mt-8 gap-2" onClick={onCreateGroup}>
                <Plus className="h-4 w-4" />
                Create Your First Group
              </Button>
            )}

            <div className="mt-12 grid w-full max-w-lg gap-4 sm:grid-cols-3">
              <div className="rounded-xl border border-border/50 bg-card/50 p-5 text-center">
                <div className="mx-auto mb-3 flex h-10 w-10 items-center justify-center rounded-lg bg-blue-500/15">
                  <Users className="h-5 w-5 text-blue-400" />
                </div>
                <p className="text-sm font-medium text-foreground">Create a Group</p>
                <p className="mt-1 text-xs text-muted-foreground">Add friends and start splitting</p>
              </div>
              <div className="rounded-xl border border-border/50 bg-card/50 p-5 text-center">
                <div className="mx-auto mb-3 flex h-10 w-10 items-center justify-center rounded-lg bg-emerald-500/15">
                  <TrendingUp className="h-5 w-5 text-emerald-400" />
                </div>
                <p className="text-sm font-medium text-foreground">Track Expenses</p>
                <p className="mt-1 text-xs text-muted-foreground">See who owes what</p>
              </div>
              <div className="rounded-xl border border-border/50 bg-card/50 p-5 text-center">
                <div className="mx-auto mb-3 flex h-10 w-10 items-center justify-center rounded-lg bg-purple-500/15">
                  <Shield className="h-5 w-5 text-purple-400" />
                </div>
                <p className="text-sm font-medium text-foreground">Build Trust</p>
                <p className="mt-1 text-xs text-muted-foreground">Pay on time, grow your score</p>
              </div>
            </div>

            <div className="mt-8 rounded-xl border border-border/50 bg-card/50 px-5 py-4 w-full max-w-lg">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Shield className="h-4 w-4 text-primary" />
                  <span className="text-sm font-medium text-foreground">Your Trust Score</span>
                </div>
                <span className="text-lg font-bold text-primary">{trustScore}</span>
              </div>
              <div className="mt-2">
                <TrustScoreBar score={trustScore} size="lg" showLabel={true} />
              </div>
            </div>
          </div>
        </main>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background">
      <header className="sticky top-14 z-20 border-b border-border/50 bg-background/80 backdrop-blur-xl">
        <div className="flex h-14 items-center justify-between px-4 sm:px-6">
          <h2 className="text-sm font-semibold text-foreground">Dashboard</h2>
          <div className="flex items-center gap-2">
            {onCreateGroup && (
              <Button variant="outline" onClick={onCreateGroup} className="gap-2">
                <Users className="h-4 w-4" />
                <span className="hidden sm:inline">Create Group</span>
              </Button>
            )}
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-7xl px-4 py-6 sm:px-6">
        {/* Summary Cards */}
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 sm:gap-4">
          <SummaryCard
            title="Total Owed"
            amount={totalOwed}
            icon={ArrowDownRight}
            variant="owed"
            subtitle={`${totalPendingSettlements} pending settlement${totalPendingSettlements !== 1 ? "s" : ""}`}
          />
          <SummaryCard
            title="Total Lent"
            amount={totalLent}
            icon={ArrowUpRight}
            variant="lent"
            subtitle={`Across ${groups.length} group${groups.length !== 1 ? "s" : ""}`}
          />
          <SummaryCard
            title="Net Balance"
            amount={netBalance}
            icon={TrendingUp}
            variant="net"
            subtitle={netBalance >= 0 ? "You're in the clear" : "Time to settle up"}
          />
          <SummaryCard
            title="Trust Score"
            amount={trustScore}
            icon={Shield}
            variant="score"
            subtitle={`${trustScore >= 80 ? "Excellent" : trustScore >= 60 ? "Good" : trustScore >= 40 ? "Fair" : "Needs work"} standing`}
          />
        </div>

        {/* Trust Score Bar */}
        <div className="mt-6 rounded-xl border border-border/50 bg-card/50 p-5">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Shield className="h-4 w-4 text-primary" />
              <span className="text-sm font-semibold text-foreground">Your Trust Score</span>
            </div>
            <span className="text-xs text-muted-foreground">Pay on time to improve</span>
          </div>
          <div className="mt-3">
            <TrustScoreBar score={trustScore} size="lg" showLabel={true} />
          </div>
        </div>

        {loadingSummaries ? (
          <div className="mt-8 flex items-center justify-center py-12">
            <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
          </div>
        ) : (
          <div className="mt-6 grid gap-6 lg:grid-cols-2">
            {/* Groups with Balances */}
            <div className="space-y-4 lg:col-span-2">
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-semibold text-foreground">Your Groups</h3>
                <span className="text-xs text-muted-foreground">{groups.length} group{groups.length !== 1 ? "s" : ""}</span>
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                {groupSummaries.map(({ group, balances, settlements }) => {
                  const memberCount = Number(group.member_count);
                  const balEntries = Object.entries(balances);
                  const hasSettlements = settlements.length > 0;

                  return (
                    <button
                      key={group.id}
                      onClick={() => router.push(`/groups/${group.id}`)}
                      className="rounded-2xl border border-border/50 bg-card p-5 text-left transition-all hover:bg-secondary/30 hover:border-primary/30 hover:shadow-lg cursor-pointer group"
                    >
                      <div className="flex items-start justify-between mb-3">
                        <div className="min-w-0">
                          <p className="text-sm font-bold text-foreground group-hover:text-primary transition-colors truncate">
                            {group.name}
                          </p>
                          <div className="mt-1 flex items-center gap-3 text-xs text-muted-foreground">
                            <span className="flex items-center gap-1">
                              <Users className="h-3 w-3" />
                              {memberCount}
                            </span>
                            <span className="flex items-center gap-1">
                              <Calendar className="h-3 w-3" />
                              {new Date(group.created_at).toLocaleDateString()}
                            </span>
                          </div>
                        </div>
                        <ArrowRight className="h-4 w-4 text-muted-foreground group-hover:text-primary transition-colors shrink-0 mt-0.5" />
                      </div>

                      {balEntries.length > 0 ? (
                        <div className="space-y-1.5">
                          {balEntries.slice(0, 3).map(([uid, bal]) => (
                            <div key={uid} className="flex items-center justify-between text-xs">
                              <span className="font-mono text-muted-foreground">{uid.slice(0, 8)}…</span>
                              <span className={bal >= 0 ? "text-emerald-400 font-semibold" : "text-red-400 font-semibold"}>
                                {bal >= 0 ? "+" : ""}{bal.toFixed(2)}
                              </span>
                            </div>
                          ))}
                          {balEntries.length > 3 && (
                            <p className="text-[10px] text-muted-foreground">+{balEntries.length - 3} more</p>
                          )}
                        </div>
                      ) : (
                        <p className="text-xs text-muted-foreground">No expenses yet</p>
                      )}

                      {hasSettlements && (
                        <div className="mt-3 flex items-center gap-1.5 rounded-md bg-amber-500/10 px-2 py-1 w-fit">
                          <DollarSign className="h-3 w-3 text-amber-400" />
                          <span className="text-[10px] font-medium text-amber-400">
                            {settlements.length} settlement{settlements.length !== 1 ? "s" : ""} needed
                          </span>
                        </div>
                      )}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
