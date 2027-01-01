// NGII HD Map via VWorld WFS, KOGL Type 1. Run from repo root with the
// local NGII snapshot in raw/ngii-hdmap. No raw JSON goes into the app.
// Each feature is owned by ONE 2 km tile. A 40 m query halo covers
// segment endpoints and oriented box corners on the adjacent tile.
import fs from 'node:fs';
import path from 'node:path';
import { gunzipSync } from 'node:zlib';
import { createHash } from 'node:crypto';
const input = process.argv[2] || 'raw/ngii-hdmap';
const output = process.argv[3] || 'public/data/hd';
const O = JSON.parse(fs.readFileSync('public/chunks/manifest.json')).origin;
const xy = ([lon,lat]) => [(lon-O.lon)*O.kx,(O.lat-lat)*O.kz];
const layers = ['stops','signals','bumps','crossings','links','lanes'];
const tiles = new Map(), regions = {}, inputs = {};
const tileSize = 2000, widths = [4,3,5,5,6,6];
let totals;
function emit(layer,x,z,values) {
  if (!Number.isFinite(x+z) || Math.abs(x)>500000 || Math.abs(z)>650000) return;
  const tx = Math.floor(x/tileSize), tz = Math.floor(z/tileSize), id = tx+'_'+tz;
  if (!tiles.has(id)) tiles.set(id,layers.map(()=>new Set()));
  const loc = (x,z) => [Math.round((x-tx*tileSize)*10),Math.round((z-tz*tileSize)*10)];
  const [a,b,c,d,...rest] = values;
  const row = layer===0 || layer>=4 ? [...loc(a,b),...loc(c,d),...rest] : [...loc(x,z),...values];
  if (row.some(v=>!Number.isInteger(v)||Math.abs(v)>32767)) return;
  const rows = tiles.get(id)[layer], n=rows.size;
  rows.add(row.join(','));
  if (rows.size>n) totals[layers[layer]]++;
}

// Min-area enclosing rectangle around each surveyed crossing / bump. Use
// its short axis as the direction of travel, avoid inferring it from ring order.
function box(ring,layer) {
  const pts=ring.map(xy);
  let best=Infinity, out;
  for (let i=1; i<pts.length; i++) {
    const [x,z]=pts[i-1], dx=pts[i][0]-x, dz=pts[i][1]-z, d=Math.hypot(dx,dz);
    if (d<.25) continue;
    let ux=dx/d, uz=dz/d, lo=Infinity, hi=-Infinity, left=Infinity, right=-Infinity;
    for (const [a,b] of pts) {
      const s=(a-x)*ux+(b-z)*uz, l=(b-z)*ux-(a-x)*uz;
      lo=Math.min(lo,s); hi=Math.max(hi,s); left=Math.min(left,l); right=Math.max(right,l);
    }
    const w=right-left, h=hi-lo;
    if (w*h>=best) continue;
    best=w*h;
    const cx=x+(lo+hi)*ux/2-(left+right)*uz/2, cz=z+(lo+hi)*uz/2+(left+right)*ux/2;
    if (w<h) [ux,uz]=[-uz,ux];
    out=[cx,cz,ux,uz,Math.max(w,h),Math.min(w,h)];
  }
  if (!out) return;
  const [x,z,ux,uz,w,h]=out;
  if (w>64 || w<2 || h>(layer===2?6:16) || h<(layer===2?.35:1.4)) return;
  emit(layer,x,z,[Math.round(Math.atan2(uz,ux)*10000),Math.round(w*5),Math.round(h*5)]);
}

