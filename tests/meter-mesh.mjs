// Mobile render indices must cover the same ground, including detailed patch seams.
import assert from 'node:assert/strict';
import { meterView } from '../src/meter-view.js';
import { refineMeter } from '../src/meter-mesh.js';
import { drawMeter, prepareMeter } from '../public/lib/meter-mesh.js';
import { rimLines } from '../public/lib/meter-seams.js';
import { runs, packNormals } from '../public/lib/tile-ready.js';

const base = {
  pos: new Float32Array(36*3), col: new Float32Array(36*3), idx: new Uint32Array(5*5*6),
};
const tile = h => refineMeter(base, new Map([[0,h]]), 0, 0, 5, true);
const h = new Int16Array(2601+326);
for (let i = 0; i < 2601; i++) h[i] = i%51 + Math.floor(i/51)*2;
// A 26 by 26 grid plus 100 perimeter midpoints. The 11 by 11 large
// cells drop their centres and the midpoints they share with each other.
const corners=26*26+100-11*11-2*10*11;
assert.equal(tile(h).idx.length / 3, 2*corners-202, 'flat slope plus the metre perimeter');
h[21*51+11] += 3; // 3 cm ridge
const paint = 29*51+29;
h[2601+(paint>>3)] = 2 << ((paint&7)*2);
const before = h.slice();
const compact = tile(h);
const full = refineMeter(base, new Map([[0,h]]), 0, 0, 5);
assert.equal(full.idx.length, 15000);
assert.deepEqual(h,before);
for (const part of ['pos','norm','col']) assert.deepEqual(compact[part],full[part]);
assert.ok(compact.idx.length < full.idx.length * .3);
assert.equal(compact.idx.byteLength,compact.idx.buffer.byteLength);
function check(mesh,h) {
  const edges = new Set(), used = new Set();
  let area = 0;
  function edge(a,b) {
    if (edges.delete(b*2601+a)) return;
    assert.ok(!edges.has(a*2601+b));
    edges.add(a*2601+b);
  }
  // Check the original metre samples and every intersection with
  // the original grid. All crossings in these layouts fall on half
  // metres. Compare paving weights as well as height.
  const paint=i=>1<<(4*((h[2601+(i>>3)]>>((i&7)*2))&3));
  for (let i=0; i<mesh.idx.length; i+=3) {
    const a=mesh.idx[i]-36, b=mesh.idx[i+1]-36, c=mesh.idx[i+2]-36;
    for (const n of [a,b,c]) { assert.ok(n>=0 && n<2601); used.add(n); }
    const ax=a%51, az=a/51|0, bx=b%51, bz=b/51|0, cx=c%51, cz=c/51|0;
    const twice=(bz-az)*(cx-ax)-(bx-ax)*(cz-az);
    assert.ok(twice>0,'upward winding');
    area+=twice;
    edge(a,b); edge(b,c); edge(c,a);
    for (let z=Math.min(az,bz,cz);z<=Math.max(az,bz,cz);z+=.5) {
      for (let x=Math.min(ax,bx,cx);x<=Math.max(ax,bx,cx);x+=.5) {
        const u=(z-az)*(cx-ax)-(x-ax)*(cz-az), v=(bz-az)*(x-ax)-(bx-ax)*(z-az);
        const w=twice-u-v;
        if (u<0 || v<0 || w<0) continue;
        const j=Math.floor(z)*51+Math.floor(x);
        const p=j+(x%1?1:0), q=j+(z%1?51:0);
        const y=(w*h[a]+u*h[b]+v*h[c])/twice;
        assert.ok(Math.abs(y-(h[p]+h[q])/2)<=2,'within two centimetres of the survey');
        assert.equal((w*paint(a)+u*paint(b)+v*paint(c))/twice,(paint(p)+paint(q))/2);
      }
    }
  }
  assert.equal(area,5000);
  for (let i=0; i<50; i++) {
    edge(i,i+1); edge(2551+i,2550+i);
    edge((i+1)*51,i*51); edge(i*51+50,(i+1)*51+50);
  }
  assert.equal(edges.size,0,'no holes or T junctions');
  return used;
}
const used=check(compact,h);
for (const n of [21*51+11,paint]) assert.ok(used.has(n),'preserve ridges and surface marks');

