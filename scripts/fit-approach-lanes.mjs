// Fit both the road mesh and the driving graph to the same NGII sections.
// Changes only directed carriageways with known endpoints. No runtime import.
import fs from 'node:fs';
import { createHash } from 'node:crypto';
import assert from 'node:assert/strict';
import { decodeChunk, encodeChunk, decodeTerrainTile, encodeTerrainTile } from '../src/chunk-format.js';
import { sample, local, centre, bedHeight } from './lib/approach-grade.mjs';
import { yeouidoGround } from './lib/yeouido-ground.mjs';
import { prepareRoadData } from './lib/map-road-data.mjs';

const write = process.argv.includes('--write');
const yeouido = yeouidoGround('.'); // has its own survey
assert.ok(write !== process.argv.includes('--check'), 'Use --write or --check');
const { x1, z1, ux, uz } = sample.southAndNorth;
const { abs, hypot, round } = Math;
const dm = v => round(v * 10) / 10;
const world = (l,s) => [x1+ux*s-uz*l, z1+uz*s+ux*l].map(dm);
const between = (a,b,x) => (x-a)*(x-b) < 0;
const points = a => Array.from({length:a.length/2}, (_,i) => [dm(a[2*i]),dm(a[2*i+1])]);
const edits = new Map(), touched = new Map();
function stage(file, bytes) {
  if (!fs.readFileSync(file).equals(bytes)) edits.set(file, bytes);
}
function json(file) {
  const raw = fs.readFileSync(file, 'utf8'), obj = JSON.parse(raw);
  return [obj, () => stage(file, Buffer.from(JSON.stringify(obj, null,
    raw.startsWith('{\n  ') ? 2 : 0) + (raw.endsWith('\n') ? '\n' : '')))];
}
const [map, saveMap] = json('public/chunks/manifest.json');
const [arch, saveArch] = json('public/data/arch-map/index.json');
const before = structuredClone(map);

function chunk(key) {
  if (touched.has(key)) return touched.get(key);
  const meta = map.chunks[key.replace('_', ',')], path = 'public/chunks/' + meta.file;
  const source = fs.readFileSync(path);
  const data = decodeChunk(Uint8Array.from(source).buffer);
  const encode = () => Buffer.from(encodeChunk(data.tx, data.tz, data.buildings, data.roads));
  assert.ok(encode().equals(source), 'Lossless round trip required for ' + key);
  const item = { roads:data.roads, save() {
    const bytes = encode(), digest = createHash('sha256').update(bytes).digest();
    stage(path, bytes);
    meta.bytes = bytes.length;
    meta.r = data.roads.length;
    if (arch.chunks[meta.file]) arch.chunks[meta.file].chunkSha256 = digest.toString('hex');
    const inst = 'public/data/arch-inst/' + key + '.bin';
    if (fs.existsSync(inst)) {
      const buf = fs.readFileSync(inst);
      digest.copy(buf, 16);
      stage(inst, buf);
    }
  }};
  touched.set(key,item);
  return item;
}

// Ends that already meet another road must stay attached. Match the source
// by class, direction, deck flag and both ends rather than by array offset.
function road(name, [key, x,z, u,v]) {
  const sadang = name.startsWith('sadang'), ground = name.startsWith('north');
  const list = chunk(key).roads.filter(r => r.c === +sadang && r.flags & 2 &&
    !!(r.flags&1) !== ground && hypot(r.pts[0]-x,r.pts[1]-z)<4.5 &&
    hypot(r.pts.at(-2)-u,r.pts.at(-1)-v)<4.5);
  assert.equal(list.length, 1, name + ' in ' + key);
  return list[0];
}

// A positive deckLanes value records the upper lane count. Zero means
// that a surveyed street stays at ground level beneath a parallel deck.
// Key short near-camera deck sections by both endpoints, not chunk order.
map.deckLanes ??= {};
map.deckSections ??= {};
// Only these surveyed deck pieces have a matching, continuous map route.
// Use that route for traffic even across chunk cuts or a deck landing.
map.routedDecks ??= {};
function deck(index,half,n) {
  map.laneBounds[index]=[half,half];
  map.deckLanes[index]=n;
}
function deckSection(r,name,extra=0,route=0) {
  const key = [...r.pts.slice(0,2), ...r.pts.slice(-2)].map(round).join(',');
  map.deckSections[key]=sample.sections[name].lanes.length+extra;
  if (route) map.routedDecks[key]=route;
}