// Split at the largest perpendicular error, retaining endpoints, bends and
// direction. Also split long straight runs so spatial queries remain local.
function lines(line,layer,attr) {
  if (line.length<2) return;
  const p=line.map(xy), stack=[0,p.length-1], tol=layer===5?.095:.24;
  while (stack.length) {
    const j=stack.pop(), i=stack.pop(), [x,z]=p[i], [a,b]=p[j];
    const dx=a-x, dz=b-z, d=Math.hypot(dx,dz);
    if (!Number.isFinite(d)) continue;
    if (!layer) {
      if (d>=1 && d<=52) emit(0,(x+a)/2,(z+b)/2,[x,z,a,b]);
      continue;
    }
    let mid=-1, err=tol*tol;
    for (let k=i+1;k<j;k++) {
      const u=p[k][0]-x,v=p[k][1]-z,t=Math.max(0,Math.min(1,(u*dx+v*dz)/(d*d||1)));
      const e=(u-t*dx)**2+(v-t*dz)**2;
      if (e>err) { mid=k; err=e; }
    }
    if (mid>=0) { stack.push(mid,j,i,mid); continue; }
    if (d<.3 || (d>100 && j===i+1)) continue;
    const n=Math.ceil(d/40);
    for (let k=0;k<n;k++) emit(layer,x+dx*(k+.5)/n,z+dz*(k+.5)/n,
      [x+dx*k/n,z+dz*k/n,x+dx*(k+1)/n,z+dz*(k+1)/n,...attr]);
  }
}
function ingest(file) {
  const gz=fs.readFileSync(path.join(input,file));
  inputs[file]=createHash('sha256').update(gz).digest('hex');
  const {features,layer,source}=JSON.parse(gunzipSync(gz));
  if (source!=='vworld-wfs-hdmap' || !features?.length) throw Error('Invalid collection '+file);
  console.log(file,features.length);
  const region=file.split('-'+layer+'-')[0];
  totals=regions[region] ??= Object.fromEntries(layers.map(k=>[k,0]));
  for (const {properties:p,geometry:g} of features) {
    if (!g) continue;
    const a=g.coordinates;
    if (layer==='signals' && g.type==='Point') emit(1,...xy(a),[+p.type]);
    if (layer==='links' || layer==='surfaceLines') {
      const isLink=layer==='links', kind=+p.kind;
      if (isLink ? +p.roadtype!==1 || ![1,6].includes(+p.linktype) : ![501,503,530].includes(kind)) continue;
      if (!isLink && kind!==530 && ![111,112,121,122,123,124,211,212,221,222,223,224].includes(+p.type)) continue;
      const attr=isLink ? [+p.laneno||0,+p.maxspeed||0] : [kind,+p.type];
      for (const line of g.type==='MultiLineString'?a:[a]) lines(line,isLink?4:kind===530?0:5,attr);
    }
    if (layer==='speedBumps' || (layer==='surfaceMarks' && +p.kind===5321 && +p.type===5)) {
      for (const poly of g.type==='MultiPolygon'?a:[a]) if (poly[0]) box(poly[0],layer==='speedBumps'?2:3);
    }
  }
}
// Observations in overlapping regions belong to the first input that
// contributed them. Preserve order on a rebuild from the checked-in ledger.
// For append-only updates reuse only byte-verified source and tile revisions.
const order = path.join(output,'sources.json');
const prior = fs.existsSync(order) ? JSON.parse(fs.readFileSync(order)) : null;
const files = fs.readdirSync(input).sort().filter(f=>/-(surfaceLines|surfaceMarks|signals|links|speedBumps)-\d+\.geojson\.gz$/.test(f));
if (process.argv.includes('--extend')) {
  if (!prior) throw Error('No prior tiles to extend');
  Object.assign(regions,prior.regions);
  for (const [file,hash] of Object.entries(prior.inputs)) {
    if (!files.includes(file) || createHash('sha256').update(fs.readFileSync(path.join(input,file))).digest('hex')!==hash)
      throw Error('Changed input, rebuild from scratch: '+file);
    inputs[file]=hash;
  }
  const index = JSON.parse(fs.readFileSync(path.join(output,'index.json')));
  for (const [id,rev] of Object.entries(index)) {
    if (!/^-?\d+_-?\d+$/.test(id)) throw Error('Invalid tile ID');
    const buf=fs.readFileSync(path.join(output,id+'.bin'));
    if (buf.toString('ascii',0,4)!=='HDR1' || createHash('sha256').update(buf).digest('hex').slice(0,10)!==rev)
      throw Error('Corrupt HD tile '+id);
    let o=28;
    tiles.set(id,widths.map((width,i)=>{
      const rows=new Set();
      for (let n=buf.readUInt32LE(4+i*4);n>0;n--) {
        const row=[];
        for (let j=0;j<width;j++,o+=2) row.push(buf.readInt16LE(o));
        rows.add(row.join(','));
      }
      return rows;
    }));
    if (o!==buf.length) throw Error('Invalid tile length '+id);
  }
}
for (const file of new Set([...Object.keys(prior?.inputs||{}),...files])) {
  if (files.includes(file) && !inputs[file]) ingest(file);
}
if (!tiles.size) throw Error('No HD road observations');
fs.mkdirSync(output,{recursive:true});
let bytes=0, peak=0;
const index={};
for (const [id,groups] of tiles) {
  const buf=Buffer.alloc(28+groups.reduce((s,r,i)=>s+2*r.size*widths[i],0));
  buf.write('HDR1');
  let o=28;
  groups.forEach((rows,i)=>{
    buf.writeUInt32LE(rows.size,4+i*4);
    for (const row of rows) for (const v of row.split(',')) { buf.writeInt16LE(+v,o); o+=2; }
  });
  bytes+=o; peak=Math.max(peak,o);
  index[id]=createHash('sha256').update(buf).digest('hex').slice(0,10);
  fs.writeFileSync(path.join(output,id+'.bin'),buf);
}
fs.writeFileSync(path.join(output,'index.json'),JSON.stringify(index)+'\n');
fs.writeFileSync(path.join(output,'sources.json'),JSON.stringify({source:'NGII HD Map via VWorld WFS, KOGL Type 1',regions,inputs},null,2)+'\n');
console.table(regions);
console.log({tiles:tiles.size,bytes,peak});