// Outside heights change the light on an otherwise level square.
const bank=new Int16Array(2601);
bank[21*51+19]=120;
assert.ok(check(tile(bank),bank).has(21*51+21),'keep the centre beside a sharp bank');

// Smooth and painted strips meet on every side of a large cell.
// The 4 m test must not accumulate two successive 2 cm errors.
const strip=new Int16Array(2601+326);
for (let i=0;i<2601;i++) {
  const x=i%51,z=i/51|0;
  strip[i]=Math.round(3*Math.sin(x*.84)+2*Math.cos(z*.61));
  if (x===12 || z===29) strip[2601+(i>>3)]|=(x===12?1:3)<<((i&7)*2);
}
check(tile(strip),strip);
const hump=new Int16Array(2601);
hump[4*51+4]=3;
assert.ok(check(tile(hump),hump).has(4*51+4),'keep a 3 cm rise inside a 4 m cell');

// A split outer leg also creates a sloping edge. Check halfway between
// metre samples, where the new edge crosses the metre grid.
function drawnCm(heights, x, z) {
  const { pos, idx } = tile(heights);
  for (let j = 0; j < idx.length; j += 3) {
    const a = 3*idx[j], b = 3*idx[j+1], c = 3*idx[j+2];
    const dx = x-pos[a], dz = z-pos[a+2];
    const u = pos[b]-pos[a], v = pos[b+2]-pos[a+2], p = pos[c]-pos[a], q = pos[c+2]-pos[a+2];
    const area = v*p-u*q, s = (dz*p-dx*q)/area, t = (dx*v-dz*u)/area;
    if (s >= 0 && t >= 0 && s+t <= 1)
      return 100*((1-s-t)*pos[a+1]+s*pos[b+1]+t*pos[c+1]);
  }
  assert.fail('missing edge');
}
// Each omitted sample is within 2 cm of the original plane, but
// connecting +2 to zero can pass 3 cm above two samples at -2.
for (const corner of [0, 2600]) for (const edge of [1,51]) {
  const slope = new Int16Array(2601);
  const step = corner ? -1 : 1;
  slope[corner+step*edge] = 2;
  slope[corner+step*(52-edge)] = slope[corner+step*52] = -2;
  const x = corner%51 + step*(edge === 1 ? .5 : 1);
  const z = Math.floor(corner/51) + step*(edge === 1 ? 1 : .5);
  assert.ok(Math.abs(drawnCm(slope,x,z)+2) <= 2.0001,'2 cm between adjacent samples');
}
// The pool stores two index ranges and only one set of vertices. Check
// the data actually seen by both ranges, including adjacent rough ground.
{
  const survey = new Int16Array(2601 + 326), rough = new Int16Array(2601);
  for (let i = 0; i < 2601; i++) {
    const x = i % 51, z = Math.floor(i / 51);
    survey[i] = x + 2*z;
    if (x >= 9 && x < 23) survey[2601 + (i >> 3)] |= 1 << ((i & 7) * 2);
    rough[i] = i % 2 ? 100 : 0;
  }
  const step = 11*51 + 11, ridge = 37*51 + 29;
  survey[step] += 6; survey[ridge] += 70;
  const patch = survey.slice(), ground = {
    pos: new Float32Array(101*101*3), col: new Float32Array(101*101*3), idx: new Uint16Array(60000),
  };
  const map = new Map([[0, survey], [2048, rough]]);
  const old = refineMeter(ground, map, 0, 0, 100, true);
  const pack = refineMeter(ground, map, 0, 0, 100, 'packed');
  const close = pack.meter.map(({first, end}) => old.idx.slice(first, end));
  const groundOnly = 60000 - map.size*150;
  const edges = pack.idx.slice(close.reduce((n, patch) => n + patch.length, groundOnly));
  assert.ok(edges.length);
  const bytes = old.idx.byteLength + old.pos.length / 3 * 32;
  const beforeUpload = pack.idx.byteLength + pack.pos.length / 3 * 32;
  const arrays = [pack.pos, pack.norm, pack.col];
  const gen = meterView(pack, true, true);
  let result, pauses = 0;
  while (!(result = gen.next()).done) pauses++;
  const { src, cut, bands } = result.value;
  assert.ok(pauses >= 2 && !pack.meter);
  assert.ok(src.byteLength + pack.pos.length / 3 * 32 <= bytes);
  assert.equal(pack.idx.length, bands.near);
  assert.equal(pack.idx.length, old.idx.length);
  // Fixed faces have their own bounds and offsets between the coarse
  // squares and the two survey patches, even in the distant view.
  assert.deepEqual(src.subarray(groundOnly,groundOnly+edges.length),edges);
  const box = new Float32Array(cut.buffer);
  let checked = 0;
  for (let o=0; o<cut.length-8*close.length; o+=8) {
    const first = cut[o+3], end = first+cut[o+7];
    if (first < groundOnly) continue;
    assert.equal(first,groundOnly+checked);
    assert.equal(bands.far[o/4+1],0);
    for (let i=first; i<end; i++) for (let j=0;j<3;j++) {
      const coord = pack.pos[3*src[i]+j];
      assert(coord>=box[o+j] && coord<=box[o+4+j]);
    }
    checked += end-first;
  }
  assert.equal(checked,edges.length);
  assert.ok(beforeUpload < bytes);
  assert.ok(src.byteLength + pack.pos.length / 3 * 23 <= beforeUpload);
  for (const [i, f] of ['pos','norm','col'].entries()) assert.equal(pack[f], arrays[i]);
  assert.deepEqual(survey, patch);
  // The helper drops unused coarse corners. Compare the full transfer
  // with the identical input grouped on the owning page. The single-
  // mesh path must see only the close faces, even when both are present.
  for (const hdr of [false, true]) {
    const base = {...ground,col:ground.col.slice()};
    if (hdr) base.col[0]=1.5;
    const job = await prepareMeter(base,map,0,0,100,'packed');
    const got = structuredClone(job.value,{transfer:job.move});
    assert.ok(job.move.every(b=>!b.byteLength));
    const mesh = refineMeter(base,map,0,0,100,'packed',undefined,false,true);
    const expected = meterView(mesh,false,!hdr).next().value;
    assert.deepEqual(got.idx,mesh.idx);
    assert.deepEqual(new Uint32Array(got.idx.buffer),expected.src);
    assert.deepEqual(got.bands,expected.bands);
    assert.deepEqual(got.cut,expected.cut);
    assert.equal(got.idx.length,got.bands.near);
    assert.equal(got.meter,null);
    assert.equal(got.bands.far.some(Boolean),!hdr);
    if (hdr) assert.equal(got.surveyRGB,undefined);
    else assert.deepEqual(got.surveyRGB,Uint8Array.from(mesh.col,c=>c*255+.5));
    assert.deepEqual(got.packed,packNormals(mesh.norm).next().value);
  }
  for (let j = 0; j < close.length; j++) {
    const o = cut.length - (close.length - j)*8;
    assert.equal(cut[o+7], close[j].length);
    for (let i = 0; i < close[j].length; i++) {
      const a = close[j][i]*3, b = src[cut[o+3] + i]*3;
      for (const key of ['pos','col','norm'])
        for (let k = 0; k < 3; k++) assert.equal(old[key][a+k], pack[key][b+k]);
    }
  }
  const [start, count, , skipped] = bands.far.slice(-4);
  assert.equal(start, bands.near);
  assert.equal(start + count, src.length);
  assert.ok(count && count < close[0].length);
  assert.equal(skipped, 0, 'a rough patch needs no second copy');
  const far = check({ idx: src.subarray(start).map(i => 36 + pack.pos[i*3] + 51*pack.pos[i*3+2]) }, survey);
  assert.ok(far.has(step) && far.has(ridge));
  for (let z = 0; z <= 50; z++) for (const x of [8,9,22,23]) assert.ok(far.has(z*51+x), 'keep the paint boundary');
  // A 10 cm corrugation needs every near vertex. Even if a distant
  // version would be much cheaper to draw, it cannot grow this tile.
  const ripple = Int16Array.from(rough, cm => cm / 10);
  const tight = refineMeter(ground, new Map([[0, ripple]]), 0, 0, 100, 'packed');
  const beforeBytes = tight.idx.byteLength + tight.pos.length / 3 * 32;
  const only = meterView(tight, false, true).next().value;
  // A triangular face on each metre of two exposed edges.
  assert.equal(only.bands.near, 60000 - 150 + 15000 + 2*50*3);
  assert.ok(!only.bands.far.some(Boolean));
  assert.equal(only.src.byteLength + tight.pos.length / 3 * 32, beforeBytes);

  // On a full grid the distant view has its own tolerance. Protect a
  // 3 cm step on uniform paving and a 13 cm ridge on unmarked ground.
  const fullGrid = new Map();
  for (let z = 0; z < 4; z++) for (let x = 0; x < 6; x++) fullGrid.set(x * 2048 + z, new Int16Array(2601 + 326));
  fullGrid.get(0).fill(0x5555, 2601);
  fullGrid.get(0)[step] = 3;
  fullGrid.get(2048)[ridge] = 13;
  // A phone can use the same batched renderer. Its packed layout and
  // distance bands must survive even when the survey crosses the threshold.
  const low = refineMeter(ground, fullGrid, 0, 0, 100, 'packed', null, true);
  const original = refineMeter(ground, fullGrid, 0, 0, 100, 'packed');
  assert.equal(low.fullMeter, false);
  assert.equal(low.meter.length, fullGrid.size);
  assert.deepEqual(low.idx, original.idx);
  assert.deepEqual(low.pos, original.pos);
  assert.deepEqual(meterView(low, false, true).next().value, meterView(original, false, true).next().value);
  const small = new Map(fullGrid);
  small.delete(0);
  assert.ok(!refineMeter(ground, small, 0, 0, 100, false, null, true).meter);
  const deck = refineMeter(ground, fullGrid, 0, 0, 100, false, null, true);
  assert.equal(deck.fullMeter, true);
  // A worker upload may compact the arrays independently of the full-grid view switch.
  const prepared = await prepareMeter(ground, fullGrid, 0, 0, 100, false, null, true);
  const transferred = structuredClone(prepared.value, { transfer: prepared.move });
  assert.equal(transferred.fullMeter, true);
  const source = deck.meter;
  const distant = meterView(deck, false, true).next().value;
  assert.deepEqual(transferred.bands, distant.bands);
  assert.deepEqual(transferred.cut, distant.cut);
  assert.deepEqual(new Uint32Array(transferred.idx.buffer), distant.src);
  for (const [key, mark] of [[0, step], [2048, ridge]]) {
    const i = source.findIndex(p => p.h === fullGrid.get(key));
    assert.ok(i >= 0);
    const o = (distant.bands.start + i * distant.bands.stride) / 4;
    const a = distant.bands.far[o], n = distant.bands.far[o + 1];
    assert.ok(n > 0 && n < 15000);
    const idx = distant.src.subarray(a, a + n).map(v => 36 + v - source[i].base);
    assert.ok(check({ idx }, fullGrid.get(key)).has(mark));
  }
}
// The end points can all be within 2 cm while the middle of a new
// diagonal is 3 cm high. Exercise both turns at each end of the patch.
for (const [i,high,low] of [[0,51,1], [2,1,51], [48*51+48,53,103], [48*51+2,103,53]]) {
  const bend = new Int16Array(2601);
  bend[i+high] = 2;
  bend[i+low] = bend[i+52] = -2;
  assert.ok(tile(bend).idx.includes(36+i+52), 'keep the centre near a split edge');
}

