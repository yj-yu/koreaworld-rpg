// The browser and the PC adapter must agree on people, prices, sky, stones and saves (tools/pc/browser-check.mjs, a few seconds).
import { existsSync } from 'node:fs';

const system='/usr/bin/google-chrome';
process.env.CHROME_PATH ||= process.env.CHROMIUM_PATH || (existsSync(system) ? system : '');
await import('../tools/pc/browser-check.mjs');