// Sadang flyover. Keep the original outer joins and the abscissas of all
// internal cuts. Tie the through deck into the surface roads at either end.
function sadang(name, index, pieces) {
  const centreline=[];
  const dir = sample.sections[name].lanes[0].dir;
  for (const piece of pieces) {
    const r = road(name, piece), P = points(r.pts);
    const a = P[0][0], b = P.at(-1)[0];
    const x = new Set(P.map(p => p[0]).filter(t => t < 100 || t > 650));
    for (let t = 120; t <= 600; t+=20) if (between(a,b,t)) x.add(t);
    x.add(a); x.add(b);
    r.pts = [...x].sort((p,q) => dir*(p-q)).flatMap(t =>
      t>=120 && t<=600 ? [t,dm(centre(name,t))] : P.find(p=>p[0]===t));
    // B2 outer edge to median is about 9.6 m. Estimate the shoulder to
    // keep the two decks from overlapping at their old combined width.
    r.w = 10;
    deckSection(r,name);
    centreline.push(...points(r.pts).slice(centreline.length ? 1 : 0));
  }
  const line=map.mapRoads[index];
  // buildRoadGraph treats shared 4 m cells as intersections. A survey
  // vertex over the street below must not create a turn off the flyover.
  const cell = (x,z) => round(x/4)+','+round(z/4);
  const occupied = new Set();
  map.mapRoads.forEach((r,ri) => {
    if (ri !== index && r[0] <= 4)
      for (let i = 2; i < r.length; i += 2) occupied.add(cell(r[i],r[i+1]));
  });
  const knots = centreline.map(p => p.map(round));
  const kept = knots.filter(([x,z],i) => !i || i === knots.length-1 || !occupied.has(cell(x,z)));
  for (const [x,z] of knots) {
    const k = kept.findIndex(p => dir*(p[0]-x) >= 0);
    if (!k) continue;
    const [a,b] = kept[k-1], [c,d] = kept[k];
    assert.ok(abs(z-b-(d-b)*(x-a)/(c-a)) <= .75, name+' graph bend at '+x);
  }
  const route=kept.flat();
  assert.deepEqual(route.slice(0,2),line.slice(2,4));
  assert.deepEqual(route.slice(-2),line.slice(-2));
  map.mapRoads[index]=[...line.slice(0,2),...route];
  map.mapW[index]=10;
  deck(index,5,sample.sections[name].lanes.length);
}
sadang('sadangEast', 11314, [
  ['-1_19',-26,9978.5,12.6,9974.5],
  ['0_19',12.6,9974.5,432.7,10001.4], ['0_20',432.7,10001.4,526.2,10020.9],
  ['1_20',526.2,10020.9,730.1,10082.9],
]);
sadang('sadangWest', 10711, [
  ['1_20',734.1,10068.8,526,10010.9], ['0_20',526,10010.9,432.5,9991.5],
  ['0_19',432.5,9991.5,-10.1,9962.4],
]);

// Sadang lower junction. A2 turns 3465 and 3473 run through seams in
// the older ground strips. Form a continuous carriageway through the box.
// Keep the buses, stops, outer junctions and surveyed flyover independent.
// Interior coordinates and margins are fitted estimates in game metres.
function surfaceRoad(key, flags, width, pts) {
  const roads = chunk(key).roads.filter(r => r.c === 1 && r.flags === flags &&
    Math.abs(r.pts[0]-pts[0])<.8 && Math.abs(r.pts[1]-pts[1])<.8 &&
    Math.abs(r.pts.at(-2)-pts.at(-2))<.8 && Math.abs(r.pts.at(-1)-pts.at(-1))<.8);
  assert.equal(roads.length, 1, 'Sadang lower road '+key+' '+pts[0]);
  roads[0].w = width;
  roads[0].pts = pts;
}
surfaceRoad('0_19',2,18.1,[314.3,9934.9, 315.2,9941, 314.7,9953, 314.4,9961, 313.1,9965.9]);
// A2 3462..3464 cross this entire box. Respect the junction interior
// on both carriageways. The measured B3 crossings 3229/3230 and
// 3250/3251 lie outside it. A single 25 m chord attracts two spurious
// crossing pads in the middle, facing each other under the flyover.
surfaceRoad('0_19',6,19,[313.1,9965.9, 312.8,9978.5, 312.4,9991.2]);
surfaceRoad('0_19',6,22,[331.9,9993.4, 332.8,9988, 333.3,9974, 333.5,9968]);
surfaceRoad('0_19',2,21.2,[331.5,10005.9, 331.9,9993.4]);
surfaceRoad('0_20',2,21.2,[330.2,10052.7, 330.7,10030.9, 331.5,10005.9]);

// Ground street paralleling the westbound Sadang flyover. A2 street
// lanes 3494..3496 sit north of the previous centre. Preserve the graph
// junctions. Ease back towards them outside the first rising deck.
{
  function route(index,pts) {
    const line=map.mapRoads[index];
    assert.equal(+map.mapOW[index],1);
    assert.deepEqual(line.slice(0,4),[1,18,...pts.slice(0,2)]);
    assert.deepEqual(line.slice(-2),pts.slice(-2));
    map.mapRoads[index]=[1,18,...pts];
    map.mapW[index]=17.6;
  }
  // The parallel A2 approaches 3494 to 3496 stay on the road below
  // even when the first frame after a teleport has no previous height.
  for (const [i,x,z] of [[11539,365,9971],[11541,384,9974],[11546,441,9986],
      [11548,577,10016],[11549,684,10046]]) {
    assert.deepEqual(map.mapRoads[i].slice(2,4),[x,z]);
    map.deckLanes[i]=0;
  }
  route(11546,[441,9986, 429,9981, 410,9977, 384,9974]);
  route(11548,[577,10016, 560,10008, 540,10002, 520,9998, 500,9994, 480,9990, 461,9987, 441,9986]);
  // Match both halves of the same seam and leave the side street inside
  // the carriageway. These are fitted margins, not surveyed road widths.
  function ground(key,pts) {
    const rows=chunk(key).roads.filter(r=>r.c===1 && r.flags===2 &&
      dm(r.pts[0])===pts[0] && dm(r.pts.at(-2))===pts.at(-2) &&
      abs(r.pts[1]-pts[1])<4.5 && abs(r.pts.at(-1)-pts.at(-1))<4.5);
    assert.equal(rows.length,1);
    rows[0].w=17.6;
    rows[0].pts=pts;
  }
  ground('1_20',[684.2,10046.2, 644,10032.6, 611.4,10020.8, 577.4,10012.1]);
  ground('1_20',[577.4,10012.1, 560,10008, 540,10003.3, 520,9998.7, 500,9994.6, 480,9990.3, 475.8,9989.5]);
  ground('0_19',[475.8,9989.5, 461,9987, 440.7,9985.5]);
}

