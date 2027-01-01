// The slow part of the near street trees (street-trees.js), done in a worker so that no frame waits for it: decoding, recolouring and
// flipping the pictures, and growing the branches. The same file is the worker and the module that talks to it. Without workers
// (old browsers, node tests) the work runs on the calling thread.
import { growTree, readTrees, LEVELS, BARE } from './tree-grow.js';

// leaf colour over the photographed autumn leaves: [r, g, b] of a mid tone, linear, and how much of it (0 keeps the photo)
export function leafTone(season, species) {
  if (species === 'plan') {
    const green = season.k === 'spring' ? [.13, .23, .05] : [.075, .14, .03], a = season.k === 'autumn' ? season.a : 0;
    // plane turns a dull yellow brown, far from the clear yellow of the maple leaves in the photographs
    if (season.k !== 'bare') return [green.map((v, i) => v + ([.27, .16, .045][i] - v) * a), 1 - .3 * a];
  }
  if (season.k === 'summer') return [species === 'gink' ? [.085, .16, .022] : [.066, .145, .02], 1];
  if (season.k === 'spring') return [species === 'gink' ? [.16, .27, .04] : [.14, .24, .05], 1];
  if (season.k === 'autumn') return [species === 'gink' ? [.085, .16, .022] : [.066, .145, .02], 1 - season.a];
  return [[.11, .085, .068], .9]; // winter: these cells are not shown
}
const toLinear = Float32Array.from({ length: 256 }, (_, i) => (i /= 255) <= .04045 ? i / 12.92 : ((i + .055) / 1.055) ** 2.4);
const toByte = v => Math.round(255 * Math.min(1, v <= .0031308 ? v * 12.92 : 1.055 * v ** (1 / 2.4) - .055));

// Recolour the leaves of an atlas in place. Twigs are nearly grey and keep their colour.
export function paintLeaves(data, width, season) {
  const cell = width / 4;
  for (let i = 0, n = 0; i < data.length; i += 4, n++) {
    if (!data[i + 3]) continue;
    const r = toLinear[data[i]], g = toLinear[data[i + 1]], b = toLinear[data[i + 2]];
    const leaf = Math.min(1, Math.max(0, (Math.max(r, g) - b - .035) * 14));
    if (!leaf) continue;
    const c = (n % width / cell | 0) + 4 * ((n / width | 0) / cell | 0);
    if (c < 3 || c > 10) continue;
    const [tone, mix] = leafTone(season, c < 5 ? 'gink' : c < 8 ? 'zelk' : 'plan'), k = leaf * mix;
    if (!k) continue;
    // autumn yellow is far brighter than a green blade: keep only the drawing of light and shade
    const light = .55 + .9 * Math.min(1, (r * .4 + g * .55 + b * .05) / .5);
    data[i] = toByte(r + (tone[0] * light - r) * k);
    data[i + 1] = toByte(g + (tone[1] * light - g) * k);
    data[i + 2] = toByte(b + (tone[2] * light - b) * k);
  }
}

// The canvas forgets the colour of clear texels and hands them back black. The small mips mix them into the leaves, so a crown in leaf turned
// darker with every step away. Give the clear part of each cell the mean colour of what is drawn in it.
export function fillClear(data, width) {
  const cell = width / 4, sums = Array.from({ length: 16 }, () => [0, 0, 0, 0]);
  const each = f => { for (let i = 0, n = 0; i < data.length; i += 4, n++) f(i, sums[(n % width / cell | 0) + 4 * ((n / width | 0) / cell | 0)]); };
  each((i, s) => { if (data[i + 3] > 200) { for (let k = 0; k < 3; k++) s[k] += data[i + k]; s[3]++; } });
  each((i, s) => { if (data[i + 3] < 8 && s[3]) for (let k = 0; k < 3; k++) data[i + k] = s[k] / s[3]; });
}

