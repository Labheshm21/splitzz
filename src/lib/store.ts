import { create } from "zustand";
import {
  User,
  Group,
  Expense,
  ExpenseLineItem,
  ExpenseSplitType,
  Payment,
  Nudge,
  Split,
  NudgeLevel,
  ExpenseCategory,
  FilterTab,
  GroupInvite,
  TrustScorePolicyRule,
} from "./types";
import {
  trustScorePolicyRules,
} from "./mock-data";
import { generateId, daysSince } from "./utils";

function roundToCents(value: number): number {
  return Math.round((value + Number.EPSILON) * 100) / 100;
}

function getShareForUser(expense: Expense, userId: string): number {
  if (!expense.splitBetweenIds.includes(userId)) return 0;
  const directAmount = expense.splitAmounts?.[userId];
  if (typeof directAmount === "number") return roundToCents(directAmount);
  return roundToCents(expense.amount / Math.max(expense.splitBetweenIds.length, 1));
}

interface AppState {
  users: User[];
  groups: Group[];
  expenses: Expense[];
  payments: Payment[];
  nudges: Nudge[];
  groupInvites: GroupInvite[];
  trustScorePolicyRules: TrustScorePolicyRule[];
  currentUserId: string;
  activeGroupId: string;
  filterTab: FilterTab;

  // Derived
  getSplitsForExpense: (expenseId: string) => Split[];
  getNetBalances: () => Map<string, number>;
  getFilteredExpenses: () => Expense[];
  getUserById: (id: string) => User | undefined;
  getGroupById: (id: string) => Group | undefined;
  getTotalOwed: () => number;
  getTotalLent: () => number;
  getNudgesForUser: () => Nudge[];
  getNudgeLevelForExpense: (expense: Expense) => NudgeLevel;
  getInvitesForGroup: (groupId: string) => GroupInvite[];

  // Actions
  addExpense: (expense: {
    title: string;
    amount: number;
    paidById: string;
    splitBetweenIds: string[];
    splitType: ExpenseSplitType;
    splitAmounts: Record<string, number>;
    splitShares?: Record<string, number>;
    splitPercentages?: Record<string, number>;
    itemizedEntries?: ExpenseLineItem[];
    groupId: string;
    category: ExpenseCategory;
  }) => void;
  settleExpense: (expenseId: string) => void;
  sendNudge: (nudgeId: string) => void;
  createNudge: (expenseId: string, toUserId: string) => void;
  setFilterTab: (tab: FilterTab) => void;
  setActiveGroup: (groupId: string) => void;
  updateTrustScore: (userId: string, delta: number) => void;
  createGroup: (name: string, emails: string[]) => { groupId: string; invites: GroupInvite[] };
  markInviteSent: (inviteId: string) => void;
  acceptInvite: (inviteId: string, userId: string) => void;
  loadForUser: (userId: string, email: string) => void;
}