// The fifth westbound lane joins on the northern shoulder. The 4-lane
// traffic node is unchanged. Join all three physical strips at the wider
// cross section instead of narrowing the last 20 m of the merge lane.
const merge = world(82,(sample.sections.northWest.lanes[0].values.at(-1)+
  sample.sections.northMerge.lanes[0].values.at(-1))/2);
assert.ok(hypot(merge[0]+1376.1,merge[1]-4998.9)<2.5);
for (const [key,x,z] of [['-3_9',-1410.8,4921.7],['-3_10',-1178.2,5094.1]]) {
  const r=road('northWest',[key,x,z,-1376.1,4998.9]);
  r.pts=[...r.pts.slice(0,-2),...merge];
}

// Use the same cross section at both ends of an internal chunk cut.
// Preserve the abutments and the three keyed Olympic-daero deck joints.
// Widths include an estimated margin beyond the B2 outer edge lines.
function bank(name, index, width, begin, end, pieces) {
  const dir = sample.sections[name].lanes[0].dir;
  const assembled = [];
  const axis = t => {
    const mid = centre(name,t);
    // Westbound Gangbyeonbuk-ro has four through lanes and a short
    // right-hand merge. Blend the extra half lane into the paved shoulder.
    if (name !== 'northWest' || t <= -250) return mid;
    const u = Math.min(1,(t+250)/70);
    const r = Math.max(-180,t);
    return mid + .25*(centre('northMerge',r)-centre(name,r))*u*u*(3-2*u);
  };
  const cuts = [pieces[0].slice(1,3), ...pieces.map(p=>p.slice(3))].map((point,i) => {
    if (!i && name==='northWest') return { t:82, p:merge, delta:0 };
    const [t,s] = local(point);
    const pin = !i || i === pieces.length || name.startsWith('south') && t > -116 && t < -105;
    const lo = sample.sections[name].start;
    const hi = lo + (sample.sections[name].lanes[0].values.length-1)*sample.step;
    const u = Math.min(hi,Math.max(lo,t));
    const v = u+20 > hi ? u-20 : u+20;
    const line = axis(u)+(t-u)*(axis(v)-axis(u))/(v-u);
    // Taper back to the common fork point over at least two sections.
    return { t, p:pin ? point : world(t,axis(t)), delta:pin ? s-line : 0 };
  });
  for (let j=0; j<pieces.length; j++) {
    const r=road(name,pieces[j]), a=cuts[j], b=cuts[j+1];
    assert.ok(dir*(b.t-a.t)>0);
    const inner = [];
    const tie = (t,cut) => {
      // Preserve the fork connection without pulling the outside lanes inward.
      const atEnd = cut===cuts.at(-1) || cut===cuts[0];
      const length=atEnd ? (name.startsWith('southEast') ? 41 : 20) : 52;
      const u=Math.max(0,1-abs(t-cut.t)/length);
      return cut.delta*u*u*(3-2*u);
    };
    for (let t=begin;t<=end;t+=20) {
      if (!between(a.t,b.t,t) || Math.min(abs(t-a.t),abs(t-b.t))<7) continue;
      inner.push([t,world(t,axis(t)+tie(t,a)+tie(t,b))]);
    }
    const Q = [a.p, ...inner.sort((p,q)=>dir*(p[0]-q[0])).map(k=>k[1]), b.p];
    if (j) assert.deepEqual(assembled.at(-1),Q[0]);
    for (let k=1;k<Q.length;k++) assert.ok((local(Q[k])[0]-local(Q[k-1])[0])*dir>1);
    r.pts=Q.flat();
    r.w=width;
    if (name.startsWith('south')) deckSection(r,name);
    assembled.push(...Q.slice(j===0 ? 0 : 1));
  }
  const route=map.mapRoads[index];
  assert.ok(route[0]===0 && +map.mapOW[index]===1);
  assert.deepEqual(pieces[0].slice(1,3).map(round), route.slice(2,4));
  assert.deepEqual(assembled.at(-1).map(round), route.slice(-2));
  map.mapRoads[index]=[...route.slice(0,4), ...assembled.slice(1,-1).flat().map(round), ...route.slice(-2)];
  map.mapW[index]=width;
  if (name.startsWith('south')) deck(index,width/2,sample.sections[name].lanes.length);
}
// The eastbound strip on the raised bank meets the natural ground again
// before the railway. Recover its original partition for repeatable runs.
{
  const rows=chunk('-4_9').roads;
  const k=rows.findIndex(r=>r.c===0 && r.flags===171 && dm(r.pts[0])===-2095.5 && dm(r.pts[1])===4636.7);
  if (k>=0) {
    const deck=rows[k], rest=rows[k+1];
    assert.equal(rest.flags,2);
    assert.deepEqual(points(deck.pts).at(-1),points(rest.pts)[0]);
    deck.pts=[...deck.pts,...rest.pts.slice(2)];
    deck.flags=2;
    rows.splice(k+1,1);
  }
  const first=chunk('-5_9').roads.find(r=>r.c===0 && r.flags===187 && dm(r.pts.at(-2))===-2095.5);
  if (first) first.flags=2;
}
bank('northEast',1257,16,-820,-120,[
  ['-5_9',-2163.6,4535.9,-2095.4,4636.6], ['-4_9',-2095.4,4636.6,-1560.7,4936.8],
]);
bank('northEast',1343,16,-100,900,[
  ['-4_9',-1560.7,4936.8,-1501.5,4958.6], ['-3_9',-1501.5,4958.6,-1422.5,4998],
  ['-3_10',-1422.5,4998,-1096.4,5158], ['-2_10',-1096.4,5158,-637.4,5373.1],
]);
bank('northWest',1255,19.6,-600,80,[
  ['-3_9',-1376.1,4998.9,-1503.7,4937.2], ['-4_9',-1503.7,4937.2,-1956.1,4740.9],
  ['-5_9',-1956.1,4740.9,-2059.6,4644.9],
]);
bank('southWest',10806,19.4,-1000,1860,[
  ['-1_13',-257.5,6772.9,-492.1,6604.3], ['-2_13',-492.1,6604.3,-659.3,6507.1],
  ['-2_12',-659.3,6507.1,-954.1,6374.3], ['-3_12',-954.1,6374.3,-1494.1,6013.8],
  ['-4_11',-1494.1,6013.8,-1990.6,5754.9], ['-5_11',-1990.6,5754.9,-2516.4,5548.8],
  ['-6_11',-2516.4,5548.8,-2582.6,5500.1], ['-6_10',-2582.6,5500.1,-2819.2,5417.8],
]);
bank('southEastInner',10809,8.4,-480,1820,[
  ['-5_11',-2404.9,5633.4,-1996.6,5769.7], ['-4_11',-1996.6,5769.7,-1568.4,5984.8],
  ['-3_12',-1568.4,5984.8,-969.9,6383.6], ['-2_12',-969.9,6383.6,-734.1,6490.4],
  ['-2_13',-734.1,6490.4,-501,6617.1], ['-1_13',-501,6617.1,-313.9,6766.4],
]);
bank('southEastOuter',10810,8.4,-480,1820,[
  ['-5_11',-2404.9,5633.4,-2003.1,5778.8], ['-4_11',-2003.1,5778.8,-1567.5,6000.6],
  ['-4_12',-1567.5,6000.6,-1474.2,6060.5], ['-3_12',-1474.2,6060.5,-974.8,6391.8],
  ['-2_12',-974.8,6391.8,-657.4,6531.8], ['-2_13',-657.4,6531.8,-514.7,6619.4],
  ['-1_13',-514.7,6619.4,-313.9,6766.4],
]);

