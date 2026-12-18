# Variant 4 Personal Finance Tracker

This A1 project is a plain Node.js deposit calculator for the Personal Finance Tracker domain. It accepts an initial deposit, monthly top-up, annual rate, term, and capitalization mode, then returns the projected balance and monthly schedule. It uses Node's built-in `http` server and has no runtime dependencies.

## Requirements

- Node.js 22 or newer
- npm

## Install and run

```sh
npm install
npm test
npm start
```

Open [http://localhost:3000](http://localhost:3000). Set `PORT` to use another port. `DATA_FILE` optionally selects a different JSON history file; by default, calculations are stored in `data/history.json`.

## Endpoints

| Method | Path                      | Purpose                                                                                                                                        |
| ------ | ------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------- |
| GET    | `/`                     | Calculator form                                                                                                                                |
| GET    | `/style.css`            | Stylesheet                                                                                                                                     |
| POST   | `/calculate`            | Calculate from an `application/x-www-form-urlencoded` form                                                                                   |
| GET    | `/api/calculate`        | Calculate from query parameters: `initialAmount`, `monthlyTopUp`, `annualRate`, `months`, `capitalization` (`monthly` or `none`) |
| GET    | `/api/history?limit=20` | Recent calculation history (limit 1–100; default 20)                                                                                          |
| DELETE | `/api/history`          | Clear history                                                                                                                                  |
| GET    | `/api/history.csv`      | Download history as CSV                                                                                                                        |
| GET    | `/about`                | Variant and assignment information                                                                                                             |

Invalid form or API inputs return 400 with field errors. Oversized form bodies return 413. Unknown paths return 404; unsupported methods on known paths return 405 with an `Allow` header. Server failures return a generic 500 message.

## Calculation

The monthly rate is `annualRate / 100 / 12`. With monthly capitalization, each month's interest is calculated from the opening balance, then the monthly top-up is added. With no capitalization, monthly interest applies only to the initial amount and earlier top-ups; the current month's top-up is added at month end. Values keep full precision during calculation and are rounded to two decimal places for display. The result category is compound growth, simple interest, or no growth (zero rate or zero total contributions).

## Decisions

The calculator is a pure function so it can be reused and tested independently of HTTP and storage. Input validation converts strings only after checking presence, format, precision, and bounds. History operations use asynchronous file APIs and a promise queue to avoid lost writes from concurrent requests. The HTML pages are rendered on the server and escape user supplied values before inserting them into markup.
