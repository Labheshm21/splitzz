import { NextResponse } from "next/server";
import {
  getExpensesWithMeta,
} from "@/lib/queries/getExpensesWithMeta";
import type { ExpensesApiError, ExpensesApiSuccess } from "@/types/expense";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const expenses = await getExpensesWithMeta();
    const response: ExpensesApiSuccess = { ok: true, expenses };
    return NextResponse.json(response);
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Failed to load expenses metadata";
    const response: ExpensesApiError = { ok: false, error: message };
    return NextResponse.json(response, { status: 500 });
  }
}
