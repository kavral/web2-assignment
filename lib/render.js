import { footerLine } from "./identity.js";

export function escapeHtml(value) {
  return String(value)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
}

export function formatMoney(value) {
  return new Intl.NumberFormat("en-US", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(value);
}

function page(title, main) {
  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>${escapeHtml(title)}</title>
  <link rel="stylesheet" href="/style.css">
</head>
<body>
  <header class="site-header">
    <div class="wrap header-row">
      <div>
        <p class="eyebrow">Variant 4 · Personal finance tracker</p>
        <a class="brand" href="/">Deposit calculator</a>
      </div>
      <nav>
        <a href="/">Calculator</a>
        <a href="/about">About</a>
      </nav>
    </div>
  </header>
  <main class="wrap">
    ${main}
  </main>
  <footer class="site-footer">
    <div class="wrap">
      <p id="student-footer">${escapeHtml(footerLine())}</p>
    </div>
  </footer>
</body>
</html>`;
}

export function renderResultPage({ input, result, calculatedAt, recent }) {
  const rows = result.schedule
    .map(
      (row) => `<tr>
        <td>${row.month}</td>
        <td>${formatMoney(row.openingBalance)}</td>
        <td>${formatMoney(row.interest)}</td>
        <td>${formatMoney(row.topUp)}</td>
        <td>${formatMoney(row.closingBalance)}</td>
      </tr>`,
    )
    .join("");

  const recentRows =
    recent.length === 0
      ? `<p class="muted">No calculations have been stored yet.</p>`
      : `<table>
          <thead>
            <tr>
              <th>When</th>
              <th>Initial</th>
              <th>Top-up</th>
              <th>Rate</th>
              <th>Months</th>
              <th>Mode</th>
              <th>Final balance</th>
              <th>Category</th>
            </tr>
          </thead>
          <tbody>
            ${recent
              .map(
                (entry) => `<tr>
                  <td>${escapeHtml(entry.createdAt)}</td>
                  <td>${formatMoney(entry.input.initialAmount)}</td>
                  <td>${formatMoney(entry.input.monthlyTopUp)}</td>
                  <td>${escapeHtml(entry.input.annualRate)}%</td>
                  <td>${escapeHtml(entry.input.months)}</td>
                  <td>${escapeHtml(entry.input.capitalization)}</td>
                  <td>${formatMoney(entry.result.finalBalance)}</td>
                  <td><span class="badge badge-${escapeHtml(entry.result.category)}">${escapeHtml(entry.result.categoryLabel)}</span></td>
                </tr>`,
              )
              .join("")}
          </tbody>
        </table>`;

  return page(
    "Deposit result",
    `<p class="crumbs"><a href="/">Calculate again</a> · <a href="#recent">Last 10 calculations</a></p>
    <h1>Deposit result</h1>
    <p class="badge badge-${escapeHtml(result.category)}">${escapeHtml(result.categoryLabel)}</p>
    <section class="cards">
      <article>
        <h2>Final balance</h2>
        <p class="figure">${formatMoney(result.finalBalance)} <span>KZT</span></p>
      </article>
      <article>
        <h2>Total contributed</h2>
        <p class="figure">${formatMoney(result.totalContributed)} <span>KZT</span></p>
      </article>
      <article>
        <h2>Interest earned</h2>
        <p class="figure">${formatMoney(result.interestEarned)} <span>KZT</span></p>
      </article>
    </section>
    <section>
      <h2>Input</h2>
      <dl class="facts">
        <div><dt>Initial amount</dt><dd>${formatMoney(input.initialAmount)} KZT</dd></div>
        <div><dt>Monthly top-up</dt><dd>${formatMoney(input.monthlyTopUp)} KZT</dd></div>
        <div><dt>Annual rate</dt><dd>${escapeHtml(input.annualRate)}%</dd></div>
        <div><dt>Months</dt><dd>${escapeHtml(input.months)}</dd></div>
        <div><dt>Capitalization</dt><dd>${escapeHtml(input.capitalization)}</dd></div>
        <div><dt>Calculated at</dt><dd>${escapeHtml(calculatedAt)}</dd></div>
      </dl>
      <p class="muted">Figures on this page are rounded to 2 decimal places. The calculation itself keeps full precision until display.</p>
    </section>
    <section>
      <h2>Month by month</h2>
      <div class="table-scroll">
        <table>
          <thead>
            <tr>
              <th>Month</th>
              <th>Opening</th>
              <th>Interest</th>
              <th>Top-up</th>
              <th>Closing</th>
            </tr>
          </thead>
          <tbody>${rows}</tbody>
        </table>
      </div>
    </section>
    <section id="recent">
      <h2>Last 10 calculations</h2>
      <div class="table-scroll">${recentRows}</div>
    </section>`,
  );
}

export function renderAboutPage() {
  return page(
    "About",
    `<h1>About this service</h1>
    <p>${escapeHtml(footerLine())}</p>
    <dl class="facts">
      <div><dt>Variant</dt><dd>4</dd></div>
      <div><dt>Domain</dt><dd>Personal Finance Tracker</dd></div>
      <div><dt>Assignment</dt><dd>A1 — Server-side programming with Node.js</dd></div>
    </dl>
    <h2>What the calculator does</h2>
    <p>You enter an initial deposit, a monthly top-up, an annual interest rate, a term in months, and whether interest is capitalized monthly.</p>
    <ul>
      <li><strong>Compound growth.</strong> At the end of each month the current balance earns interest, then the top-up is added. Interest stays in the deposit and earns interest later.</li>
      <li><strong>Simple interest.</strong> Each month, interest is charged only on money already contributed (the initial amount and earlier top-ups). Interest does not earn interest. The top-up is added at the end of the month.</li>
      <li><strong>No growth.</strong> The annual rate is 0, or both the initial amount and the monthly top-up are 0.</li>
    </ul>
    <p>The monthly rate is the annual rate divided by 100 and then by 12. With no capitalization, total simple interest is:</p>
    <p><code>initial × r × months + top-up × r × months × (months − 1) / 2</code>, where <code>r</code> is the monthly rate.</p>
    <p>Every successful calculation is appended to <code>data/history.json</code>.</p>`,
  );
}

export function renderStatusPage({ status, title, message }) {
  return page(
    title,
    `<p class="status-code">${status}</p>
    <h1>${escapeHtml(title)}</h1>
    <p>${escapeHtml(message)}</p>
    <p><a href="/">Back to the calculator</a></p>`,
  );
}

export function fillFormPage(template, { values = {}, errors = {} } = {}) {
  let html = template.replace(
    /<p id="student-footer">[\s\S]*?<\/p>/,
    `<p id="student-footer">${escapeHtml(footerLine())}</p>`,
  );

  const errorItems = Object.entries(errors)
    .map(([field, message]) => {
      const entered = values[field];
      const enteredText =
        entered === undefined || entered === ""
          ? "empty"
          : `"${escapeHtml(entered)}"`;
      return `<li><strong>${escapeHtml(field)}</strong> (entered: ${enteredText}): ${escapeHtml(message)}</li>`;
    })
    .join("");

  const errorsHtml = errorItems ? `<ul>${errorItems}</ul>` : "";
  html = html.replace(
    /<!--ERRORS-->[\s\S]*?<!--\/ERRORS-->/,
    `<!--ERRORS-->${errorsHtml}<!--/ERRORS-->`,
  );
  html = html.replace(
    'data-has-errors="0"',
    `data-has-errors="${errorItems ? "1" : "0"}"`,
  );

  for (const field of ["initialAmount", "monthlyTopUp", "annualRate", "months"]) {
    const pattern = new RegExp(
      `(<input\\b(?=[^>]*\\bname="${field}")(?=[^>]*\\bvalue=")[^>]*\\bvalue=")[^"]*(")`,
    );
    html = html.replace(pattern, (_match, start, end) => {
      return `${start}${escapeHtml(values[field] ?? "")}${end}`;
    });
  }

  html = html.replace(
    /<option value="monthly"(?:\s+selected)?>/g,
    '<option value="monthly">',
  );
  html = html.replace(
    /<option value="none"(?:\s+selected)?>/g,
    '<option value="none">',
  );

  const capitalization = values.capitalization ?? "monthly";
  if (capitalization === "none") {
    html = html.replace(
      '<option value="none">',
      '<option value="none" selected>',
    );
  } else if (capitalization === "monthly") {
    html = html.replace(
      '<option value="monthly">',
      '<option value="monthly" selected>',
    );
  } else if (capitalization !== "") {
    html = html.replace(
      '<option value="monthly">',
      `<option value="${escapeHtml(capitalization)}" selected>${escapeHtml(capitalization)}</option>\n          <option value="monthly">`,
    );
  }

  return html;
}

export function historyToCsv(entries) {
  const headers = [
    "id",
    "createdAt",
    "initialAmount",
    "monthlyTopUp",
    "annualRate",
    "months",
    "capitalization",
    "finalBalance",
    "totalContributed",
    "interestEarned",
    "category",
  ];

  function cell(value) {
    const text = value === undefined || value === null ? "" : String(value);
    if (/[",\n\r]/.test(text)) {
      return `"${text.replaceAll('"', '""')}"`;
    }
    return text;
  }

  const lines = [headers.join(",")];
  for (const entry of entries) {
    const input = entry.input ?? {};
    const result = entry.result ?? {};
    lines.push(
      [
        entry.id,
        entry.createdAt,
        input.initialAmount,
        input.monthlyTopUp,
        input.annualRate,
        input.months,
        input.capitalization,
        result.finalBalance,
        result.totalContributed,
        result.interestEarned,
        result.category,
      ]
        .map(cell)
        .join(","),
    );
  }
  return `${lines.join("\n")}\n`;
}
