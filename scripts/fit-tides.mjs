#!/usr/bin/env node
// Partial tides of 14 Korean ports out of forecast tables of high and low water -> public/data/nature/tides.json
//   data/sea/tide-tables.json: Korea Hydrographic and Oceanographic Agency, tide forecast of eight days in December 2026
//   A turn of the tide gives two equations: the height there, and a slope of zero at that minute. Least squares over all turns of a port.
//   Eight days cannot part K2 from S2 or P1 from K1: these follow them with the ratio of an ideal ocean.
//   HELD_OUT is not used for the fit. It tells how good the forecast is.
// Usage: node scripts/fit-tides.mjs [--check]
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { argument, level, turns, PARTS } from '../public/nature/tides.js';

const ROOT = path.resolve(import.meta.dirname, '..');
const OUT = path.join(ROOT, 'public/data/nature/tides.json');
export const HELD_OUT = '2026-12-25';
const FREE = ['M2', 'S2', 'N2', 'K1', 'O1'];
const TIED = { S2: ['K2', .272], K1: ['P1', .331] };
const RAD = Math.PI / 180;
export const when = (day, clock) => Date.parse(`${day}T${clock}:00+09:00`);

/** Cosine and sine of the free tides at a moment, with those tied to them */
function row(ms) {
  const A = argument(ms);
  const out = [];
  for (const id of FREE) {
    let [c, s] = [0, 0];
    for (const [k, share] of [[id, 1], ...(TIED[id] ? [TIED[id]] : [])]) {
      c += share * A[k][1] * Math.cos(A[k][0] * RAD);
      s += share * A[k][1] * Math.sin(A[k][0] * RAD);
    }
    out.push(c, s);
  }
  return out;
}
/** Solves the normal equations by elimination */
function solve(rows, values) {
  const n = rows[0].length;
  const M = Array.from({ length: n }, (_, i) => [...Array.from({ length: n }, (_, j) => rows.reduce((t, r) => t + r[i] * r[j], 0) + (i === j ? 1e-9 : 0)), rows.reduce((t, r, k) => t + r[i] * values[k], 0)]);
  for (let i = 0; i < n; i++) {
    const best = M.slice(i).reduce((b, r, k) => Math.abs(r[i]) > Math.abs(M[b][i]) ? i + k : b, i);
    [M[i], M[best]] = [M[best], M[i]];
    for (let k = 0; k < n; k++) {
      if (k === i) continue;
      const f = M[k][i] / M[i][i];
      for (let j = i; j <= n; j++) M[k][j] -= f * M[i][j];
    }
  }
  return M.map((r, i) => r[n] / r[i]);
}
/** Mean level in cm above the datum of the port and its partial tides in metres */
export function fit(days, port) {
  const rows = [];
  const values = [];
  for (const [day, ports] of days) {
    for (const [clock, height] of [...ports[port].high, ...ports[port].low]) {
      const ms = when(day, clock);
      rows.push([1, ...row(ms)]);
      values.push(height);
      const a = row(ms - 9e5);
      const b = row(ms + 9e5);
      rows.push([0, ...a.map((v, i) => (b[i] - v) * 4)]); // change in two hours: as weighty as the height
      values.push(0);
    }
  }
  const X = solve(rows, values);
  const found = {};
  FREE.forEach((id, i) => {
    const [c, s] = [X[1 + i * 2], X[2 + i * 2]];
    found[id] = [Math.hypot(c, s) / 100, (Math.atan2(s, c) / RAD + 360) % 360];
    if (TIED[id]) found[TIED[id][0]] = [found[id][0] * TIED[id][1], found[id][1]];
  });
  return { mean: X[0], parts: PARTS.map(id => [+found[id][0].toFixed(4), +found[id][1].toFixed(1)]) };
}
/** Largest and mean error of a port on one day: minutes and centimetres */
export function errors(tables, port, { mean, parts }, day) {
  const T = tables.days[day][port];
  const start = when(day, '00:00');
  const model = turns(parts, start - 72e5, start + 936e5);
  const out = [];
  for (const [list, high] of [[T.high, true], [T.low, false]]) {
    for (const [clock, height] of list) {
      const ms = when(day, clock);
      const best = model.filter(q => q.high === high).sort((a, b) => Math.abs(a.ms - ms) - Math.abs(b.ms - ms))[0];
      out.push({ minutes: best ? Math.abs(best.ms - ms) / 6e4 : 999, cm: Math.abs(level(parts, ms) * 100 + mean - height) });
    }
  }
  return out;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const tables = JSON.parse(fs.readFileSync(path.join(ROOT, 'data/sea/tide-tables.json'), 'utf8'));
  const days = Object.entries(tables.days).filter(([d]) => d !== HELD_OUT);
  const ports = [];
  for (const [name, [lat, lon]] of Object.entries(tables.ports)) {
    const f = fit(days, name);
    ports.push({ name, lat, lon, parts: f.parts });
    const e = errors(tables, name, f, HELD_OUT);
    if (!process.argv.includes('--check')) console.log(name, f.parts.map((q, i) => `${PARTS[i]} ${(q[0] * 100).toFixed(1)} ${q[1]}`).join(', '), '| held out:', e.map(q => `${q.minutes.toFixed(0)} min ${q.cm.toFixed(0)} cm`).join(', '));
  }
  const text = '{"ports":[\n' + ports.map(q => JSON.stringify(q)).join(',\n') + '\n]}\n';
  if (process.argv.includes('--check')) {
    if (fs.readFileSync(OUT, 'utf8') !== text) throw Error('run node scripts/fit-tides.mjs');
    console.log('[OK] tides.json');
  } else fs.writeFileSync(OUT, text);
}