// On the Wonhyo approach the inside lane 372/373 joins 377..374.
// A previous common endpoint stacked the one-lane and four-lane
// decks, leaving empty corners where the five-lane stretch starts.
{
  const entry=road('upper',['-5_7',-2566.5,3827.1,-2418.5,3997.4]);
  const main=road('upper',['-5_8',-2418.5,3997.4,-2201.3,4357.3]);
  const arms=chunk('-5_8').roads.filter(r=>r.flags===155 && r.c===0 &&
    dm(r.pts[0])===-2382.6 && dm(r.pts[1])===4074.9);
  assert.equal(arms.length,1);
  const arm=arms[0];
  const trace=(name,start,end)=>Array.from({length:(end-start)/20+1},
    (_,i)=>[dm(centre(name,start+i*20)),start+i*20]);
  const a=points(entry.pts), b=points(main.pts);
  const before=trace('wonhyoMain',3860,3980);
  const after=trace('wonhyoMain',4020,4340);
  entry.pts=[a[0],...before,a.at(-1)].flat();
  main.pts=[b[0],...after,[-2202.7,4359]].flat();
  entry.w=main.w=16.4;
  const turn=points(arm.pts).filter(p=>p[1]<4100);
  const rise=trace('wonhyoArm',4120,4340);
  arm.pts=[...turn,...rise,[-2191.4,4359]].flat();
  for (const r of [entry,main]) deckSection(r,'wonhyoMain',0,1220);
  // The worker clips the deck against the Han crossing. Only the
  // exposed part has an auxiliary edge to replace with the map route.
  const key='-2347,4060,-2191,4359';
  map.deckSections[key]=1;
  map.routedDecks[key]=1228;
  const link=map.mapRoads[1220], ramp=map.mapRoads[1228];
  assert.deepEqual(link.slice(0,4),[0,16,-2566,3827]);
  assert.deepEqual(ramp.slice(0,4),[0,22,-2383,4075]);
  for (const r of [link,ramp]) assert.deepEqual(r.slice(-2),[-2201,4357]);
  map.mapRoads[1220]=[...link.slice(0,4),...[...before,b[0],...after].flat().map(round),...link.slice(-2)];
  const prev=ramp.findIndex((v,i)=>i>3 && i%2 && v>=4100);
  assert.ok(prev>3);
  map.mapRoads[1228]=[...ramp.slice(0,prev-1),...rise.flat().map(round),...ramp.slice(-2)];
  map.mapW[1220]=16.4;
  deck(1220,7.5,4);
  deck(1228,3.75,1);
}