// The renderer may drop unused samples. Compare the attributes of every
// indexed corner in order, including partial tiles and large index offsets.
const size = 40, coarse = (size+1)**2;
const land = {
  pos: new Float32Array(3*coarse), norm: new Float32Array(3*coarse),
  col: new Float32Array(3*coarse), idx: new Uint16Array(size*size*6),
};
for (let i=0; i<land.col.length; i++) land.col[i]=(i%37)/36;
for (let i=0; i<land.idx.length; i++) land.idx[i]=i%coarse;
const patches=new Map();
for (let z=0; z<8; z++) for (let x=0; x<8; x++) {
  if ((x+z)%7===0) continue;
  const patch=h.slice();
  if (x%2) for (let k=0; k<2601; k++) patch[k]+=k%3*7;
  patches.set((x-20)*2048+z+20,patch);
}
const build=mode=>refineMeter(land,patches,-1000,1000,size,mode);
const reference=build(true), packed=build('packed');
assert.ok(packed.pos.length<reference.pos.length*.8,'omit unused survey vertices on mobile');
assert.equal(packed.idx.length,reference.idx.length);
// The worker can discard unreferenced coarse samples too. Its local
// offsets fit 16 bits even when the final vertex indices do not.
const upload=refineMeter(land,patches,-1000,1000,size,true,undefined,false,true);
const seen = new Set(), samples = new Set();
assert.equal(upload.idx.length,reference.idx.length);
assert.ok(upload.pos.length<packed.pos.length,'drop only unused coarse samples on upload');
for (const mesh of [packed,upload]) for (const part of ['pos','col','norm','idx'])
  assert.equal(mesh[part].byteLength,mesh[part].buffer.byteLength,'no unused allocation');
