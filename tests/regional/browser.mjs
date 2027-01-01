import { existsSync } from 'node:fs';
import { chromium } from 'playwright';

// The Linux CI image already has Chrome. Its setup skips downloading a
// second Chromium in that case. Other hosts use Playwright's own browser.
export function launchRegionalBrowser() {
  const chrome = '/usr/bin/google-chrome';
  const executablePath = process.platform === 'linux' && existsSync(chrome) ? chrome : undefined;
  return chromium.launch({ headless: true, executablePath });
}
