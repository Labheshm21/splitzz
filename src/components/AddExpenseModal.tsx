"use client";

import { useEffect, useMemo, useState } from "react";
import { useStore } from "@/lib/store";
import { ExpenseCategory, ExpenseLineItem, ExpenseSplitType } from "@/lib/types";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "./ui/dialog";
import { Button } from "./ui/button";
import { Input } from "./ui/input";
import { Label } from "./ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "./ui/select";
import { Tabs, TabsList, TabsTrigger } from "./ui/tabs";
import { cn, getCategoryEmoji, getInitials } from "@/lib/utils";
import { Plus, Receipt, Trash2 } from "lucide-react";

interface AddExpenseModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

const categories: { value: ExpenseCategory; label: string }[] = [
  { value: "food", label: "Food & Drinks" },
  { value: "transport", label: "Transport" },
  { value: "entertainment", label: "Entertainment" },
  { value: "utilities", label: "Utilities" },
  { value: "rent", label: "Rent" },
  { value: "shopping", label: "Shopping" },
  { value: "travel", label: "Travel" },
  { value: "other", label: "Other" },
];

type ItemizedDraft = {
  id: string;
  title: string;
  amount: string;
  assignedUserIds: string[];
};

const splitModes: { value: ExpenseSplitType; label: string }[] = [
  { value: "equal", label: "Equal" },
  { value: "percentage", label: "%" },
  { value: "exact", label: "Exact" },
  { value: "shares", label: "Shares" },
  { value: "itemized", label: "Itemized" },
];

function roundToCents(value: number): number {
  return Math.round((value + Number.EPSILON) * 100) / 100;
}

function parseNumber(value: string): number {
  const parsed = Number.parseFloat(value);
  return Number.isFinite(parsed) ? parsed : 0;
}

function normalizeAmounts(
  rawAmounts: Record<string, number>,
  totalAmount: number
): Record<string, number> {
  const roundedEntries = Object.entries(rawAmounts).map(([userId, amount]) => [
    userId,
    roundToCents(amount),
  ] as const);

  const currentTotal = roundToCents(
    roundedEntries.reduce((sum, [, amount]) => sum + amount, 0)
  );
  const diff = roundToCents(totalAmount - currentTotal);

  if (Math.abs(diff) < 0.01 || roundedEntries.length === 0) {
    return Object.fromEntries(roundedEntries);
  }

  let adjustIndex = 0;
  for (let i = 1; i < roundedEntries.length; i += 1) {
    if (roundedEntries[i][1] > roundedEntries[adjustIndex][1]) {
      adjustIndex = i;
    }
  }

  const [targetUserId, targetAmount] = roundedEntries[adjustIndex];
  roundedEntries[adjustIndex] = [targetUserId, roundToCents(targetAmount + diff)];
  return Object.fromEntries(roundedEntries);
}

