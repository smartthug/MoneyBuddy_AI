"use client";

import { useEffect, useMemo, useRef, useState } from "react";

function formatINR(value: number) {
  return new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", maximumFractionDigits: 0 }).format(
    value || 0,
  );
}

export default function AnimatedNumber({
  value,
  durationMs = 900,
  suffix,
  prefix,
  decimals,
}: {
  value: number;
  durationMs?: number;
  suffix?: string;
  prefix?: string;
  decimals?: number;
}) {
  const target = Number.isFinite(value) ? value : 0;
  const [display, setDisplay] = useState(0);
  const rafRef = useRef<number | null>(null);
  const startRef = useRef<number | null>(null);
  const fromRef = useRef<number>(0);

  const formatter = useMemo(() => {
    if (typeof decimals === "number") {
      return new Intl.NumberFormat("en-IN", { maximumFractionDigits: decimals });
    }
    return null;
  }, [decimals]);

  useEffect(() => {
    if (rafRef.current) cancelAnimationFrame(rafRef.current);
    startRef.current = null;
    fromRef.current = display;

    const tick = (t: number) => {
      if (startRef.current === null) startRef.current = t;
      const elapsed = t - startRef.current;
      const progress = Math.min(1, elapsed / durationMs);

      // Ease out curve (feels snappier)
      const eased = 1 - Math.pow(1 - progress, 3);
      const next = fromRef.current + (target - fromRef.current) * eased;
      setDisplay(next);

      if (progress < 1) rafRef.current = requestAnimationFrame(tick);
    };

    rafRef.current = requestAnimationFrame(tick);
    return () => {
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [target, durationMs]);

  const formatted =
    typeof decimals === "number" && formatter
      ? formatter.format(display)
      : formatINR(display);

  return (
    <span>
      {prefix ?? ""}
      {formatted}
      {suffix ?? ""}
    </span>
  );
}

