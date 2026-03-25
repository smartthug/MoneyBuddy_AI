import { MoneyBuddyNeedsInput, MoneyBuddyNeedsResult } from "@/lib/moneybuddy/types";

const DAYS_PER_MONTH = 30;
const WEEKS_PER_MONTH = 4.33;

const sum = (numbers: number[]) =>
  numbers.reduce((acc, value) => acc + (Number.isFinite(value) ? value : 0), 0);

const toMonthlyIncome = (amount: number, salaryType: MoneyBuddyNeedsInput["salaryType"]): number => {
  if (!Number.isFinite(amount) || amount < 0) return 0;
  if (salaryType === "daily") return amount * DAYS_PER_MONTH;
  if (salaryType === "weekly") return amount * WEEKS_PER_MONTH;
  return amount;
};

const roundTo = (value: number, step: number) => Math.round(value / step) * step;

export function calculateMoneyBuddyNeeds(input: MoneyBuddyNeedsInput): MoneyBuddyNeedsResult {
  const monthlyIncome = toMonthlyIncome(input.salaryAmount, input.salaryType);

  const needsTotal = sum([
    input.housingCost,
    input.electricityBill,
    input.gasBill,
    input.groceryBill,
    input.hotelExpense,
    input.travelAmount,
    input.mobileRecharge,
    input.basicBills,
  ]);

  const remainingBalance = monthlyIncome - needsTotal;

  if (remainingBalance <= 0) {
    return {
      monthlyIncome,
      needsTotal,
      remainingBalance,
      defaultSavingsAmount: 0,
      defaultWantsAmount: 0,
    };
  }

  // "Savings high priority, wants low priority" default split.
  // Gemini can refine it, but this keeps the UI instant + consistent.
  let savingsRatio = 0.72;
  if (remainingBalance < monthlyIncome * 0.15) savingsRatio = 0.8;
  if (remainingBalance > monthlyIncome * 0.35) savingsRatio = 0.65;

  const rawSavings = remainingBalance * savingsRatio;
  const savingsAmount = Math.max(0, Math.min(remainingBalance, roundTo(rawSavings, 100)));
  const wantsAmount = Math.max(0, remainingBalance - savingsAmount);

  return {
    monthlyIncome,
    needsTotal,
    remainingBalance,
    defaultSavingsAmount: savingsAmount,
    defaultWantsAmount: wantsAmount,
  };
}