const PLAIN = { premultiplyAlpha: 'none', colorSpaceConversion: 'none' }, FLIPPED = { ...PLAIN, imageOrientation: 'flipY' };
let trees = null;
const blobOf = async url => {
  const r = await fetch(url);
  if (!r.ok) throw Error(url);
  return r.blob();
};
const JOBS = {
  // Pictures come ready to upload as they are, first row at the bottom.
  picture: async url => createImageBitmap(await blobOf(url), FLIPPED),
  // The twig atlas in its sixteen cells, left to right from the top, with the leaves recoloured for the season.
  async cells(url, season) {
    let sheet = await createImageBitmap(await blobOf(url), PLAIN);
    const { width, height } = sheet, w = width / 4, h = height / 4;
    if (season.k !== 'bare') { // winter shows no recoloured cell
      const c = typeof OffscreenCanvas === 'function' ? new OffscreenCanvas(width, height) : Object.assign(document.createElement('canvas'), { width, height });
      const x = c.getContext('2d', { willReadFrequently: true });
      x.drawImage(sheet, 0, 0); sheet.close();
      sheet = x.getImageData(0, 0, width, height);
      c.width = c.height = 0;
      paintLeaves(sheet.data, width, season);
      fillClear(sheet.data, width);
    }
    const cells = await Promise.all(Array.from({ length: 16 }, (_, i) => createImageBitmap(sheet, i % 4 * w, (i >> 2) * h, w, h, FLIPPED)));
    sheet.close?.();
    return cells;
  },
  async open(url) {
    const r = await fetch(url);
    if (!r.ok) throw Error(url);
    trees = readTrees(new Uint8Array(await r.arrayBuffer()));
    return trees.heads;
  },
  grow: (species, level, bare) => growTree(trees, trees.heads.find(h => h.name === species), (bare && species !== 'pine' ? BARE : LEVELS)[level]),
};
const isBitmap = v => typeof ImageBitmap === 'function' && v instanceof ImageBitmap;
const transfers = v => isBitmap(v) ? [v] : isBitmap(v?.[0]) ? v
  : v?.wood ? [v.wood, v.sprays].flatMap(part => Object.values(part).map(a => a.buffer)) : [];

if (typeof WorkerGlobalScope === 'function' && globalThis instanceof WorkerGlobalScope) {
  globalThis.onmessage = async ({ data: [id, job, ...args] }) => {
    try { const v = await JOBS[job](...args); postMessage([id, v], transfers(v)); }
    catch (e) { postMessage([id, null, String(e?.message || e)]); }
  };
}

// { run(job, ...args), close() }
export function treeWork() {
  let worker = null, next = 0, nap = 0, book = null, can = typeof Worker === 'function' && typeof OffscreenCanvas === 'function';
  const open = new Map(), page = globalThis.document;
  const send = (job, ...args) => new Promise((ok, fail) => { open.set(++next, [ok, fail]); worker.postMessage([next, job, ...args]); });
  // After ten idle seconds Chrome can spend a frame tearing down the worker.
  // Keep the small tree book until the page leaves the foreground.
  const rest = () => {
    if (open.size) return;
    if (page?.hidden === false) { page.addEventListener('visibilitychange', rest); return; }
    page?.removeEventListener?.('visibilitychange', rest);
    worker?.terminate(); worker = null;
  };
  const start = () => {
    try { worker = new Worker(new URL('./street-tree-work.js', import.meta.url), { type: 'module' }); } catch { can = false; return; }
    worker.onmessage = ({ data: [id, v, error] }) => {
      const [ok, fail] = open.get(id); open.delete(id); error ? fail(Error(error)) : ok(v);
      if (!open.size) { clearTimeout(nap); nap = setTimeout(rest, 1e4); nap.unref?.(); }
    };
    worker.onerror = () => { for (const [, fail] of open.values()) fail(Error('street tree worker')); open.clear(); };
  };
  if (can) start();
  return {
    run(job, ...args) {
      page?.removeEventListener?.('visibilitychange', rest);
      const here = () => can ? send(job, ...args) : JOBS[job](...args);
      if (can && !worker) { start(); book &&= [can ? send('open', ...book[1]) : JOBS.open(...book[1]), book[1]]; } // a new worker reads the trees again
      if (job === 'open') { const heads = Promise.resolve().then(here); book = [heads, args]; return heads; }
      return (job === 'grow' && book ? book[0] : Promise.resolve()).then(here);
    },
    close() { can = false; page?.removeEventListener?.('visibilitychange', rest); clearTimeout(nap); worker?.terminate(); worker = null; open.clear(); },
  };
}
