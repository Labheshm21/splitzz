const SCORE_MIN = 1;
const SCORE_MAX = 100;
const SCORE_DEFAULT = 65;

function clamp(score) {
  return Math.max(SCORE_MIN, Math.min(SCORE_MAX, Math.round(score)));
}

function normalizeScore(raw) {
  const n = Number(raw);
  if (!Number.isFinite(n)) return SCORE_DEFAULT;
  if (n > 100) return clamp(Math.round(((n - 300) / 550) * 99 + 1));
  if (n < 1) return SCORE_DEFAULT;
  return n;
}

export function normalizeTrustScore(raw) {
  return normalizeScore(raw);
}

export function calculateLateDelta(dueDate) {
  const now = new Date();
  const due = new Date(dueDate);

  if (isNaN(due.getTime())) {
    return { delta: -3, isLate: true, daysLate: 0 };
  }

  const isLate = now > due;

  if (!isLate) {
    return { delta: 2, isLate: false, daysLate: 0 };
  }

  const daysLate = Math.floor((now - due) / (1000 * 60 * 60 * 24));

  let delta;
  if (daysLate <= 3) delta = -3;
  else if (daysLate <= 7) delta = -5;
  else delta = -10;

  return { delta, isLate: true, daysLate };
}

export async function updateTrustScore(pool, userId, delta) {
  const read = await pool.query(
    `SELECT trust_score FROM users WHERE id = $1`,
    [userId]
  );

  if (read.rows.length === 0) {
    throw new Error(`User ${userId} not found`);
  }

  const currentScore = normalizeScore(read.rows[0].trust_score);
  const newScore = clamp(currentScore + delta);

  console.log("[trust-score]", {
    userId,
    rawDB: read.rows[0].trust_score,
    currentScore,
    delta,
    newScore,
  });

  await pool.query(
    `UPDATE users SET trust_score = $1, last_activity = now() WHERE id = $2`,
    [newScore, userId]
  );

  return newScore;
}

export async function applyDecay(pool, userId) {
  const result = await pool.query(
    `SELECT trust_score, last_activity, outstanding_balance FROM users WHERE id = $1`,
    [userId]
  );

  if (result.rows.length === 0) return null;

  const user = result.rows[0];
  const currentScore = normalizeScore(user.trust_score);
  const now = new Date();
  const lastActivity = user.last_activity ? new Date(user.last_activity) : now;
  const daysSince = Math.floor((now - lastActivity) / (1000 * 60 * 60 * 24));
  const balance = Number(user.outstanding_balance) || 0;

  let penalty = 0;

  if (daysSince >= 60) {
    penalty = -3;
  } else if (daysSince >= 30) {
    penalty = -1;
  }

  if (balance > 0) {
    penalty -= 3;
  }

  if (penalty === 0) {
    if (currentScore !== Number(user.trust_score)) {
      await pool.query(`UPDATE users SET trust_score = $1 WHERE id = $2`, [currentScore, userId]);
    }
    return { score: currentScore, decayApplied: 0 };
  }

  const newScore = clamp(currentScore + penalty);

  console.log("[decay]", { userId, currentScore, penalty, newScore, daysSince, balance });

  await pool.query(
    `UPDATE users SET trust_score = $1 WHERE id = $2`,
    [newScore, userId]
  );

  return { score: newScore, decayApplied: penalty };
}
