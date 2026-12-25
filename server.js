import app from './app.js';
import http from 'node:http';
import { pathToFileURL } from 'node:url';
export function createServer() { return http.createServer(app); }
function isDirectRun() { return process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href; }
if (isDirectRun()) { const port = Number(process.env.PORT) || 3000; createServer().listen(port, () => console.log(`Personal Finance Tracker listening on http://localhost:${port}`)); }