// A2 388..392 are five lanes. The inside lane becomes 394, leaving
// 395..398 on the through road. Keep the graph node shared, and join
// the actual left and right parts of the approach across the split.
{
  const upstream=road('upper',['-5_8',-2201.3,4357.3,-2173.4,4511]);
  const joint=road('upper',['-5_9',-2173.4,4511,-2163.6,4535.9]);
  const entry=points(upstream.pts);
  const approach=sample.sections.northApproach;
  const s0=approach.lanes.at(-1).values;
  const join=s0.map((v,i)=>{
    const l=approach.start+sample.step*i;
    const handoff=l<-900 ? centre('northFly',-900)+14 : centre('northFly',l);
    return world(l,(v+handoff)/2);
  });
  upstream.pts=[entry[0], ...join, entry.at(-1)].flat();
  const entryRoute=map.mapRoads[1225];
  assert.deepEqual(entryRoute.slice(0,4),[0,16,-2201,4357]);
  map.mapRoads[1225]=[...entryRoute.slice(0,4),...join.flat().map(round),...entryRoute.slice(-4)];
  for (const r of [upstream,joint]) {
    r.w=21.6;
    deckSection(r,'northApproach',1,1225);
  }
  deck(1225,10.8,5);
  map.mapW[1225]=21.6;
  const first=road('northEast',['-5_9',-2163.6,4535.9,-2095.5,4636.7]);
  const last=road('northEast',['-4_9',-2095.5,4636.7,-1560.7,4936.8]);
  const cut=points(last.pts).findIndex(p=>abs(local(p)[0]+580)<.15);
  assert.ok(cut>0);
  const part=chunk('-4_9').roads;
  part.splice(part.indexOf(last)+1,0,{...last,pts:last.pts.slice(2*cut)});
  last.pts=last.pts.slice(0,2*cut+2);
  last.flags=171;
  first.flags=187;
  const t=-830.44;
  first.pts=[world(-833,centre('northEast',-833)),world(-820,centre('northEast',-820)),...points(first.pts).slice(2)].flat();
  deckSection(first,'northEast',0,1257);
  deckSection(last,'northEast',0,1257);
  deck(1257,7.8,4);
  const line=map.mapRoads[1257];
  line.splice(4,2,...points(first.pts)[1].map(round));
  const arms=chunk('-5_9').roads.filter(r=>r.flags===171 && r.c===0 &&
    dm(r.pts.at(-2))===-2033.7 && dm(r.pts.at(-1))===4638.2);
  assert.equal(arms.length,1);
  const arm=arms[0];
  arm.pts=[t,-820,-800,-780,-772,-760,-740,-720,-700,-680].flatMap(l=>world(l,centre('northFly',l)));
  arm.pts.push(-2033.7,4638.2);
  arm.w=5.4;
  deckSection(arm,'northFly',0,1222);
  deck(1222,2.7,1);
  map.mapW[1222]=5.4;
  const path=map.mapRoads[1222];
  assert.deepEqual(path.slice(2,4),[-2164,4536]);
  assert.deepEqual(path.slice(-2),[-2034,4638]);
  map.mapRoads[1222]=[...path.slice(0,4),...arm.pts.slice(2).map(round)];
}

// East of Ichon station, link 050 runs nearly parallel to the inside
// lane, about six metres above it near l=540. It joins as lane 1 of 5.
// Preserve the shared graph node but fan the strips into their own
// lane centres so the outside lane does not end at a parapet.
{
  map.laneBounds[1343]=[7.4,7.8];
  const main=road('northEast',['-2_10',-1096.4,5158,-637.4,5373.1]);
  main.pts=[...main.pts.slice(0,-4), ...world(900,centre('northEast',900)), ...world(912,centre('northEast',912))];
  const start=[-1076.7,5100], joint=world(490.28,centre('northEntry',490.28));
  const enter=t=>world(t,centre('northEntry',t));
  const row=(i,j)=>Array.from({length:(j-i)/20+1},(_,k)=>enter(i+k*20));
  const a=chunk('-3_10').roads.filter(r=>r.c===0 && dm(r.pts[0])===start[0] && dm(r.pts[1])===start[1]);
  const cells=chunk('-2_10').roads;
  const b=cells.filter(r=>r.c===0 && hypot(r.pts[0]+1002.6,r.pts[1]-5165.8)<2);
  assert.ok(a.length===1 && b.length===1);
  const x=a[0], y=b[0];
  const fresh=y.flags===2;
  const ground=fresh ? {...y} : cells[cells.indexOf(y)+1];
  if (fresh) cells.splice(cells.indexOf(y)+1,0,ground);
  else assert.deepEqual(points(ground.pts)[0],enter(817.5));
  // Leave the street at grade. The carriageways diverge before the
  // first survey point on 050. Delay the climb until the lanes clear.
  const lead=[[-1070.4,5111.2],[-1063.6,5118.1]];
  x.pts=[start,...lead,...row(420,480),joint].flat();
  y.pts=[joint,...row(500,820)].flat();
  ground.pts=[enter(817.5),...row(840,920)].flat();
  x.w=y.w=ground.w=5;
  x.flags=179;
  y.flags=171;
  deckSection(x,'northEntry',0,1341);
  deckSection(y,'northEntry',0,1341);
  const line=map.mapRoads[1341];
  assert.deepEqual(line.slice(0,4),[0,22,-1077,5100]);
  assert.deepEqual(line.slice(-2),[-637,5373]);
  map.mapRoads[1341]=[...line.slice(0,4),...[...lead,...row(420,880)].flat().map(round),...line.slice(-2)];
  map.mapW[1341]=5;
  deck(1341,2.5,1);
  // The lower pair 587/588 used to end in the middle of the cut.
  // Bake the extension into the chunk so the far and near roads agree.
  const under=chunk('-2_10').roads.filter(r=>r.c===0 && r.flags===2 &&
    dm(r.pts[0])===-903.5 && dm(r.pts[1])===5228);
  assert.equal(under.length,1);
  under[0].pts=[-903.5,5228,...[586,566,546,526,506].flatMap(
    t=>world(t,centre('northUnder',t))),-1006.4,5182.8];
  under[0].w=8.6;
  // Keep the last two stretches in one tile so a late neighbour
  // cannot leave a barrier from either road crossing the other.
  const feeder=(k,begin)=>{
    const list=chunk(k).roads.filter(r=>r.c===0 && r.flags===2 &&
      (begin ? dm(r.pts[0])===-609.4 && dm(r.pts[1])===5438 :
        dm(r.pts.at(-2))===-479 && dm(r.pts.at(-1))===5452.7));
    assert.equal(list.length,1,k+' Ichon feeder');
    return list[0];
  };
  const west=feeder('-2_10',true), east=feeder('-1_10',false);
  assert.deepEqual(points(west.pts).at(-1),points(east.pts)[0]);
  if (dm(west.pts.at(-2))===-512.8) {
    west.pts=west.pts.slice(0,-2);
    east.pts=[...west.pts.slice(-2),...east.pts];
  }
  assert.deepEqual(points(east.pts)[0],[-547.2,5442.8]);
  const cut=world(1020,centre('northJoined',1020));
  for (const [k,i,p,q] of [
    ['-2_10',1339,[-637.4,5373.1],[-479,5452.7]],
    ['-1_10',1337,[-479,5452.7],[-394.2,5488.8]]
  ]) {
    const rows=chunk(k).roads.filter(r=>{
      if (r.c!==0 || r.flags!==2) return false;
      const start=points(r.pts)[0],end=points(r.pts).at(-1);
      const same=(u,v)=>u[0]===v[0]&&u[1]===v[1];
      return i===1339 ? same(start,p) && (same(end,q)||same(end,cut)) :
        same(end,q) && (same(start,p)||same(start,cut));
    });
    assert.equal(rows.length,1,'Ichon merge '+k);
    const line=map.mapRoads[i];
    assert.deepEqual([...line.slice(2,4),...line.slice(-2)],[...p,...q].map(round));
    const lane=t=>world(t,centre('northJoined',t));
    rows[0].pts=(i===1339 ?
      [p,lane(940),lane(960),lane(980),lane(1000),cut] :
      [cut,lane(1040),lane(1060),p,lane(1100),lane(1120),q]).flat();
    rows[0].w=20.8;
    const inner=i===1339 ? [940,960,980,1000,1020,1040,1060] : [1100,1120];
    map.mapRoads[i]=[...line.slice(0,4),...inner.flatMap(lane).map(round),...line.slice(-2)];
    map.mapW[i]=20.8;
    deck(i,9.6,0);
    map.laneBounds[i].push(5);
  }
}

