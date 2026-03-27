import { User, Group, Expense, Nudge, GroupInvite, TrustScorePolicyRule } from "./types";

export const CURRENT_USER_ID = "u1";

export const mockUsers: User[] = [
  {
    id: "u1",
    name: "You (Alex)",
    email: "alex@trustsplit.com",
    avatar: "",
    trustScore: 82,
  },
  {
    id: "u2",
    name: "Jordan Lee",
    email: "jordan@trustsplit.com",
    avatar: "",
    trustScore: 91,
  },
  {
    id: "u3",
    name: "Priya Sharma",
    email: "priya@trustsplit.com",
    avatar: "",
    trustScore: 67,
  },
  {
    id: "u4",
    name: "Marcus Chen",
    email: "marcus@trustsplit.com",
    avatar: "",
    trustScore: 45,
  },
  {
    id: "u5",
    name: "Sophia Reyes",
    email: "sophia@trustsplit.com",
    avatar: "",
    trustScore: 78,
  },
];

export const mockGroups: Group[] = [
  {
    id: "g1",
    name: "Apartment 4B",
    memberIds: ["u1", "u2", "u3", "u4"],
    createdAt: "2025-12-01",
  },
  {
    id: "g2",
    name: "Weekend Trip Crew",
    memberIds: ["u1", "u2", "u5"],
    createdAt: "2026-01-15",
  },
  {
    id: "g3",
    name: "Work Lunches",
    memberIds: ["u1", "u3", "u4", "u5"],
    createdAt: "2026-02-01",
  },
];

const today = new Date();
const daysAgo = (n: number) => {
  const d = new Date(today);
  d.setDate(d.getDate() - n);
  return d.toISOString();
};

export const mockExpenses: Expense[] = [
  {
    id: "e1",
    title: "Grocery Run",
    amount: 124.5,
    paidById: "u1",
    splitBetweenIds: ["u1", "u2", "u3", "u4"],
    groupId: "g1",
    date: daysAgo(1),
    settled: false,
    category: "food",
  },
  {
    id: "e2",
    title: "Electricity Bill",
    amount: 89.0,
    paidById: "u2",
    splitBetweenIds: ["u1", "u2", "u3", "u4"],
    groupId: "g1",
    date: daysAgo(3),
    settled: false,
    category: "utilities",
  },
  {
    id: "e3",
    title: "Airbnb Booking",
    amount: 450.0,
    paidById: "u1",
    splitBetweenIds: ["u1", "u2", "u5"],
    groupId: "g2",
    date: daysAgo(5),
    settled: false,
    category: "travel",
  },
  {
    id: "e4",
    title: "Team Lunch - Sushi",
    amount: 78.4,
    paidById: "u5",
    splitBetweenIds: ["u1", "u3", "u4", "u5"],
    groupId: "g3",
    date: daysAgo(2),
    settled: false,
    category: "food",
  },
  {
    id: "e5",
    title: "Uber to Airport",
    amount: 45.0,
    paidById: "u1",
    splitBetweenIds: ["u1", "u2", "u5"],
    groupId: "g2",
    date: daysAgo(7),
    settled: true,
    category: "transport",
  },
  {
    id: "e6",
    title: "Netflix Subscription",
    amount: 22.99,
    paidById: "u3",
    splitBetweenIds: ["u1", "u2", "u3"],
    groupId: "g1",
    date: daysAgo(10),
    settled: false,
    category: "entertainment",
  },
  {
    id: "e7",
    title: "Office Supplies",
    amount: 34.5,
    paidById: "u4",
    splitBetweenIds: ["u1", "u3", "u4", "u5"],
    groupId: "g3",
    date: daysAgo(14),
    settled: false,
    category: "shopping",
  },
  {
    id: "e8",
    title: "Pizza Night",
    amount: 62.0,
    paidById: "u1",
    splitBetweenIds: ["u1", "u2", "u3", "u4"],
    groupId: "g1",
    date: daysAgo(18),
    settled: false,
    category: "food",
  },
  {
    id: "e9",
    title: "Gas for Road Trip",
    amount: 55.0,
    paidById: "u2",
    splitBetweenIds: ["u1", "u2", "u5"],
    groupId: "g2",
    date: daysAgo(21),
    settled: false,
    category: "transport",
  },
];

export const mockNudges: Nudge[] = [
  {
    id: "n1",
    expenseId: "e7",
    fromUserId: "u4",
    toUserId: "u1",
    level: "warning",
    status: "pending",
    createdAt: daysAgo(7),
    message: "Hey, the office supplies split is still pending. Could you settle up?",
  },
  {
    id: "n2",
    expenseId: "e9",
    fromUserId: "u2",
    toUserId: "u1",
    level: "critical",
    status: "pending",
    createdAt: daysAgo(14),
    message: "The gas money from the road trip is 3 weeks overdue. Please pay up!",
  },
  {
    id: "n3",
    expenseId: "e6",
    fromUserId: "u3",
    toUserId: "u1",
    level: "friendly",
    status: "sent",
    createdAt: daysAgo(3),
    message: "Friendly reminder about the Netflix split 😊",
  },
];

export const mockGroupInvites: GroupInvite[] = [
  {
    id: "gi1",
    groupId: "g1",
    email: "newroomie@example.com",
    inviteLink: "https://trustsplit.app/invite/g1-token-roomie",
    invitedByUserId: "u1",
    status: "sent",
    sentAt: daysAgo(2),
  },
];

export const trustScorePolicyRules: TrustScorePolicyRule[] = [
  {
    id: "r1",
    title: "On-time payment",
    impact: 20,
    description: "Settle your share within the first week of due date.",
    consequence: "Improves your reliability and lowers friction in new groups.",
  },
  {
    id: "r2",
    title: "Late payment (Week 2)",
    impact: -10,
    description: "Payment remains pending in the second overdue week.",
    consequence: "You get a warning nudge and your trust starts dropping.",
  },
  {
    id: "r3",
    title: "Overdue 3+ weeks",
    impact: -25,
    description: "Payment remains unsettled in week 3 and beyond.",
    consequence:
      "Final notice is triggered, trust penalty is applied, and future group invites may decline.",
  },
  {
    id: "r4",
    title: "Consistent behavior",
    impact: 15,
    description: "Multiple consecutive on-time settlements.",
    consequence: "You unlock higher trust tier visibility for teammates.",
  },
];
