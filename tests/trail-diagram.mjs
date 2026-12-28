// node tests/trail-diagram.mjs [--browser]
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fitPlan, planSeek } from '../public/trails/diagram.js';
import { chartSeek } from '../public/trails/profile-chart.js';
import { readSection } from '../public/trails/data.js';

const points = [[127, 36], [127.001, 36], [127.001, 36.001]];
for (const width of [270, 460, 850]) {
  const { line, project, scale } = fitPlan({ points }, width, 215);
  assert.ok(line[0][0] < line[1][0]);
  assert.ok(line[2][1] < line[1][1]);
  assert.ok(Math.abs(line[1][1] - line[2][1] - 111.19508 * scale) < .001);
  assert.deepEqual(line[2], project(...points[2]));
  const marks = [0, 90, 201];
  assert.ok(Math.abs(planSeek(line, marks, ...project(127.0005, 36), 0) - 45) < .01);
  assert.equal(planSeek(line, marks, -100, -100, 0), null);
  assert.equal(chartSeek(0, width, 1200), 0);
  assert.equal(chartSeek(width + 100, width, 1200), 1200);
  assert.equal(chartSeek((14 + width - 58) / 2, width, 1200), 600);
}

const crossing = [[0, 0], [100, 100], [0, 100], [100, 0]];
assert.equal(planSeek(crossing, [0, 140, 240, 380], 50, 50, 310), 310);
assert.equal(planSeek(crossing, [0, 140, 240, 380], 50, 50, 70), 70);
assert.equal(planSeek([[1, 1], [1, 1]], [0, 0], 1, 1, 0), null);

// Exercise all baked sections, including long single-axis tracks, tiny
// outlying fragments and pins beyond the line's geographic extent.
const load = name => JSON.parse(readFileSync(new URL('../public/data/trails/' + name + '.json', import.meta.url)));
let sections = 0;
for (const route of load('index').routes) {
  const pages = route.pages.map(load);
  for (const [i, leg] of route.legs.entries()) {
    const section = readSection(route, i, pages[leg[5]]);
    const { project, line, scale } = fitPlan(section, 270, 205);
    assert.ok(scale > 0 && Number.isFinite(scale));
    function inside([x, y]) {
      assert.ok(x >= 16 && x <= 236 && y >= 16 && y <= 172);
    }
    line.forEach(inside);
    for (const pin of section.stops) inside(project(pin.lon, pin.lat));
    sections++;
  }
}
assert.ok(sections);
console.log('Fitted sections:', sections);
if (process.argv.includes('--browser')) await runBrowser();

async function runBrowser() {
  const { launchBrowser } = await import('../scripts/trail-atlas/browser.mjs');
  const browser = await launchBrowser();
  try {
    const page = await browser.newPage({ deviceScaleFactor: 3 });
    const errors = [];
    page.on('pageerror', e => errors.push(e.message));
    await page.route('https://diagram.test/**', request => {
      const path = new URL(request.request().url()).pathname;
      if (path === '/') return request.fulfill({
        contentType: 'text/html',
        body: '<style>body{margin:0}main{width:270px}</style><main></main>',
      });
      if (!/^\/[a-z-]+\.js$/.test(path)) return request.abort();
      return request.fulfill({
        contentType: 'text/javascript',
        body: readFileSync(new URL('../public/trails' + path, import.meta.url)),
      });
    });
    await page.goto('https://diagram.test/');
    await page.evaluate(async () => {
      const { createDiagram } = await import('./diagram.js');
      const { chain } = await import('./line.js');
      const points = [[127, 36], [127.01, 36]];
      const base = { lengthM: 900, points, stops: [], ...chain(points, 900) };
      window.seek = [];
      window.openDiagram = (reverse, profile) => {
        const graph = createDiagram(document.querySelector('main'), { ...base, profile }, {
          reverse, cycling: reverse, onSeek: m => window.seek.push(m),
        });
        graph.update({ cursorM: 230, loM: 150, hiM: 760, stops: [] });
        window.graph = graph;
      };
      window.openDiagram(true, [160, 220, 110]);
    });
    const canvas = page.locator('canvas');
    await page.waitForFunction(() => document.querySelector('canvas')?.clientHeight === 287);
    await page.mouse.click(17, 94);
    await page.mouse.click(235, 94);
    await page.mouse.move(115, 94);
    await page.mouse.down();
    await page.mouse.move(115, 163);
    await page.mouse.up();
    assert.deepEqual(await page.evaluate(() => window.seek), [900, 0]);
    await page.mouse.move(14, 240);
    await page.mouse.down();
    await page.mouse.move(113, 241);
    await page.mouse.move(257, 241);
    await page.mouse.up();
    assert.deepEqual(await page.evaluate(() => window.seek.slice(-3)), [0, 450, 900]);
    await page.evaluate(() => { document.querySelector('main').style.width = '940px'; });
    await page.waitForFunction(() => document.querySelector('canvas')?.width === 1100);
    await page.evaluate(() => {
      window.graph.destroy();
      window.graph.destroy();
      window.openDiagram(false, null);
    });
    assert.equal(await canvas.count(), 1);
    assert.equal(await canvas.evaluate(c => c.clientHeight), 245);
    await page.evaluate(() => { window.graph.update({ cursorM: 180 }); window.graph.destroy(); });
    assert.equal(await canvas.count(), 0);
    assert.deepEqual(errors, []);
    console.log('Diagram browser checks passed');
  } finally {
    await browser.close();
  }
}
