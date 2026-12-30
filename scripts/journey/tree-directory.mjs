// node scripts/journey/tree-directory.mjs [--check] [--audit path.json]
// Rebuild after changing the protected tree CSV, render tiles, city centres or land cover.
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { gzipSync } from 'node:zlib';
import { pointGrid } from '../heritage-kr/ground.mjs';
import { treeProvinces } from '../../public/journey/tree-directory-core.js';
import { landSampler, verifiedTrees } from './tree-register.mjs';

const checking = process.argv.includes('--check');
const audit = process.argv.indexOf('--audit');
const rejected = [], counts = {};
function reject(reason, row) {
  counts[reason] = (counts[reason] || 0) + 1;
  if (audit !== -1) rejected.push({ reason, row });
}

// Let each town contribute several species instead of filling a province
// with one common tree. Pick the oldest representative in a village and
// keep two distinct villages per species in the same township.
function select(sites) {
  const grid = pointGrid(), villages = new Set(), towns = new Map();
  const byAge = (a, b) => b.age - a.age || b.girth - a.girth || a.lat - b.lat || a.lon - b.lon;
  return sites.sort(byAge).filter(site => {
    const { province, district, locality, town, species, x, z } = site;
    const village = [province, district, locality, species].join('/');
    const key = [province, district, town, species].join('/');
    const n = towns.get(key) || 0;
    if (grid.near(x, z, 100).length) return reject('adjacent', site);
    if (villages.has(village)) return reject('village', site);
    if (n >= 2) return reject('town', site);
    villages.add(village);
    towns.set(key, n + 1);
    grid.add(x, z, site);
    return true;
  });
}

// Sample every 20 m to screen out obvious open-water crossings. These are
// suggestions for nearby points only, not traversability or road routing.
function dryBetween(a, b, metres, land) {
  const steps = Math.ceil(metres / 20);
  for (let i = 1; i < steps; i++) {
    if (!land(a.x + (b.x - a.x) * i / steps, a.z + (b.z - a.z) * i / steps)) return false;
  }
  return true;
}

function pack(sites, land) {
  const grid = pointGrid(1500);
  sites.forEach(({ x, z }, i) => grid.add(x, z, i));
  return sites.map(site => {
    const { district, locality, species, use, age, height, girth, lat, lon, x, z } = site;
    const near = [];
    for (const [d, i] of grid.near(x, z, 1500)) {
      const other = sites[i];
      if (site === other || other.district !== district || !dryBetween(site, other, d, land)) continue;
      near.push(i);
      if (near.length === 2) break;
    }
    return [district, locality, species, use, age, height, girth, lat, lon, ...near];
  });
}

const land = landSampler();
const verified = verifiedTrees(land, reject);
const selected = select(verified);
let walks = 0;
for (const [province, , url] of treeProvinces) {
  const local = selected.filter(row => row.province === province);
  const rows = pack(local, land);
  const text = JSON.stringify({ v: 1, province, rows }) + '\n';
  const size = gzipSync(text).length;
  const starts = rows.filter(r => r.length > 9).length;
  walks += starts;
  console.log(province, rows.length, 'sites,', starts, 'walk starts,', size, 'gzip bytes');
  if (!rows.length || rows.length > 1000 || size > 24576) throw Error('Tree budget: ' + province);
  if (checking) {
    if (text !== readFileSync(url, 'utf8').replace(/\r\n/g, '\n')) throw Error('Stale tree pack: ' + province);
  } else {
    mkdirSync(new URL('.', url), { recursive: true });
    writeFileSync(url, text);
  }
}
if (audit !== -1) writeFileSync(process.argv[audit + 1], JSON.stringify({ counts, rejected }));
const unique = key => new Set(selected.map(key)).size;
console.log(verified.length, 'verified,', selected.length, 'selected,', walks, 'walk starts,',
  unique(s => s.province + ' ' + s.district), 'municipalities,', unique(s => s.species), 'species');
console.log('Omissions:', counts);
