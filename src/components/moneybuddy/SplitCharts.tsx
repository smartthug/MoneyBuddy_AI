type SplitChartsProps = {
  needsTotal: number;
  remainingBalance: number;
  savingsAmount: number;
  wantsAmount: number;
  showAiBadge?: boolean;
};

const COLORS = { bg: "#15173D", primary: "#982598", accent: "#E491C9", text: "#F1E9E9" };

function toCurrency(value: number) {
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0,
  }).format(value || 0);
}

export default function SplitCharts({
  needsTotal,
  remainingBalance,
  savingsAmount,
  wantsAmount,
  showAiBadge,
}: SplitChartsProps) {
  const splitTotal = Math.max(0, savingsAmount + wantsAmount);
  const wantsPct = splitTotal > 0 ? (wantsAmount / splitTotal) * 100 : 0;
  const savingsPct = splitTotal > 0 ? (savingsAmount / splitTotal) * 100 : 0;

  const circumference = 2 * Math.PI * 42;
  const sStroke = (savingsPct / 100) * circumference;
  const wStroke = (wantsPct / 100) * circumference;

  return (
    <div className="grid gap-6 rounded-2xl border border-[#982598]/60 bg-[#15173D] p-5 md:grid-cols-2">
      <div>
        <div className="flex items-center justify-between gap-3">
          <p className="text-sm text-[#F1E9E9]/80">Savings vs Wants</p>
          {showAiBadge && (
            <span className="whitespace-nowrap rounded-full border border-[#E491C9] px-3 py-1 text-xs text-[#E491C9]">
              AI suggested
            </span>
          )}
        </div>
        <div className="mt-4 flex items-center gap-4">
          <svg viewBox="0 0 120 120" className="h-36 w-36 -rotate-90">
            <circle cx="60" cy="60" r="42" stroke={COLORS.primary} strokeWidth="16" fill="none" strokeOpacity={0.25} />
            <circle
              cx="60"
              cy="60"
              r="42"
              stroke={COLORS.accent}
              strokeWidth="16"
              fill="none"
              strokeDasharray={`${sStroke} ${circumference}`}
              strokeDashoffset={0}
              strokeLinecap="round"
            />
            <circle
              cx="60"
              cy="60"
              r="42"
              stroke={COLORS.primary}
              strokeWidth="16"
              fill="none"
              strokeDasharray={`${wStroke} ${circumference}`}
              strokeDashoffset={-sStroke}
              strokeLinecap="round"
            />
          </svg>
          <div className="space-y-2 text-sm">
            <p className="text-[#F1E9E9]">
              <span className="inline-block h-2 w-2 rounded-full bg-[#E491C9]" /> Savings ↑: {savingsPct.toFixed(1)}%
            </p>
            <p className="text-[#F1E9E9]">
              <span className="inline-block h-2 w-2 rounded-full bg-[#982598]" /> Wants ↓: {wantsPct.toFixed(1)}%
            </p>
          </div>
        </div>
      </div>
      <div>
        <p className="text-sm text-[#F1E9E9]/80">Snapshot</p>
        <div className="mt-4 space-y-4 text-sm text-[#F1E9E9]">
          {[
            { label: "Total needs", value: needsTotal, color: "#982598" },
            { label: "Remaining balance", value: remainingBalance, color: "#E491C9" },
          ].map((item) => {
            const width = remainingBalance > 0 ? (Math.max(0, item.value) / Math.max(1, remainingBalance + needsTotal)) * 100 : 0;
            return (
              <div key={item.label}>
                <div className="mb-1 flex items-center justify-between">
                  <span>{item.label}</span>
                  <span>{toCurrency(item.value)}</span>
                </div>
                <div className="h-2 w-full rounded bg-[#15173D] border border-[#982598]">
                  <div className="h-2 rounded bg-[#15173D]" style={{ width: `${Math.max(0, Math.min(100, width))}%` }} />
                </div>
              </div>
            );
          })}

          <div className="rounded-xl border border-[#982598] p-4">
            <div className="flex items-center justify-between">
              <p className="text-sm text-[#F1E9E9]/80">Savings</p>
              <p className="text-base font-semibold text-[#E491C9]">{toCurrency(savingsAmount)}</p>
            </div>
            <div className="mt-2 flex items-center justify-between">
              <p className="text-sm text-[#F1E9E9]/80">Wants</p>
              <p className="text-base font-semibold text-[#982598]">{toCurrency(wantsAmount)}</p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
