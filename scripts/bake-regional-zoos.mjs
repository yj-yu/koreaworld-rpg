#!/usr/bin/env node
// Makes public/data/country/zoos.json, the pens of the zoos outside Seoul, from data/regional-zoos/zoos.json. No network, nothing random.
//   node scripts/bake-regional-zoos.mjs [--check]
import fs from 'node:fs';
import { hash } from '../public/nature/kit.js';
import { furnish } from './lib/zoos/furnish.mjs';
import { area, middle, roundish, simple, toMap } from './lib/zoos/geometry.mjs';

const root = new URL('../', import.meta.url);
const OUT = new URL('public/data/country/zoos.json', root);
const dm = v => Math.round(v * 10);

export function bakeZoos(source) {
  return source.zoos.map((zoo, k) => {
    const paths = zoo.paths.map(L => L.map(toMap));
    const pens = zoo.pens.map((p, i) => ({ ...p, outline: p.at ? roundish(toMap(p.at), p.r, k * 100 + i, hash) : simple(p.outline.map(toMap)) }));
    const centres = pens.map(p => middle(p.outline));
    const [x, z] = [0, 1].map(j => Math.round(centres.reduce((s, c) => s + c[j], 0) / centres.length));
    const r = Math.ceil(Math.max(...pens.flatMap(p => p.outline.map(q => Math.hypot(q[0] - x, q[1] - z)))));
    return {
      id: zoo.id, ko: zoo.ko, en: zoo.en, x, z, r, hours: zoo.hours, closed: zoo.closed,
      pens: pens.map((p, i) => {
        const { board, things, herds } = furnish(p, paths, k * 1000 + i * 40 + 7);
        return {
          name: p.name, kind: p.kind, size: Math.round(area(p.outline)),
          // decimetres from the middle of the zoo
          line: p.outline.flatMap(([u, v]) => [dm(u - x), dm(v - z)]),
          ...(p.name && board && { board: [dm(board.x - x), dm(board.z - z), +board.nx.toFixed(3), +board.nz.toFixed(3)] }),
          things: things.map(t => [t.t, dm(t.x - x), dm(t.z - z), +t.yaw.toFixed(2), +(t.a ?? 1).toFixed(2), +(t.b ?? 1).toFixed(2)]),
          herds: herds.map(([breed, spots]) => [breed, spots.map(([u, v, yaw, roam]) => [dm(u - x), dm(v - z), +yaw.toFixed(2), +roam.toFixed(1)])]),
        };
      }),
    };
  });
}

export function text(zoos) {
  const J = JSON.stringify;
  return `{"zoos":[\n${zoos.map(({ pens, ...z }) => `${J(z).slice(0, -1)},"pens":[\n${pens.map(p => J(p)).join(',\n')}\n]}`).join(',\n')}\n]}\n`;
}

if (import.meta.main ?? process.argv[1]?.endsWith('bake-regional-zoos.mjs')) {
  const made = text(bakeZoos(JSON.parse(fs.readFileSync(new URL('data/regional-zoos/zoos.json', root), 'utf8'))));
  if (process.argv.includes('--check')) {
    if (fs.readFileSync(OUT, 'utf8') !== made) throw new Error('run node scripts/bake-regional-zoos.mjs');
  } else fs.writeFileSync(OUT, made);
  for (const z of JSON.parse(made).zoos) console.log(z.ko, z.pens.length, 'pens', z.pens.reduce((s, p) => s + p.herds.reduce((q, h) => q + h[1].length, 0), 0), 'animals, r', z.r);
}
