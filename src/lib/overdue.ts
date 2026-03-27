export type OverdueStatus = "not_due" | "week1" | "week2" | "week3";

export interface OverdueInfo {
  status: OverdueStatus;
  days_overdue: number;
  week_number: 0 | 1 | 2 | 3;
}

const MS_PER_DAY = 1000 * 60 * 60 * 24;

export function getOverdueInfo(dueDate: Date): OverdueInfo {
  const now = Date.now();
  const due = dueDate.getTime();
  const daysOverdue = Math.floor((now - due) / MS_PER_DAY);

  if (daysOverdue < 0) {
    return { status: "not_due", days_overdue: daysOverdue, week_number: 0 };
  }

  if (daysOverdue < 7) {
    return { status: "week1", days_overdue: daysOverdue, week_number: 1 };
  }

  if (daysOverdue < 14) {
    return { status: "week2", days_overdue: daysOverdue, week_number: 2 };
  }

  return { status: "week3", days_overdue: daysOverdue, week_number: 3 };
}
