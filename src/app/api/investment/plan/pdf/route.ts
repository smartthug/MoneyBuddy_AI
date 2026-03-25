import { NextResponse } from "next/server";
import { pdf } from "@react-pdf/renderer";
import InvestmentPlanDocument from "@/components/moneybuddy/InvestmentPlanDocument";
import React from "react";
import { calculateInvestmentPlan } from "@/lib/moneybuddy/investment";

export const dynamic = "force-dynamic";

export async function POST(req: Request) {
  try {
    const body = (await req.json()) as {
      monthlySavings: number;
      needsTotal: number;
      remainingBalance: number;
    };

    const plan = calculateInvestmentPlan(body.monthlySavings);

    const element = React.createElement(
      InvestmentPlanDocument as unknown as React.ComponentType<Record<string, unknown>>,
      {
        monthlySavings: plan.monthlySavings,
        needsTotal: body.needsTotal,
        remainingBalance: body.remainingBalance,
        split: {
          emergencyMonthly: plan.emergencyMonthly,
          goldSilverMonthly: plan.goldSilverMonthly,
          sipMonthly: plan.sipMonthly,
        },
        projections: {
          emergencyFutureValue: plan.emergencyFutureValue,
          goldSilverFutureValue: plan.goldSilverFutureValue,
          sipFutureValue: plan.sipFutureValue,
          totalFutureValue: plan.totalFutureValue,
        },
        swp: plan.swp,
        series: plan.series,
        assumptions: plan.assumptions,
      } as Record<string, unknown>,
    );
    const instance = pdf(element as Parameters<typeof pdf>[0]);

    // `toBuffer()` can return a stream depending on runtime; `toBlob()` is simpler here.
    const blob = await instance.toBlob();
    return new NextResponse(blob, {
      headers: {
        "Content-Type": "application/pdf",
        "Content-Disposition": 'attachment; filename="MoneyBuddy_Investment_Plan.pdf"',
      },
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    return NextResponse.json({ error: "Failed to generate PDF", message }, { status: 500 });
  }
}

