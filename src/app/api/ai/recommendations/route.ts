import { NextResponse } from "next/server";
import { AiRecommendationRequest, AiRecommendationResponse } from "@/lib/moneybuddy/types";

const MODEL = process.env.GEMINI_MODEL || "gemini-2.0-flash";
const API_KEY = process.env.GEMINI_API_KEY;

function fallbackTips(payload: AiRecommendationRequest): AiRecommendationResponse {
  const savingsAmount = payload.defaultSavingsAmount;
  const wantsAmount = payload.defaultWantsAmount;

  const budgetTips: string[] = [];
  if (payload.remainingBalance <= 0) {
    budgetTips.push("Your needs are eating the income. Start by trimming one gas/grocery/hotel expense line first.");
    budgetTips.push("If possible, negotiate housing + subscriptions. Wants come last for now.");
  } else {
    budgetTips.push("Savings first is the move. Automate a transfer right after salary credit.");
    budgetTips.push("Keep wants low: plan 1-2 weekends max, not random daily spending.");
  }

  return {
    title: "Budget check. Savings win.",
    savingsAmount,
    wantsAmount,
    investmentOptions: {
      stocks: "If you do stocks: keep it boring-sensible (index/large caps), avoid leverage, and invest monthly.",
      goldSilver: "Gold/Silver can be a hedge—small allocation is fine (think ‘insurance’, not a lottery).",
      savingsAccount: "A high-yield savings account (or FD) is a safe parking spot for your near-term goals.",
    },
    budgetTips,
    lifestyleSuggestions: [
      "You can still enjoy life—just batch it. One outing planned > random spends.",
      "If you’re on home food: grocery planning for the week helps a lot.",
      "Treat wants as a ‘budget category’, not an impulse.",
    ],
  };
}

export async function POST(request: Request) {
  try {
    const payload = (await request.json()) as AiRecommendationRequest;
    if (!API_KEY) {
      return NextResponse.json(fallbackTips(payload));
    }

    const prompt = `
You are a friendly financial assistant for young professionals.
Given this budget summary, return strict JSON only:
{
  "title": "short heading",
  "savingsAmount": number,
  "wantsAmount": number,
  "investmentOptions": {
    "stocks": "string",
    "goldSilver": "string",
    "savingsAccount": "string"
  },
  "budgetTips": ["3 to 5 practical tips"],
  "lifestyleSuggestions": ["3 to 5 lifestyle suggestions (Gen Z tone)"]
}
Keep suggestions clear, direct, and practical.
Do NOT include any extra keys. Return only JSON.

Rules:
- Prioritize Savings (higher priority). Wants should be low/controlled.
- Both savingsAmount + wantsAmount must be <= remainingBalance and never negative.
- If remainingBalance <= 0: set savingsAmount=0 and wantsAmount=0.
- Round both amounts to the nearest 100 (for readability).
- Stocks guidance must be safe/basic (no leverage, no risky hype).
- Lifestyle suggestions should include examples like: "You can enjoy weekend outings, but plan it."

Monthly income: ${payload.monthlyIncome}
Total needs: ${payload.needsTotal}
Remaining balance: ${payload.remainingBalance}

Default split (for reference; you can adjust slightly):
  Default savings: ${payload.defaultSavingsAmount}
  Default wants: ${payload.defaultWantsAmount}

Housing type: ${payload.input.housingType}
Food preference: ${payload.input.foodPreference}

Needs breakdown (numbers):
  electricityBill=${payload.input.electricityBill}
  gasBill=${payload.input.gasBill}
  groceryBill=${payload.input.groceryBill}
  hotelExpense=${payload.input.hotelExpense}
  travelAmount=${payload.input.travelAmount}
  mobileRecharge=${payload.input.mobileRecharge}
  basicBills=${payload.input.basicBills}
`;

    const response = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/${MODEL}:generateContent`,
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-goog-api-key": API_KEY,
        },
        body: JSON.stringify({
          contents: [{ parts: [{ text: prompt }] }],
          generationConfig: {
            temperature: 0.4,
            maxOutputTokens: 280,
          },
        }),
      },
    );

    if (!response.ok) {
      return NextResponse.json(fallbackTips(payload));
    }

    const data = await response.json();
    const text =
      data?.candidates?.[0]?.content?.parts?.[0]?.text ??
      JSON.stringify(fallbackTips(payload));

    try {
      const parsed = JSON.parse(text) as AiRecommendationResponse;
      const safe = fallbackTips(payload);

      return NextResponse.json({
        title: typeof parsed.title === "string" ? parsed.title : safe.title,
        savingsAmount: Number.isFinite(parsed.savingsAmount) ? parsed.savingsAmount : safe.savingsAmount,
        wantsAmount: Number.isFinite(parsed.wantsAmount) ? parsed.wantsAmount : safe.wantsAmount,
        investmentOptions: {
          stocks:
            parsed.investmentOptions && typeof parsed.investmentOptions.stocks === "string"
              ? parsed.investmentOptions.stocks
              : safe.investmentOptions.stocks,
          goldSilver:
            parsed.investmentOptions && typeof parsed.investmentOptions.goldSilver === "string"
              ? parsed.investmentOptions.goldSilver
              : safe.investmentOptions.goldSilver,
          savingsAccount:
            parsed.investmentOptions && typeof parsed.investmentOptions.savingsAccount === "string"
              ? parsed.investmentOptions.savingsAccount
              : safe.investmentOptions.savingsAccount,
        },
        budgetTips: Array.isArray(parsed.budgetTips) ? parsed.budgetTips.slice(0, 5) : safe.budgetTips,
        lifestyleSuggestions: Array.isArray(parsed.lifestyleSuggestions)
          ? parsed.lifestyleSuggestions.slice(0, 5)
          : safe.lifestyleSuggestions,
      });
    } catch {
      return NextResponse.json(fallbackTips(payload));
    }
  } catch {
    return NextResponse.json(
      {
        title: "Budget check. Savings win.",
        savingsAmount: 0,
        wantsAmount: 0,
        investmentOptions: {
          stocks: "Stocks tip unavailable right now.",
          goldSilver: "Gold/Silver tip unavailable right now.",
          savingsAccount: "Savings account tip unavailable right now.",
        },
        budgetTips: ["Could not generate AI tips right now. Try again in a sec."],
        lifestyleSuggestions: ["Come back soon for your personalized plan."],
      },
      { status: 500 },
    );
  }
}
