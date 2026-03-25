"use client";

import { useEffect, useMemo, useRef } from "react";
import type { InvestmentSeriesPoint } from "@/lib/moneybuddy/investment";

const COLORS = {
  emergency: "#982598",
  gold: "#E491C9",
  sip: "#F1E9E9",
  grid: "rgba(241,233,233,0.12)",
};

function buildPath(points: Array<{ x: number; y: number }>) {
  if (points.length === 0) return "";
  const d: string[] = [`M ${points[0].x.toFixed(2)} ${points[0].y.toFixed(2)}`];
  for (let i = 1; i < points.length; i += 1) {
    d.push(`L ${points[i].x.toFixed(2)} ${points[i].y.toFixed(2)}`);
  }
  return d.join(" ");
}

export default function InvestmentGrowthChart({ series }: { series: InvestmentSeriesPoint[] }) {
  const w = 720;
  const h = 260;
  const pad = 28;

  const maxVal = useMemo(() => {
    const m = Math.max(
      ...series.map((p) => Math.max(p.emergencyValue, p.goldSilverValue, p.sipValue)),
      1,
    );
    return m;
  }, [series]);

  const xForYear = (year: number) => pad + (year / 10) * (w - pad * 2);
  const yForValue = (value: number) => h - pad - (value / maxVal) * (h - pad * 2);
  const emergencyPath = buildPath(
    series.map((p) => ({
      x: xForYear(p.year),
      y: yForValue(p.emergencyValue),
    })),
  );
  const goldPath = buildPath(
    series.map((p) => ({
      x: xForYear(p.year),
      y: yForValue(p.goldSilverValue),
    })),
  );
  const sipPath = buildPath(
    series.map((p) => ({
      x: xForYear(p.year),
      y: yForValue(p.sipValue),
    })),
  );

  const emergencyRef = useRef<SVGPathElement | null>(null);
  const goldRef = useRef<SVGPathElement | null>(null);
  const sipRef = useRef<SVGPathElement | null>(null);

  useEffect(() => {
    const run = (el: SVGPathElement | null) => {
      if (!el) return;
      const len = el.getTotalLength();
      el.style.strokeDasharray = `${len}`;
      el.style.strokeDashoffset = `${len}`;
      el.getBoundingClientRect(); // force reflow
      el.style.transition = "stroke-dashoffset 900ms ease";
      el.style.strokeDashoffset = "0";
    };

    run(emergencyRef.current);
    run(goldRef.current);
    run(sipRef.current);
  }, [series, maxVal]); // re-run when the projection changes

  return (
    <div className="rounded-2xl border border-[#982598]/50 bg-[#15173D] p-3">
      <div className="mb-3 flex items-center justify-between gap-3">
        <div className="text-sm font-semibold text-[#E491C9]">10-year growth (projection)</div>
        <div className="flex items-center gap-3 text-xs text-[#F1E9E9]/70">
          <span className="flex items-center gap-2">
            <span className="h-2 w-2 rounded-full bg-[#982598]" /> Emergency
          </span>
          <span className="flex items-center gap-2">
            <span className="h-2 w-2 rounded-full bg-[#E491C9]" /> Gold/Silver
          </span>
          <span className="flex items-center gap-2">
            <span className="h-2 w-2 rounded-full bg-[#F1E9E9]" /> SIP
          </span>
        </div>
      </div>

      <svg viewBox={`0 0 ${w} ${h}`} className="h-[260px] w-full">
        {/* Grid */}
        {[0, 1, 2, 3, 4].map((i) => {
          const y = pad + (i / 4) * (h - pad * 2);
          return <line key={i} x1={pad} x2={w - pad} y1={y} y2={y} stroke={COLORS.grid} strokeWidth="1" />;
        })}

        {/* X axis ticks */}
        {[0, 2, 4, 6, 8, 10].map((year) => (
          <g key={year}>
            <line x1={xForYear(year)} x2={xForYear(year)} y1={h - pad} y2={h - pad + 6} stroke="rgba(241,233,233,0.25)" />
            <text x={xForYear(year)} y={h - 10} textAnchor="middle" fontSize="11" fill="rgba(241,233,233,0.65)">
              {year}
            </text>
          </g>
        ))}

        <path ref={emergencyRef} d={emergencyPath} fill="none" stroke={COLORS.emergency} strokeWidth="3" strokeLinecap="round" />
        <path ref={goldRef} d={goldPath} fill="none" stroke={COLORS.gold} strokeWidth="3" strokeLinecap="round" />
        <path ref={sipRef} d={sipPath} fill="none" stroke={COLORS.sip} strokeWidth="3" strokeLinecap="round" />
      </svg>
    </div>
  );
}

