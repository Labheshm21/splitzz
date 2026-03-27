"use client";

import { useState, useEffect, useCallback } from "react";
import { useParams } from "next/navigation";
import {
  addExpense,
  addMemberToGroup,
  getBalances,
  getSettlements,
  getSettlementHistory,
  type Settlement,
  type SettlementRecord,
} from "@/lib/api";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Wallet,
  Loader2,
  ArrowRightLeft,
  DollarSign,
  Users,
  RefreshCw,
  Plus,
  Clock,
  CheckCircle,
  UserPlus,
} from "lucide-react";
import Link from "next/link";

function shortId(id: string) {
  return id.slice(0, 8) + "…";
}

export default function GroupDetailPage() {
  const { id: groupId } = useParams<{ id: string }>();

  const [balances, setBalances] = useState<Record<string, number>>({});
  const [settlements, setSettlements] = useState<Settlement[]>([]);
  const [history, setHistory] = useState<SettlementRecord[]>([]);
  const [loadingData, setLoadingData] = useState(true);
  const [dataError, setDataError] = useState("");

  // Add Expense
  const [amount, setAmount] = useState("");
  const [description, setDescription] = useState("");
  const [category, setCategory] = useState<"food" | "travel" | "rent" | "shopping" | "other">("other");
  const [splitType, setSplitType] = useState<"equal" | "percentage" | "exact">("equal");
  const [splitDetails, setSplitDetails] = useState<Record<string, number>>({});
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState("");
  const [submitSuccess, setSubmitSuccess] = useState(false);

  // Add Member
  const [email, setEmail] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  const categoryEmojis: Record<string, string> = {
    food: "🍔",
    travel: "✈️",
    rent: "🏠",
    shopping: "🛒",
    other: "💼",
  };

  const fetchData = useCallback(async () => {
    setLoadingData(true);
    setDataError("");
    try {
      const [b, s, h] = await Promise.all([
        getBalances(groupId),
        getSettlements(groupId),
        getSettlementHistory(groupId).catch(() => [] as SettlementRecord[]),
      ]);
      setBalances(b);
      setSettlements(s);
      setHistory(h);
    } catch (err) {
      setDataError(err instanceof Error ? err.message : "Failed to load data");
    } finally {
      setLoadingData(false);
    }
  }, [groupId]);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  const handleAddExpense = async (e: React.FormEvent) => {
    e.preventDefault();

    const amt = parseFloat(amount);
    const desc = description.trim();

    if (!amt || amt <= 0) {
      setSubmitError("Amount must be greater than 0");
      setSubmitSuccess(false);
      return;
    }

    if (!desc) {
      setSubmitError("Description is required");
      setSubmitSuccess(false);
      return;
    }

    const memberIds = Object.keys(balances);
    if (memberIds.length < 2) {
      setSubmitError("Need at least 2 members in the group");
      setSubmitSuccess(false);
      return;
    }

    // Validate splits based on type
    try {
      let splits: Array<{ userId: string; percentage?: number; amount?: number }> = [];

      if (splitType === "equal") {
        splits = memberIds.map((id) => ({ userId: id }));
      } else if (splitType === "percentage") {
        const percentages = memberIds.map((id) => splitDetails[id] || 0);
        const totalPercentage = percentages.reduce((a, b) => a + b, 0);
        if (Math.abs(totalPercentage - 100) > 0.01) {
          setSubmitError(`Percentages must sum to 100% (currently ${totalPercentage.toFixed(1)}%)`);
          setSubmitSuccess(false);
          return;
        }
        splits = memberIds.map((id) => ({ userId: id, percentage: splitDetails[id] || 0 }));
      } else if (splitType === "exact") {
        const amounts = memberIds.map((id) => parseFloat(`${splitDetails[id] || 0}`) || 0);
        const totalAmount = amounts.reduce((a, b) => a + b, 0);
        if (Math.abs(totalAmount - amt) > 0.01) {
          setSubmitError(`Exact amounts must sum to $${amt.toFixed(2)} (currently $${totalAmount.toFixed(2)})`);
          setSubmitSuccess(false);
          return;
        }
        splits = memberIds.map((id) => ({ userId: id, amount: parseFloat(`${splitDetails[id] || 0}`) || 0 }));
      }

      setSubmitting(true);
      setSubmitError("");
      setSubmitSuccess(false);

      await addExpense({
        groupId,
        amount: amt,
        description: desc,
        category,
        splitType,
        splits,
      });
      setSubmitSuccess(true);
      setAmount("");
      setDescription("");
      setSplitDetails({});
      setCategory("other");
      setSplitType("equal");
      await fetchData();
      setTimeout(() => setSubmitSuccess(false), 3000);
    } catch (err) {
      setSubmitError(err instanceof Error ? err.message : "Failed to add expense");
    } finally {
      setSubmitting(false);
    }
  };

  const handleAddMember = async (e: React.FormEvent) => {
    e.preventDefault();

    const normalizedEmail = email.trim();
    if (!normalizedEmail) {
      setError("Email is required");
      setSuccess(null);
      return;
    }

    const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailPattern.test(normalizedEmail)) {
      setError("Please enter a valid email address");
      setSuccess(null);
      return;
    }

    setLoading(true);
    setError(null);
    setSuccess(null);

    try {
      await addMemberToGroup(groupId, normalizedEmail);
      setEmail("");
      setSuccess("User added successfully");
      await fetchData();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to add member");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-background">
      <header className="sticky top-0 z-40 border-b border-border/50 bg-card/80 backdrop-blur-xl">
        <div className="mx-auto flex h-14 max-w-4xl items-center justify-between px-4">
          <div className="flex items-center gap-2.5">
            <Link href="/dashboard" className="flex items-center gap-2.5">
              <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-gradient-to-br from-emerald-500 to-emerald-600 shadow-lg shadow-emerald-500/20">
                <Wallet className="h-4 w-4 text-white" />
              </div>
              <span className="text-sm font-bold text-foreground tracking-tight">TrustSplit</span>
            </Link>
            <span className="text-muted-foreground">/</span>
            <Link href="/groups" className="text-sm text-muted-foreground hover:text-foreground transition-colors">Groups</Link>
            <span className="text-muted-foreground">/</span>
            <span className="text-sm font-medium text-foreground font-mono">{shortId(groupId)}</span>
          </div>
          <Button variant="ghost" size="sm" onClick={fetchData} disabled={loadingData} className="gap-1.5">
            <RefreshCw className={`h-3.5 w-3.5 ${loadingData ? "animate-spin" : ""}`} />
            Refresh
          </Button>
        </div>
      </header>

      <main className="mx-auto max-w-4xl px-4 py-8 space-y-6">
        {/* Group ID */}
        <div className="rounded-xl border border-border/50 bg-card/50 px-4 py-3">
          <p className="text-xs text-muted-foreground">Group ID</p>
          <p className="text-sm font-mono text-foreground break-all">{groupId}</p>
        </div>

        {loadingData && Object.keys(balances).length === 0 ? (
          <div className="flex items-center justify-center py-16">
            <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
          </div>
        ) : dataError && Object.keys(balances).length === 0 ? (
          <div className="rounded-lg border border-red-500/20 bg-red-500/10 px-4 py-3 text-sm text-red-400">
            {dataError}
          </div>
        ) : (
          <div className="grid gap-6 lg:grid-cols-2">
            {/* Add Expense */}
            <div className="rounded-2xl border border-border/50 bg-card p-6 shadow-lg shadow-black/10 animate-slide-up">
              <div className="flex items-center gap-2 mb-5">
                <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-purple-500/15">
                  <Plus className="h-4 w-4 text-purple-400" />
                </div>
                <h2 className="text-sm font-semibold text-foreground">Add Expense</h2>
              </div>

              <form onSubmit={handleAddExpense} className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="amount" className="text-xs">Amount ($)</Label>
                  <Input
                    id="amount"
                    type="number"
                    step="0.01"
                    min="0.01"
                    value={amount}
                    onChange={(e) => setAmount(e.target.value)}
                    placeholder="0.00"
                    className="h-11 bg-secondary/50 border-border/50"
                    disabled={submitting}
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="desc" className="text-xs">Description</Label>
                  <Input
                    id="desc"
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                    placeholder="e.g. Dinner, Groceries"
                    className="h-11 bg-secondary/50 border-border/50"
                    disabled={submitting}
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="category" className="text-xs">Category</Label>
                  <select
                    id="category"
                    value={category}
                    onChange={(e) => setCategory(e.target.value as any)}
                    className="h-11 w-full rounded-lg bg-secondary/50 border border-border/50 px-3 py-2 text-sm text-foreground cursor-pointer disabled:opacity-50"
                    disabled={submitting}
                  >
                    <option value="food">🍔 Food</option>
                    <option value="travel">✈️ Travel</option>
                    <option value="rent">🏠 Rent</option>
                    <option value="shopping">🛒 Shopping</option>
                    <option value="other">💼 Other</option>
                  </select>
                </div>

                <div className="space-y-2">
                  <Label className="text-xs">Split Type</Label>
                  <div className="flex gap-2">
                    {(["equal", "percentage", "exact"] as const).map((type) => (
                      <button
                        key={type}
                        type="button"
                        onClick={() => {
                          setSplitType(type);
                          setSplitDetails({});
                        }}
                        disabled={submitting}
                        className={`flex-1 px-3 py-2 rounded-lg text-xs font-medium transition-colors ${
                          splitType === type
                            ? "bg-purple-500/20 border border-purple-500/50 text-purple-300"
                            : "bg-secondary/30 border border-border/50 text-muted-foreground hover:text-foreground"
                        }`}
                      >
                        {type === "equal" && "Equal"}
                        {type === "percentage" && "%"}
                        {type === "exact" && "$"}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Percentage split inputs */}
                {splitType === "percentage" && Object.keys(balances).length > 0 && (
                  <div className="space-y-3 rounded-lg bg-secondary/20 border border-border/50 p-4">
                    <p className="text-xs font-semibold text-foreground">Percentage Split</p>
                    <div className="space-y-2.5">
                      {Object.keys(balances).map((userId, idx) => (
                        <div key={userId} className="space-y-1">
                          <label className="text-xs font-medium text-muted-foreground">{shortId(userId)}</label>
                          <div className="flex items-center gap-2">
                            <input
                              type="number"
                              min="0"
                              max="100"
                              step="0.1"
                              value={splitDetails[userId] || ""}
                              onChange={(e) =>
                                setSplitDetails({
                                  ...splitDetails,
                                  [userId]: parseFloat(e.target.value) || 0,
                                })
                              }
                              placeholder="0.0"
                              className="h-9 flex-1 rounded bg-secondary/50 border border-border/50 px-3 py-2 text-sm"
                              disabled={submitting}
                            />
                            <span className="text-sm text-muted-foreground font-medium w-6">%</span>
                          </div>
                        </div>
                      ))}
                    </div>
                    <div className="pt-2 border-t border-border/30 space-y-1">
                      <div className="flex justify-between text-xs">
                        <span className="text-muted-foreground">Total:</span>
                        <span className={`font-semibold ${Math.abs(Object.keys(balances).reduce((sum, id) => sum + (splitDetails[id] || 0), 0) - 100) < 0.01 ? "text-emerald-400" : "text-amber-400"}`}>
                          {Object.keys(balances).reduce((sum, id) => sum + (splitDetails[id] || 0), 0).toFixed(1)}%
                        </span>
                      </div>
                    </div>
                  </div>
                )}

                {/* Exact amount split inputs */}
                {splitType === "exact" && Object.keys(balances).length > 0 && (
                  <div className="space-y-3 rounded-lg bg-secondary/20 border border-border/50 p-4">
                    <p className="text-xs font-semibold text-foreground">Exact Amount Split</p>
                    <div className="space-y-2.5">
                      {Object.keys(balances).map((userId) => (
                        <div key={userId} className="space-y-1">
                          <label className="text-xs font-medium text-muted-foreground">{shortId(userId)}</label>
                          <div className="flex items-center gap-2">
                            <span className="text-sm text-muted-foreground font-medium">$</span>
                            <input
                              type="number"
                              min="0"
                              step="0.01"
                              value={splitDetails[userId] || ""}
                              onChange={(e) =>
                                setSplitDetails({
                                  ...splitDetails,
                                  [userId]: parseFloat(e.target.value) || 0,
                                })
                              }
                              placeholder="0.00"
                              className="h-9 flex-1 rounded bg-secondary/50 border border-border/50 px-3 py-2 text-sm"
                              disabled={submitting}
                            />
                          </div>
                        </div>
                      ))}
                    </div>
                    <div className="pt-2 border-t border-border/30 space-y-1">
                      <div className="flex justify-between text-xs">
                        <span className="text-muted-foreground">Total:</span>
                        <span className={`font-semibold ${Math.abs(Object.keys(balances).reduce((sum, id) => sum + (splitDetails[id] || 0), 0) - parseFloat(amount || "0")) < 0.01 ? "text-emerald-400" : "text-amber-400"}`}>
                          ${Object.keys(balances).reduce((sum, id) => sum + (splitDetails[id] || 0), 0).toFixed(2)}
                        </span>
                      </div>
                    </div>
                  </div>
                )}

                <Button type="submit" className="w-full gap-2" disabled={submitting || !amount || !description}>
                  {submitting ? (
                    <><Loader2 className="h-4 w-4 animate-spin" /> Adding...</>
                  ) : (
                    <><DollarSign className="h-4 w-4" /> Add Expense</>
                  )}
                </Button>

                {submitError && (
                  <div className="rounded-lg border border-red-500/20 bg-red-500/10 px-3 py-2 text-xs text-red-400">
                    {submitError}
                  </div>
                )}
                {submitSuccess && (
                  <div className="rounded-lg border border-emerald-500/20 bg-emerald-500/10 px-3 py-2 text-xs text-emerald-400">
                    Expense added!
                  </div>
                )}
              </form>
            </div>

            <div className="space-y-6">
              {/* Add Member */}
              <div className="rounded-2xl border border-border/50 bg-card p-6 shadow-lg shadow-black/10 animate-slide-up">
                <div className="flex items-center gap-2 mb-5">
                  <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-emerald-500/15">
                    <UserPlus className="h-4 w-4 text-emerald-400" />
                  </div>
                  <h2 className="text-sm font-semibold text-foreground">Add Member</h2>
                </div>

                <form onSubmit={handleAddMember} className="space-y-3">
                  <div className="space-y-2">
                    <Label htmlFor="member-email" className="text-xs">Email</Label>
                    <Input
                      id="member-email"
                      type="email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="name@example.com"
                      className="h-11 bg-secondary/50 border-border/50"
                      disabled={loading}
                    />
                  </div>

                  <Button type="submit" className="w-full gap-2" disabled={loading}>
                    {loading ? (
                      <><Loader2 className="h-4 w-4 animate-spin" /> Adding...</>
                    ) : (
                      <><UserPlus className="h-4 w-4" /> Add</>
                    )}
                  </Button>

                  {error && (
                    <div className="rounded-lg border border-red-500/20 bg-red-500/10 px-3 py-2 text-xs text-red-400">
                      {error}
                    </div>
                  )}
                  {success && (
                    <div className="rounded-lg border border-emerald-500/20 bg-emerald-500/10 px-3 py-2 text-xs text-emerald-400">
                      {success}
                    </div>
                  )}
                </form>
              </div>

              {/* Balances */}
              <div className="rounded-2xl border border-border/50 bg-card p-6 shadow-lg shadow-black/10 animate-slide-up">
                <div className="flex items-center gap-2 mb-5">
                  <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-blue-500/15">
                    <Users className="h-4 w-4 text-blue-400" />
                  </div>
                  <h2 className="text-sm font-semibold text-foreground">Balances</h2>
                </div>

                {loadingData ? (
                  <div className="flex items-center justify-center py-8">
                    <Loader2 className="h-5 w-5 animate-spin text-muted-foreground" />
                  </div>
                ) : Object.keys(balances).length === 0 ? (
                  <p className="text-sm text-muted-foreground py-4 text-center">No expenses yet</p>
                ) : (
                  <div className="space-y-2">
                    {Object.entries(balances).map(([userId, bal]) => (
                      <div key={userId} className="flex items-center justify-between rounded-lg bg-secondary/30 border border-border/50 px-3 py-2.5">
                        <span className="text-xs font-mono text-muted-foreground">{shortId(userId)}</span>
                        <span className={`text-sm font-semibold ${bal >= 0 ? "text-emerald-400" : "text-red-400"}`}>
                          {bal >= 0 ? "+" : ""}{bal.toFixed(2)}
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Settlements Needed */}
              <div className="rounded-2xl border border-border/50 bg-card p-6 shadow-lg shadow-black/10 animate-slide-up">
                <div className="flex items-center gap-2 mb-5">
                  <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-amber-500/15">
                    <ArrowRightLeft className="h-4 w-4 text-amber-400" />
                  </div>
                  <h2 className="text-sm font-semibold text-foreground">Settlements Needed</h2>
                </div>

                {loadingData ? (
                  <div className="flex items-center justify-center py-8">
                    <Loader2 className="h-5 w-5 animate-spin text-muted-foreground" />
                  </div>
                ) : settlements.length === 0 ? (
                  <p className="text-sm text-muted-foreground py-4 text-center">All settled up!</p>
                ) : (
                  <div className="space-y-2">
                    {settlements.map((s, i) => (
                      <div key={i} className="flex items-center gap-3 rounded-lg bg-secondary/30 border border-border/50 px-3 py-2.5">
                        <span className="text-xs font-mono text-red-400">{shortId(s.from)}</span>
                        <ArrowRightLeft className="h-3.5 w-3.5 text-muted-foreground shrink-0" />
                        <span className="text-xs font-mono text-emerald-400">{shortId(s.to)}</span>
                        <span className="ml-auto text-sm font-semibold text-foreground">${s.amount.toFixed(2)}</span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </div>
        )}

        {/* Settlement History */}
        {history.length > 0 && (
          <div className="rounded-2xl border border-border/50 bg-card p-6 shadow-lg shadow-black/10 animate-slide-up">
            <div className="flex items-center gap-2 mb-5">
              <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-emerald-500/15">
                <Clock className="h-4 w-4 text-emerald-400" />
              </div>
              <h2 className="text-sm font-semibold text-foreground">Settlement History</h2>
            </div>

            <div className="space-y-2">
              {history.map((record) => (
                <div key={record.id} className="flex items-center gap-3 rounded-lg bg-secondary/30 border border-border/50 px-3 py-2.5">
                  <CheckCircle className="h-3.5 w-3.5 text-emerald-400 shrink-0" />
                  <span className="text-xs font-mono text-muted-foreground">{shortId(record.from_user)}</span>
                  <ArrowRightLeft className="h-3 w-3 text-muted-foreground shrink-0" />
                  <span className="text-xs font-mono text-muted-foreground">{shortId(record.to_user)}</span>
                  <span className="ml-auto flex items-center gap-3">
                    <span className="text-xs text-muted-foreground">
                      {new Date(record.paid_at || record.created_at).toLocaleDateString()}
                    </span>
                    <span className="text-sm font-semibold text-emerald-400">
                      ${Number(record.amount).toFixed(2)}
                    </span>
                  </span>
                </div>
              ))}
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
