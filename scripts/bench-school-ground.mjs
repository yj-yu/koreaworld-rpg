// node scripts/bench-school-ground.mjs
// Local 4x CPU emulation. Time the response-to-terrain path, excluding
// network jitter and the old format's optional idle compaction.
import { readFileSync } from 'node:fs';
import { chromium } from 'playwright';
import { encodeSchoolGround } from './lib/pack-school-ground.mjs';

const { sgTiles } = JSON.parse(readFileSync('public/data/korea-atlas.json'));
const pairs = [];
for (let i = 0; i < sgTiles.length; i += 2 * 47) {
  const input = readFileSync('public/korea/sg_' + sgTiles[i] + '_' + sgTiles[i+1] + '.bin');
  pairs.push([input, encodeSchoolGround(input)].map(b => b.toString('base64')));
}
const browser = await chromium.launch({ channel: process.env.UI_BROWSER_CHANNEL });
try {
  const page = await browser.newPage({ viewport: { width: 360, height: 740 }, hasTouch: true, isMobile: true });
  const devtools = await page.context().newCDPSession(page);
  await devtools.send('Emulation.setCPUThrottlingRate', { rate: 4 });
  await page.route('https://terrain.invalid/**', route => route.request().url().endsWith('.js')
    ? route.fulfill({path:'public/app-ext/campus-ground.js', contentType:'text/javascript'})
    : route.fulfill({body:'<!doctype html>', contentType:'text/html'}));
  await page.goto('https://terrain.invalid/');
  console.log(await page.evaluate(async pairs => {
    const { packedSchoolRaster, copySchoolGround, packGroundClasses } = await import('./campus-ground.js');
    const groups = [[], []], retained = [0, 0], expanded = [0, 0];
    const samples = pairs.map(s => s.map(b => Uint8Array.from(atob(b), c => c.charCodeAt(0))));
    const work = new Uint8Array(105 * 105);
    for (let run = 0; run < 5; run++) for (const sample of samples) {
      let result;
      for (const packed of run % 2 ? [1,0] : [0,1]) {
        const t = performance.now();
        const stream = new Blob([sample[packed]]).stream().pipeThrough(new DecompressionStream('deflate-raw'));
        const bytes = new Uint8Array(await new Response(stream).arrayBuffer());
        const raster = packed ? packedSchoolRaster(bytes) : { bytes, blocks: null };
        work.fill(0);
        copySchoolGround(raster, 798, 798, work, 105);
        const ms = performance.now() - t;
        if (run) groups[packed].push(ms);
        else {
          const held = packed ? raster : packGroundClasses(bytes);
          retained[packed] += held.bytes.buffer.byteLength + (held.blocks?.byteLength ?? 0) + (held.masks?.byteLength ?? 0);
          expanded[packed] += bytes.byteLength;
        }
        if (result && !result.every((v,i)=>work[i]===v)) throw Error('Incorrect cells');
        result = work.slice();
      }
    }
    return groups.map((g,i) => {
      g.sort((a,b) => a-b);
      return { packed: !!i, samples: samples.length, n: g.length,
        p50ms: g[g.length >> 1], p95ms: g[Math.floor(g.length * 0.95)],
        totalMs: g.reduce((s,v)=>s+v,0),
        meanExpandedBytes: Math.round(expanded[i] / samples.length),
        meanRetainedBytes: Math.round(retained[i] / samples.length) };
    });
  }, pairs));
} finally { await browser.close(); }
