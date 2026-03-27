import "dotenv/config";
import express from "express";
import pkg from "pg";
import { v4 as uuidv4, validate as uuidValidate } from "uuid";
import cors from "cors";
import { calculateLateDelta, updateTrustScore, applyDecay, normalizeTrustScore } from "./trust-score.js";
import { authMiddleware } from "./auth-middleware.js";

const { Pool } = pkg;

const app = express();
app.use(express.json());
app.use(cors());

const pgPort = Number(process.env.PG_PORT || 5432);
const usePgSsl = process.env.PG_SSL === "true";
const pool = new Pool({
  host: process.env.PG_HOST,
  port: Number.isFinite(pgPort) ? pgPort : 5432,
  user: process.env.PG_USER,
  password: process.env.PG_PASSWORD,
  database: process.env.PG_DATABASE || "postgres",
  ssl: usePgSsl
    ? { rejectUnauthorized: process.env.PG_SSL_REJECT_UNAUTHORIZED !== "false" }
    : undefined,
});

/* ---------- helper: resolve cognito sub → internal UUID ---------- */
async function getInternalUserId(cognitoSub) {
  const result = await pool.query(
    `SELECT id FROM users WHERE cognito_id = $1`,
    [cognitoSub]
  );
  if (result.rows.length === 0) return null;
  return result.rows[0].id;
}

/* ================== AUTH: SYNC USER ================== */
app.post("/auth/sync-user", authMiddleware, async (req, res) => {
  try {
    const { sub: cognitoId, email, name } = req.user;
    console.log("[sync-user] incoming", { cognitoId, email, name });

    const result = await pool.query(
      `INSERT INTO users (id, cognito_id, email, name, trust_score)
       VALUES ($1, $2, $3, $4, 65)
       ON CONFLICT (cognito_id)
       DO UPDATE SET email = EXCLUDED.email, name = COALESCE(NULLIF(EXCLUDED.name, ''), users.name)
       RETURNING id`,
      [uuidv4(), cognitoId, email, name || ""]
    );

    const userId = result.rows[0].id;
    console.log("[sync-user] resolved", { userId, cognitoId, email });
    res.json({ userId, created: true });
  } catch (err) {
    console.error("SYNC USER ERROR:", err.message);
    res.status(500).json({ error: err.message });
  }
});

/* ================== LIST GROUPS ================== */
app.get("/groups", authMiddleware, async (req, res) => {
  try {
    const userId = await getInternalUserId(req.user.sub);
    if (!userId) return res.json([]);

    const result = await pool.query(
      `SELECT g.id, g.name, g.created_at,
              (SELECT COUNT(*) FROM group_members gm WHERE gm.group_id = g.id) as member_count
       FROM groups g
       INNER JOIN group_members gm ON gm.group_id = g.id AND gm.user_id = $1
       ORDER BY g.created_at DESC`,
      [userId]
    );
    res.json(result.rows);
  } catch (err) {
    console.error("LIST GROUPS ERROR:", err.message);
    res.status(500).json({ error: err.message });
  }
});

/* ================== CREATE GROUP ================== */
app.post("/groups", authMiddleware, async (req, res) => {
  try {
    const { name } = req.body || {};
    if (!name) {
      return res.status(400).json({ error: "name is required" });
    }

    const userId = await getInternalUserId(req.user.sub);
    if (!userId) return res.status(401).json({ error: "User not synced" });

    const groupId = uuidv4();

    await pool.query(
      "INSERT INTO groups (id, name, created_by) VALUES ($1,$2,$3)",
      [groupId, name, userId]
    );

    await pool.query(
      "INSERT INTO group_members (group_id, user_id) VALUES ($1,$2)",
      [groupId, userId]
    );

    res.json({ groupId });
  } catch (err) {
    console.error("CREATE GROUP ERROR:", err.message);
    res.status(500).json({ error: err.message });
  }
});