// Between the rail bridge and the bend towards Mapo two pairs of
// westbound A2 lanes pass under a single eastbound branch (393).
// Both pairs were each the full width of a motorway and had a deck
// over the slip road. Use two surface strips, keeping the two routing
// nodes shared. Their physical ends meet opposite halves of the road.
function lowerFork(name, index, cuts) {
  const start = [-2059.6,4644.9], end = [-2139.9,4533.6];
  const axis = t => t < -800 ? centre(name,-800)+(centre(name,-780)-centre(name,-800))*(t+800)/20 :
    centre(name,t);
  const stations = [local(start)[0],...cuts,local(end)[0]];
  const knots = [start];
  for (let k=0;k<3;k++) {
    const a=stations[k], b=stations[k+1];
    // Use the old interior cut and its bearing to identify each part.
    const list=chunk('-5_9').roads.filter(r => {
      if (r.c!==0 || !(r.flags===2 || r.flags===227)) return false;
      const pts=points(r.pts), [u,v]=local(pts[0]), [w,h]=local(pts.at(-1));
      return abs(u-a)<.2 && abs(w-b)<.2 &&
        abs(v-axis(a))<7 && abs(h-axis(b))<7;
    });
    assert.equal(list.length,1,name+' part '+k);
    const r=list[0], pts=[world(a,axis(a))];
    for (let t=-700;t>=-800;t-=20) if (t<a-5 && t>b+5) pts.push(world(t,axis(t)));
    pts.push(world(b,axis(b)));
    r.pts=pts.flat();
    r.w=8.4;
    r.flags=2;
    knots.push(...pts.slice(1,k<2 ? undefined : -1));
  }
  const edge=map.mapRoads[index];
  assert.deepEqual(edge.slice(2,4),start.map(round));
  assert.deepEqual(edge.slice(-2),end.map(round));
  map.mapRoads[index]=[...edge.slice(0,2),...knots.flatMap(p=>p.map(round)),...end.map(round)];
  map.mapW[index]=8.4;
  deck(index,3.3,0);
}
lowerFork('northForkInner',1224,[-712.7,-784.4]);
lowerFork('northForkOuter',1223,[-715.1,-778.6]);

// A2 lanes from median to shoulder, each [next road, next lane].
// The westbound fork splits 2+2. Eastbound 394 leaves on the inside
// and, beyond Ichon station, 050 joins as the new inside lane.
const routes = {
  // The Nodeul ground spur joins on the right. When A2 drops the
  // third lane, pickLane clamps it to the second, alongside the median lane.
  10480: [[10549,2]],
  10481: [[10549,0],[10549,1]],
  1220: [[1225,1],[1225,2],[1225,3],[1225,4]],
  1228: [[1225,0]],
  1225: [[1222,0],[1257,0],[1257,1],[1257,2],[1257,3]],
  1255: [[1224,0],[1224,1],[1223,0],[1223,1]],
  1341: [[1339,0]],
  1343: [[1339,1],[1339,2],[1339,3],[1339,4]],
  1339: [[1337,0],[1337,1],[1337,2],[1337,3],[1337,4]]
};
for (const [i, lanes] of Object.entries(routes)) for (const [j] of lanes)
  assert.deepEqual(map.mapRoads[i].slice(-2),map.mapRoads[j].slice(2,4));
Object.assign(map.laneRoutes ??= {}, routes);

