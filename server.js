import http from "node:http";
import { readFile } from "node:fs/promises";
import path from "node:path";
import { pathToFileURL, fileURLToPath } from "node:url";
import { randomUUID } from "node:crypto";

import { calculateDeposit } from "./lib/calculator.js";
import { validateDeposit, validateLimit } from "./lib/validate.js";
import { appendHistory, clearHistory, readHistory } from "./lib/storage.js";
import {
  isUrlEncoded,
  parseFormBody,
  readBody,
  sendCss,
  sendCsv,
  sendHtml,
  sendJson,
  sendNoContent,
} from "./lib/http-utils.js";
import {
  fillFormPage,
  historyToCsv,
  renderAboutPage,
  renderResultPage,
  renderStatusPage,
} from "./lib/render.js";

const rootDir = path.dirname(fileURLToPath(import.meta.url));
const formPath = path.join(rootDir, "public", "index.html");
const cssPath = path.join(rootDir, "public", "style.css");

const GENERIC_ERROR = "The server could not complete this request.";

function logRequest(req, res, pathname) {
  const start = process.hrtime.bigint();
  res.on("finish", () => {
    const ms = Number(process.hrtime.bigint() - start) / 1e6;
    console.log(
      `${new Date().toISOString()} ${req.method} ${pathname} ${res.statusCode} ${ms.toFixed(1)}ms`,
    );
  });
}

function sendServerError(res, pathname) {
  if (res.headersSent) {
    return;
  }
  if (pathname.startsWith("/api/")) {
    sendJson(res, 500, { error: "ServerError", message: GENERIC_ERROR });
    return;
  }
  sendHtml(
    res,
    500,
    renderStatusPage({
      status: 500,
      title: "Server error",
      message: GENERIC_ERROR,
    }),
  );
}

async function handleHome(_req, res) {
  const template = await readFile(formPath, "utf8");
  sendHtml(res, 200, fillFormPage(template));
}

async function handleCss(_req, res) {
  const css = await readFile(cssPath, "utf8");
  sendCss(res, css);
}

async function buildResultPayload(values) {
  const result = calculateDeposit(values);
  const calculatedAt = new Date().toISOString();
  const entry = {
    id: randomUUID(),
    input: values,
    result,
    createdAt: calculatedAt,
  };
  await appendHistory(entry);
  return { result, calculatedAt };
}

async function handleCalculate(req, res) {
  const rawBody = await readBody(req);
  const contentType = req.headers["content-type"];

  if (!isUrlEncoded(contentType)) {
    const template = await readFile(formPath, "utf8");
    sendHtml(
      res,
      400,
      fillFormPage(template, {
        values: {},
        errors: {
          body: "Submit the form as application/x-www-form-urlencoded.",
        },
      }),
    );
    return;
  }

  const raw = parseFormBody(rawBody);
  const validation = validateDeposit(raw);
  if (!validation.ok) {
    const template = await readFile(formPath, "utf8");
    sendHtml(
      res,
      400,
      fillFormPage(template, { values: raw, errors: validation.errors }),
    );
    return;
  }

  const { result, calculatedAt } = await buildResultPayload(validation.values);
  const history = await readHistory();
  const recent = history.slice(-10).reverse();
  sendHtml(
    res,
    200,
    renderResultPage({
      input: validation.values,
      result,
      calculatedAt,
      recent,
    }),
  );
}

async function handleApiCalculate(_req, res, url) {
  const raw = {};
  for (const [key, value] of url.searchParams.entries()) {
    if (!(key in raw)) {
      raw[key] = value;
    }
  }

  const validation = validateDeposit(raw);
  if (!validation.ok) {
    sendJson(res, 400, {
      error: "ValidationError",
      details: validation.errors,
    });
    return;
  }

  const { result, calculatedAt } = await buildResultPayload(validation.values);
  sendJson(res, 200, {
    input: validation.values,
    result,
    calculatedAt,
  });
}

