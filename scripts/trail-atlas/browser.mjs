import { existsSync } from 'node:fs';
import { chromium } from 'playwright';

// Hosted runners use system Chrome. Local installs can use Playwright's browser.
export function launchBrowser() {
  const executablePath = process.env.CHROMIUM_PATH ||
    ['/usr/bin/google-chrome', '/usr/bin/chromium'].find(file => existsSync(file));
  return chromium.launch({ executablePath });
}