// The short road at the foot of Ichon-ro 64-gil was also drawn across
// nine lanes of Gangbyeonbuk-ro. OSM way 412420687 (layer -1) is a tube
// ending at the park, with no onward vehicle road. Use the walkable RSTR
// path. The apertures and levels are estimates fitted to the game DEM.
// https://www.openstreetmap.org/way/412420687 (OpenStreetMap contributors)
{
  const roads=chunk('-2_10').roads;
  const [approach,...duplicates]=roads.filter(r=>r.c===4 && dm(r.w)===5.9 &&
      dm(r.pts.at(-2))===-705 && dm(r.pts.at(-1))===5189.2);
  assert.ok(approach && !duplicates.length);
  const onTop=roads.filter(r=>r.c===4 && dm(r.pts[0])===-740.9 &&
    dm(r.pts.at(-2))===-760.1 && dm(r.pts.at(-1))===5339.3);
  // One grade under the surveyed lanes, stairs at both ends.
  const walk=[[-733.1,5260.4,18.8],[-736.9,5270.1,12.5],[-737.9,5273,12.2],[-756.6,5328.5,8.6],[-757.5,5331.3,8.8],[-761.4,5343.3,11.5]];
  if (onTop.length) {
    assert.equal(onTop.length,1);
    assert.deepEqual(points(approach.pts)[0],[-740.9,5280.4]);
    roads.splice(roads.indexOf(onTop[0]),1);
    approach.pts=[-732.3,5258.4,-705,5189.2];
  } else assert.deepEqual(points(approach.pts)[0],[-732.3,5258.4]);

  const file='public/data/road-structures.bin';
  const blob=fs.readFileSync(file);
  assert.equal(blob.toString('ascii',0,4),'RSTR');
  const header=Buffer.from(blob.subarray(0,8)), records=[];
  let p=8;
  for (let i=0;i<header.readUInt32LE(4);i++) {
    const end=p+4+10*blob.readUInt16LE(p+2);
    records.push(blob.subarray(p,end));
    p=end;
  }
  const entry=records.findIndex(b=>b[0]===8 && b.readInt32LE(4)===-7331 && b.readInt32LE(8)===52604);
  const extra=[
    [8,3.6,walk], [9,3.6,[walk[2],walk[3]]],
    [5,4,[[-733.5,5261.4,0],[-736.7,5269.6,0]]],
    [5,4,[[-757.5,5331.3,0],[-761.1,5342.4,0]]]
  ];
  for (const [i,[type,width,path]] of extra.entries()) {
    const b=Buffer.alloc(4+10*path.length);
    b[0]=type;
    b[1]=round(width*10);
    b.writeUInt16LE(path.length,2);
    for (const [j,[x,z,y]] of path.entries()) {
      b.writeInt32LE(round(x*10),4+10*j);
      b.writeInt32LE(round(z*10),8+10*j);
      b.writeInt16LE(round(y*10),12+10*j);
    }
    if (entry<0) records.push(b);
    else {
      assert.equal(records[entry+i][0],type);
      records[entry+i]=b;
    }
  }
  header.writeUInt32LE(records.length,4);
  // Appending unnamed records preserves every index in the name table.
  stage(file,Buffer.concat([header,...records,blob.subarray(p)]));
}

// Hangang south. NGII A2 (V-World WFS, KOGL Type 1), A223AD681002
// and 336, westbound 101/102, 335/334, 328/327, eastbound 103/019.
// Keep the shared OSM junctions. Widths estimated from B2 marks.
// The old frontage and upper road shared a routing node at (-2023,
// 5807) even while their decks were apart. Fit the near mesh and the
// routing graph from the same decimetre knots. Round graph nodes last.
{
  const spur=[[-1985.4,5820.3],[-2003.7,5810.6],[-2017.4,5804.1],[-2037.4,5796.3],
    [-2154.5,5755.2],[-2212.4,5735.8],[-2256,5720.6],[-2284.5,5710.4],
    [-2312.6,5699.4],[-2331.2,5691.8],[-2339.3,5691.2]];
  const west=[[-1982.4,5830.3],[-1995.4,5822.2],[-2006.9,5816.2],[-2020.5,5809.9],
    [-2040.2,5802.2],[-2157.7,5761.3],[-2215,5741.6],[-2268.5,5722.9],
    [-2296.6,5711.9],[-2314.9,5703.8],[-2333,5695.3],[-2339.3,5691.2]];
  const east=[[-2245.9,5738.7],[-2219,5748.8],[-2161.4,5768.5],[-2043.9,5809.3],
    [-2024.1,5816.8],[-2010.5,5823.1],[-1999,5829.1],[-1987.8,5834.5]];
  function segment(key,flags,start,end) {
    const rows=chunk(key).roads.filter(r=>r.c===1 && r.flags===flags &&
      dm(r.pts[0])===start[0] && dm(r.pts[1])===start[1] &&
      dm(r.pts.at(-2))===end[0] && dm(r.pts.at(-1))===end[1]);
    assert.equal(rows.length,1,'Nodeul-ro '+key+' '+start);
    return rows[0];
  }
  function nodeul(i,width,flags,path,route) {
    const line=map.mapRoads[i], xy=route.flat().map(round);
    assert.equal(+map.mapOW[i],1);
    assert.deepEqual(line.slice(0,4),[1,18,...xy.slice(0,2)]);
    assert.deepEqual(line.slice(-2),xy.slice(-2));
    const r=segment('-5_11',flags,path[0],path.at(-1));
    r.w=width;
    r.pts=path.flat();
    map.mapRoads[i]=[1,18,...xy];
    map.mapW[i]=width;
    const raised=!!(flags&1);
    deck(i,width/2,raised ? 2 : 0);
    map.laneBounds[i].push(raised ? 2 : 1);
    if (raised) {
      // Both halves of each deck now belong to a single directed
      // main graph route. A tile-local car would vanish at the seam.
      const other=i===10481
        ? segment('-4_11',147,[-1701.5,6003.4],path[0])
        : segment('-4_11',139,path.at(-1),[-1721.5,6002.7]);
      for(const piece of [r,other]) {
        const key=[...piece.pts.slice(0,2),...piece.pts.slice(-2)].map(round).join(',');
        map.deckSections[key]=2;
        map.routedDecks[key]=i;
      }
    }
  }
  nodeul(10480,4.4,2,spur,[[-1933,5831],[-1943,5835],[-1947,5836],[-1953,5836],
    [-1959,5835],[-1965,5832],...spur]);
  // Start, horizontal reach and estimated heights at the bridge
  // and at the first chunk cut. The path then follows the ground.
  (map.bridgeExits ??= {})[10480]=[-1933,5831,54,18.4,15];
  nodeul(10481,7,139,west,[[-1701,6003],[-1717,5997],[-1746,5979],[-1819,5933],...west]);
  nodeul(10485,7,147,east,[...east,[-1823,5939],[-1751,5985],[-1721.5,6002.7],[-1710,6010]]);
  // The last 13.5 m continue up the bank past the deck endpoint.
  map.bridgeExits[10485]=[-1710,6010,14,23.5,23.31];
}

