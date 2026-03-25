export type SalaryType = "daily" | "weekly" | "monthly";
export type HousingType = "own" | "rent";
export type FoodPreference = "home" | "hotel" | "mixed";
export type TravelType = "bike" | "car" | "bus";

export type MoneyBuddyNeedsInput = {
  salaryAmount: number;
  salaryType: SalaryType;

  housingType: HousingType;
  housingCost: number; // Rent amount if renting, or monthly home cost if owning

  foodPreference: FoodPreference;
  electricityBill: number;
  gasBill: number; // shown only for Home/Mixed
  groceryBill: number; // shown only for Home/Mixed
  hotelExpense: number; // shown only for Hotel/Mixed

  travelType: TravelType;
  travelAmount: number;
  mobileRecharge: number;

  basicBills: number; // taxes/other essentials
};

export type MoneyBuddyNeedsResult = {
  monthlyIncome: number;
  needsTotal: number;
  remainingBalance: number;
  defaultSavingsAmount: number;
  defaultWantsAmount: number;
};

export type AiRecommendationRequest = {
  monthlyIncome: number;
  needsTotal: number;
  remainingBalance: number;
  defaultSavingsAmount: number;
  defaultWantsAmount: number;
  input: MoneyBuddyNeedsInput;
};

export type AiRecommendationResponse = {
  title: string;
  savingsAmount: number;
  wantsAmount: number;

  investmentOptions: {
    stocks: string;
    goldSilver: string;
    savingsAccount: string;
  };

  budgetTips: string[];
  lifestyleSuggestions: string[];
};
