// Sort arrows and lines into the 8 km packs of public/data/road-marks and name each by its content.
import { createHash } from 'node:crypto';
import { CELL, SIDE, encodePack, packOf } from '../../../public/traffic-ext/road-marks/format.js';
import { cut } from './lines.mjs';

export function packer(seoul) {
  const packs = new Map();
  // One 500 m cell, or nothing where Seoul has its own data.
  function cell(i, j) {
    if (seoul(i, j)) return;
    const id = packOf(i, j), k = (i & SIDE - 1) + SIDE * (j & SIDE - 1);
    if (!packs.has(id)) packs.set(id, []);
    return packs.get(id)[k] ??= { arrows: [], lines: [] };
  }
  const local = (v, i) => Math.round(100 * (v - CELL * i - CELL / 2));
  function arrow({ x, z, turn, kind }) {
    const i = Math.floor(x / CELL), j = Math.floor(z / CELL), c = cell(i, j);
    c?.arrows.push([local(x, i), local(z, j), turn, kind]);
    return !!c;
  }
  function line(code, P) {
    let metres = 0;
    cut(P, CELL, (i, j, points) => {
      const c = cell(i, j);
      if (!c) return;
      for (let k = 0; k < points.length - 1; k += 254) {
        const row = [code];
        for (const [x, z] of points.slice(k, k + 255)) {
          const a = local(x, i), b = local(z, j);
          if (row.length > 1 && a === row.at(-2) && b === row.at(-1)) continue;
          row.push(a, b);
        }
        if (row.length < 5) continue;
        for (let n = 3; n < row.length; n += 2) metres += Math.hypot(row[n] - row[n - 2], row[n + 1] - row[n - 1]) / 100;
        c.lines.push(row);
      }
    });
    return metres;
  }
  // File name to bytes. The order inside a cell never depends on the order of the survey.
  function files(source) {
    const out = new Map(), index = {}, compare = (a, b) => { for (let i = 0; i < a.length && i < b.length; i++) if (a[i] !== b[i]) return a[i] - b[i]; return a.length - b.length; };
    for (const id of [...packs.keys()].sort()) {
      const cells = packs.get(id);
      for (const c of cells) { c?.arrows.sort(compare); c?.lines.sort(compare); }
      if (!cells.some(c => c && (c.arrows.length || c.lines.length))) continue;
      const bytes = Buffer.from(encodePack(cells));
      out.set(id + '.bin', bytes);
      index[id] = createHash('sha256').update(bytes).digest('hex').slice(0, 10);
    }
    out.set('index.json', Buffer.from(JSON.stringify({ source, index }) + '\n'));
    return out;
  }
  return { arrow, line, files };
}