// Eastbound under the railway. A2 A223AD000228 to 232. Preserve both
// graph junctions and blend the five lanes into the existing merge and
// split. Stations are 20 m apart, offsets and shoulder widths are fitted.
{
  const a=[-2655.7,5483], b=world(-758.33,-14.35), c=world(-640.16,-27.95), d=[-2404.9,5633.4];
  const rows=[
    ['-6_10',23.2,[a,world(-800,-12.2),world(-780,-13),b]],
    ['-6_11',20.8,[b,world(-740,-15.45),world(-720,-17.72),world(-700,-20.48),
      world(-680,-23.23),world(-660,-25.69),c]],
    ['-5_11',23.6,[c,world(-620,-29.2),world(-600,-29.85),world(-580,-30.0),
      world(-560,-29.6),d]]
  ];
  const line=map.mapRoads[10550], points=[];
  assert.deepEqual(line.slice(0,4),[0,22,-2656,5483]);
  assert.deepEqual(line.slice(-2),[-2405,5633]);
  assert.equal(+map.mapOW[10550],1);
  for (const [k,w,path] of rows) {
    const r=chunk(k).roads.filter(r=>r.c===0 && r.flags===2 &&
      hypot(r.pts[0]-path[0][0],r.pts[1]-path[0][1])<4.6 &&
      hypot(r.pts.at(-2)-path.at(-1)[0],r.pts.at(-1)-path.at(-1)[1])<4.6);
    assert.equal(r.length,1,'Noryang surface '+k);
    r[0].pts=path.flat();
    r[0].w=w;
    points.push(...path.slice(points.length?1:0));
  }
  map.mapRoads[10550]=[0,22,...points.flat().map(round)];
  map.mapW[10550]=20.8;
  deck(10550,10.4,0);
}

// Noryang westbound. The ground underneath the deck includes a
// 21.5 m cell projecting through its shoulder and a flat 24.8 m lip.
// Trim the local riverbank and fit the two ground approaches to the east.
{
  const path='public/chunks/height_-3_5.bin';
  const source=fs.readFileSync(path);
  const tile=decodeTerrainTile(Uint8Array.from(source).buffer);
  assert.ok(Buffer.from(encodeTerrainTile(tile)).equals(source));
  for (let i=0;i<tile.heights.length;i++) {
    if (tile.cover[i]===3) continue;
    const x=tile.x0+i%tile.n*tile.cell, z=tile.z0+Math.floor(i/tile.n)*tile.cell;
    if (!yeouido(x,z)) tile.heights[i]=bedHeight(x,z,tile.heights[i]);
  }
  stage(path,Buffer.from(encodeTerrainTile(tile)));
}

// North bank. Use the median relative A2 gap of 7.47 m under the
// 19.35 m crest, including the 0.1 m road offset. Follow the local
// slopes outside the crossing. The recorded Z is not the game's datum.
// The same world coordinates are evaluated in every overlapping DEM halo.
for (const [tx,tz] of [[-3,4],[-2,4],[-2,5],[-1,5]]) {
  const path = 'public/chunks/height_' + tx + '_' + tz + '.bin';
  const source = fs.readFileSync(path);
  const t = decodeTerrainTile(Uint8Array.from(source).buffer);
  assert.ok(Buffer.from(encodeTerrainTile(t)).equals(source));
  for (let i = 0; i < t.heights.length; i++) {
    if (t.cover[i] === 3) continue;
    const x=t.x0+i%t.n*t.cell, z=t.z0+Math.floor(i/t.n)*t.cell;
    if (!yeouido(x,z)) t.heights[i]=bedHeight(x,z,t.heights[i]);
  }
  stage(path, Buffer.from(encodeTerrainTile(t)));
}

for (const item of touched.values()) item.save();
map.stats.roads=Object.values(map.chunks).reduce((s,c)=>s+c.r,0);
map.stats.totalChunkBytes=Object.values(map.chunks).reduce((s,c)=>s+c.bytes,0);
saveMap();
saveArch();
const tables=prepareRoadData(before,map);
if (write) tables.write();
else assert.deepEqual(tables.stale, [], 'Outdated map references');
for (const [file,bytes] of edits) {
  console.log(write ? 'write' : 'would change', file, bytes.length);
  if (write) fs.writeFileSync(file,bytes);
}
if (!write && edits.size) process.exitCode=1;
console.log(touched.size, 'chunks', tables.changed.length, 'graph routes changed');
