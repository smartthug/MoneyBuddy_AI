"use client";

import { useMemo, useState } from "react";
import type { InvestmentPlan } from "@/lib/moneybuddy/investment";
import { calculateInvestmentPlan } from "@/lib/moneybuddy/investment";
import AnimatedNumber from "@/components/moneybuddy/AnimatedNumber";
import InvestmentGrowthChart from "@/components/moneybuddy/InvestmentGrowthChart";

function rupeeShort(value: number) {
  return new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", maximumFractionDigits: 0 }).format(
    value || 0,
  );
}

export default function InvestmentPlanningModule({
  monthlySavings,
  needsTotal,
  remainingBalance,
}: {
  monthlySavings: number; // monthly savings budget
  needsTotal: number;
  remainingBalance: number;
}) {
  const [pdfLoading, setPdfLoading] = useState(false);
  const [pdfError, setPdfError] = useState<string | null>(null);

  const plan = useMemo<InvestmentPlan>(() => calculateInvestmentPlan(monthlySavings), [monthlySavings]);

  const onDownloadPdf = async () => {
    try {
      setPdfLoading(true);
      setPdfError(null);
      const response = await fetch("/api/investment/plan/pdf", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          monthlySavings,
          needsTotal,
          remainingBalance,
          // Server recomputes plan from monthlySavings for robustness.
        }),
      });

      const blob = await response.blob();
      if (!response.ok) {
        const errText = await blob.text().catch(() => "");
        throw new Error(errText ? errText : "PDF generation failed");
      }

      const url = window.URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = "MoneyBuddy_Investment_Plan.pdf";
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.URL.revokeObjectURL(url);
    } catch (err) {
      const message = err instanceof Error ? err.message : String(err);
      setPdfError(message);
    } finally {
      setPdfLoading(false);
    }
  };

  return (
    <div className="space-y-5">
      <div className="rounded-3xl border border-[#982598]/60 bg-[#15173D] p-5 sm:p-7">
        <div className="flex items-start justify-between gap-3">
          <div className="space-y-2">
            <h3 className="text-base font-semibold text-[#E491C9]">🤖 AI Investment Planning (based on your Savings)</h3>
            <p className="text-xs text-[#F1E9E9]/70">
              You save about <span className="font-semibold text-[#E491C9]">{rupeeShort(monthlySavings)}</span>/month after Needs.
            </p>
          </div>
          <button
            type="button"
            onClick={onDownloadPdf}
            disabled={pdfLoading || monthlySavings <= 0}
            className="rounded-xl border border-[#E491C9]/60 bg-[#15173D] px-4 py-2 text-xs font-semibold text-[#E491C9] transition hover:border-[#E491C9]/90 disabled:opacity-50"
          >
            {pdfLoading ? "Generating PDF..." : "Download Investment Plan"}
          </button>
        </div>

        {pdfError ? (
          <p className="mt-3 text-xs text-[#E491C9]">
            Could not generate PDF. {pdfError}
          </p>
        ) : null}

        {/* Savings Split */}
        <div className="mt-5 grid gap-3 sm:grid-cols-3">
          <div className="rounded-2xl border border-[#982598]/50 bg-[#15173D] p-4">
            <div className="text-2xl">💧</div>
            <p className="mt-2 text-sm font-semibold">Emergency Fund</p>
            <p className="mt-1 text-xs text-[#F1E9E9]/70">
              20% • {rupeeShort(plan.emergencyMonthly)}/month
            </p>
            <p className="mt-3 text-xs text-[#F1E9E9]/60">10-year value</p>
            <p className="mt-1 text-lg font-semibold text-[#982598]">
              <AnimatedNumber value={plan.emergencyFutureValue} />
            </p>
          </div>

          <div className="rounded-2xl border border-[#982598]/50 bg-[#15173D] p-4">
            <div className="text-2xl">🪙</div>
            <p className="mt-2 text-sm font-semibold">Gold / Silver</p>
            <p className="mt-1 text-xs text-[#F1E9E9]/70">
              20% • {rupeeShort(plan.goldSilverMonthly)}/month
            </p>
            <p className="mt-3 text-xs text-[#F1E9E9]/60">10-year value</p>
            <p className="mt-1 text-lg font-semibold text-[#E491C9]">
              <AnimatedNumber value={plan.goldSilverFutureValue} />
            </p>
          </div>

          <div className="rounded-2xl border border-[#982598]/50 bg-[#15173D] p-4">
            <div className="text-2xl">📈</div>
            <p className="mt-2 text-sm font-semibold">SIP / Market</p>
            <p className="mt-1 text-xs text-[#F1E9E9]/70">
              60% • {rupeeShort(plan.sipMonthly)}/month
            </p>
            <p className="mt-3 text-xs text-[#F1E9E9]/60">10-year value</p>
            <p className="mt-1 text-lg font-semibold text-[#F1E9E9]">
              <AnimatedNumber value={plan.sipFutureValue} />
            </p>
          </div>
        </div>

        {/* Total Wealth */}
        <div className="mt-4 rounded-2xl border border-[#982598]/50 bg-gradient-to-b from-[#982598]/10 to-[#15173D] p-4">
          <div className="flex items-center justify-between gap-3">
            <div>
              <p className="text-xs text-[#F1E9E9]/70">Total accumulated wealth</p>
              <p className="mt-1 text-lg font-semibold text-[#E491C9]">
                <AnimatedNumber value={plan.totalFutureValue} />
              </p>
            </div>
            <div className="text-right">
              <p className="text-xs text-[#F1E9E9]/60">Assumptions</p>
              <p className="mt-1 text-xs text-[#F1E9E9]/80">
                SIP 11% • Gold 6% • Emergency 3.5%
              </p>
            </div>
          </div>
        </div>

        {/* Growth Chart */}
        <div className="mt-5">
          <InvestmentGrowthChart series={plan.series} />
        </div>

        {/* SWP */}
        <div className="mt-5 rounded-2xl border border-[#E491C9]/50 bg-[#15173D] p-5">
          <div className="flex items-start justify-between gap-3">
            <div className="space-y-1">
              <div className="text-base font-semibold text-[#E491C9]">💸 SWP Plan (after 10 years)</div>
              <p className="text-xs text-[#F1E9E9]/70">
                Based on safe withdrawal around 5%/year from your SIP pool.
              </p>
            </div>
            <span className="rounded-full border border-[#E491C9]/60 bg-[#15173D] px-3 py-1 text-xs text-[#E491C9]">
                Safe SWP
              </span>
          </div>

          <div className="mt-4 grid gap-3 sm:grid-cols-2">
            <div className="rounded-2xl border border-[#982598]/50 bg-[#15173D] p-4">
              <p className="text-xs text-[#F1E9E9]/70">You can withdraw</p>
              <p className="mt-1 text-2xl font-semibold text-[#E491C9]">
                <AnimatedNumber value={plan.swp.monthlyWithdrawal} />
                <span className="ml-1 text-xs font-semibold text-[#F1E9E9]/70">/month</span>
              </p>
            </div>
            <div className="rounded-2xl border border-[#982598]/50 bg-[#15173D] p-4">
              <p className="text-xs text-[#F1E9E9]/70">Approx. duration</p>
              <p className="mt-1 text-2xl font-semibold text-[#F1E9E9]">
                {Math.max(0, Math.round(plan.swp.yearsToLast))}{" "}
                <span className="text-xs font-semibold text-[#F1E9E9]/70">years</span>
              </p>
              <p className="mt-1 text-xs text-[#F1E9E9]/60">
                (Assumes withdrawal rate stays steady; market returns may change.)
              </p>
            </div>
          </div>
        </div>

        {/* Guidelines */}
        <div className="mt-5 rounded-2xl border border-[#982598]/50 bg-[#15173D] p-5">
          <div className="flex items-center justify-between gap-3">
            <div className="text-base font-semibold text-[#E491C9]">Investment Guidelines</div>
            <span className="rounded-full border border-[#982598]/60 bg-[#15173D] px-3 py-1 text-xs text-[#F1E9E9]/70">
              Keep it smart
            </span>
          </div>

          <div className="mt-4 grid gap-3 sm:grid-cols-3">
            {[
              { icon: "🧭", title: "Diversify", text: "Do not invest all money in one place." },
              { icon: "🧠", title: "Consistency", text: "Use SIP for steady, calm investing." },
              { icon: "🛡️", title: "Risk control", text: "Avoid high-risk moves; keep it boring-safe." },
            ].map((item) => (
              <div key={item.title} className="rounded-2xl border border-[#982598]/50 bg-[#15173D] p-4">
                <div className="text-2xl">{item.icon}</div>
                <p className="mt-2 text-sm font-semibold">{item.title}</p>
                <p className="mt-2 text-xs leading-5 text-[#F1E9E9]/70">{item.text}</p>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

