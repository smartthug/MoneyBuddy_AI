export type InvestmentAssumptions = {
  emergencyAnnualReturn: number; // e.g. 0.035
  goldAnnualReturn: number; // e.g. 0.06
  sipAnnualReturn: number; // e.g. 0.11
  swpSafeWithdrawalAnnualRate: number; // e.g. 0.05
};

export type InvestmentSeriesPoint = {
  year: number; // 0..10
  emergencyValue: number;
  goldSilverValue: number;
  sipValue: number;
  totalValue: number;
};

export type InvestmentPlan = {
  assumptions: InvestmentAssumptions;
  monthlySavings: number; // user's monthly savings amount

  emergencyMonthly: number;
  goldSilverMonthly: number;
  sipMonthly: number;

  emergencyFutureValue: number;
  goldSilverFutureValue: number;
  sipFutureValue: number;
  totalFutureValue: number;

  swp: {
    monthlyWithdrawal: number;
    yearsToLast: number;
    monthsToLast: number;
  };

  series: InvestmentSeriesPoint[];
};

const DEFAULT_ASSUMPTIONS: InvestmentAssumptions = {
  emergencyAnnualReturn: 0.035,
  goldAnnualReturn: 0.06,
  sipAnnualReturn: 0.11,
  swpSafeWithdrawalAnnualRate: 0.05,
};

const clampNonNegative = (v: number) => Math.max(0, Number.isFinite(v) ? v : 0);

const futureValueOfMonthlySIP = (monthlyContribution: number, annualReturn: number, years: number) => {
  const P = clampNonNegative(monthlyContribution);
  const r = annualReturn / 12;
  const n = Math.round(years * 12);

  if (P === 0) return 0;
  if (r === 0) return P * n;

  // FV of ordinary annuity:
  // P * [((1+r)^n - 1) / r]
  return P * (((1 + r) ** n - 1) / r);
};

export function calculateInvestmentPlan(
  monthlySavings: number,
  years: number = 10,
  assumptions: Partial<InvestmentAssumptions> = {},
): InvestmentPlan {
  const a: InvestmentAssumptions = { ...DEFAULT_ASSUMPTIONS, ...assumptions };

  const total = clampNonNegative(monthlySavings);
  const emergencyMonthly = total * 0.2;
  const goldSilverMonthly = total * 0.2;
  const sipMonthly = total * 0.6;

  const emergencyFutureValue = futureValueOfMonthlySIP(emergencyMonthly, a.emergencyAnnualReturn, years);
  const goldSilverFutureValue = futureValueOfMonthlySIP(goldSilverMonthly, a.goldAnnualReturn, years);
  const sipFutureValue = futureValueOfMonthlySIP(sipMonthly, a.sipAnnualReturn, years);
  const totalFutureValue = emergencyFutureValue + goldSilverFutureValue + sipFutureValue;

  // SWP: approximate "safe" monthly withdrawal as principal * rate / 12.
  // We use SIP future value only for the withdrawal source.
  const monthlyWithdrawal = sipFutureValue * (a.swpSafeWithdrawalAnnualRate / 12);
  const monthsToLast = monthlyWithdrawal > 0 ? sipFutureValue / monthlyWithdrawal : 0;
  const yearsToLast = monthsToLast / 12;

  const series: InvestmentSeriesPoint[] = [];
  for (let y = 0; y <= years; y += 1) {
    const monthsYears = y;
    const emergencyValue = futureValueOfMonthlySIP(emergencyMonthly, a.emergencyAnnualReturn, monthsYears);
    const goldSilverValue = futureValueOfMonthlySIP(goldSilverMonthly, a.goldAnnualReturn, monthsYears);
    const sipValue = futureValueOfMonthlySIP(sipMonthly, a.sipAnnualReturn, monthsYears);
    series.push({
      year: y,
      emergencyValue,
      goldSilverValue,
      sipValue,
      totalValue: emergencyValue + goldSilverValue + sipValue,
    });
  }

  return {
    assumptions: a,
    monthlySavings: total,
    emergencyMonthly,
    goldSilverMonthly,
    sipMonthly,
    emergencyFutureValue,
    goldSilverFutureValue,
    sipFutureValue,
    totalFutureValue,
    swp: {
      monthlyWithdrawal,
      yearsToLast,
      monthsToLast,
    },
    series,
  };
}

