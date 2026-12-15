import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

const defaultFile = path.join(
  path.dirname(fileURLToPath(import.meta.url)),
  "..",
  "data",
  "history.json",
);

export function historyFilePath() {
  if (process.env.DATA_FILE) {
    return path.resolve(process.env.DATA_FILE);
  }
  return defaultFile;
}

let queue = Promise.resolve();

/** Runs history reads and writes one after another so two requests cannot overwrite each other. */
function enqueue(task) {
  const run = queue.then(task, task);
  queue = run.then(
    () => undefined,
    () => undefined,
  );
  return run;
}

async function load() {
  let raw;
  try {
    raw = await readFile(historyFilePath(), "utf8");
  } catch (error) {
    if (error.code === "ENOENT") {
      return [];
    }
    throw error;
  }

  try {
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) {
      throw new Error("History file does not contain an array");
    }
    return parsed;
  } catch (error) {
    console.error(`History file is corrupted: ${error.message}`);
    const storageError = new Error("History storage is unavailable");
    storageError.code = "HISTORY_CORRUPT";
    throw storageError;
  }
}

async function persist(items) {
  const file = historyFilePath();
  await mkdir(path.dirname(file), { recursive: true });
  await writeFile(file, `${JSON.stringify(items, null, 2)}\n`, "utf8");
}

export function readHistory() {
  return enqueue(() => load());
}

export function appendHistory(entry) {
  return enqueue(async () => {
    const items = await load();
    items.push(entry);
    await persist(items);
    return items;
  });
}

export function clearHistory() {
  return enqueue(async () => {
    await persist([]);
  });
}
