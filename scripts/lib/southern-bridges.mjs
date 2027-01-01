// Road geometry © OpenStreetMap contributors (ODbL 1.0). The two
// data/roads/*-bridge.json files pin the extracts. Widths follow SKRR.
import { readFileSync } from 'node:fs';
import { RFLAG_BRIDGE, REGIONAL_ROUTED } from '../../src/chunk-base.js';

function source(name, ids, kind) {
  const file = new URL('../../data/roads/' + name + '-bridge.json', import.meta.url);
  const { ways, nodes } = JSON.parse(readFileSync(file, 'utf8'));
  const map = new Map(nodes.map(([id,lon,lat]) =>
    [id, [(lon-126.978)*88237.38064104556, (37.5665-lat)*110950]]));
  return ids.map((id, i) => {
    const w = ways[i], tags = w.tags;
    if (w.id !== id || tags.highway !== kind || tags.bridge !== 'yes' || tags.layer !== '1' ||
        (ids.length === 1 ? tags.oneway : tags.oneway !== 'yes')) throw Error('Review bridge ' + id);
    const line = w.nodes.map(node => map.get(node));
    if (ids.length === 1 || i === 1) line.reverse();
    if (line.some(([x,z], j) => !Number.isFinite(x+z) || (j && z <= line[j-1][1]))) {
      throw Error('Unexpected alignment on bridge ' + id);
    }
    return line;
  });
}

function centre(lines, z) {
  let sum = 0;
  for (const line of lines) {
    const i = line.findIndex(p => p[1] >= z);
    if (i < 1) throw Error('Outside deck ' + z);
    const [x,a] = line[i-1], [y,b] = line[i];
    sum += x + (y-x)*(z-a)/(b-a);
  }
  return Math.round(sum * 10 / lines.length) / 10;
}

const deck = (c,w10,pts) => ({ c, w10, fl: RFLAG_BRIDGE | REGIONAL_ROUTED, pts });

// The original deck stopped in the river. Pin both ends to the game's
// shore roads and share one point at the boundary of the two cells.
const nakdong = source('samnangjin',[416532097],'tertiary');
const south = [162663.8,242787], north = [162684.5,242253.2];
const join = [centre(nakdong,242500),242500];
const [n,s] = [nakdong[0][0],nakdong[0].at(-1)];
if (Math.hypot(n[0]-north[0],n[1]-north[1]) > 2 ||
    Math.hypot(s[0]-south[0],s[1]-south[1]) > 5) throw Error('Check Samnangjin approaches');
export const samnangjin = {
  index:[10,15],
  anchors:[['325,485',south],['325,484',north]],
  old:[['325,485',{c:3,fl:1,w10:72,pts:[...south,162678,242464.7]}]],
  fresh:[
    ['325,485',deck(3,72,[...south,...join])],
    ['325,484',deck(3,72,[...join,...north])],
  ],
};

// The road on both sides already uses a 22 m two-way centreline.
// Follow the midpoint between opposing decks through the missing section.
// The adjacent southbound exit ramp is a separate way, never a junction here.
const taehwa = source('myeongchon',[1090665637,1090665638],'secondary');
const start = [209764.7,224417], end = [209926.8,223956.4];
const lo = [209808.1,224290.3], hi = [209857.2,224147.4];
for (const [x,z] of [lo,hi]) if (Math.abs(x-centre(taehwa,z)) > 2) throw Error('Check Myeongchon alignment');
const bends = taehwa.flatMap(line => line.map(([,z]) => Math.round(z*10)/10))
  .filter(z => z > hi[1] && z < lo[1]).sort((a,b) => b-a).flatMap(z => [centre(taehwa,z),z]);
const tip = [...start,209788,224344.3,...lo], tail = [...hi,...end];
export const myeongchon = {
  index:[13,14,13,13],
  anchors:[['419,448',start],['419,447',end]],
  old:[
    ['419,448',{c:2,fl:1,w10:220,pts:tip}],
    ['419,448',{c:2,fl:1,w10:220,pts:tail}],
  ],
  fresh:[['419,448',deck(2,220,[...tip,...bends,...tail])]],
};
