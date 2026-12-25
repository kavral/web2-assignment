import { mkdir, readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { randomUUID } from 'node:crypto';

const file = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'data', 'transactions.json');
async function read() { try { return JSON.parse(await readFile(file, 'utf8')); } catch (error) { if (error.code === 'ENOENT') return []; throw error; } }
async function write(rows) { await mkdir(path.dirname(file), { recursive: true }); await writeFile(file, `${JSON.stringify(rows, null, 2)}\n`); }
export const findAll = () => read();
export async function findById(id) { return (await read()).find(row => row.id === id); }
export async function insert(data) { const rows = await read(); const now = new Date().toISOString(); const row = { id: randomUUID(), ...data, createdAt: now, updatedAt: now }; rows.push(row); await write(rows); return row; }
export async function replace(id, data) { const rows = await read(); const index = rows.findIndex(row => row.id === id); if (index < 0) return null; rows[index] = { ...rows[index], ...data, updatedAt: new Date().toISOString() }; await write(rows); return rows[index]; }
export async function deleteById(id) { const rows = await read(); const next = rows.filter(row => row.id !== id); if (next.length === rows.length) return false; await write(next); return true; }
