import fs from 'node:fs';
import { chromium } from 'playwright';

// CI's Node runner provides system Chrome without a Playwright download.
const executablePath = process.env.CHROMIUM_PATH || ['/usr/bin/google-chrome', '/usr/bin/chromium'].find(file => fs.existsSync(file));
export const launch = (...more) => chromium.launch({ executablePath, args: [...more, '--enable-unsafe-webgpu', '--use-webgpu-adapter=swiftshader', '--ignore-gpu-blocklist'] });