function emptyItem(): ItemizedDraft {
  return {
    id: `item-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    title: "",
    amount: "",
    assignedUserIds: [],
  };
}

export function AddExpenseModal({ open, onOpenChange }: AddExpenseModalProps) {
  const { users, groups, activeGroupId, addExpense, currentUserId } = useStore();

  const [title, setTitle] = useState("");
  const [amount, setAmount] = useState("");
  const [paidById, setPaidById] = useState(currentUserId);
  const [splitBetween, setSplitBetween] = useState<string[]>([]);
  const [splitType, setSplitType] = useState<ExpenseSplitType>("equal");
  const [percentages, setPercentages] = useState<Record<string, string>>({});
  const [exactAmounts, setExactAmounts] = useState<Record<string, string>>({});
  const [shares, setShares] = useState<Record<string, string>>({});
  const [itemizedEntries, setItemizedEntries] = useState<ItemizedDraft[]>([emptyItem()]);
  const [category, setCategory] = useState<ExpenseCategory>("food");
  const [groupId, setGroupId] = useState(activeGroupId);
  const [submitting, setSubmitting] = useState(false);

  const selectedGroup = useMemo(
    () => groups.find((group) => group.id === groupId) ?? null,
    [groups, groupId]
  );
  const groupMembers = useMemo(
    () => users.filter((user) => selectedGroup?.memberIds.includes(user.id)),
    [users, selectedGroup]
  );

  useEffect(() => {
    const memberIds = groupMembers.map((member) => member.id);
    setSplitBetween(memberIds);
    if (!memberIds.includes(paidById)) {
      setPaidById(memberIds[0] ?? currentUserId);
    }

    const defaultPercentage = memberIds.length
      ? (100 / memberIds.length).toFixed(2)
      : "0";
    const sharedMap = Object.fromEntries(memberIds.map((id) => [id, "0"]));
    setExactAmounts(sharedMap);
    setShares(Object.fromEntries(memberIds.map((id) => [id, "1"])));
    setPercentages(
      Object.fromEntries(memberIds.map((id) => [id, defaultPercentage]))
    );
    setItemizedEntries([{
      ...emptyItem(),
      assignedUserIds: memberIds,
    }]);
  }, [groupMembers, currentUserId]);

  const toggleSplit = (userId: string) => {
    setSplitBetween((prev) =>
      prev.includes(userId)
        ? prev.filter((id) => id !== userId)
        : [...prev, userId]
    );
  };

  const toggleItemAssignment = (itemId: string, userId: string) => {
    setItemizedEntries((prev) =>
      prev.map((item) => {
        if (item.id !== itemId) return item;
        const assigned = item.assignedUserIds.includes(userId)
          ? item.assignedUserIds.filter((id) => id !== userId)
          : [...item.assignedUserIds, userId];
        return { ...item, assignedUserIds: assigned };
      })
    );
  };

  const updateItem = (itemId: string, patch: Partial<ItemizedDraft>) => {
    setItemizedEntries((prev) =>
      prev.map((item) => (item.id === itemId ? { ...item, ...patch } : item))
    );
  };

  const selectedUsers = useMemo(
    () => groupMembers.filter((member) => splitBetween.includes(member.id)),
    [groupMembers, splitBetween]
  );

  const numericAmount = parseNumber(amount);

  const splitResult = useMemo(() => {
    if (splitBetween.length < 2) {
      return { isValid: false, error: "Select at least 2 people.", splitAmounts: {} as Record<string, number> };
    }
    if (!(numericAmount > 0)) {
      return { isValid: false, error: "Amount must be greater than 0.", splitAmounts: {} as Record<string, number> };
    }

    const selectedIds = splitBetween;

    if (splitType === "equal") {
      const perPerson = numericAmount / selectedIds.length;
      const splitAmounts = normalizeAmounts(
        Object.fromEntries(selectedIds.map((id) => [id, perPerson])),
        numericAmount
      );
      return { isValid: true, error: null, splitAmounts };
    }

    if (splitType === "percentage") {
      const percentageMap = Object.fromEntries(
        selectedIds.map((id) => [id, Math.max(0, parseNumber(percentages[id] ?? "0"))])
      );
      const totalPercentage = Object.values(percentageMap).reduce(
        (sum, value) => sum + value,
        0
      );

      if (Math.abs(totalPercentage - 100) > 0.01) {
        return {
          isValid: false,
          error: "Percentages must total 100%.",
          splitAmounts: {},
        };
      }

      const splitAmounts = normalizeAmounts(
        Object.fromEntries(
          selectedIds.map((id) => [id, (numericAmount * percentageMap[id]) / 100])
        ),
        numericAmount
      );

      return {
        isValid: true,
        error: null,
        splitAmounts,
        splitPercentages: percentageMap,
      };
    }

    if (splitType === "exact") {
      const exactMap = Object.fromEntries(
        selectedIds.map((id) => [id, Math.max(0, parseNumber(exactAmounts[id] ?? "0"))])
      );
      const totalExact = roundToCents(
        Object.values(exactMap).reduce((sum, value) => sum + value, 0)
      );

      if (Math.abs(totalExact - numericAmount) > 0.01) {
        return {
          isValid: false,
          error: "Exact amounts must total the expense amount.",
          splitAmounts: {},
        };
      }

      return {
        isValid: true,
        error: null,
        splitAmounts: normalizeAmounts(exactMap, numericAmount),
      };
    }

    if (splitType === "shares") {
      const sharesMap = Object.fromEntries(
        selectedIds.map((id) => [id, Math.max(0, parseNumber(shares[id] ?? "0"))])
      );
      const totalShares = Object.values(sharesMap).reduce(
        (sum, value) => sum + value,
        0
      );

      if (totalShares <= 0) {
        return {
          isValid: false,
          error: "Total shares must be greater than 0.",
          splitAmounts: {},
        };
      }

      const splitAmounts = normalizeAmounts(
        Object.fromEntries(
          selectedIds.map((id) => [id, (numericAmount * sharesMap[id]) / totalShares])
        ),
        numericAmount
      );

      return {
        isValid: true,
        error: null,
        splitAmounts,
        splitShares: sharesMap,
      };
    }

    const preparedItems = itemizedEntries
      .map((item) => ({
        ...item,
        amount: Math.max(0, parseNumber(item.amount)),
        assignedUserIds: item.assignedUserIds.filter((id) => selectedIds.includes(id)),
      }))
      .filter((item) => item.amount > 0 && item.assignedUserIds.length > 0);

    if (preparedItems.length === 0) {
      return {
        isValid: false,
        error: "Add at least one valid line item.",
        splitAmounts: {},
      };
    }

    const totalItems = roundToCents(
      preparedItems.reduce((sum, item) => sum + item.amount, 0)
    );

    if (Math.abs(totalItems - numericAmount) > 0.01) {
      return {
        isValid: false,
        error: "Line items must total the expense amount.",
        splitAmounts: {},
      };
    }

    const accumulated: Record<string, number> = Object.fromEntries(
      selectedIds.map((id) => [id, 0])
    );

    preparedItems.forEach((item) => {
      const perAssigned = item.amount / item.assignedUserIds.length;
      item.assignedUserIds.forEach((userId) => {
        accumulated[userId] = (accumulated[userId] ?? 0) + perAssigned;
      });
    });

    const splitAmounts = normalizeAmounts(accumulated, numericAmount);

    const finalizedItems: ExpenseLineItem[] = preparedItems.map((item) => ({
      id: item.id,
      title: item.title.trim() || "Untitled item",
      amount: item.amount,
      assignedUserIds: item.assignedUserIds,
    }));

    return {
      isValid: true,
      error: null,
      splitAmounts,
      itemizedEntries: finalizedItems,
    };
  }, [
    amount,
    exactAmounts,
    itemizedEntries,
    numericAmount,
    percentages,
    shares,
    splitBetween,
    splitType,
  ]);

  const isValid = Boolean(title.trim() && splitResult.isValid && groupId && paidById);

  const handleSubmit = () => {
    if (!isValid) return;
    setSubmitting(true);

    setTimeout(() => {
      addExpense({
        title: title.trim(),
        amount: numericAmount,
        paidById,
        splitBetweenIds: splitBetween,
        splitType,
        splitAmounts: splitResult.splitAmounts,
        splitPercentages: splitResult.splitPercentages,
        splitShares: splitResult.splitShares,
        itemizedEntries: splitResult.itemizedEntries,
        groupId,
        category,
      });

      setTitle("");
      setAmount("");
      setSplitBetween(groupMembers.map((m) => m.id));
      setSplitType("equal");
      setCategory("food");
      setSubmitting(false);
      onOpenChange(false);
    }, 400);
  };

  const perPerson =
    splitBetween.length > 0 && numericAmount > 0
      ? numericAmount / splitBetween.length
      : 0;

  const splitTotal = roundToCents(
    Object.values(splitResult.splitAmounts).reduce((sum, value) => sum + value, 0)
  );

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <div className="rounded-lg bg-primary/10 p-1.5">
              <Receipt className="h-4 w-4 text-primary" />
            </div>
            Add Expense
          </DialogTitle>
          <DialogDescription>
            Split an expense with your group members.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-5 pt-2">
          <div className="space-y-2">
            <Label htmlFor="title">Description</Label>
            <Input
              id="title"
              placeholder="e.g. Dinner at Mario's"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              autoFocus
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-2">
              <Label htmlFor="amount">Amount ($)</Label>
              <Input
                id="amount"
                type="number"
                placeholder="0.00"
                min="0"
                step="0.01"
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
              />
            </div>
            <div className="space-y-2">
              <Label>Category</Label>
              <Select
                value={category}
                onValueChange={(v) => setCategory(v as ExpenseCategory)}
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {categories.map((c) => (
                    <SelectItem key={c.value} value={c.value}>
                      {getCategoryEmoji(c.value)} {c.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>

          <div className="space-y-2">
            <Label>Group</Label>
            <Select value={groupId} onValueChange={setGroupId}>
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {groups.map((g) => (
                  <SelectItem key={g.id} value={g.id}>
                    {g.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-2">
            <Label>Paid by</Label>
            <Select value={paidById} onValueChange={setPaidById}>
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {groupMembers.map((u) => (
                  <SelectItem key={u.id} value={u.id}>
                    {u.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-3">
            <Label>Split between</Label>
            <div className="grid grid-cols-2 gap-2">
              {groupMembers.map((user) => {
                const isChecked = splitBetween.includes(user.id);
                return (
                  <button
                    key={user.id}
                    type="button"
                    onClick={() => toggleSplit(user.id)}
                    className={cn(
                      "flex items-center gap-2.5 rounded-lg border p-2.5 text-left transition-all cursor-pointer",
                      isChecked
                        ? "border-primary/50 bg-primary/5"
                        : "border-border/50 hover:border-border"
                    )}
                  >
                    <div
                      className={cn(
                        "flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-xs font-bold transition-colors",
                        isChecked
                          ? "bg-primary text-primary-foreground"
                          : "bg-secondary text-muted-foreground"
                      )}
                    >
                      {getInitials(user.name)}
                    </div>
                    <span className="truncate text-sm font-medium">
                      {user.name.split(" ")[0]}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="space-y-3">
            <Label>Split method</Label>
            <Tabs
              value={splitType}
              onValueChange={(value) => setSplitType(value as ExpenseSplitType)}
            >
              <TabsList className="grid w-full grid-cols-5">
                {splitModes.map((mode) => (
                  <TabsTrigger key={mode.value} value={mode.value} className="px-1 text-xs">
                    {mode.label}
                  </TabsTrigger>
                ))}
              </TabsList>
            </Tabs>

            {splitType === "percentage" && (
              <div className="space-y-2 rounded-lg border border-border/50 p-3">
                {selectedUsers.map((user) => (
                  <div key={user.id} className="flex items-center gap-2">
                    <span className="w-24 truncate text-sm text-muted-foreground">
                      {user.name.split(" ")[0]}
                    </span>
                    <Input
                      type="number"
                      min="0"
                      step="0.01"
                      value={percentages[user.id] ?? "0"}
                      onChange={(e) =>
                        setPercentages((prev) => ({ ...prev, [user.id]: e.target.value }))
                      }
                    />
                    <span className="text-sm text-muted-foreground">%</span>
                  </div>
                ))}
              </div>
            )}

            {splitType === "exact" && (
              <div className="space-y-2 rounded-lg border border-border/50 p-3">
                {selectedUsers.map((user) => (
                  <div key={user.id} className="flex items-center gap-2">
                    <span className="w-24 truncate text-sm text-muted-foreground">
                      {user.name.split(" ")[0]}
                    </span>
                    <Input
                      type="number"
                      min="0"
                      step="0.01"
                      value={exactAmounts[user.id] ?? "0"}
                      onChange={(e) =>
                        setExactAmounts((prev) => ({ ...prev, [user.id]: e.target.value }))
                      }
                    />
                  </div>
                ))}
              </div>
            )}

            {splitType === "shares" && (
              <div className="space-y-2 rounded-lg border border-border/50 p-3">
                {selectedUsers.map((user) => (
                  <div key={user.id} className="flex items-center gap-2">
                    <span className="w-24 truncate text-sm text-muted-foreground">
                      {user.name.split(" ")[0]}
                    </span>
                    <Input
                      type="number"
                      min="0"
                      step="1"
                      value={shares[user.id] ?? "1"}
                      onChange={(e) =>
                        setShares((prev) => ({ ...prev, [user.id]: e.target.value }))
                      }
                    />
                    <span className="text-sm text-muted-foreground">share</span>
                  </div>
                ))}
              </div>
            )}

            {splitType === "itemized" && (
              <div className="space-y-2 rounded-lg border border-border/50 p-3">
                {itemizedEntries.map((item) => (
                  <div key={item.id} className="space-y-2 rounded-md border border-border/40 p-2">
                    <div className="flex items-center gap-2">
                      <Input
                        placeholder="Item name"
                        value={item.title}
                        onChange={(e) => updateItem(item.id, { title: e.target.value })}
                      />
                      <Input
                        className="w-28"
                        type="number"
                        min="0"
                        step="0.01"
                        placeholder="0.00"
                        value={item.amount}
                        onChange={(e) => updateItem(item.id, { amount: e.target.value })}
                      />
                      <Button
                        type="button"
                        size="icon"
                        variant="ghost"
                        onClick={() =>
                          setItemizedEntries((prev) =>
                            prev.length > 1 ? prev.filter((entry) => entry.id !== item.id) : prev
                          )
                        }
                        disabled={itemizedEntries.length === 1}
                      >
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </div>
                    <div className="flex flex-wrap gap-1.5">
                      {selectedUsers.map((user) => {
                        const selected = item.assignedUserIds.includes(user.id);
                        return (
                          <button
                            key={`${item.id}-${user.id}`}
                            type="button"
                            onClick={() => toggleItemAssignment(item.id, user.id)}
                            className={cn(
                              "rounded-full border px-2 py-1 text-[11px] font-medium transition-colors",
                              selected
                                ? "border-primary/60 bg-primary/10 text-primary"
                                : "border-border/60 text-muted-foreground hover:border-border"
                            )}
                          >
                            {user.name.split(" ")[0]}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                ))}
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() =>
                    setItemizedEntries((prev) => [
                      ...prev,
                      { ...emptyItem(), assignedUserIds: splitBetween },
                    ])
                  }
                >
                  <Plus className="h-3.5 w-3.5" />
                  Add item
                </Button>
              </div>
            )}
          </div>

          {perPerson > 0 && (
            <div className="rounded-lg bg-secondary/50 p-3">
              <div className="mb-2 flex items-center justify-between">
                <p className="text-xs text-muted-foreground">Split preview</p>
                <p className="text-xs text-muted-foreground">Total ${splitTotal.toFixed(2)}</p>
              </div>
              {splitType === "equal" && (
                <p className="mb-2 text-xs text-muted-foreground">
                  Equal split: ${perPerson.toFixed(2)} each
                </p>
              )}
              <div className="space-y-1.5">
                {selectedUsers.map((user) => (
                  <div key={`preview-${user.id}`} className="flex items-center justify-between text-sm">
                    <span className="text-muted-foreground">{user.name.split(" ")[0]}</span>
                    <span className="font-semibold text-foreground">
                      ${(splitResult.splitAmounts[user.id] ?? 0).toFixed(2)}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {splitResult.error && (
            <p className="text-xs font-medium text-red-400">{splitResult.error}</p>
          )}

          <Button
            className="w-full"
            size="lg"
            onClick={handleSubmit}
            disabled={!isValid || submitting}
          >
            {submitting ? (
              <div className="h-4 w-4 animate-spin rounded-full border-2 border-current border-t-transparent" />
            ) : (
              <>
                <Plus className="h-4 w-4" />
                Add Expense
              </>
            )}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
