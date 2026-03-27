const weekMessageTone: Record<1 | 2 | 3, string> = {
  1: "friendly",
  2: "firmer",
  3: "serious",
};

export function generateAIMessage(
  name: string,
  amount: number,
  week: 1 | 2 | 3,
  trustScore: number
): string {
  if (week === 1) {
    return `Hi ${name}, just a friendly reminder that $${amount.toFixed(
      2
    )} is due. Thanks for settling this soon.`;
  }

  if (week === 2) {
    return `Hi ${name}, this is a firmer reminder that your pending payment of $${amount.toFixed(
      2
    )} is overdue. Please complete it as soon as possible.`;
  }

  return `Hi ${name}, this is a serious notice: your $${amount.toFixed(
    2
  )} payment is over 3 weeks overdue. Your current trust score is ${trustScore}. Immediate action is required.`;
}

export function getNudgeTone(week: 1 | 2 | 3): "friendly" | "firmer" | "serious" {
  return weekMessageTone[week] as "friendly" | "firmer" | "serious";
}
