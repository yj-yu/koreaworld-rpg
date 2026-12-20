// node scripts/build-hd-elevated.mjs [--check]
// Match the Seoul traffic graph to the finer chunk centrelines offline.
// Only complete explicit decks qualify. Ambiguous or mixed roads keep
// their usual HD traffic matching. No change to routing or vehicle height.
import fs from 'node:fs';
import './lib/han-river.mjs';
import { decodeChunk, RFLAG_BRIDGE, RFLAG_EXPLICIT, RFLAG_LAYER_MASK } from '../src/chunk-decode.js';
import { buildRoadGraph } from '../src/traffic/index.js';
import { deckKey } from '../public/traffic-ext/ramp-traffic.js';

const dir = new URL('../public/chunks/',import.meta.url);
const target = new URL('../public/traffic-ext/ramp-traffic.js',import.meta.url);
const m = JSON.parse(fs.readFileSync(new URL('manifest.json',dir)));
const cells = new Map(), cell = x => Math.floor(x/25), key = (i,j) => i*100003+j;
// mapRoads is simplified and rounded to metres, chunk positions to 0.1 m.
const tolerance = 1.25;
for (const {file} of Object.values(m.chunks)) {
  for (const {flags,c,pts} of decodeChunk(fs.readFileSync(new URL(file,dir))).roads) {
    if (c>4) continue;
    // Tier 3 includes short low crossings. Leave those alone.
    const deck = (flags&RFLAG_BRIDGE) && (flags&RFLAG_EXPLICIT) &&
      (flags&RFLAG_LAYER_MASK)!==RFLAG_LAYER_MASK;
    for (let k=0; k+3<pts.length; k+=2) {
      const x=pts[k], z=pts[k+1], a=pts[k+2], b=pts[k+3], len=Math.hypot(a-x,b-z);
      if (!len) continue;
      const seg = {x,z,len,ux:(a-x)/len,uz:(b-z)/len,c,deck};
      for (let i=cell(Math.min(x,a)-tolerance); i<=cell(Math.max(x,a)+tolerance); i++)
        for (let j=cell(Math.min(z,b)-tolerance); j<=cell(Math.max(z,b)+tolerance); j++) {
          const k = key(i,j);
          if (!cells.has(k)) cells.set(k,[]);
          cells.get(k).push(seg);
        }
    }
  }
}

function allDeck(r) {
  if (!r[0] || r.length<6) return false;
  for (let i=2; i+3<r.length; i+=2) {
    const x=r[i], z=r[i+1], dx=r[i+2]-x, dz=r[i+3]-z;
    const len=Math.hypot(dx,dz), n=Math.ceil(len);
    if (!len) return false;
    // Include both end vertices and sample at most one metre apart.
    for (let j=0; j<=n; j++) {
      const a=x+dx*j/n, b=z+dz*j/n;
      let covered = false;
      for (const s of cells.get(key(cell(a),cell(b))) || []) {
        if (Math.abs(s.ux*dx+s.uz*dz)<len*.97) continue;
        const u=a-s.x, v=b-s.z, t=Math.min(s.len,Math.max(0,u*s.ux+v*s.uz));
        if ((u-t*s.ux)**2+(v-t*s.uz)**2>tolerance**2) continue;
        if (!s.deck) {
          // A ground continuation can meet either abutment. Only allow
          // this at a shared endpoint, within the rounding allowance.
          const end = i===2 && j<=1 ? 2 : i===r.length-4 && n-j<=1 ? r.length-2 : -1;
          if (end<0 || Math.min(
            Math.hypot(s.x-r[end],s.z-r[end+1]),
            Math.hypot(s.x+s.len*s.ux-r[end],s.z+s.len*s.uz-r[end+1])
          )>.8) return false;
        } else if (s.c===r[0]) covered = true;
      }
      if (!covered) return false;
    }
  }
  return true;
}

const decks = m.mapRoads.map(allDeck);
const {edges} = buildRoadGraph(m.mapRoads,m.places,m.zones,m.mapOW,m.mapW);
const eligible = e => decks[e.ri] && !e.bridge && !e.ring;
const ids = new Set(edges.filter(eligible).map(deckKey));
if (!ids.size) throw Error('No elevated road matches');
for (const e of edges) if (!eligible(e) && ids.has(deckKey(e))) throw Error('Ambiguous HD edge '+e.id);
const sorted = [...ids].sort((a,b)=>a-b), rows = [];
for (let i=0; i<sorted.length; i+=10) rows.push('  '+sorted.slice(i,i+10).join(','));
const source = fs.readFileSync(target,'utf8');
const block = /^const elevated = new Set\(\[[\d,\s]*\]\);$/m;
if (!block.test(source)) throw Error('Missing HD traffic deck table');
const next = source.replace(block,'const elevated = new Set([\n'+rows.join(',\n')+'\n]);');
console.log('HD traffic, full deck roads',decks.filter(Boolean).length,'directed edges',ids.size);
if (process.argv.includes('--check')) {
  if (source!==next) throw Error('Run node scripts/build-hd-elevated.mjs');
} else if (source!==next) fs.writeFileSync(target,next);
