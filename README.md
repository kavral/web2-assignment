# Variant 4 — Personal Finance Tracker (A1 + A2)

Student: **Kamalov Rassul**, ID **250794**. A2 moves the project to Express 5 and EJS, adds an MVC transaction tracker backed by JSON, and keeps the A1 deposit calculator.

## Install and run

Requires Node.js 22+ and npm.

```sh
npm install
npm start
```

Open `http://localhost:3000`. For automatic restart use `npm run dev`. The `PORT` environment variable selects another port. A1 calculation history is stored in `data/history.json`; `DATA_FILE` can override that location. Transactions are stored in `data/transactions.json`.

## Architecture

`app.js` configures and exports the Express app. `server.js` starts listening. Routers are in `routes/`, controllers in `controllers/`, business rules in `services/`, JSON file access in `models/`, request middleware in `middlewares/`, and EJS pages in `views/`. Static CSS is in `public/`. The transaction validation schema is shared by create and update. The app middleware order is body parsers and static files, logger, routes, 404, then the four-argument error handler.

## Transaction rules

Transactions require a positive amount with no more than two decimal places, `income` or `expense`, one listed category, a valid date no later than today, and a three-letter uppercase currency code. The optional note is limited to 200 characters. The service rejects an identical transaction (same type, date, amount, category and note) with HTTP 409. List search is case-insensitive across note, category, type and currency; filter by type and sort by date, amount, type, category or currency.

## Pages

| Method     | Path                         | Purpose                              |
| ---------- | ---------------------------- | ------------------------------------ |
| GET        | `/`                        | Domain home page                     |
| GET        | `/transactions`            | Search, filter and sort transactions |
| GET        | `/transactions/new`        | Create form                          |
| POST       | `/transactions`            | Create and redirect with 303         |
| GET        | `/transactions/:id`        | Transaction details                  |
| GET        | `/transactions/:id/edit`   | Edit form                            |
| POST       | `/transactions/:id`        | Update and redirect with 303         |
| POST       | `/transactions/:id/delete` | Confirmed delete                     |
| GET / POST | `/calculator`              | A1 calculator page and calculation   |
| GET        | `/about`                   | Assignment and student details       |

## JSON endpoints

| Method | Path                      | Purpose                                                         |
| ------ | ------------------------- | --------------------------------------------------------------- |
| GET    | `/api/transactions`     | Transaction array; accepts `q`, `type`, `sort`, `order` |
| GET    | `/api/transactions/:id` | One transaction                                                 |
| GET    | `/api/calculate`        | A1 calculator result                                            |
| GET    | `/api/history?limit=20` | Recent A1 calculations                                          |
| DELETE | `/api/history`          | Clear A1 history                                                |

Invalid sort/order/filter values return 400. Missing transaction IDs return JSON 404 on API routes. EJS uses escaped `<%=` output for user data; raw output is reserved for trusted partial includes.

## Decisions

The repository is the only layer that reads and writes transaction JSON, so controllers stay independent from filesystem details. A service layer owns the duplicate transaction rule and shared list behavior. The `loadTransaction` middleware centralizes ID lookup and 404 handling for all item routes. HTML forms use Post/Redirect/Get with 303 after successful writes, while validation errors render the submitted values and field messages in the form.

## Screenshots

The `screenshots/` folder contains the A1 calculator screenshots. A2 screenshots still need to be captured for the transaction list.
