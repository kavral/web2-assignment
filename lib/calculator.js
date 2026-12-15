/**
 * Deposit with monthly top-ups (variant 4).
 * Pure function: numbers and strings in, result object out. No I/O.
 *
 * Monthly capitalization — at the end of each month, interest is charged on the
 * current balance, then the top-up is added. Interest stays in the deposit and
 * earns interest in later months (compound interest).
 *
 * No capitalization — simple interest. Each month, interest is charged only on
 * money already contributed (initial amount + earlier top-ups), not on interest.
 * The top-up is added at the end of the month, so it starts earning next month.
 *
 *   monthlyRate = annualRate / 100 / 12
 *   simple interest = initial * monthlyRate * months
 *                    + topUp * monthlyRate * months * (months - 1) / 2
 *
 * Amounts are not rounded inside the loop. Callers round only when displaying.
 */

const CATEGORY_LABELS = {
  "no-growth": "No growth",
  simple: "Simple interest",
  compound: "Compound growth",
};

export function categoryLabel(category) {
  return CATEGORY_LABELS[category] ?? category;
}

function categoryFor(input) {
  const noMoney = input.initialAmount === 0 && input.monthlyTopUp === 0;
  if (input.annualRate === 0 || noMoney) {
    return "no-growth";
  }
  return input.capitalization === "monthly" ? "compound" : "simple";
}

export function calculateDeposit(input) {
  const initialAmount = input.initialAmount;
  const monthlyTopUp = input.monthlyTopUp;
  const annualRate = input.annualRate;
  const months = input.months;
  const capitalization = input.capitalization;
  const monthlyRate = annualRate / 100 / 12;

  let balance = initialAmount;
  let contributedSoFar = initialAmount;
  const schedule = [];

  for (let month = 1; month <= months; month += 1) {
    const openingBalance = balance;
    const interest =
      capitalization === "monthly"
        ? openingBalance * monthlyRate
        : contributedSoFar * monthlyRate;
    const topUp = monthlyTopUp;
    balance = openingBalance + interest + topUp;
    contributedSoFar += topUp;
    schedule.push({
      month,
      openingBalance,
      interest,
      topUp,
      closingBalance: balance,
    });
  }

  const totalContributed = initialAmount + monthlyTopUp * months;
  const interestEarned = balance - totalContributed;
  const category = categoryFor(input);

  return {
    finalBalance: balance,
    totalContributed,
    interestEarned,
    category,
    categoryLabel: categoryLabel(category),
    capitalization,
    schedule,
  };
}
