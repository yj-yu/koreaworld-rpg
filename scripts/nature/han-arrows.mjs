// NGII HD Road Map, V-World WFS (KOGL Type 1). B3 gives a box on
// the ground. Require a matching A2 traffic direction on the same deck.
// The web client only sees the resulting [station, offset, arrow kind].
// Source on data-hdmap at 657649b5. See docs/ROAD-SOURCES.md.
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { KINDS, readArrow, layArrow, withoutRepeats } from '../lib/regional-marks/arrows.mjs';
import { offsetAt } from '../../src/han-geo.js';
import { mapoLanes } from '../../public/app-ext/mapo-bridge.js';
import { linkMatcher, LEVEL } from '../lib/regional-marks/link-match.mjs';
const { abs, round, sign, min, max } = Math;
const tenth = x => round(x * 10) / 10;

function survey(b, { lat, lon, kx, kz }) {
  const [x,z] = b.pt(b.sA,0), [u,v] = b.pt(b.sB,0), r = b.hw + 20;
  const bounds = [lon+(min(x,u)-r)/kx, lat-(max(z,v)+r)/kz,
    lon+(max(x,u)+r)/kx, lat-(min(z,v)-r)/kz];
  const query = fileURLToPath(new URL('../hd-survey.py', import.meta.url));
  const raw = execFileSync('python3', [query,'--layers','A2,B3','--format','game','--bbox',...bounds.map(String)],
    { cwd: new URL('../../', import.meta.url), encoding:'utf8', maxBuffer: 16 * 1024 * 1024 });
  return JSON.parse(raw).features;
}

// Same through lanes as the road shader and flaredRoad() in public/app-ext/han-river.js.
// Keep off bridges where the mapped lane count or centre is still a poor fit.
function lane(b, s, e, j) {
  if (b.bays) {
    const way = b.bays[+(e>0)], [,outer] = way.out.at(-1), inner = way.in[0][1];
    if (j <= 3) return inner + (j-.5)*(outer-inner)/3;
    const edge = offsetAt(way.out,s);
    if (j === 4 && abs(outer-edge) >= 2.8) return (outer+edge)/2;
    return;
  }
  if (b.bi === 8) return j <= mapoLanes.count
    ? e*(mapoLanes.first+(j-.5)*mapoLanes.step) : undefined;
  const span = b.hw*5/6-.52-.42, n = round(span/3.5);
  if (j <= n) return e*(.42+(j-.5)*span/n);
}

export function fitArrows(b, features) {
  const matcher = linkMatcher(), probes = [], marks = [];
  for (const { properties:p, geometry:g } of features) if (p.layer==='B3' && KINDS.has(p.kind)) {
    for (const [ring] of g.coordinates) {
      const a = readArrow(KINDS.get(p.kind),ring);
      if (a) probes.push([a, matcher.probe(a.x,a.z,a.h,1.6,[p.linkid]), p.linkid]);
    }
  }
  for (const { properties:p, geometry:g } of features) if (p.layer==='A2')
    for (const line of g.coordinates) matcher.add(line,p.id,p);

  const [x,z] = b.pt(0,0), start = b.off(0), scale = b.ux*b.ux+b.uz*b.uz;
  for (const [a,{ link },id] of probes) {
    if (!link || link.type.id !== id || !(link.type.laneno > 0)) continue;
    const along = link.u*b.ux+link.v*b.uz;
    if (abs(along)<.985) continue;
    for (const p of layArrow(a,link)) {
      const s = tenth(((p.x-x)*b.ux+(p.z-z)*b.uz)/scale);
      const l = ((p.z-z)*b.ux-(p.x-x)*b.uz)/scale + start-b.off(s);
      if (s < b.sA+3 || s > b.sB-3 || l*along <= 0 || abs(b.y(s)-a.h)>LEVEL) continue;
      const centre = lane(b,s,sign(along),link.type.laneno);
      if (!Number.isFinite(centre) || abs(l-centre)>1.45) continue;
      marks.push({ ...p, s, l:tenth(centre) });
    }
  }
  return withoutRepeats(marks).sort((a,b) => a.s-b.s || a.l-b.l)
    .map(({s,l,kind}) => [s,l,kind]);
}

export function deckArrows(bridges, origin) {
  return [8,12,17,24].map(i => {
    const b = bridges[i], rows = fitArrows(b,survey(b,origin));
    if (!rows.length) throw Error('No arrows for bridge '+i);
    return [i,rows];
  });
}
