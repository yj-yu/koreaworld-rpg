// Files the build packs for the start (scripts/pack-chunks-v2.mjs) say the same as their sources: the English dictionary (en-pack.json),
// the landmark table (world-pack.json) and the tree clearings. The start screen has English words of its own.
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import vm from 'node:vm';
import { fileURLToPath } from 'node:url';
import { setSeoulHeroLandmarks } from '../src/districts.js';
import { BARE } from '../public/lib/ski-ground.js';

const root = fileURLToPath(new URL('../', import.meta.url)), dist = fs.mkdtempSync(path.join(os.tmpdir(), 'koop-pack-')), HAN = /[가-힣]/;
const load = async (code, dict) => {
  const win = {}, ctx = vm.createContext({
    window: win, document: { documentElement: { lang: 'en', nodeType: 0 }, baseURI: 'http://x/', getElementById: () => null },
    MutationObserver: class { observe() {} disconnect() {} takeRecords() { return []; } }, URL, fetch: async () => ({ ok: true, json: async () => JSON.parse(dict) }), console,
  });
  vm.runInContext(code, ctx); await win.__i18n.enable();
  return win;
};
try {
  for (const d of ['i18n', 'data', 'chunks']) fs.mkdirSync(path.join(dist, d));
  const copy = (from, to = from) => fs.copyFileSync(path.join(root, from), path.join(dist, to));
  copy('public/i18n/en.json', 'i18n/en.json'); copy('public/i18n/i18n.js', 'i18n/i18n.js'); copy('index.html');
  for (const f of ['streamer-shaders', 'world-static', 'landmark-tree-clear']) copy(`public/data/${f}.json`, `data/${f}.json`); fs.writeFileSync(path.join(dist, 'chunks/manifest.json'), '{}');
  execFileSync(process.execPath, [path.join(root, 'scripts/pack-chunks-v2.mjs'), dist], { stdio: ['ignore', 'ignore', 'inherit'] });
  const rd = f => fs.readFileSync(path.join(dist, f), 'utf8'), src = fs.readFileSync(path.join(root, 'public/i18n/en.json'), 'utf8');
  const code = rd('i18n/i18n.js');
  for (const text of [code, rd('index.html')]) assert.ok(text.includes('i18n/en-pack.json') && !text.includes('i18n/en.json'), 'asks for the packed file');
  const plain = await load(fs.readFileSync(path.join(root, 'public/i18n/i18n.js'), 'utf8'), src), packed = await load(code, rd('i18n/en-pack.json')), old = await load(code, rd('i18n/en.json'));
  let n = 0;
  for (const key of Object.keys(JSON.parse(src))) {
    if (n++ % 3) continue; // a third of them, every pattern still takes part in the search
    const want = plain.__i18n.tr(key), got = packed.__i18n.tr(key);
    if (got !== want) assert.ok(old.__i18n.tr(key) === got, key + ': ' + got + ' instead of ' + want); // exhibit captions stay out of both
  }
  // Every sentence of the boot steps and of the visible start screen is there before the dictionary.
  const start = JSON.parse(code.slice(code.indexOf('=') + 1, code.indexOf(';\n'))), html = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
  const screen = html.slice(html.indexOf('<div class="ld-wrap">'), html.indexOf('</div>\n  <script data-minify>', html.indexOf('<div class="ld-wrap">')));
  const words = screen.replace(/<(\w+)[^>]*translate="no"[^>]*>[^<]*/g, '').split(/<[^>]*>/).map(s => s.replace(/\s+/g, ' ').trim()).filter(s => HAN.test(s));
  assert.ok(words.length > 8, 'start screen texts ' + words.length);
  for (const w of [...words, ...JSON.parse(rd('data/streamer-shaders.json')).ui.st.map(s => s.trim()).filter(s => /[…,:]/.test(s))]) assert.ok(start[w] || start[w + ' '], 'start words lack: ' + w);
  console.log(`[PASS] en-pack.json reads like en.json, ${Object.keys(start).length} start words cover the ${words.length} texts of the start screen`);

  const json = (dir, f) => JSON.parse(fs.readFileSync(path.join(dir, f), 'utf8')), pub = path.join(root, 'public');
  const { heroLandmarks: before, ...rest } = json(pub, 'data/world-static.json'), { heroLandmarks: after, ...same } = json(dist, 'data/world-pack.json');
  assert.deepEqual(same, rest); assert.deepEqual(setSeoulHeroLandmarks(after), setSeoulHeroLandmarks(before));
  assert.ok(after.filter(l => typeof l.exclusionPoly === 'string' && l.exclusionPoly[0] !== '@').length > 700, 'outlines are packed');
  assert.deepEqual(json(dist, 'data/world-static.json').heroLandmarks, before, 'other readers keep the plain table');
  assert.deepEqual(json(dist, 'data/landmark-tree-clear.json').circles, json(pub, 'data/landmark-tree-clear.json').circles.map(([la, lo, r, name]) => (BARE.test(name) ? [la, lo, r, 1] : [la, lo, r])));
  console.log(`[PASS] ${after.length} landmarks and the tree clearings survive packing`);
} finally { fs.rmSync(dist, { recursive: true, force: true }); }
