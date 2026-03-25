"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import TitleHero3D from "@/components/hero/TitleHero3D";
import Roadmap3D from "@/components/hero/Roadmap3D";
import type { RoadmapStep } from "@/components/hero/Roadmap3D";
import SplitCharts from "@/components/moneybuddy/SplitCharts";
import InvestmentPlanningModule from "@/components/moneybuddy/InvestmentPlanningModule";
import { calculateMoneyBuddyNeeds } from "@/lib/moneybuddy/calc";
import { AiRecommendationResponse, MoneyBuddyNeedsInput } from "@/lib/moneybuddy/types";

const initState: MoneyBuddyNeedsInput = {
  salaryAmount: 50000,
  salaryType: "monthly",

  housingType: "rent",
  housingCost: 14000,

  foodPreference: "mixed",
  electricityBill: 1800,
  gasBill: 900,
  groceryBill: 5200,
  hotelExpense: 2500,

  travelType: "bike",
  travelAmount: 1800,
  mobileRecharge: 399,

  basicBills: 2600,
};

const toCurrency = (value: number) =>
  new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", maximumFractionDigits: 0 }).format(
    value || 0,
  );

function NumberField({
  label,
  value,
  onChange,
  hint,
  hot,
  step,
}: {
  label: string;
  value: number;
  onChange: (value: number) => void;
  hint?: string;
  hot?: boolean;
  step?: number;
}) {
  return (
    <label className="space-y-2">
      <span className="text-sm text-[#F1E9E9]/80">{label}</span>
      {hint ? <span className="text-xs text-[#F1E9E9]/60">{hint}</span> : null}
      <input
        type="number"
        min={0}
        step={step ?? 100}
        value={value}
        onChange={(e) => onChange(Number(e.target.value) || 0)}
        className={`w-full rounded-xl border bg-[#15173D] px-3 py-2 text-[#F1E9E9] outline-none transition focus:border-[#E491C9] ${
          hot ? "border-[#E491C9]/80 shadow-[0_0_0_3px_rgba(228,145,201,0.18)]" : "border-[#982598]/60"
        }`}
      />
    </label>
  );
}