for (let i=0; i<packed.idx.length; i++) {
  const a=packed.idx[i], b=reference.idx[i];
  assert.ok(a>=0 && a<packed.pos.length/3);
  if (a>=coarse) seen.add(a);
  samples.add(b);
  const c=upload.idx[i];
  for (const part of ['pos','norm','col']) for (let k=0; k<3; k++) {
    assert.equal(packed[part][a*3+k],reference[part][b*3+k]);
    assert.equal(upload[part][c*3+k],reference[part][b*3+k]);
  }
}
assert.equal(upload.pos.length/3,samples.size);
assert.equal(new Set(upload.idx).size,samples.size);
assert.ok(seen.size>65535);
assert.equal(seen.size,packed.pos.length/3-coarse);
assert.equal(refineMeter(land,null,0,0,size,'packed'),land);
// Resolve every index back to its original attributes after the same
// visibility grouping the WebGL pool used to do on the game thread.
for (const low of [false,true]) {
  const source = low ? compact : full;
  const [order,cut] = runs(source.pos,source.idx,true,false).next().value;
  const job = await prepareMeter(base,new Map([[0,h]]),0,0,5,low);
  assert.equal(job.__give,true);
  const mesh = structuredClone(job.value,{transfer:job.move});
  assert.ok(job.move.every(b=>!b.byteLength),'worker transferred all buffers');
  assert.deepEqual(mesh.cut,cut);
  assert.deepEqual(mesh.packed,packNormals(mesh.norm).next().value);
  assert.equal(mesh.idx.length,order.length);
  for (const key of ['pos','norm','col','idx','cut','packed'])
    assert.equal(mesh[key].byteLength,mesh[key].buffer.byteLength,key);
  if (low) {
    assert.equal(mesh.pos.length/3,used.size);
    assert.ok(mesh.pos.byteLength < compact.pos.byteLength*.4);
  } else {
    assert.deepEqual(mesh.idx,order);
    assert.deepEqual(mesh.pos,full.pos);
  }
  for(let t=0;t<order.length;t++) for(const key of ['pos','norm','col']) for(let k=0;k<3;k++)
    assert.equal(mesh[key][mesh.idx[t]*3+k],source[key][order[t]*3+k]);
}
// No Worker, as on a blocked page. The old sliced path still has its data.
try {
  globalThis.document = {};
  const lake = { idx:new Uint16Array([0,1,2]) };
  const work = drawMeter({...base,lake},new Map([[0,h]]),0,0,5,true);
  let near = true;
  const stale = drawMeter(base,new Map([[0,h]]),0,0,5,true,()=>near);
  const revisit = drawMeter(base,new Map([[0,h]]),0,0,5,false,()=>true);
  near = false;
  const local = await work;
  assert.equal(await stale,null,'do not start work for a retired tile');
  assert.deepEqual(await revisit,full);
  assert.equal(local.lake,lake);
  assert.deepEqual(local,{...compact,lake});
  assert.deepEqual(h,before);
} finally { delete globalThis.document; }
console.log('[PASS] Same indexed terrain in both profiles, transferred buffers and local fallback');