async function handleHistory(_req, res, url) {
  const limitRaw = url.searchParams.has("limit")
    ? url.searchParams.get("limit")
    : undefined;
  const validation = validateLimit(limitRaw);
  if (!validation.ok) {
    sendJson(res, 400, {
      error: "ValidationError",
      details: validation.errors,
    });
    return;
  }

  const history = await readHistory();
  sendJson(res, 200, history.slice(-validation.values.limit).reverse());
}

async function handleDeleteHistory(_req, res) {
  await clearHistory();
  sendNoContent(res);
}

async function handleHistoryCsv(_req, res) {
  const history = await readHistory();
  sendCsv(res, historyToCsv(history.slice().reverse()));
}

function handleAbout(_req, res) {
  sendHtml(res, 200, renderAboutPage());
}

const routes = new Map([
  ["GET /", handleHome],
  ["GET /style.css", handleCss],
  ["POST /calculate", handleCalculate],
  ["GET /api/calculate", handleApiCalculate],
  ["GET /api/history", handleHistory],
  ["DELETE /api/history", handleDeleteHistory],
  ["GET /api/history.csv", handleHistoryCsv],
  ["GET /about", handleAbout],
]);

function methodsFor(pathname) {
  const methods = [];
  for (const key of routes.keys()) {
    const space = key.indexOf(" ");
    const method = key.slice(0, space);
    const routePath = key.slice(space + 1);
    if (routePath === pathname) {
      methods.push(method);
    }
  }
  return methods;
}

function sendNotFound(res, method, pathname) {
  if (pathname.startsWith("/api/")) {
    sendJson(res, 404, {
      error: "NotFound",
      message: `No route for ${method} ${pathname}`,
    });
    return;
  }
  sendHtml(
    res,
    404,
    renderStatusPage({
      status: 404,
      title: "Page not found",
      message: `No page at ${pathname}.`,
    }),
  );
}

function sendMethodNotAllowed(res, pathname, allow) {
  const headers = { Allow: allow.join(", ") };
  if (pathname.startsWith("/api/")) {
    sendJson(
      res,
      405,
      {
        error: "MethodNotAllowed",
        message: `Allow: ${allow.join(", ")}`,
      },
      headers,
    );
    return;
  }
  sendHtml(
    res,
    405,
    renderStatusPage({
      status: 405,
      title: "Method not allowed",
      message: `This address allows: ${allow.join(", ")}.`,
    }),
    headers,
  );
}

function sendPayloadTooLarge(res) {
  sendHtml(
    res,
    413,
    renderStatusPage({
      status: 413,
      title: "Request too large",
      message: "The request body is larger than 10 KB.",
    }),
  );
}

async function onRequest(req, res) {
  let pathname = "/";
  try {
    const url = new URL(req.url || "/", "http://localhost");
    pathname = url.pathname;
    logRequest(req, res, pathname);

    const handler = routes.get(`${req.method} ${pathname}`);
    if (handler) {
      await handler(req, res, url);
      return;
    }

    const allow = methodsFor(pathname);
    if (allow.length > 0) {
      sendMethodNotAllowed(res, pathname, allow);
      return;
    }

    sendNotFound(res, req.method, pathname);
  } catch (error) {
    if (res.headersSent) {
      return;
    }
    if (error.statusCode === 413) {
      sendPayloadTooLarge(res);
      return;
    }
    console.error(error.message);
    sendServerError(res, pathname);
  }
}

export function createServer() {
  return http.createServer((req, res) => {
    onRequest(req, res);
  });
}

function isDirectRun() {
  const entry = process.argv[1];
  if (!entry) {
    return false;
  }
  return import.meta.url === pathToFileURL(entry).href;
}

if (isDirectRun()) {
  const port = Number(process.env.PORT) || 3000;
  const server = createServer();
  server.listen(port, () => {
    console.log(`Personal Finance Tracker listening on http://localhost:${port}`);
  });
}
