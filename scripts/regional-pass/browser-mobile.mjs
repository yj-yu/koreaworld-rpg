#!/usr/bin/env node
// node scripts/regional-pass/browser-mobile.mjs [--public public] [--lang ko|en]
// Requires the repository Playwright dependency and its Chromium browser.
// No dev server, private profiles, external network, or real game saves are used.
import { createRequire } from 'node:module';
import { resolve } from 'node:path';
import { parseArgs } from 'node:util';
import { mobile, publicAssets } from './browser-harness.mjs';
import { browseAndStart, restoreAndFinish } from './browser-delivery.mjs';
import { abandonDownload, sections, invalidSave, onward } from './browser-sections.mjs';
import { measurements } from './browser-metrics.mjs';

const {values} = parseArgs({options:{
  public:{type:'string',default:'public'},
  lang:{type:'string'},
}});
if (values.lang && !['en','ko'].includes(values.lang)) throw Error('Expected --lang ko or --lang en');
const read = publicAssets(resolve(values.public));
const require = createRequire(import.meta.url);
const { chromium } = require(process.env.PLAYWRIGHT_PACKAGE || 'playwright');
const browser = await chromium.launch({headless:true,args:['--enable-precise-memory-info']});
try {
  console.log('Mobile emulation in Chromium ' + browser.version());
  console.log('Heap deltas relative to fresh city discovery. Batch times are microseconds per call over 10,000 calls.');
  for (const [language,width] of [['ko',320],['en',390]]) {
    if (values.lang && values.lang!==language) continue;
    const ui = await mobile(browser, read, language, width);
    const stats = measurements(ui);
    try {
      await stats.idle();
      await browseAndStart(ui,stats.expanded);
      await stats.active();
      await restoreAndFinish(ui);
      const report = await stats.closed();
      await abandonDownload(ui);
      await sections(ui);
      await invalidSave(ui);
      await onward(ui);
      ui.net.verify();
      console.log(JSON.stringify(report));
    } catch (error) {
      const visible = await ui.dialog.allInnerTexts().catch(() => []);
      console.error({language,width,visible,errors:ui.net.errors,lastRequests:ui.net.requests.slice(-5)});
      throw error;
    } finally {
      await ui.context.close();
    }
  }
} finally {
  await browser.close();
}
