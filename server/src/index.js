import path from 'node:path';
import { fileURLToPath } from 'node:url';
import dotenv from 'dotenv';
import { createApp } from './app.js';

dotenv.config({
  path: path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../.env'),
  quiet: true
});
const port = Number(process.env.PORT) || 8787;
const app = createApp({
  apiKey: process.env.PAGESPEED_API_KEY?.trim() || '',
  scansPerMinute: Number(process.env.SCANS_PER_MINUTE) || 12,
  trustProxy: Number(process.env.TRUST_PROXY) || 0,
});

app.listen(port, () => console.log(`STACKSCOPE API listening on http://localhost:${port}`));
