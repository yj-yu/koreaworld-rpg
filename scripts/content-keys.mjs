#!/usr/bin/env node
// Last step of the build, after everything that repacks files: the key behind an address becomes the hash of the final bytes, which
// public/sw.js checks before it keeps a file. Map tiles get theirs through chunks/manifest.json, so a publish that changes a few
// tiles makes players load only those again. Usage: node scripts/content-keys.mjs [dist]
import fs from 'node:fs';
import path from 'node:path';
import { createHash } from 'node:crypto';
import { pathToFileURL } from 'node:url';
import { tileFiles, unpackChunkIndex } from '../src/chunk-format.js';
import { writeBuildId } from './vite-public-modules.mjs';

export const keyOf = (bytes, n = 6) => createHash('sha256').update(bytes).digest('base64url').slice(0, n);

// Four characters per tile, one after the other in the order of tileFiles().
export function keyTiles(dist) {
  const file = path.join(dist, 'chunks/manifest.json'), m = JSON.parse(fs.readFileSync(file, 'utf8'));
  if (!m.chunksP) return 0;
  const at = f => { const p = path.join(dist, 'chunks', f); return fs.existsSync(p) ? keyOf(fs.readFileSync(p), 4) : '----'; };
  m.tileKeys = tileFiles(m, unpackChunkIndex(m.chunksP)).map(at).join('');
  m.chunksP[2] = 0; // file sizes, which nothing in the game reads: that pays for a third of the keys
  fs.writeFileSync(file, JSON.stringify(m));
  return m.tileKeys.length / 4;
}

// The clothes and bodies of the people get theirs through people-packs/list.json (public/people/pack.js).
export function keyPeople(dist) {
  const dir = path.join(dist, 'people-packs'), file = path.join(dir, 'list.json');
  if (!fs.existsSync(file)) return 0;
  const list = JSON.parse(fs.readFileSync(file, 'utf8'));
  list.k = Object.fromEntries(['', 'small/'].flatMap(d => fs.existsSync(path.join(dir, d)) ? fs.readdirSync(path.join(dir, d)).filter(f => /\.(?:kpl|webp)$/.test(f)).sort()
    .map(f => [d + f, keyOf(fs.readFileSync(path.join(dir, d, f)), 4)]) : []));
  fs.writeFileSync(file, JSON.stringify(list));
  return Object.keys(list.k).length;
}

// The page names every key: the table of its fetch(), the preload links and the build itself.
export function rekeyHtml(html, dist) {
  const table = /const V=(\{[^}]*\})/.exec(html), old = /data-build="([^"]+)"/.exec(html)?.[1];
  if (!table || !old) throw new Error('content keys: no table in the page');
  const V = JSON.parse(table[1]);
  // Files that only exist after the repacking.
  for (const f of ['chunks/map-roads.bin', 'models/fleet-core.fmb']) if (!V[f] && fs.existsSync(path.join(dist, f))) V[f] = '';
  for (const f of Object.keys(V)) if (fs.existsSync(path.join(dist, f))) V[f] = keyOf(fs.readFileSync(path.join(dist, f)));
  html = html.replace(table[1], () => JSON.stringify(V))
    .replace(/(<link[^>]*rel="preload"[^>]*href="\.\/)([^"?]+)(?:\?([^"]*))?"/g, (all, head, file, query = '') => {
      if (!V[file]) return all;
      const rest = query.split('&amp;').filter(q => q && !/^[\w-]{6}$/.test(q));
      return head + file + '?' + [...rest, V[file]].join('&amp;') + '"';
    });
  // pack-chunks-v2.mjs writes the words of the start screen into this script after the page has got its key.
  const words = path.join(dist, 'i18n/i18n.js');
  if (fs.existsSync(words)) html = html.replace(/(i18n\/i18n\.js\?)[\w-]{6}/g, (all, head) => head + keyOf(fs.readFileSync(words)));
  const plain = html.replaceAll(old, '');
  return html.replaceAll(old, keyOf(plain));
}

function main(dist = 'dist') {
  if (fs.existsSync(path.join(dist, 'chunks/manifest.json'))) console.log('[content-keys] tiles', keyTiles(dist));
  console.log('[content-keys] people', keyPeople(dist));
  const page = path.join(dist, 'index.html');
  fs.writeFileSync(page, rekeyHtml(fs.readFileSync(page, 'utf8'), dist));
  writeBuildId(page);
}
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) main(process.argv[2]);
