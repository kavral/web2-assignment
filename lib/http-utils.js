const BODY_LIMIT = 10 * 1024;

export function sendHtml(res, status, html, extraHeaders = {}) {
  const body = Buffer.from(html, "utf8");
  res.writeHead(status, {
    "Content-Type": "text/html; charset=utf-8",
    "Content-Length": body.length,
    "Cache-Control": "no-store",
    ...extraHeaders,
  });
  res.end(body);
}

export function sendJson(res, status, data, extraHeaders = {}) {
  const body = Buffer.from(JSON.stringify(data), "utf8");
  res.writeHead(status, {
    "Content-Type": "application/json; charset=utf-8",
    "Content-Length": body.length,
    "Cache-Control": "no-store",
    ...extraHeaders,
  });
  res.end(body);
}

export function sendCss(res, css) {
  const body = Buffer.from(css, "utf8");
  res.writeHead(200, {
    "Content-Type": "text/css; charset=utf-8",
    "Content-Length": body.length,
    "Cache-Control": "no-store",
  });
  res.end(body);
}

export function sendCsv(res, csv) {
  const body = Buffer.from(csv, "utf8");
  res.writeHead(200, {
    "Content-Type": "text/csv; charset=utf-8",
    "Content-Length": body.length,
    "Content-Disposition": 'attachment; filename="history.csv"',
    "Cache-Control": "no-store",
  });
  res.end(body);
}

export function sendNoContent(res) {
  res.writeHead(204);
  res.end();
}

export function readBody(req, limit = BODY_LIMIT) {
  return new Promise((resolve, reject) => {
    const chunks = [];
    let received = 0;
    let settled = false;

    function succeed(value) {
      if (settled) {
        return;
      }
      settled = true;
      resolve(value);
    }

    function fail(error) {
      if (settled) {
        return;
      }
      settled = true;
      reject(error);
    }

    req.on("data", (chunk) => {
      received += chunk.length;
      if (received > limit) {
        const error = new Error("Payload too large");
        error.statusCode = 413;
        fail(error);
        return;
      }
      if (!settled) {
        chunks.push(chunk);
      }
    });

    req.on("end", () => {
      succeed(Buffer.concat(chunks).toString("utf8"));
    });

    req.on("error", (error) => {
      if (settled) {
        return;
      }
      fail(error);
    });
  });
}

export function parseFormBody(raw) {
  const params = new URLSearchParams(raw);
  const result = {};
  for (const [key, value] of params.entries()) {
    if (!(key in result)) {
      result[key] = value;
    }
  }
  return result;
}

export function isUrlEncoded(contentType) {
  if (!contentType) {
    return false;
  }
  return contentType
    .split(";")[0]
    .trim()
    .toLowerCase() === "application/x-www-form-urlencoded";
}