export const useStore = create<AppState>((set, get) => ({
  users: [],
  groups: [],
  expenses: [],
  payments: [],
  nudges: [],
  groupInvites: [],
  trustScorePolicyRules,
  currentUserId: "",
  activeGroupId: "",
  filterTab: "all",

  getUserById: (id: string) => get().users.find((u) => u.id === id),

  getGroupById: (id: string) => get().groups.find((g) => g.id === id),

  getSplitsForExpense: (expenseId: string) => {
    const expense = get().expenses.find((e) => e.id === expenseId);
    if (!expense) return [];

    return expense.splitBetweenIds
      .filter((uid) => uid !== expense.paidById)
      .map((uid) => ({
        fromUserId: uid,
        toUserId: expense.paidById,
        amount: getShareForUser(expense, uid),
        expenseId: expense.id,
        settled: expense.settled,
      }));
  },

  getNetBalances: () => {
    const { expenses, currentUserId } = get();
    const balances = new Map<string, number>();

    for (const expense of expenses) {
      if (expense.settled) continue;

      for (const uid of expense.splitBetweenIds) {
        if (uid === expense.paidById) continue;
        const userShare = getShareForUser(expense, uid);

        if (currentUserId === expense.paidById) {
          // Current user paid: others owe them
          balances.set(uid, (balances.get(uid) || 0) + userShare);
        } else if (currentUserId === uid) {
          // Current user owes
          balances.set(
            expense.paidById,
            (balances.get(expense.paidById) || 0) - userShare
          );
        }
      }
    }
    return balances;
  },

  getTotalOwed: () => {
    const balances = get().getNetBalances();
    let total = 0;
    balances.forEach((val) => {
      if (val < 0) total += Math.abs(val);
    });
    return total;
  },

  getTotalLent: () => {
    const balances = get().getNetBalances();
    let total = 0;
    balances.forEach((val) => {
      if (val > 0) total += val;
    });
    return total;
  },

  getFilteredExpenses: () => {
    const { expenses, filterTab, currentUserId } = get();
    const unsettled = expenses.filter((e) => !e.settled);

    switch (filterTab) {
      case "i-owe":
        return unsettled.filter(
          (e) =>
            e.paidById !== currentUserId &&
            e.splitBetweenIds.includes(currentUserId)
        );
      case "lent":
        return unsettled.filter(
          (e) =>
            e.paidById === currentUserId && e.splitBetweenIds.length > 1
        );
      default:
        return expenses;
    }
  },

  getNudgesForUser: () => {
    const { nudges, currentUserId } = get();
    return nudges.filter((n) => n.toUserId === currentUserId);
  },

  getNudgeLevelForExpense: (expense: Expense): NudgeLevel => {
    const days = daysSince(expense.date);
    if (days >= 21) return "critical";
    if (days >= 14) return "warning";
    return "friendly";
  },

  getInvitesForGroup: (groupId: string) =>
    get().groupInvites.filter((invite) => invite.groupId === groupId),

  addExpense: (data) => {
    const newExpense: Expense = {
      id: generateId(),
      title: data.title,
      amount: data.amount,
      paidById: data.paidById,
      splitBetweenIds: data.splitBetweenIds,
      splitType: data.splitType,
      splitAmounts: data.splitAmounts,
      splitShares: data.splitShares,
      splitPercentages: data.splitPercentages,
      itemizedEntries: data.itemizedEntries,
      groupId: data.groupId,
      date: new Date().toISOString(),
      settled: false,
      category: data.category,
    };
    set((state) => ({ expenses: [newExpense, ...state.expenses] }));
  },

  settleExpense: (expenseId: string) => {
    const { expenses, currentUserId } = get();
    const expense = expenses.find((e) => e.id === expenseId);
    if (!expense) return;

    const payment: Payment = {
      id: generateId(),
      fromUserId: currentUserId,
      toUserId: expense.paidById,
      amount: getShareForUser(expense, currentUserId),
      expenseId,
      date: new Date().toISOString(),
    };

    set((state) => ({
      expenses: state.expenses.map((e) =>
        e.id === expenseId ? { ...e, settled: true } : e
      ),
      payments: [...state.payments, payment],
      nudges: state.nudges.filter((n) => n.expenseId !== expenseId),
    }));

    // Simulate trust score improvement for on-time payment
    const days = daysSince(expense.date);
    let scoreDelta: number;
    if (days <= 7) scoreDelta = 20;
    else if (days <= 14) scoreDelta = 10;
    else scoreDelta = -10;

    get().updateTrustScore(currentUserId, scoreDelta);
  },

  sendNudge: (nudgeId: string) => {
    set((state) => ({
      nudges: state.nudges.map((n) =>
        n.id === nudgeId ? { ...n, status: "sent" as const } : n
      ),
    }));
  },

  createNudge: (expenseId: string, toUserId: string) => {
    const { expenses, currentUserId, getNudgeLevelForExpense } = get();
    const expense = expenses.find((e) => e.id === expenseId);
    if (!expense) return;

    const level = getNudgeLevelForExpense(expense);
    const messages: Record<string, string> = {
      friendly: "Hey! Just a friendly reminder about the pending split 😊",
      warning: "Your payment is overdue. Please settle up soon.",
      critical: "URGENT: This payment is seriously overdue. Please pay immediately!",
    };

    const nudge: Nudge = {
      id: generateId(),
      expenseId,
      fromUserId: currentUserId,
      toUserId,
      level,
      status: "pending",
      createdAt: new Date().toISOString(),
      message: messages[level],
    };
    set((state) => ({ nudges: [...state.nudges, nudge] }));

    if (level === "critical") {
      get().updateTrustScore(toUserId, -25);
    } else if (level === "warning") {
      get().updateTrustScore(toUserId, -10);
    }
  },

  setFilterTab: (tab: FilterTab) => set({ filterTab: tab }),

  setActiveGroup: (groupId: string) => set({ activeGroupId: groupId }),

  updateTrustScore: (userId: string, delta: number) => {
    set((state) => ({
      users: state.users.map((u) =>
        u.id === userId
          ? { ...u, trustScore: Math.max(0, Math.min(100, u.trustScore + delta)) }
          : u
      ),
    }));
  },

  createGroup: (name: string, emails: string[]) => {
    const state = get();
    const groupId = generateId();
    const inviteBaseUrl = process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000";
    const sanitizedEmails = emails
      .map((email) => email.trim().toLowerCase())
      .filter((email) => email.length > 0);

    const invites: GroupInvite[] = sanitizedEmails.map((email) => ({
      id: generateId(),
      groupId,
      email,
      inviteLink: `${inviteBaseUrl}/invite/${groupId}-${Math.random().toString(36).slice(2, 10)}`,
      invitedByUserId: state.currentUserId,
      status: "pending",
      sentAt: new Date().toISOString(),
    }));

    const newGroup: Group = {
      id: groupId,
      name,
      memberIds: [state.currentUserId],
      createdAt: new Date().toISOString(),
    };

    set((prev) => ({
      groups: [newGroup, ...prev.groups],
      groupInvites: [...invites, ...prev.groupInvites],
      activeGroupId: groupId,
    }));

    return { groupId, invites };
  },

  markInviteSent: (inviteId: string) => {
    set((state) => ({
      groupInvites: state.groupInvites.map((invite) =>
        invite.id === inviteId ? { ...invite, status: "sent" } : invite
      ),
    }));
  },

  acceptInvite: (inviteId: string, userId: string) => {
    set((state) => {
      const invite = state.groupInvites.find((i) => i.id === inviteId);
      if (!invite) return state;

      return {
        groupInvites: state.groupInvites.map((i) =>
          i.id === inviteId ? { ...i, status: "accepted" } : i
        ),
        groups: state.groups.map((g) =>
          g.id === invite.groupId && !g.memberIds.includes(userId)
            ? { ...g, memberIds: [...g.memberIds, userId] }
            : g
        ),
      };
    });
  },

  loadForUser: (userId: string, _email: string) => {
    set({
      users: [{ id: userId, name: "", email: _email, avatar: "", trustScore: 65 }],
      groups: [],
      expenses: [],
      nudges: [],
      groupInvites: [],
      payments: [],
      currentUserId: userId,
      activeGroupId: "",
      filterTab: "all",
    });
  },
}));
