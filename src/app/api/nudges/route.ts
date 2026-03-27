import { NextResponse } from "next/server";
import { Resend } from "resend";
import { getOverdueInfo } from "@/lib/overdue";
import { generateAIMessage, getNudgeTone } from "@/lib/nudge";
import { getSupabaseServiceClient } from "@/lib/supabase-server";
import { updateTrustScore } from "@/lib/score";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

type ExpenseSplitRow = {
  id: string;
  user_id: string;
  due_date: string | null;
  is_settled: boolean;
  reminder_count: number | null;
  amount: number | null;
};

type UserRow = {
  id: string;
  name: string | null;
  email: string | null;
  trust_score: number | null;
};

type ExistingNudgeRow = {
  id: string;
  penalty_applied: boolean | null;
};

async function applyWeek3PenaltyIfNeeded(params: {
  supabase: ReturnType<typeof getSupabaseServiceClient>;
  userId: string;
  splitDueDate: string;
}) {
  const { supabase, userId, splitDueDate } = params;

  const { data: existingPenalty, error: penaltyCheckError } = await supabase
    .from("trust_score_history")
    .select("id")
    .eq("user_id", userId)
    .eq("reason", "overdue_3_weeks")
    .gte("created_at", splitDueDate)
    .maybeSingle();

  if (penaltyCheckError) {
    throw new Error(
      `Failed penalty dedupe check for user ${userId}: ${penaltyCheckError.message}`
    );
  }

  if (existingPenalty) {
    return false;
  }

  await updateTrustScore(supabase, userId, -25, "overdue_3_weeks");
  return true;
}

async function processNudges() {
  const supabase = getSupabaseServiceClient();
  const resendApiKey = process.env.RESEND_API_KEY;
  const fromEmail = process.env.RESEND_FROM_EMAIL;

  const resend =
    resendApiKey && fromEmail ? new Resend(resendApiKey) : null;

  const stats = {
    scanned: 0,
    overdue: 0,
    skippedAlreadySent: 0,
    nudgesSent: 0,
    penaltiesApplied: 0,
  };

  const { data: splits, error: splitError } = await supabase
    .from("expense_splits")
    .select("id, user_id, due_date, is_settled, reminder_count, amount")
    .eq("is_settled", false)
    .not("due_date", "is", null);

  if (splitError) {
    throw new Error(`Failed to fetch unpaid splits: ${splitError.message}`);
  }

  const unpaidSplits = (splits ?? []) as ExpenseSplitRow[];
  stats.scanned = unpaidSplits.length;

  const userIds = [...new Set(unpaidSplits.map((s) => s.user_id))];

  const { data: usersData, error: usersError } = await supabase
    .from("users")
    .select("id, name, email, trust_score")
    .in("id", userIds);

  if (usersError) {
    throw new Error(`Failed to fetch users: ${usersError.message}`);
  }

  const users = (usersData ?? []) as UserRow[];
  const usersById = new Map(users.map((u) => [u.id, u]));

  for (const split of unpaidSplits) {
    if (!split.due_date) continue;

    const overdue = getOverdueInfo(new Date(split.due_date));
    if (overdue.status === "not_due" || overdue.week_number === 0) continue;

    stats.overdue += 1;
    const weekNumber = overdue.week_number as 1 | 2 | 3;

    const { data: existingNudge, error: nudgeCheckError } = await supabase
      .from("nudges")
      .select("id, penalty_applied")
      .eq("expense_split_id", split.id)
      .eq("week_number", weekNumber)
      .maybeSingle();

    if (nudgeCheckError) {
      throw new Error(
        `Failed nudge dedupe check for split ${split.id}: ${nudgeCheckError.message}`
      );
    }

    const priorNudge = (existingNudge ?? null) as ExistingNudgeRow | null;
    const shouldSendNudge = !priorNudge;
    let nudgeId = priorNudge?.id ?? null;

    const user = usersById.get(split.user_id);
    const recipientName = user?.name ?? "there";
    const recipientEmail = user?.email;
    const trustScore = user?.trust_score ?? 0;
    const amount = split.amount ?? 0;

    if (shouldSendNudge) {
      const emailContent = generateAIMessage(
        recipientName,
        amount,
        weekNumber,
        trustScore
      );

      if (recipientEmail && resend) {
        await resend.emails.send({
          from: fromEmail!,
          to: recipientEmail,
          subject: `TrustSplit reminder (${getNudgeTone(weekNumber)})`,
          text: emailContent,
        });
      }

      const { data: insertedNudge, error: insertNudgeError } = await supabase
        .from("nudges")
        .insert({
          user_id: split.user_id,
          expense_split_id: split.id,
          week_number: weekNumber,
          sent_at: new Date().toISOString(),
          email_content: emailContent,
          penalty_applied: false,
        })
        .select("id")
        .maybeSingle();

      if (insertNudgeError) {
        throw new Error(
          `Failed to insert nudge for split ${split.id}: ${insertNudgeError.message}`
        );
      }

      nudgeId = insertedNudge?.id ?? null;

      const { error: updateSplitError } = await supabase
        .from("expense_splits")
        .update({
          reminder_count: (split.reminder_count ?? 0) + 1,
        })
        .eq("id", split.id);

      if (updateSplitError) {
        throw new Error(
          `Failed updating reminder_count for split ${split.id}: ${updateSplitError.message}`
        );
      }

      stats.nudgesSent += 1;
    } else {
      stats.skippedAlreadySent += 1;
    }

    if (weekNumber >= 3) {
      const penaltyAlreadyAppliedOnNudge = priorNudge?.penalty_applied === true;

      if (!penaltyAlreadyAppliedOnNudge) {
        const applied = await applyWeek3PenaltyIfNeeded({
          supabase,
          userId: split.user_id,
          splitDueDate: split.due_date,
        });

        if (applied) {
          stats.penaltiesApplied += 1;
        }

        if (nudgeId) {
          const { error: markPenaltyError } = await supabase
            .from("nudges")
            .update({ penalty_applied: true })
            .eq("id", nudgeId);

          if (markPenaltyError) {
            throw new Error(
              `Failed to mark penalty on nudge ${nudgeId}: ${markPenaltyError.message}`
            );
          }
        }
      }
    }
  }

  return {
    ok: true,
    scanned: stats.scanned,
    overdue: stats.overdue,
    nudgesSent: stats.nudgesSent,
    penaltiesApplied: stats.penaltiesApplied,
    skippedAlreadySent: stats.skippedAlreadySent,
    emailMode: resend ? "resend" : "dry_run_no_resend_env",
  };
}

export async function GET() {
  try {
    const result = await processNudges();
    return NextResponse.json(result);
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Unknown nudge processing error";
    return NextResponse.json({ ok: false, error: message }, { status: 500 });
  }
}

export async function POST() {
  return GET();
}