// A 50 m square inside a 150 m tile, with a lower (or higher)
// coarse mesh on every side. The step is a vertical face, never a
// triangle through which a walker can see the underside of the road.
const field = {
  pos: new Float32Array(16*16*3), col: new Float32Array(16*16*3),
  norm: new Float32Array(16*16*3), idx: new Uint16Array(15*15*6)
};
for (let k=0;k<256;k++) {
  field.pos[3*k]=k%16*10;
  field.pos[3*k+2]=Math.floor(k/16)*10;
  field.norm[3*k+1]=1;
}
function cut(survey,mode) {
  return refineMeter(field, new Map([[2049,survey]]), 0, 0, 15, mode);
}
function walls(m) {
  const first=m.norm.findIndex((y,k)=>k%3===1 && y===0);
  assert.ok(first>0);
  const n=m.idx.findIndex(i=>i*3>=first-1);
  assert.ok(n>0 && !(n%3));
  let area=0;
  const sides=new Set();
  for (let k=n;k<m.idx.length;k+=3) {
    const a=3*m.idx[k], b=3*m.idx[k+1], c=3*m.idx[k+2];
    const {pos:p,norm:v}=m;
    const ux=p[b]-p[a], uy=p[b+1]-p[a+1], uz=p[b+2]-p[a+2];
    const vx=p[c]-p[a], vy=p[c+1]-p[a+1], vz=p[c+2]-p[a+2];
    assert.equal(Math.abs(uz*vx-ux*vz),0);
    const normal=(uy*vz-uz*vy)*v[a]+(ux*vy-uy*vx)*v[a+2];
    assert.ok(normal>0,'non-empty face visible from the lower side');
    area+=normal/2;
    sides.add([v[a],v[a+2]].join());
  }
  return { count:(m.idx.length-n)/3, area, sides:sides.size };
}
for (const height of [200,-200]) {
  const square=new Int16Array(2601).fill(height);
  for (const mode of [false,true,'packed']) {
    const m=cut(square,mode);
    assert.deepEqual(walls(m),{count:400,area:400,sides:4});
    const k=m.pos.length-408*3;
    assert.equal(m.norm[k+2],-Math.sign(height),'north face points towards lower ground');
    assert.equal(m.pos[k+1],height/100);
  }
}
const saddle=new Int16Array(2601);
saddle[24]=100; saddle[25]=-100;
for(const mode of [false,'packed']){
  const m=cut(saddle,mode);
  assert.deepEqual(walls(m),{count:4,area:1.5,sides:2});
  assert.ok(m.pos.includes(74.5),'split where the profiles cross');
}
// Sub-centimetre rounding between two 10 m posts should not add
// thousands of almost flat faces or change the measured samples.
const slope=new Int16Array(2601);
for(let x=0;x<=50;x++) {
  const value=Math.max(0,1-Math.abs(x-20)/10)*3;
  slope[x]=Math.round(value);
}
field.pos[3*(5*16+7)+1]=.03;
const rendered=cut(slope,false);
assert.equal(rendered.idx.length,field.idx.length+14850);
assert.ok(Math.abs(rendered.pos[3*(256+11)+1]-.003)<1e-6);
assert.equal(slope[11],0);
console.log('[PASS] Mobile survey mesh, paving, winding and all metre seams');

// The worker only needs the measured side, including the very last post.
// Never clone other patches or borrow a view of their complete buffer.
for (const vertical of [false,true]) {
  const x=-1, z=3, key=(x*20+(vertical?0:19))*2048+z*20+(vertical?19:0);
  const data=Int16Array.from({length:2601+326},(_,i)=>i-100);
  const link=key=>({grid:new Int16Array(101),fine:new Map([[key,data],[1234,new Int16Array(2601)]])});
  const rims=[{x,z,vertical,from:link(vertical?key-2048:key),to:link(vertical?key:key-1)}];
  const job=structuredClone(rimLines(rims));
  assert.equal(rimLines(job),job);
  assert.equal(rims[0].from.fine.size,2);
  for(const side of ['from','to']) {
    const rim=job[0][side];
    assert.equal(rim.fine,undefined);
    assert.equal(rim.lines.filter(Boolean).length,1);
    const row=rim.lines[19];
    assert.equal(row.buffer.byteLength,102);
    for (let j=0;j<=50;j++) {
      const i=vertical ? 51*j+(side==='from'?50:0) : j+(side==='from'?0:2550);
      assert.equal(row[j],data[i]);
    }
  }
}
console.log('[PASS] Send only the 51 touching heights of each neighbouring patch');
