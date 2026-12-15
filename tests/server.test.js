import assert from "node:assert/strict";
import { mkdtemp, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { after, before, beforeEach, describe, test } from "node:test";
import { createServer } from "../server.js";
import { clearHistory } from "../lib/storage.js";

const valid = {
  initialAmount: "1000",
  monthlyTopUp: "100",
  annualRate: "12",
  months: "2",
  capitalization: "monthly",
};

describe("HTTP routes", { concurrency: 1 }, () => {
  let server;
  let base;
  let dataFile;
  let tempDir;

  before(async () => {
    tempDir = await mkdtemp(path.join(tmpdir(), "wt2-a1-"));
    dataFile = path.join(tempDir, "history.json");
    process.env.DATA_FILE = dataFile;
    server = createServer();
    await new Promise((resolve) => {
      server.listen(0, "127.0.0.1", resolve);
    });
    base = `http://127.0.0.1:${server.address().port}`;
  });

  after(async () => {
    await new Promise((resolve, reject) => {
      server.close((error) => (error ? reject(error) : resolve()));
    });
    await rm(tempDir, { recursive: true, force: true });
  });

  beforeEach(async () => {
    await clearHistory();
  });

  async function postForm(fields, extra = "") {
    const body = `${new URLSearchParams(fields).toString()}${extra}`;
    return fetch(`${base}/calculate`, {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body,
    });
  }

  test("GET / serves the form and GET /style.css serves CSS", async () => {
    const home = await fetch(`${base}/`);
    assert.equal(home.status, 200);
    assert.match(home.headers.get("content-type"), /^text\/html/);
    const html = await home.text();
    assert.match(html, /Initial amount/);
    assert.match(html, /Student ID/);
    assert.match(html, /min="0"/);
    assert.match(html, /max="600"/);

    const css = await fetch(`${base}/style.css`);
    assert.equal(css.status, 200);
    assert.match(css.headers.get("content-type"), /^text\/css/);
    assert.match(await css.text(), /site-footer/);
  });

  test("GET /about shows the variant, domain, and footer", async () => {
    const response = await fetch(`${base}/about`);
    assert.equal(response.status, 200);
    const html = await response.text();
    assert.match(html, /Variant/);
    assert.match(html, /Personal Finance Tracker/);
    assert.match(html, /Student ID/);
    assert.match(html, /Simple interest/);
  });

  test("a valid form returns the result and stores history", async () => {
    const response = await postForm(valid);
    assert.equal(response.status, 200);
    const html = await response.text();
    assert.match(html, /Compound growth/);
    assert.match(html, /Calculate again/);
    assert.match(html, /Last 10 calculations/);
    assert.match(html, /1,221\.10/);

    const history = await fetch(`${base}/api/history`);
    assert.equal(history.status, 200);
    const entries = await history.json();
    assert.equal(entries.length, 1);
    assert.equal(entries[0].result.category, "compound");
    assert.equal(typeof entries[0].id, "string");
  });

  test("an invalid form returns every error and keeps the entered values", async () => {
    const response = await postForm({
      initialAmount: "abc",
      monthlyTopUp: "",
      annualRate: "150",
      months: "0",
      capitalization: "none",
    });
    assert.equal(response.status, 400);
    const html = await response.text();
    assert.match(html, /value="abc"/);
    assert.match(html, /must be a number/);
    assert.match(html, /is required/);
    assert.match(html, /between 0 and 100/);
    assert.match(html, /between 1 and 600/);
    assert.match(html, /value="none" selected/);

    const history = await fetch(`${base}/api/history`);
    assert.deepEqual(await history.json(), []);
  });

  test("GET /api/calculate returns JSON and rejects invalid query fields", async () => {
    const ok = await fetch(
      `${base}/api/calculate?initialAmount=1000&monthlyTopUp=100&annualRate=12&months=2&capitalization=none`,
    );
    assert.equal(ok.status, 200);
    assert.match(ok.headers.get("content-type"), /^application\/json/);
    const body = await ok.json();
    assert.equal(body.input.months, 2);
    assert.equal(body.result.category, "simple");
    assert.equal(body.result.finalBalance, 1221);
    assert.equal(typeof body.calculatedAt, "string");

    const bad = await fetch(`${base}/api/calculate?initialAmount=&months=2`);
    assert.equal(bad.status, 400);
    const error = await bad.json();
    assert.equal(error.error, "ValidationError");
    assert.ok(error.details.initialAmount);
    assert.ok(error.details.monthlyTopUp);
    assert.ok(error.details.annualRate);
    assert.ok(error.details.capitalization);
  });

  test("history limit, delete, and CSV export", async () => {
    await postForm(valid);
    await postForm({ ...valid, capitalization: "none" });

    const newest = await fetch(`${base}/api/history?limit=1`);
    const newestBody = await newest.json();
    assert.equal(newestBody.length, 1);
    assert.equal(newestBody[0].input.capitalization, "none");

    const invalid = await fetch(`${base}/api/history?limit=0`);
    assert.equal(invalid.status, 400);
    assert.equal((await invalid.json()).error, "ValidationError");

    const csv = await fetch(`${base}/api/history.csv`);
    assert.equal(csv.status, 200);
    assert.match(csv.headers.get("content-type"), /^text\/csv/);
    assert.match(
      csv.headers.get("content-disposition"),
      /attachment;\s*filename="history\.csv"/,
    );
    const text = await csv.text();
    assert.match(text, /^id,createdAt,initialAmount/);
    assert.equal(text.trim().split("\n").length, 3);

    const deleted = await fetch(`${base}/api/history`, { method: "DELETE" });
    assert.equal(deleted.status, 204);
    assert.equal(await deleted.text(), "");
    assert.deepEqual(await (await fetch(`${base}/api/history`)).json(), []);
  });

  test("unknown paths and wrong methods use 404 and 405", async () => {
    const missingPage = await fetch(`${base}/missing`);
    assert.equal(missingPage.status, 404);
    assert.match(await missingPage.text(), /Page not found/);

    const missingApi = await fetch(`${base}/api/missing`);
    assert.equal(missingApi.status, 404);
    assert.match(missingApi.headers.get("content-type"), /^application\/json/);
    assert.equal((await missingApi.json()).error, "NotFound");

    const wrongPage = await fetch(`${base}/about`, { method: "POST" });
    assert.equal(wrongPage.status, 405);
    assert.equal(wrongPage.headers.get("allow"), "GET");

    const wrongApi = await fetch(`${base}/api/history`, { method: "PUT" });
    assert.equal(wrongApi.status, 405);
    assert.equal(wrongApi.headers.get("allow"), "GET, DELETE");

    const wrongCalculate = await fetch(`${base}/calculate`);
    assert.equal(wrongCalculate.status, 405);
    assert.equal(wrongCalculate.headers.get("allow"), "POST");
  });

  test("a body over 10 KB is rejected with 413 and the server stays up", async () => {
    const baseBody = new URLSearchParams(valid).toString();
    const exactPad = "x".repeat(10240 - Buffer.byteLength(`${baseBody}&pad=`));
    const exact = await postForm(valid, `&pad=${exactPad}`);
    assert.equal(Buffer.byteLength(`${baseBody}&pad=${exactPad}`), 10240);
    assert.equal(exact.status, 200);

    const tooBig = await postForm(valid, `&pad=${exactPad}y`);
    assert.equal(tooBig.status, 413);
    assert.match(await tooBig.text(), /10 KB/);

    const stillUp = await fetch(`${base}/about`);
    assert.equal(stillUp.status, 200);
  });

  test("parallel calculations do not lose history rows", async () => {
    await Promise.all(
      Array.from({ length: 15 }, (_item, index) =>
        postForm({ ...valid, initialAmount: String(1000 + index) }),
      ),
    );
    const entries = await (await fetch(`${base}/api/history?limit=100`)).json();
    assert.equal(entries.length, 15);
    const amounts = new Set(entries.map((entry) => entry.input.initialAmount));
    assert.equal(amounts.size, 15);
  });

  test("a corrupted history file returns a generic 500", async () => {
    await writeFile(dataFile, "{not json", "utf8");
    const response = await fetch(`${base}/api/history`);
    assert.equal(response.status, 500);
    const body = await response.json();
    assert.equal(body.error, "ServerError");
    assert.equal(body.message.includes("SyntaxError"), false);
    assert.equal(JSON.stringify(body).includes("at "), false);
  });
});
