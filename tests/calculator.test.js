import assert from "node:assert/strict";
import test from "node:test";
import { calculateDeposit } from "../lib/calculator.js";

function close(actual, expected, label) {
  const tolerance = Math.max(1e-6, Math.abs(expected) * 1e-12);
  assert.ok(
    Math.abs(actual - expected) < tolerance,
    `${label}: expected ${expected}, got ${actual}`,
  );
}

function compoundClosed(initial, topUp, annualRate, months) {
  const rate = annualRate / 100 / 12;
  if (rate === 0) {
    return initial + topUp * months;
  }
  return (
    initial * (1 + rate) ** months +
    topUp * (((1 + rate) ** months - 1) / rate)
  );
}

function simpleClosed(initial, topUp, annualRate, months) {
  const rate = annualRate / 100 / 12;
  const interest =
    initial * rate * months + (topUp * rate * months * (months - 1)) / 2;
  return initial + topUp * months + interest;
}

test("typical compound deposit matches a hand calculation", () => {
  // monthly rate = 0.12 / 12 = 0.01
  // month 1: interest 1000 * 0.01 = 10, closing 1110
  // month 2: interest 1110 * 0.01 = 11.1, closing 1221.1
  const result = calculateDeposit({
    initialAmount: 1000,
    monthlyTopUp: 100,
    annualRate: 12,
    months: 2,
    capitalization: "monthly",
  });

  close(result.finalBalance, 1221.1, "final");
  close(result.totalContributed, 1200, "contributed");
  close(result.interestEarned, 21.1, "interest");
  assert.equal(result.category, "compound");
  assert.equal(result.categoryLabel, "Compound growth");
  assert.equal(result.schedule.length, 2);
  close(result.schedule[0].interest, 10, "month 1 interest");
  close(result.schedule[1].closingBalance, 1221.1, "month 2 closing");
});

test("typical simple-interest deposit matches a hand calculation", () => {
  // interest = 1000 * 0.01 * 2 + 100 * 0.01 * 2 * 1 / 2 = 20 + 1 = 21
  // final = 1200 + 21 = 1221
  const result = calculateDeposit({
    initialAmount: 1000,
    monthlyTopUp: 100,
    annualRate: 12,
    months: 2,
    capitalization: "none",
  });

  close(result.finalBalance, 1221, "final");
  close(result.totalContributed, 1200, "contributed");
  close(result.interestEarned, 21, "interest");
  assert.equal(result.category, "simple");
  assert.equal(result.categoryLabel, "Simple interest");
  close(result.schedule[1].interest, 11, "month 2 interest on contributed 1100");
});

test("boundary: a zero rate is no growth and ignores capitalization", () => {
  const input = {
    initialAmount: 5000,
    monthlyTopUp: 250,
    annualRate: 0,
    months: 10,
  };
  const compound = calculateDeposit({ ...input, capitalization: "monthly" });
  const simple = calculateDeposit({ ...input, capitalization: "none" });

  for (const result of [compound, simple]) {
    close(result.finalBalance, 7500, "final");
    close(result.totalContributed, 7500, "contributed");
    close(result.interestEarned, 0, "interest");
    assert.equal(result.category, "no-growth");
    assert.equal(result.schedule.length, 10);
    assert.ok(result.schedule.every((row) => row.interest === 0));
  }
});

test("boundary: one month of compound interest equals simple interest", () => {
  const input = {
    initialAmount: 200,
    monthlyTopUp: 0,
    annualRate: 12,
    months: 1,
  };
  const compound = calculateDeposit({ ...input, capitalization: "monthly" });
  const simple = calculateDeposit({ ...input, capitalization: "none" });

  close(compound.finalBalance, 202, "compound final");
  close(simple.finalBalance, 202, "simple final");
  close(compound.interestEarned, 2, "interest");
  assert.equal(compound.category, "compound");
  assert.equal(simple.category, "simple");
});

