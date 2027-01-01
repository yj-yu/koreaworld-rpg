// OSM centre lines © OpenStreetMap contributors, ODbL 1.0. Each JSON
// identifies the map extract and version of the source ways. SKRR supplies
// the junctions. Widths and the game's deck heights are estimates.
import { readFileSync } from 'node:fs';
import { REGIONAL_ROUTED, RFLAG_BRIDGE } from '../../src/chunk-base.js';

const dm = n => Math.round(n*10)/10;
function lines(file, ids, ref, layer) {
  const src = JSON.parse(readFileSync(new URL('../../data/roads/'+file+'-bridge.json', import.meta.url)));
  const points = new Map(src.nodes.map(([id,lon,lat]) => [id,[(lon-126.978)*88237.38064104556,(37.5665-lat)*110950]]));
  return ids.map((id,i) => {
    const way = src.ways[i], t = way.tags;
    if (way.id !== id || t.highway !== 'trunk' || t.bridge !== 'yes' || t.layer !== layer || t.ref !== ref ||
        (ids.length === 2 ? t.oneway !== 'yes' : t.oneway || t.lanes !== '2')) throw Error('Review bridge source '+id);
    const line = way.nodes.map(n => points.get(n));
    // Work north to south on both carriageways.
    if (i || ids.length === 1) line.reverse();
    if (line.length < 2 || line.some(([x,z],j) => !Number.isFinite(x+z) || (j && z <= line[j-1][1]))) {
      throw Error('Unexpected direction or missing coordinate on '+id);
    }
    return line;
  });
}
function xAt(line,z) {
  const i = line.findIndex(p => p[1] >= z);
  if (i < 1) throw Error('Bridge span no longer covers approach '+z);
  const [x,a] = line[i-1], [y,b] = line[i];
  return x+(y-x)*(z-a)/(b-a);
}

// The game represents both approaches with one two-way line. For a divided
// bridge use the midpoint between the two surveyed directions at every
// source bend, tapering to the shared junctions instead of overlapping decks.
// Split at exact 500 m boundaries so neither side runs beyond its owner
// and the worker keeps both ends of an interior join at deck level.
function spans(paths, north, south, width) {
  const [a,b] = [north[1],south[1]];
  const x = z => dm(paths.reduce((sum,line) => sum+xAt(line,z),0)/paths.length);
  if (Math.abs(x(a)-north[0])>6 || Math.abs(x(b)-south[0])>6) throw Error('Unaligned deck');
  const bends = [...new Set(paths.flatMap(line => line.map(p => dm(p[1]))))].filter(z => z>a+3 && z<b-3).sort((p,q) => p-q);
  const rows = [];
  let start = north;
  for (let tz=Math.floor(a/500); tz<=Math.floor(b/500); tz++) {
    const edge = (tz+1)*500, end = edge>=b ? south : [x(edge),edge];
    const pts = [start, ...bends.filter(z => z>start[1] && z<end[1]).map(z => [x(z),z]), end];
    const tx = Math.floor((start[0]+end[0])/1000);
    if (pts.some(([u])=>Math.floor(u/500)!==tx)) throw Error('Check adjacent tile');
    rows.push([tx+','+tz, {c:1, fl:REGIONAL_ROUTED|RFLAG_BRIDGE, w10:width, pts:pts.flat()}]);
    start = end;
  }
  return rows;
}

// Replace two short address stubs. The approach to the north joins on
// land inside its own slot. The alignment continues to the island shore.
const kim = lines('kim-daejung',[253751750],'77','1');
const top = [dm(xAt(kim[0],294030)),294030];
const bottom = [dm(xAt(kim[0],294913)),294913];
const mainland = [-56527.8,293988.5], island = [-56681.7,295002.6];
export const kimDaejung = {
  index:[-4,18],
  anchors:[['-114,587',mainland],['-114,590',island]],
  old:[
    ['-114,588',{c:2,fl:1,w10:151,pts:[...mainland,-56536.8,294058.9]}],
    ['-114,589',{c:3,fl:0,w10:61,pts:[...island,-56660.1,294840.8]}],
  ],
  fresh:[
    ['-114,588',{c:1,fl:REGIONAL_ROUTED,w10:82,pts:[...mainland,...top]}],
    ...spans(kim,top,bottom,82),
    ['-114,589',{c:1,fl:REGIONAL_ROUTED,w10:82,pts:[...bottom,...island]}],
  ],
};

// Janghang joins at an existing shared vertex, not at the unrelated
// dead end on a 5.5 m local street 300 m to the west.
const geum = lines('dongbaek',[243505800,658618266],'4;77','2');
const janghang = [-23795,173023.9], gunsan = [-23982.2,174445.3];
export const dongbaek = {
  index:[-2,10],
  anchors:[['-48,345',janghang],['-48,348',gunsan]],
  old:[],
  fresh:spans(geum,janghang,gunsan,135),
};