/* ================== ADD MEMBER TO GROUP ================== */
app.post("/groups/:id/add-member", authMiddleware, async (req, res) => {
  try {
    const groupId = req.params.id;
    const { email } = req.body || {};

    if (!groupId || !uuidValidate(groupId)) {
      return res.status(400).json({ error: "Invalid groupId" });
    }

    const normalizedEmail = String(email || "").trim();
    if (!normalizedEmail) {
      return res.status(400).json({ error: "email is required" });
    }

    const requesterId = await getInternalUserId(req.user.sub);
    if (!requesterId) return res.status(401).json({ error: "User not synced" });

    const requesterInGroup = await pool.query(
      `SELECT 1 FROM group_members
       WHERE group_id = $1 AND user_id = $2`,
      [groupId, requesterId]
    );

    if (requesterInGroup.rows.length === 0) {
      return res.status(403).json({ error: "Forbidden" });
    }

    const userLookup = await pool.query(
      `SELECT id FROM users WHERE email = $1`,
      [normalizedEmail]
    );

    if (userLookup.rows.length === 0) {
      return res.status(404).json({ error: "User not found. Ask them to sign up first." });
    }

    await pool.query(
      `INSERT INTO group_members (group_id, user_id)
       VALUES ($1, $2)
       ON CONFLICT DO NOTHING`,
      [groupId, userLookup.rows[0].id]
    );

    res.json({ success: true });
  } catch (err) {
    console.error("ADD MEMBER ERROR:", err.message);
    res.status(500).json({ error: err.message });
  }
});

/* ================== ADD EXPENSE ================== */
app.post("/expenses", authMiddleware, async (req, res) => {
  try {
    const { groupId, amount, description, category = "other", splitType = "equal", splits = [] } = req.body || {};

    if (!groupId || !uuidValidate(groupId)) {
      return res.status(400).json({ error: "Invalid groupId" });
    }

    const numAmount = Number(amount);
    if (!numAmount || numAmount <= 0) {
      return res.status(400).json({ error: "amount must be a positive number" });
    }

    if (!description || typeof description !== "string" || !description.trim()) {
      return res.status(400).json({ error: "description is required" });
    }

    if (!["equal", "percentage", "exact"].includes(splitType)) {
      return res.status(400).json({ error: "splitType must be 'equal', 'percentage', or 'exact'" });
    }

    const userId = await getInternalUserId(req.user.sub);
    if (!userId) return res.status(401).json({ error: "User not synced" });

    const requesterInGroup = await pool.query(
      `SELECT 1 FROM group_members
       WHERE group_id = $1 AND user_id = $2`,
      [groupId, userId]
    );

    if (requesterInGroup.rows.length === 0) {
      return res.status(403).json({ error: "Forbidden" });
    }

    const membersResult = await pool.query(
      `SELECT user_id FROM group_members WHERE group_id = $1`,
      [groupId]
    );

    const members = membersResult.rows.map(r => r.user_id);

    if (members.length < 2) {
      return res.status(400).json({ error: "Group must have at least 2 members" });
    }

    // Validate and calculate splits based on type
    let calculatedSplits = [];

    if (splitType === "equal") {
      const splitAmount = numAmount / members.length;
      calculatedSplits = members.map((uid, i) => ({
        userId: uid,
        amount: i === members.length - 1
          ? numAmount - (splitAmount * (members.length - 1))
          : splitAmount,
        percentage: null
      }));
    } else if (splitType === "percentage") {
      if (!Array.isArray(splits) || splits.length === 0) {
        return res.status(400).json({ error: "splits array required for percentage split" });
      }

      const totalPercentage = splits.reduce((sum, s) => sum + (Number(s.percentage) || 0), 0);
      if (Math.abs(totalPercentage - 100) > 0.01) {
        return res.status(400).json({ error: `percentages must sum to 100, got ${totalPercentage}` });
      }

      calculatedSplits = splits.map((s, i) => {
        const percent = Number(s.percentage) || 0;
        const splitAmount = (numAmount * percent) / 100;
        return {
          userId: s.userId,
          amount: i === splits.length - 1 ? numAmount - splits.slice(0, -1).reduce((sum, x) => sum + (numAmount * x.percentage) / 100, 0) : splitAmount,
          percentage: percent
        };
      });
    } else if (splitType === "exact") {
      if (!Array.isArray(splits) || splits.length === 0) {
        return res.status(400).json({ error: "splits array required for exact split" });
      }

      const totalAmount = splits.reduce((sum, s) => sum + (Number(s.amount) || 0), 0);
      if (Math.abs(totalAmount - numAmount) > 0.01) {
        return res.status(400).json({ error: `split amounts must sum to ${numAmount}, got ${totalAmount}` });
      }

      calculatedSplits = splits.map(s => ({
        userId: s.userId,
        amount: Number(s.amount) || 0,
        percentage: null
      }));
    }

    const expenseId = uuidv4();
    const dueDate = new Date();
    dueDate.setDate(dueDate.getDate() + 3);

    await pool.query(
      "INSERT INTO expenses (id, group_id, paid_by, amount, description, due_date, category, split_type) VALUES ($1,$2,$3,$4,$5,$6,$7,$8)",
      [expenseId, groupId, userId, numAmount, description.trim(), dueDate.toISOString(), category, splitType]
    );

    for (const split of calculatedSplits) {
      await pool.query(
        "INSERT INTO expense_splits (id, expense_id, user_id, amount, percentage) VALUES ($1,$2,$3,$4,$5)",
        [uuidv4(), expenseId, split.userId, split.amount, split.percentage]
      );
    }

    console.log("[expense]", { expenseId, groupId, paidBy: userId, amount: numAmount, memberCount: members.length, category, splitType, dueDate: dueDate.toISOString() });
    res.json({ success: true, expenseId, dueDate: dueDate.toISOString() });
  } catch (err) {
    console.error("ADD EXPENSE ERROR:", err.message);
    res.status(500).json({ error: err.message });
  }
});