test("boundary: no initial amount, only top-ups, three months, compound", () => {
  // month 1: 0 interest, close 100
  // month 2: 1 interest, close 201
  // month 3: 2.01 interest, close 303.01
  const result = calculateDeposit({
    initialAmount: 0,
    monthlyTopUp: 100,
    annualRate: 12,
    months: 3,
    capitalization: "monthly",
  });

  close(result.finalBalance, 303.01, "final");
  close(result.totalContributed, 300, "contributed");
  close(result.interestEarned, 3.01, "interest");
  assert.equal(result.category, "compound");
});

test("boundary: no top-up, simple interest is principal times rate times time", () => {
  // 1000 * 0.01 * 2 = 20; nothing compounds, so month 2 interest is also 10
  const result = calculateDeposit({
    initialAmount: 1000,
    monthlyTopUp: 0,
    annualRate: 12,
    months: 2,
    capitalization: "none",
  });

  close(result.finalBalance, 1020, "final");
  close(result.interestEarned, 20, "interest");
  close(result.schedule[0].interest, 10, "month 1");
  close(result.schedule[1].interest, 10, "month 2");
  assert.equal(result.category, "simple");
});

test("boundary: annual rate of 100 percent for one month", () => {
  // monthly rate = 1/12, interest = 120 / 12 = 10
  const result = calculateDeposit({
    initialAmount: 120,
    monthlyTopUp: 0,
    annualRate: 100,
    months: 1,
    capitalization: "monthly",
  });

  close(result.finalBalance, 130, "final");
  close(result.interestEarned, 10, "interest");
  assert.equal(result.category, "compound");
});

test("boundary: both amounts are zero, so the category is no growth", () => {
  const result = calculateDeposit({
    initialAmount: 0,
    monthlyTopUp: 0,
    annualRate: 15,
    months: 4,
    capitalization: "monthly",
  });

  close(result.finalBalance, 0, "final");
  close(result.interestEarned, 0, "interest");
  assert.equal(result.category, "no-growth");
  assert.equal(result.schedule.length, 4);
});

test("boundary: 600 months matches the closed formulas", () => {
  const input = {
    initialAmount: 10000,
    monthlyTopUp: 500,
    annualRate: 9.5,
    months: 600,
  };
  const compound = calculateDeposit({ ...input, capitalization: "monthly" });
  const simple = calculateDeposit({ ...input, capitalization: "none" });

  close(
    compound.finalBalance,
    compoundClosed(10000, 500, 9.5, 600),
    "compound closed form",
  );
  close(
    simple.finalBalance,
    simpleClosed(10000, 500, 9.5, 600),
    "simple closed form",
  );
  assert.equal(compound.schedule.length, 600);
  assert.equal(simple.category, "simple");
  assert.ok(compound.finalBalance > simple.finalBalance);
});

test("interest earned is the sum of the monthly interest rows", () => {
  const result = calculateDeposit({
    initialAmount: 2500,
    monthlyTopUp: 125.5,
    annualRate: 7.25,
    months: 18,
    capitalization: "monthly",
  });
  const sum = result.schedule.reduce((total, row) => total + row.interest, 0);
  close(sum, result.interestEarned, "sum of interest");
  close(
    result.finalBalance,
    result.totalContributed + result.interestEarned,
    "balance identity",
  );
});

test("the same inputs produce a higher balance once compounding can happen", () => {
  const input = {
    initialAmount: 5000,
    monthlyTopUp: 200,
    annualRate: 10,
    months: 24,
  };
  const compound = calculateDeposit({ ...input, capitalization: "monthly" });
  const simple = calculateDeposit({ ...input, capitalization: "none" });
  assert.ok(compound.finalBalance > simple.finalBalance);
  assert.equal(compound.totalContributed, simple.totalContributed);
});

test("calculateDeposit does not mutate its input", () => {
  const input = {
    initialAmount: 100,
    monthlyTopUp: 10,
    annualRate: 5,
    months: 3,
    capitalization: "none",
  };
  const snapshot = { ...input };
  calculateDeposit(input);
  assert.deepEqual(input, snapshot);
});
