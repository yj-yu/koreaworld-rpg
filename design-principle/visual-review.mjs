// Manual review only. Both URLs must serve local builds of the recorded revisions.
import { parseArgs } from 'node:util';
import { mkdir, writeFile } from 'node:fs/promises';
import { join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { chromium } from 'playwright';
import { PNG } from 'pngjs';

const { values: args } = parseArgs({ options: {
  before: { type: 'string' }, after: { type: 'string' }, out: { type: 'string' },
  scenario: { type: 'string', default: 'design-principle/indoor-entry.mjs' },
} });
if (!args.before || !args.after || !args.out || args.before === args.after)
  throw Error('Use --before <main URL> --after <branch URL> --out <folder> [--scenario <file.mjs>]');
const { run, views = { pc: [1280, 720, false], mobile: [390, 844, true] } } =
  await import(pathToFileURL(resolve(args.scenario)));

function diff(before, after) {
  const a = PNG.sync.read(before), b = PNG.sync.read(after);
  if (a.width !== b.width || a.height !== b.height) throw Error('Viewport mismatch');
  let changed = 0;
  for (let i = 0; i < b.data.length; i += 4) {
    const d = Math.max(...[0, 1, 2].map(c => Math.abs(a.data[i+c] - b.data[i+c])));
    const l = Math.round(.3 * b.data[i] + .6 * b.data[i+1] + .1 * b.data[i+2]);
    const pixel = d > 12 ? [Math.min(255, l + 55 + d), l, Math.round(l * .55)] : [l, l, l];
    b.data.set(pixel, i);
    if (d > 12) changed++;
  }
  return { png: PNG.sync.write(b), percent: (100 * changed / (b.width * b.height)).toFixed(2) };
}

async function isolated(page, selector, allowMissing) {
  // Visibility preserves layout. A common matte removes WebGL and background HUD noise.
  const root = page.locator(selector);
  if (!allowMissing) await root.first().waitFor({ state: 'visible', timeout: 10000 });
  const style = await page.addStyleTag({ content: `
    html, body { background: #18202b !important; }
    body *:not(:is(${selector}), :is(${selector}) *) { visibility:hidden !important; }
    :is(${selector}) { visibility:visible !important; }
    *, *::before, *::after { animation:none !important; transition:none !important; caret-color:transparent !important; }
  ` });
  try {
    await page.waitForFunction(() => document.fonts.status === 'loaded', null, { timeout: 30000 });
    if (!allowMissing && !await root.first().isVisible()) throw Error('Missing ' + selector);
    return await page.screenshot({ scale: 'css', timeout: 60000 });
  } finally { await style.evaluate(el => el.remove()); }
}

const channel = process.env.UI_BROWSER_CHANNEL;
const browser = await chromium.launch({ channel, executablePath: channel ? undefined : process.env.CHROMIUM_PATH,
  args: ['--enable-unsafe-swiftshader'] });
try {
  for (const [device, [width, height, touch]] of Object.entries(views)) {
    const pairs = new Map();
    for (const side of ['before', 'after']) {
      const page = await browser.newPage({ viewport: { width, height }, isMobile: touch, hasTouch: touch,
        deviceScaleFactor: 1, locale: 'ko-KR', timezoneId: 'Asia/Seoul', reducedMotion: 'reduce' });
      const capture = async (name, selector, { allowMissing = false } = {}) => {
        if (!/^[a-z0-9_-]+$/i.test(name) || pairs.get(name)?.[side]) throw Error('Invalid or duplicate view ' + name);
        console.log('Capturing', name, selector);
        const pair = pairs.get(name) || {};
        pair[side] = await isolated(page, selector, allowMissing);
        pairs.set(name, pair);
      };
      try {
        console.log(device, side, args[side]);
        await run({ page, device, side, url: args[side], capture });
      } finally { await page.close(); }
    }
    if (!pairs.size) throw Error('No captures for ' + device);
    for (const [name, pair] of pairs) {
      if (!pair.before || !pair.after) throw Error('Unpaired capture ' + name);
      const { png, percent } = diff(pair.before, pair.after);
      const dir = join(args.out, name);
      await mkdir(dir, { recursive: true });
      for (const [suffix, image] of Object.entries({ ...pair, diff: png }))
        await writeFile(join(dir, device + '-' + suffix + '.png'), image);
      console.log(name, device, percent + '% changed');
    }
  }
} finally { await browser.close(); }