/* ================== GET BALANCES ================== */
app.get("/groups/:id/balances", authMiddleware, async (req, res) => {
  try {
    const groupId = req.params.id;

    const paid = await pool.query(
      `SELECT e.paid_by, SUM(e.amount) as total_paid
       FROM expenses e
       WHERE e.group_id=$1
       GROUP BY e.paid_by`,
      [groupId]
    );

    const owed = await pool.query(
      `SELECT es.user_id, SUM(es.amount) as total_owed
       FROM expense_splits es
       JOIN expenses e ON es.expense_id = e.id
       WHERE e.group_id=$1
       GROUP BY es.user_id`,
      [groupId]
    );

    const balance = {};
    paid.rows.forEach(r => {
      balance[r.paid_by] = (balance[r.paid_by] || 0) + Number(r.total_paid);
    });
    owed.rows.forEach(r => {
      balance[r.user_id] = (balance[r.user_id] || 0) - Number(r.total_owed);
    });

    res.json(balance);
  } catch (err) {
    console.error("BALANCE ERROR:", err.message);
    res.status(500).json({ error: err.message });
  }
});

/* ================== GET SETTLEMENTS ================== */
app.get("/groups/:id/settlements", authMiddleware, async (req, res) => {
  try {
    const groupId = req.params.id;

    const paid = await pool.query(
      `SELECT e.paid_by, SUM(e.amount) as total_paid
       FROM expenses e
       WHERE e.group_id=$1
       GROUP BY e.paid_by`,
      [groupId]
    );

    const owed = await pool.query(
      `SELECT es.user_id, SUM(es.amount) as total_owed
       FROM expense_splits es
       JOIN expenses e ON es.expense_id = e.id
       WHERE e.group_id=$1
       GROUP BY es.user_id`,
      [groupId]
    );

    const balance = {};
    paid.rows.forEach(r => {
      balance[r.paid_by] = (balance[r.paid_by] || 0) + Number(r.total_paid);
    });
    owed.rows.forEach(r => {
      balance[r.user_id] = (balance[r.user_id] || 0) - Number(r.total_owed);
    });

    const creditors = [];
    const debtors = [];

    for (const user in balance) {
      if (balance[user] > 0) creditors.push({ user, amount: balance[user] });
      if (balance[user] < 0) debtors.push({ user, amount: -balance[user] });
    }

    const settlements = [];
    let i = 0, j = 0;

    while (i < debtors.length && j < creditors.length) {
      const d = debtors[i];
      const c = creditors[j];
      const amount = Math.min(d.amount, c.amount);

      settlements.push({ from: d.user, to: c.user, amount });

      d.amount -= amount;
      c.amount -= amount;

      if (d.amount === 0) i++;
      if (c.amount === 0) j++;
    }

    res.json(settlements);
  } catch (err) {
    console.error("SETTLEMENT ERROR:", err.message);
    res.status(500).json({ error: err.message });
  }
});

