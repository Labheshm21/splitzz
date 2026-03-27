import { getToken } from "./cognito";

const BASE_URL = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:4000";

function authHeaders(): Record<string, string> {
  const headers: Record<string, string> = { "Content-Type": "application/json" };
  const token = getToken();
  if (token) {
    headers["Authorization"] = `Bearer ${token}`;
  }
  return headers;
}

export interface Group {
  id: string;
  name: string;
  created_at: string;
  member_count: number;
}

export interface Settlement {
  from: string;
  to: string;
  amount: number;
}

export interface SettlementRecord {
  id: string;
  from_user: string;
  to_user: string;
  amount: number;
  status: string;
  created_at: string;
  paid_at?: string;
}

async function request<T>(url: string, options?: RequestInit): Promise<T> {
  const res = await fetch(url, {
    headers: authHeaders(),
    ...options,
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err.error || `Request failed (${res.status})`);
  }
  return res.json();
}

export function getGroups(): Promise<Group[]> {
  return request(`${BASE_URL}/groups`);
}

export function createGroup(name: string): Promise<{ groupId: string }> {
  return request(`${BASE_URL}/groups`, {
    method: "POST",
    body: JSON.stringify({ name }),
  });
}

export function addMemberToGroup(groupId: string, email: string): Promise<{ success: boolean }> {
  return request(`${BASE_URL}/groups/${groupId}/add-member`, {
    method: "POST",
    body: JSON.stringify({ email }),
  });
}

export function addExpense(data: {
  groupId: string;
  amount: number;
  description: string;
  category?: string;
  splitType?: "equal" | "percentage" | "exact";
  splits?: Array<{
    userId: string;
    percentage?: number;
    amount?: number;
  }>;
}): Promise<{ success: boolean; expenseId: string; dueDate: string }> {
  return request(`${BASE_URL}/expenses`, {
    method: "POST",
    body: JSON.stringify(data),
  });
}

export function getBalances(groupId: string): Promise<Record<string, number>> {
  return request(`${BASE_URL}/groups/${groupId}/balances`);
}

export function getSettlements(groupId: string): Promise<Settlement[]> {
  return request(`${BASE_URL}/groups/${groupId}/settlements`);
}

export function getSettlementHistory(groupId: string): Promise<SettlementRecord[]> {
  return request(`${BASE_URL}/groups/${groupId}/settlement-history`);
}

export function settlePayment(data: {
  groupId: string;
  from: string;
  to: string;
  amount: number;
}): Promise<{ success: boolean; updatedTrustScore: number; wasLate: boolean; daysLate: number }> {
  return request(`${BASE_URL}/settle`, {
    method: "POST",
    body: JSON.stringify(data),
  });
}
