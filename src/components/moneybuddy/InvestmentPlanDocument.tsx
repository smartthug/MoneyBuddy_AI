import React from "react";
import { Document, Page, Text, View, StyleSheet } from "@react-pdf/renderer";
import type { InvestmentSeriesPoint, InvestmentAssumptions } from "@/lib/moneybuddy/investment";

const styles = StyleSheet.create({
  page: {
    padding: 28,
    backgroundColor: "#15173D",
    color: "#F1E9E9",
    fontSize: 11,
    lineHeight: 1.35,
  },
  title: { fontSize: 18, fontWeight: 700, color: "#E491C9", marginBottom: 10 },
  sectionTitle: { fontSize: 13, fontWeight: 700, color: "#E491C9", marginTop: 14, marginBottom: 8 },
  row: { flexDirection: "row", justifyContent: "space-between", marginBottom: 6 },
  pill: {
    borderWidth: 1,
    borderColor: "#982598",
    backgroundColor: "#15173D",
    paddingVertical: 6,
    paddingHorizontal: 10,
    borderRadius: 10,
    color: "#F1E9E9",
  },
  box: {
    borderWidth: 1,
    borderColor: "#982598",
    backgroundColor: "#0f1128",
    borderRadius: 12,
    padding: 12,
    marginBottom: 10,
  },
  grid3: { flexDirection: "row", gap: 10 },
  col: { flex: 1 },
  label: { color: "#F1E9E9", opacity: 0.85, fontSize: 10 },
  value: { color: "#F1E9E9", fontWeight: 700, fontSize: 14, marginTop: 4 },
  small: { color: "#F1E9E9", opacity: 0.75, fontSize: 10, marginTop: 4 },
  bullets: { marginTop: 6 },
  bullet: { flexDirection: "row", marginBottom: 4 },
  bulletMark: { width: 14 },
});

function formatINR(value: number) {
  const v = Number.isFinite(value) ? value : 0;
  // Keep it deterministic for PDF rendering (no Intl in some runtimes).
  return "Rs. " + Math.round(v).toString();
}

function formatRate(value: number) {
  return (value * 100).toFixed(1) + "%";
}

export default function InvestmentPlanDocument({
  monthlySavings,
  needsTotal,
  remainingBalance,
  split,
  projections,
  swp,
  series,
  assumptions,
}: {
  monthlySavings: number;
  needsTotal: number;
  remainingBalance: number;
  split: { emergencyMonthly: number; goldSilverMonthly: number; sipMonthly: number };
  projections: { emergencyFutureValue: number; goldSilverFutureValue: number; sipFutureValue: number; totalFutureValue: number };
  swp: { monthlyWithdrawal: number; yearsToLast: number; monthsToLast: number };
  series: InvestmentSeriesPoint[];
  assumptions: InvestmentAssumptions;
}) {
  const last = series[series.length - 1];

  return (
    <Document>
      <Page size="A4" style={styles.page}>
        <Text style={styles.title}>MoneyBuddy AI - Investment Plan</Text>

        <View style={styles.box}>
          <View style={styles.row}>
            <Text style={styles.label}>Monthly income after Needs</Text>
            <Text style={styles.pill}>{formatINR(remainingBalance)}</Text>
          </View>
          <View style={styles.row}>
            <Text style={styles.label}>Monthly Savings (used for planning)</Text>
            <Text style={styles.pill}>{formatINR(monthlySavings)}</Text>
          </View>
          <View style={styles.row}>
            <Text style={styles.label}>Needs total</Text>
            <Text style={styles.pill}>{formatINR(needsTotal)}</Text>
          </View>
          <Text style={styles.small}>This plan uses simple assumptions to estimate growth and SWP safety.</Text>
        </View>

        <Text style={styles.sectionTitle}>Savings Split (20% / 20% / 60%)</Text>
        <View style={styles.grid3}>
          <View style={styles.col}>
            <View style={styles.box}>
              <Text style={styles.label}>Emergency Fund</Text>
              <Text style={styles.value}>{formatINR(split.emergencyMonthly)}/month</Text>
              <Text style={styles.small}>Target: liquid buffer</Text>
            </View>
          </View>
          <View style={styles.col}>
            <View style={styles.box}>
              <Text style={styles.label}>Gold / Silver</Text>
              <Text style={styles.value}>{formatINR(split.goldSilverMonthly)}/month</Text>
              <Text style={styles.small}>Target: steady hedge</Text>
            </View>
          </View>
          <View style={styles.col}>
            <View style={styles.box}>
              <Text style={styles.label}>SIP / Market</Text>
              <Text style={styles.value}>{formatINR(split.sipMonthly)}/month</Text>
              <Text style={styles.small}>Target: compounding</Text>
            </View>
          </View>
        </View>

        <Text style={styles.sectionTitle}>Investment Guidelines</Text>
        <View style={styles.box}>
          <View style={styles.bullets}>
            <View style={styles.bullet}>
              <Text style={styles.bulletMark}>•</Text>
              <Text>Do not invest all money in one place. Diversify.</Text>
            </View>
            <View style={styles.bullet}>
              <Text style={styles.bulletMark}>•</Text>
              <Text>Use SIP for consistency and discipline.</Text>
            </View>
            <View style={styles.bullet}>
              <Text style={styles.bulletMark}>•</Text>
              <Text>Avoid high-risk investments. Keep it boring-safe.</Text>
            </View>
          </View>
          <Text style={styles.small}>
            Assumptions: SIP {formatRate(assumptions.sipAnnualReturn)}, Gold {formatRate(assumptions.goldAnnualReturn)}, Emergency{" "}
            {formatRate(assumptions.emergencyAnnualReturn)}.
          </Text>
        </View>

        <Text style={styles.sectionTitle}>10-Year Projection</Text>
        <View style={styles.box}>
          <View style={styles.row}>
            <Text style={styles.label}>SIP future value (10y)</Text>
            <Text style={styles.pill}>{formatINR(projections.sipFutureValue)}</Text>
          </View>
          <View style={styles.row}>
            <Text style={styles.label}>Gold/Silver value (10y)</Text>
            <Text style={styles.pill}>{formatINR(projections.goldSilverFutureValue)}</Text>
          </View>
          <View style={styles.row}>
            <Text style={styles.label}>Emergency fund value (10y)</Text>
            <Text style={styles.pill}>{formatINR(projections.emergencyFutureValue)}</Text>
          </View>
          <View style={styles.row}>
            <Text style={styles.label}>Total wealth (10y)</Text>
            <Text style={styles.pill}>{formatINR(projections.totalFutureValue)}</Text>
          </View>
          {last ? <Text style={styles.small}>End-of-year snapshot: total {formatINR(last.totalValue)}.</Text> : null}
        </View>

        <Text style={styles.sectionTitle}>SWP Plan (after 10 years)</Text>
        <View style={styles.box}>
          <View style={styles.row}>
            <Text style={styles.label}>Monthly withdrawal (safe)</Text>
            <Text style={styles.pill}>{formatINR(swp.monthlyWithdrawal)}/month</Text>
          </View>
          <View style={styles.row}>
            <Text style={styles.label}>Estimated duration</Text>
            <Text style={styles.pill}>{Math.round(swp.yearsToLast)} years</Text>
          </View>
          <Text style={styles.small}>
            This is an estimate using a safe withdrawal rate from the SIP pool. Markets and inflation can change results.
          </Text>
        </View>
      </Page>
    </Document>
  );
}

