export interface User {
  id: string;
  name: string;
  email: string;
  avatar: string;
  trustScore: number;
}

export interface Group {
  id: string;
  name: string;
  memberIds: string[];
  createdAt: string;
}

export interface GroupInvite {
  id: string;
  groupId: string;
  email: string;
  inviteLink: string;
  invitedByUserId: string;
  status: "pending" | "sent" | "accepted" | "expired";
  sentAt: string;
}

export interface TrustScorePolicyRule {
  id: string;
  title: string;
  impact: number;
  description: string;
  consequence: string;
}

export interface Expense {
  id: string;
  title: string;
  amount: number;
  paidById: string;
  splitBetweenIds: string[];
  splitType?: ExpenseSplitType;
  splitAmounts?: Record<string, number>;
  splitShares?: Record<string, number>;
  splitPercentages?: Record<string, number>;
  itemizedEntries?: ExpenseLineItem[];
  groupId: string;
  date: string;
  settled: boolean;
  category: ExpenseCategory;
}

export type ExpenseSplitType =
  | "equal"
  | "percentage"
  | "exact"
  | "shares"
  | "itemized";

export interface ExpenseLineItem {
  id: string;
  title: string;
  amount: number;
  assignedUserIds: string[];
}

export type ExpenseCategory =
  | "food"
  | "transport"
  | "entertainment"
  | "utilities"
  | "rent"
  | "shopping"
  | "travel"
  | "other";

export interface Split {
  fromUserId: string;
  toUserId: string;
  amount: number;
  expenseId: string;
  settled: boolean;
}

export interface Payment {
  id: string;
  fromUserId: string;
  toUserId: string;
  amount: number;
  expenseId: string;
  date: string;
}

export type NudgeLevel = "friendly" | "warning" | "critical";
export type NudgeStatus = "pending" | "sent";

export interface Nudge {
  id: string;
  expenseId: string;
  fromUserId: string;
  toUserId: string;
  level: NudgeLevel;
  status: NudgeStatus;
  createdAt: string;
  message: string;
}

export type FilterTab = "all" | "i-owe" | "lent";

export interface Balance {
  userId: string;
  amount: number;
}
