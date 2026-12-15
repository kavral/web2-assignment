import assert from "node:assert/strict";
import test from "node:test";
import { validateDeposit, validateLimit } from "../lib/validate.js";

const valid = {
  initialAmount: "1000",
  monthlyTopUp: "100.50",
  annualRate: "12",
  months: "24",
  capitalization: "monthly",
};

test("a valid form converts strings to numbers after checks", () => {
  const result = validateDeposit(valid);
  assert.equal(result.ok, true);
  assert.deepEqual(result.errors, {});
  assert.deepEqual(result.values, {
    initialAmount: 1000,
    monthlyTopUp: 100.5,
    annualRate: 12,
    months: 24,
    capitalization: "monthly",
  });
});

test("an empty amount stays invalid and is not turned into zero", () => {
  const result = validateDeposit({ ...valid, initialAmount: "" });
  assert.equal(result.ok, false);
  assert.match(result.errors.initialAmount, /required/i);
  assert.equal(result.values.initialAmount, undefined);
});

test("all field errors are returned together", () => {
  const result = validateDeposit({
    initialAmount: "",
    monthlyTopUp: "-1",
    annualRate: "150",
    months: "0",
    capitalization: "yearly",
  });

  assert.equal(result.ok, false);
  assert.equal(Object.keys(result.errors).length, 5);
  assert.match(result.errors.initialAmount, /required/i);
  assert.match(result.errors.monthlyTopUp, /between 0 and 1000000000/);
  assert.match(result.errors.annualRate, /between 0 and 100/);
  assert.match(result.errors.months, /between 1 and 600/);
  assert.match(result.errors.capitalization, /monthly or none/);
});

test("too many decimal places and a fractional month are rejected", () => {
  const result = validateDeposit({
    ...valid,
    initialAmount: "10.999",
    months: "1.5",
  });
  assert.match(result.errors.initialAmount, /2 decimal places/);
  assert.match(result.errors.months, /whole number/);
});

test("amount and month boundaries are accepted", () => {
  const result = validateDeposit({
    initialAmount: "0",
    monthlyTopUp: "1000000000",
    annualRate: "100",
    months: "600",
    capitalization: "none",
  });
  assert.equal(result.ok, true);
  assert.equal(result.values.months, 600);
  assert.equal(result.values.annualRate, 100);
});

test("scientific notation and blank capitalization are rejected", () => {
  const result = validateDeposit({
    ...valid,
    annualRate: "1e2",
    capitalization: "   ",
  });
  assert.match(result.errors.annualRate, /must be a number/);
  assert.match(result.errors.capitalization, /required/);
});

test("limit defaults to 20 and rejects values outside 1–100", () => {
  assert.deepEqual(validateLimit(undefined), {
    ok: true,
    values: { limit: 20 },
    errors: {},
  });
  assert.equal(validateLimit("1").values.limit, 1);
  assert.equal(validateLimit("100").values.limit, 100);
  assert.equal(validateLimit("0").ok, false);
  assert.equal(validateLimit("101").ok, false);
  assert.equal(validateLimit("20.5").ok, false);
  assert.equal(validateLimit("").ok, false);
});