export default function Home() {
  const [form, setForm] = useState<MoneyBuddyNeedsInput>(initState);
  const [ai, setAi] = useState<AiRecommendationResponse | null>(null);
  const [aiLoading, setAiLoading] = useState(false);
  const [aiStale, setAiStale] = useState(false);
  const [showDashboard, setShowDashboard] = useState(false);

  const [mobileTab, setMobileTab] = useState<"inputs" | "dashboard">("inputs");

  const [changedField, setChangedField] = useState<string | null>(null);
  const changedTimerRef = useRef<number | null>(null);

  const requestIdRef = useRef(0);

  const result = useMemo(() => calculateMoneyBuddyNeeds(form), [form]);

  const savingsToShow = ai?.savingsAmount ?? result.defaultSavingsAmount;
  const wantsToShow = ai?.wantsAmount ?? result.defaultWantsAmount;

  const roadmapSteps = useMemo<RoadmapStep[]>(
    () => [
      { title: "Cover Needs", icon: "🏠", microcopy: "Your basics are covered" },
      { title: "Save First", icon: "💰", microcopy: "Save before you spend" },
      { title: "Invest Smartly", icon: "📈", microcopy: "Grow your money smartly" },
      { title: "Enjoy Life", icon: "🎉", microcopy: "Enjoy guilt-free weekends" },
    ],
    [],
  );

  const showGasAndGrocery = form.foodPreference === "home" || form.foodPreference === "mixed";
  const showHotelExpense = form.foodPreference === "hotel" || form.foodPreference === "mixed";

  const markChanged = (field: string) => {
    setChangedField(field);
    if (changedTimerRef.current) window.clearTimeout(changedTimerRef.current);
    changedTimerRef.current = window.setTimeout(() => setChangedField(null), 650);
  };

  const runAiPlan = () => {
    setAi(null);
    setAiStale(true);
    setAiLoading(true);
    setShowDashboard(true);
    requestIdRef.current += 1;
  };

  const onChangeFoodPreference = (foodPreference: MoneyBuddyNeedsInput["foodPreference"]) => {
    markChanged("foodPreference");
    setAi(null); // keep UI feeling responsive: local numbers update immediately; AI will refresh after debounce
    setForm((prev) => {
      if (foodPreference === "hotel") {
        return { ...prev, foodPreference, gasBill: 0, groceryBill: 0 };
      }
      if (foodPreference === "home") {
        return { ...prev, foodPreference, hotelExpense: 0 };
      }
      return { ...prev, foodPreference };
    });
  };

  // Live AI: debounce input changes and refresh dashboard automatically.
  useEffect(() => {
    if (!showDashboard) return;
    const debounceMs = 450;
    setAiStale(true);
    const controller = new AbortController();
    const timer = window.setTimeout(async () => {
      const currentRequestId = ++requestIdRef.current;

      setAiLoading(true);
      try {
        const response = await fetch("/api/ai/recommendations", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          signal: controller.signal,
          body: JSON.stringify({
            monthlyIncome: result.monthlyIncome,
            needsTotal: result.needsTotal,
            remainingBalance: result.remainingBalance,
            defaultSavingsAmount: result.defaultSavingsAmount,
            defaultWantsAmount: result.defaultWantsAmount,
            input: form,
          }),
        });

        const data = (await response.json()) as AiRecommendationResponse;

        if (currentRequestId === requestIdRef.current) setAi(data);
      } catch {
        // Keep local plan visible if AI fails (API route already has fallback).
      } finally {
        if (requestIdRef.current === currentRequestId) {
          setAiLoading(false);
          setAiStale(false);
        }
      }
    }, debounceMs);

    return () => {
      window.clearTimeout(timer);
      controller.abort();
    };
  }, [
    showDashboard,
    form,
    result.monthlyIncome,
    result.needsTotal,
    result.remainingBalance,
    result.defaultSavingsAmount,
    result.defaultWantsAmount,
  ]);

  const needsTooHigh =
    result.monthlyIncome > 0 ? result.needsTotal / result.monthlyIncome >= 0.65 : true;

  const densityLabel = result.remainingBalance <= 0 ? "Tight month" : result.remainingBalance < result.monthlyIncome * 0.1 ? "Low buffer" : "Good buffer";

  const aiSyncing = aiStale || aiLoading;

  // Show local computed split immediately while AI is syncing, then swap in AI once it returns.
  const savingsDisplayed = aiSyncing ? result.defaultSavingsAmount : savingsToShow;
  const wantsDisplayed = aiSyncing ? result.defaultWantsAmount : wantsToShow;

  const savingsStrong = !needsTooHigh && savingsDisplayed >= wantsDisplayed;
  const statusBadge = needsTooHigh ? "Needs Too High" : savingsStrong ? "Savings Strong" : "Needs Too High";

  const dashboardContent = showDashboard ? (
    <div className="space-y-6">
      <div className="rounded-3xl border border-[#982598]/50 bg-[#15173D] p-5 sm:p-7">
        <div className="flex items-start justify-between gap-3">
          <div className="space-y-2">
            <div className="text-sm font-semibold text-[#E491C9]">💡 Your Smart Plan</div>
            <div className="text-xs text-[#F1E9E9]/70">{aiSyncing ? "Updating your plan..." : ai?.title ?? "Auto-split preview (updates as AI responds)"}</div>
          </div>

          <span
            className={`rounded-full border px-3 py-1 text-xs ${
              needsTooHigh ? "border-[#E491C9]/60 text-[#E491C9]" : "border-[#982598]/70 text-[#982598]"
            }`}
          >
            {statusBadge}
          </span>
        </div>

        <div className="mt-4 grid gap-3 sm:grid-cols-3">
          <div className="rounded-2xl border border-[#982598]/45 bg-[#15173D] p-3">
            <p className="text-xs text-[#F1E9E9]/70">Needs</p>
            <p className="mt-1 text-lg font-semibold">{toCurrency(result.needsTotal)}</p>
          </div>
          <div className="rounded-2xl border border-[#E491C9]/45 bg-[#15173D] p-3">
            <p className="text-xs text-[#F1E9E9]/70">Savings (AI Recommended) ✅</p>
            <p className="mt-1 text-lg font-semibold text-[#E491C9]">{toCurrency(savingsDisplayed)}</p>
          </div>
          <div className="rounded-2xl border border-[#982598]/45 bg-[#15173D] p-3">
            <p className="text-xs text-[#F1E9E9]/70">Wants (Limit) ⚠️</p>
            <p className="mt-1 text-lg font-semibold">{toCurrency(wantsDisplayed)}</p>
          </div>
        </div>

        <div className="mt-4 flex flex-wrap items-center gap-2">
          <span className="rounded-full border border-[#982598]/45 bg-[#15173D] px-3 py-1 text-xs text-[#F1E9E9]/80">
            {densityLabel}
          </span>
          {aiSyncing ? (
            <span className="rounded-full border border-[#E491C9]/45 bg-[#15173D] px-3 py-1 text-xs text-[#E491C9]">AI updating...</span>
          ) : null}
        </div>
      </div>

      <div className="rounded-3xl border border-[#982598]/50 bg-[#15173D] p-5 sm:p-7">
        <div className="flex items-center justify-between gap-3">
          <h3 className="text-base font-semibold text-[#E491C9]">🗺️ AI Roadmap</h3>
          <span className="rounded-full border border-[#E491C9]/50 px-3 py-1 text-xs text-[#E491C9]">Step-by-step</span>
        </div>
        <div className="mt-3">
          <Roadmap3D steps={roadmapSteps} />
        </div>
      </div>

      {/* Investment / Tips / Lifestyle */}
      <div className="grid gap-6 lg:grid-cols-1">
        {/* Investment cards */}
        <div className="rounded-3xl border border-[#982598]/50 bg-[#15173D] p-5 sm:p-7">
          <h3 className="text-base font-semibold text-[#E491C9]">💼 Investment ideas</h3>
          <div className="mt-4 grid gap-3 sm:grid-cols-3">
            {(ai && !aiSyncing
              ? [
                  { title: "Stocks", icon: "📈", desc: ai.investmentOptions.stocks },
                  { title: "Gold/Silver", icon: "🪙", desc: ai.investmentOptions.goldSilver },
                  { title: "Savings", icon: "🏦", desc: ai.investmentOptions.savingsAccount },
                ]
              : [
                  { title: "Stocks", icon: "📈", desc: "" },
                  { title: "Gold/Silver", icon: "🪙", desc: "" },
                  { title: "Savings", icon: "🏦", desc: "" },
                ]
            ).map((item) => (
              <div
                key={item.title}
                className={`group rounded-2xl border border-[#982598]/50 bg-[#15173D] p-4 transition hover:border-[#E491C9]/70 hover:-translate-y-0.5 ${
                  aiSyncing ? "animate-pulse" : ""
                }`}
              >
                <div className="flex items-start gap-3">
                  <div className="text-2xl">{item.icon}</div>
                  <div>
                    <p className="font-semibold">{item.title}</p>
                    {aiSyncing ? (
                      <div className="mt-2 h-12 w-full rounded bg-[#982598]/15" />
                    ) : (
                      <p className="mt-2 text-xs leading-5 text-[#F1E9E9]/80">
                        {item.desc.length > 95 ? `${item.desc.slice(0, 95)}...` : item.desc}
                      </p>
                    )}
                  </div>
                </div>
                <div className="mt-3 h-1 w-full rounded bg-[#982598]/20" />
              </div>
            ))}
          </div>
        </div>

        {/* Smart tips */}
        <div className="rounded-3xl border border-[#982598]/50 bg-[#15173D] p-5 sm:p-7">
          <h3 className="text-base font-semibold text-[#E491C9]">⚡ Smart tips</h3>
          <div className="mt-4 flex flex-wrap gap-2">
            {aiSyncing && !ai ? (
              <>
                <span className="h-8 w-44 animate-pulse rounded-full border border-[#E491C9]/25 bg-[#15173D]" />
                <span className="h-8 w-56 animate-pulse rounded-full border border-[#E491C9]/25 bg-[#15173D]" />
                <span className="h-8 w-40 animate-pulse rounded-full border border-[#E491C9]/25 bg-[#15173D]" />
              </>
            ) : (
              (ai?.budgetTips ?? ["Savings first is the move. Automate a transfer.", "Keep wants low: plan 1-2 weekends max.", "Review recurring charges weekly."]).map(
                (t, idx) => (
                  <span
                    key={`${t}-${idx}`}
                    className="rounded-full border border-[#E491C9]/45 bg-[#15173D] px-3 py-2 text-xs text-[#F1E9E9]/85"
                  >
                    ⚡ {t.length > 60 ? `${t.slice(0, 60)}...` : t}
                  </span>
                ),
              )
            )}
          </div>
        </div>

        {/* Lifestyle suggestions */}
        <div className="rounded-3xl border border-[#982598]/50 bg-[#15173D] p-5 sm:p-7">
          <h3 className="text-base font-semibold text-[#E491C9]">🎉 Lifestyle wins</h3>
          <div className="mt-4 grid gap-3 sm:grid-cols-3">
            {["🍗", "🛍️", "📅"].map((emoji, i) => {
              const text = ai?.lifestyleSuggestions?.[i] ?? "";
              return (
                <div
                  key={`${emoji}-${i}`}
                  className={`rounded-2xl border border-[#E491C9]/35 bg-[#15173D] p-4 transition hover:border-[#E491C9]/70 ${
                    aiSyncing ? "animate-pulse" : ""
                  }`}
                >
                  <div className="text-2xl">{emoji}</div>
                  {aiSyncing && !text ? (
                    <div className="mt-2 h-10 rounded bg-[#982598]/15" />
                  ) : (
                    <p className="mt-2 text-xs leading-5 text-[#F1E9E9]/80">
                      {text.length > 95 ? `${text.slice(0, 95)}...` : text || "Plan this one thing guilt-free."}
                    </p>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* Charts (small + clean) */}
      <SplitCharts needsTotal={result.needsTotal} remainingBalance={result.remainingBalance} savingsAmount={savingsDisplayed} wantsAmount={wantsDisplayed} showAiBadge={Boolean(ai)} />

      {/* Investment planning module */}
      <InvestmentPlanningModule monthlySavings={savingsDisplayed} needsTotal={result.needsTotal} remainingBalance={result.remainingBalance} />
    </div>
  ) : null;

  const inputsCard = (
    <div className="space-y-5 rounded-3xl border border-[#982598]/50 bg-[#15173D] p-5 sm:p-7 lg:sticky lg:top-6">
      <div className="flex items-center justify-between gap-3">
        <div>
          <h2 className="text-2xl font-semibold">Your Needs</h2>
          <p className="mt-1 text-xs text-[#F1E9E9]/60">
            {showDashboard ? "Debounced AI updates your dashboard as you type." : "Tap the AI button to generate your dashboard."}
          </p>
        </div>
        {!showDashboard ? (
          <button
            type="button"
            onClick={runAiPlan}
            className="rounded-xl bg-[#982598] px-4 py-2 text-xs font-semibold text-[#15173D] transition hover:brightness-110"
          >
            Run AI Plan
          </button>
        ) : aiLoading ? (
          <span className="rounded-full border border-[#E491C9]/50 px-3 py-1 text-xs text-[#E491C9]">Syncing…</span>
        ) : (
          <span className="rounded-full border border-[#982598]/50 px-3 py-1 text-xs text-[#982598]">Live</span>
        )}
      </div>

      {/* Quick impact summary (helps mobile users) */}
      <div className="mt-4 flex flex-wrap items-center gap-2">
        <span
          className={`rounded-full border px-3 py-1 text-xs ${
            needsTooHigh ? "border-[#E491C9]/60 text-[#E491C9]" : "border-[#982598]/70 text-[#982598]"
          }`}
        >
          {statusBadge}
        </span>
        <span className="rounded-full border border-[#982598]/45 bg-[#15173D] px-3 py-1 text-xs text-[#F1E9E9]/80">{densityLabel}</span>
        {aiSyncing ? (
          <span className="rounded-full border border-[#E491C9]/45 bg-[#15173D] px-3 py-1 text-xs text-[#E491C9]">AI updating...</span>
        ) : null}
      </div>

      <div className="mt-3 grid gap-3 sm:grid-cols-3">
        <div className="rounded-2xl border border-[#982598]/45 bg-[#15173D] p-3">
          <p className="text-xs text-[#F1E9E9]/70">Needs</p>
          <p className="mt-1 text-lg font-semibold">{toCurrency(result.needsTotal)}</p>
        </div>
        <div className="rounded-2xl border border-[#E491C9]/45 bg-[#15173D] p-3">
          <p className="text-xs text-[#F1E9E9]/70">Savings {aiSyncing ? "(syncing)" : "(recommended)"} ✅</p>
          <p className="mt-1 text-lg font-semibold text-[#E491C9]">{toCurrency(savingsDisplayed)}</p>
        </div>
        <div className="rounded-2xl border border-[#982598]/45 bg-[#15173D] p-3">
          <p className="text-xs text-[#F1E9E9]/70">Wants (limit) ⚠️</p>
          <p className="mt-1 text-lg font-semibold">{toCurrency(wantsDisplayed)}</p>
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <NumberField
          label="Salary amount"
          value={form.salaryAmount}
          onChange={(salaryAmount) => {
            markChanged("salaryAmount");
            setForm((prev) => ({ ...prev, salaryAmount }));
          }}
          hot={changedField === "salaryAmount"}
        />

        <label className="space-y-2">
          <span className="text-sm text-[#F1E9E9]/80">Salary type</span>
          <select
            value={form.salaryType}
            onChange={(e) => {
              markChanged("salaryType");
              setForm((prev) => ({ ...prev, salaryType: e.target.value as MoneyBuddyNeedsInput["salaryType"] }));
            }}
            className={`w-full rounded-xl border bg-[#15173D] px-3 py-2 text-[#F1E9E9] outline-none transition focus:border-[#E491C9] ${
              changedField === "salaryType" ? "border-[#E491C9]/80 shadow-[0_0_0_3px_rgba(228,145,201,0.18)]" : "border-[#982598]/60"
            }`}
          >
            <option value="daily">Daily</option>
            <option value="weekly">Weekly</option>
            <option value="monthly">Monthly</option>
          </select>
        </label>

        <label className="space-y-2">
          <span className="text-sm text-[#F1E9E9]/80">Living type</span>
          <select
            value={form.housingType}
            onChange={(e) => {
              markChanged("housingType");
              setForm((prev) => ({ ...prev, housingType: e.target.value as MoneyBuddyNeedsInput["housingType"] }));
            }}
            className={`w-full rounded-xl border bg-[#15173D] px-3 py-2 text-[#F1E9E9] outline-none transition focus:border-[#E491C9] ${
              changedField === "housingType" ? "border-[#E491C9]/80 shadow-[0_0_0_3px_rgba(228,145,201,0.18)]" : "border-[#982598]/60"
            }`}
          >
            <option value="own">Own house</option>
            <option value="rent">Rent</option>
          </select>
        </label>

        <NumberField
          label={form.housingType === "rent" ? "Rent" : "Home cost"}
          value={form.housingCost}
          hint={form.housingType === "rent" ? "Your monthly rent" : "Monthly home/maintenance estimate"}
          onChange={(housingCost) => {
            markChanged("housingCost");
            setForm((prev) => ({ ...prev, housingCost }));
          }}
          hot={changedField === "housingCost"}
        />

        <label className="space-y-2 sm:col-span-2">
          <span className="text-sm text-[#F1E9E9]/80">Food Preference?</span>
          <select
            value={form.foodPreference}
            onChange={(e) => onChangeFoodPreference(e.target.value as MoneyBuddyNeedsInput["foodPreference"])}
            className={`w-full rounded-xl border bg-[#15173D] px-3 py-2 text-[#F1E9E9] outline-none transition focus:border-[#E491C9] ${
              changedField === "foodPreference" ? "border-[#E491C9]/80 shadow-[0_0_0_3px_rgba(228,145,201,0.18)]" : "border-[#982598]/60"
            }`}
          >
            <option value="home">Home Food</option>
            <option value="hotel">Hotel Food</option>
            <option value="mixed">Mixed (Home + Hotel)</option>
          </select>
        </label>

        <NumberField
          label="Electricity bill"
          value={form.electricityBill}
          onChange={(electricityBill) => {
            markChanged("electricityBill");
            setForm((prev) => ({ ...prev, electricityBill }));
          }}
          hot={changedField === "electricityBill"}
        />

        {showGasAndGrocery ? (
          <>
            <NumberField
              label="Gas bill"
              value={form.gasBill}
              onChange={(gasBill) => {
                markChanged("gasBill");
                setForm((prev) => ({ ...prev, gasBill }));
              }}
              hot={changedField === "gasBill"}
            />
            <NumberField
              label="Grocery bill"
              value={form.groceryBill}
              onChange={(groceryBill) => {
                markChanged("groceryBill");
                setForm((prev) => ({ ...prev, groceryBill }));
              }}
              hot={changedField === "groceryBill"}
            />
          </>
        ) : null}

        {showHotelExpense ? (
          <NumberField
            label="Hotel Expense"
            value={form.hotelExpense}
            onChange={(hotelExpense) => {
              markChanged("hotelExpense");
              setForm((prev) => ({ ...prev, hotelExpense }));
            }}
            hot={changedField === "hotelExpense"}
          />
        ) : null}

        <label className="space-y-2">
          <span className="text-sm text-[#F1E9E9]/80">Travel mode</span>
          <select
            value={form.travelType}
            onChange={(e) => {
              markChanged("travelType");
              setForm((prev) => ({ ...prev, travelType: e.target.value as MoneyBuddyNeedsInput["travelType"] }));
            }}
            className={`w-full rounded-xl border bg-[#15173D] px-3 py-2 text-[#F1E9E9] outline-none transition focus:border-[#E491C9] ${
              changedField === "travelType" ? "border-[#E491C9]/80 shadow-[0_0_0_3px_rgba(228,145,201,0.18)]" : "border-[#982598]/60"
            }`}
          >
            <option value="bike">Bike</option>
            <option value="car">Car</option>
            <option value="bus">Bus</option>
          </select>
        </label>

        <NumberField
          label="Travel (petrol/bus)"
          value={form.travelAmount}
          onChange={(travelAmount) => {
            markChanged("travelAmount");
            setForm((prev) => ({ ...prev, travelAmount }));
          }}
          hot={changedField === "travelAmount"}
        />

        <NumberField
          label="Mobile recharge"
          value={form.mobileRecharge}
          onChange={(mobileRecharge) => {
            markChanged("mobileRecharge");
            setForm((prev) => ({ ...prev, mobileRecharge }));
          }}
          hot={changedField === "mobileRecharge"}
        />

        <NumberField
          label="Basic bills (taxes/essentials)"
          value={form.basicBills}
          onChange={(basicBills) => {
            markChanged("basicBills");
            setForm((prev) => ({ ...prev, basicBills }));
          }}
          hot={changedField === "basicBills"}
        />
      </div>

      <p className="text-xs text-[#F1E9E9]/60">
        Tip: Food Preference auto-hides Gas/Grocery vs Hotel Expense. Your dashboard updates live.
      </p>
    </div>
  );

  return (
    <main className="min-h-screen bg-[#15173D] px-4 py-8 text-[#F1E9E9] sm:px-6 lg:px-10">
      <div className="mx-auto max-w-6xl">
        <section className="rounded-3xl border border-[#982598]/50 bg-gradient-to-b from-[#982598]/15 to-[#15173D] p-6 sm:p-10">
          <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
            <div className="max-w-2xl">
              <p className="text-sm uppercase tracking-[0.25em] text-[#E491C9]">Money clarity, zero stress</p>
              <h1 className="mt-3 text-4xl font-bold sm:text-6xl">MoneyBuddy AI</h1>
              <p className="mt-4 max-w-2xl text-[#F1E9E9]/80">
                Needs-first planner. Live updates as you type, plus AI suggestions for Savings and a calm Wants limit.
              </p>
              <p className="mt-3 text-xs text-[#F1E9E9]/60">Tap the AI button to generate your dashboard.</p>
            </div>
            <div className="lg:min-w-[320px]">
              <TitleHero3D />
            </div>
          </div>
        </section>

        <section className="mt-8 space-y-4">
          {/* Mobile: Inputs vs Dashboard tabs */}
          <div className="lg:hidden space-y-4">
            <div className="flex gap-2 rounded-2xl border border-[#982598]/50 bg-[#15173D] p-1">
              <button
                type="button"
                onClick={() => setMobileTab("inputs")}
                className={`flex-1 rounded-xl px-3 py-2 text-xs font-semibold transition ${
                  mobileTab === "inputs"
                    ? "bg-[#982598] text-[#15173D]"
                    : "border border-[#982598]/60 bg-[#15173D] text-[#F1E9E9]/80 hover:border-[#E491C9]/70"
                }`}
              >
                Inputs
              </button>
              <button
                type="button"
                onClick={() => setMobileTab("dashboard")}
                disabled={!showDashboard}
                className={`flex-1 rounded-xl px-3 py-2 text-xs font-semibold transition ${
                  !showDashboard
                    ? "cursor-not-allowed opacity-50"
                    : mobileTab === "dashboard"
                      ? "bg-[#E491C9] text-[#15173D]"
                      : "border border-[#E491C9]/60 bg-[#15173D] text-[#F1E9E9]/85 hover:border-[#E491C9]/90"
                }`}
              >
                Dashboard
              </button>
            </div>

            {mobileTab === "dashboard" ? (
              showDashboard ? (
                dashboardContent
              ) : (
                <div className="rounded-3xl border border-[#982598]/50 bg-[#15173D] p-5 sm:p-7 space-y-3">
                  <div className="text-base font-semibold text-[#E491C9]">Dashboard is ready after AI runs</div>
                  <p className="text-xs text-[#F1E9E9]/60">
                    Run your plan once, then use the tabs to switch between editing inputs and viewing results.
                  </p>
                  <button
                    type="button"
                    onClick={runAiPlan}
                    className="rounded-xl bg-[#982598] px-4 py-2 text-xs font-semibold text-[#15173D] transition hover:brightness-110"
                  >
                    Run AI Plan
                  </button>
                </div>
              )
            ) : (
              inputsCard
            )}
          </div>

          {/* Desktop: keep existing two-column layout */}
          <div
            className={`hidden lg:grid gap-6 lg:items-start ${
              showDashboard ? "lg:grid-cols-[3fr_2fr]" : "lg:grid-cols-1"
            }`}
          >
            {dashboardContent}
            {inputsCard}
          </div>
        </section>
      </div>
    </main>
  );
}

