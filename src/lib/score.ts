import type { SupabaseClient } from "@supabase/supabase-js";

const MIN_TRUST_SCORE = 300;

type UserScoreRow = {
  trust_score: number | null;
};

export async function updateTrustScore(
  supabase: SupabaseClient,
  userId: string,
  delta: number,
  reason: string
): Promise<number> {
  const { data: userData, error: userError } = await supabase
    .from("users")
    .select("trust_score")
    .eq("id", userId)
    .maybeSingle();

  if (userError) {
    throw new Error(`Failed to read user trust score: ${userError.message}`);
  }

  const user = userData as UserScoreRow | null;
  const currentScore = user?.trust_score ?? MIN_TRUST_SCORE;
  const nextScore = Math.max(MIN_TRUST_SCORE, currentScore + delta);

  const { error: updateError } = await supabase
    .from("users")
    .update({ trust_score: nextScore })
    .eq("id", userId);

  if (updateError) {
    throw new Error(`Failed to update trust score: ${updateError.message}`);
  }

  const { error: historyError } = await supabase
    .from("trust_score_history")
    .insert({
      user_id: userId,
      score: nextScore,
      reason,
      created_at: new Date().toISOString(),
    });

  if (historyError) {
    throw new Error(
      `Failed to insert trust score history: ${historyError.message}`
    );
  }

  return nextScore;
}
