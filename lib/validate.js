const AMOUNT_MAX = 1_000_000_000;
const RATE_MAX = 100;
const MONTHS_MIN = 1;
const MONTHS_MAX = 600;

const NUMERIC = /^-?(0|[1-9]\d*)(\.\d+)?$/;

function decimalPlaces(text) {
  const dot = text.indexOf(".");
  if (dot === -1) {
    return 0;
  }
  return text.length - dot - 1;
}

function parseBoundedNumber(raw, spec) {
  if (raw === undefined || raw === null || String(raw).trim() === "") {
    return { error: `${spec.label} is required.` };
  }

  const text = String(raw).trim();
  if (!NUMERIC.test(text)) {
    return { error: `${spec.label} must be a number.` };
  }

  if (spec.integer && text.includes(".")) {
    return { error: `${spec.label} must be a whole number.` };
  }

  if (!spec.integer && decimalPlaces(text) > spec.decimals) {
    return {
      error: `${spec.label} must have at most ${spec.decimals} decimal places.`,
    };
  }

  const value = Number(text);
  if (!Number.isFinite(value) || value < spec.min || value > spec.max) {
    return {
      error: `${spec.label} must be between ${spec.min} and ${spec.max}.`,
    };
  }

  return { value };
}

/**
 * Validates raw calculator input (strings from the form or query string).
 * Returns every field error at once. Numbers are converted only after checks,
 * so an empty string never becomes 0.
 */
export function validateDeposit(raw) {
  const source = raw ?? {};
  const errors = {};
  const values = {};

  const fields = [
    [
      "initialAmount",
      {
        label: "Initial amount",
        min: 0,
        max: AMOUNT_MAX,
        decimals: 2,
        integer: false,
      },
    ],
    [
      "monthlyTopUp",
      {
        label: "Monthly top-up",
        min: 0,
        max: AMOUNT_MAX,
        decimals: 2,
        integer: false,
      },
    ],
    [
      "annualRate",
      {
        label: "Annual rate",
        min: 0,
        max: RATE_MAX,
        decimals: 2,
        integer: false,
      },
    ],
    [
      "months",
      {
        label: "Months",
        min: MONTHS_MIN,
        max: MONTHS_MAX,
        decimals: 0,
        integer: true,
      },
    ],
  ];

  for (const [name, spec] of fields) {
    const parsed = parseBoundedNumber(source[name], spec);
    if (parsed.error) {
      errors[name] = parsed.error;
    } else {
      values[name] = parsed.value;
    }
  }

  const capitalization =
    source.capitalization === undefined || source.capitalization === null
      ? ""
      : String(source.capitalization).trim();

  if (capitalization === "") {
    errors.capitalization = "Capitalization is required.";
  } else if (capitalization !== "monthly" && capitalization !== "none") {
    errors.capitalization = "Capitalization must be either monthly or none.";
  } else {
    values.capitalization = capitalization;
  }

  return {
    ok: Object.keys(errors).length === 0,
    values,
    errors,
  };
}

/** limit query: omitted → 20; present values must be integers 1–100. */
export function validateLimit(raw) {
  if (raw === undefined || raw === null) {
    return { ok: true, values: { limit: 20 }, errors: {} };
  }

  const text = String(raw).trim();
  if (!/^(0|[1-9]\d*)$/.test(text)) {
    return {
      ok: false,
      values: {},
      errors: { limit: "Limit must be a whole number between 1 and 100." },
    };
  }

  const limit = Number(text);
  if (limit < 1 || limit > 100) {
    return {
      ok: false,
      values: {},
      errors: { limit: "Limit must be a whole number between 1 and 100." },
    };
  }

  return { ok: true, values: { limit }, errors: {} };
}