/* ================== SETTLE PAYMENT ================== */
app.post("/settle", authMiddleware, async (req, res) => {
  try {
    const { groupId, from, to, amount } = req.body;

    if (!groupId || !from || !to || !amount) {
      return res.status(400).json({ error: "groupId, from, to, and amount are required" });
    }

    const numAmount = Number(amount);
    if (Number.isNaN(numAmount) || numAmount <= 0) {
      return res.status(400).json({ error: "amount must be a positive number" });
    }

    const expenseResult = await pool.query(
      `SELECT due_date FROM expenses
       WHERE group_id = $1
       ORDER BY due_date DESC NULLS LAST
       LIMIT 1`,
      [groupId]
    );

    let isLate = false;
    let daysLate = 0;
    let delta = 2;

    if (expenseResult.rows.length > 0 && expenseResult.rows[0].due_date) {
      const result = calculateLateDelta(expenseResult.rows[0].due_date);
      delta = result.delta;
      isLate = result.isLate;
      daysLate = result.daysLate;
    }

    console.log("[settle]", { groupId, from, to, isLate, daysLate, delta });

    const settlementId = uuidv4();
    await pool.query(
      `INSERT INTO settlements (id, from_user, to_user, group_id, amount, status, paid_at)
       VALUES ($1, $2, $3, $4, $5, 'completed', NOW())`,
      [settlementId, from, to, groupId, numAmount]
    );

    const updatedTrustScore = await updateTrustScore(pool, from, delta);

    await pool.query(
      `UPDATE users SET last_activity = now() WHERE id = $1`,
      [to]
    );

    await pool.query(
      `UPDATE users
       SET outstanding_balance = GREATEST(0, COALESCE(outstanding_balance, 0) - $1)
       WHERE id = $2`,
      [numAmount, from]
    );

    res.json({ success: true, updatedTrustScore, wasLate: isLate, daysLate });
  } catch (err) {
    console.error("SETTLE ERROR:", err.message);
    res.status(500).json({ error: err.message });
  }
});

/* ================== GET TRUST SCORE ================== */
app.get("/users/me/trust-score", authMiddleware, async (req, res) => {
  try {
    const userId = await getInternalUserId(req.user.sub);
    if (!userId) return res.status(404).json({ error: "User not found" });

    const result = await pool.query(
      `SELECT trust_score, last_activity, outstanding_balance FROM users WHERE id = $1`,
      [userId]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ error: "User not found" });
    }

    const row = result.rows[0];
    const normalized = normalizeTrustScore(row.trust_score);

    if (normalized !== Number(row.trust_score)) {
      await pool.query(`UPDATE users SET trust_score = $1 WHERE id = $2`, [normalized, userId]);
    }

    res.json({
      trustScore: normalized,
      lastActivity: row.last_activity,
      outstandingBalance: Number(row.outstanding_balance) || 0,
    });
  } catch (err) {
    console.error("TRUST SCORE ERROR:", err.message);
    res.status(500).json({ error: err.message });
  }
});

/* ================== APPLY DECAY ================== */
app.post("/users/me/apply-decay", authMiddleware, async (req, res) => {
  try {
    const userId = await getInternalUserId(req.user.sub);
    if (!userId) return res.status(404).json({ error: "User not found" });

    const result = await applyDecay(pool, userId);

    if (!result) {
      return res.status(404).json({ error: "User not found" });
    }

    res.json({ success: true, updatedTrustScore: result.score, decayApplied: result.decayApplied });
  } catch (err) {
    console.error("DECAY ERROR:", err.message);
    res.status(500).json({ error: err.message });
  }
});

/* ================== SETTLEMENT HISTORY ================== */
app.get("/groups/:id/settlement-history", authMiddleware, async (req, res) => {
  try {
    const result = await pool.query(
      `SELECT s.id, s.from_user, s.to_user, s.amount, s.status, s.created_at, s.paid_at
       FROM settlements s
       WHERE s.group_id = $1
       ORDER BY s.created_at DESC`,
      [req.params.id]
    );

    res.json(result.rows);
  } catch (err) {
    console.error("SETTLEMENT HISTORY ERROR:", err.message);
    res.status(500).json({ error: err.message });
  }
});

/* ================== START SERVER ================== */
const port = Number(process.env.PORT || 4000);
app.listen(port, () => {
  console.log(`Server running on port ${port}`);
});
