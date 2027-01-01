#!/usr/bin/env node
// Read-only successor to Claude's expressway bridge draft a7d51fcb69adf645b223915055e8526c2b6fe86b.
// Compare deck extents here. audit-expressways.mjs measures the current worker's grades. Output goes to stdout only.
// The ODbL crossing subset kept by fix-stream-crossings covers selected dips. An untagged stretch
// of a known segment is a review hint. Missing segments and point-only joint tags prove no extent.
// 읽기 전용. 가공된 OSM 구간과 명시 고가의 차이를 찾는다. 기준선과 이음점만으로 지상 도로로 판정하지 않는다.
// node scripts/realign-expressway-bridges.mjs [--near=lat,lon,metres] [--top=10 | --geojson]
import { readFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
import { parseArgs } from 'node:util';
import {
  decodeChunk, decodeTerrainTile, quadH, quadFlip, TERRAIN_TILE_SIZE,
  RFLAG_BRIDGE, RFLAG_EXPLICIT, RFLAG_LAYER_MASK, RFLAG_LAYER_SHIFT, RFLAG_CONT0, RFLAG_CONT1,
} from '../src/chunk-decode.js';
import { WORKER_TABLES } from '../src/worker-tables.js';
import { bridgeSurfaceAt, setHanBridgePacked } from '../src/han-geo.js';

const STEP = 2, MIN_RUN = 30, ZONE = 12, R = 3.5, CELL = 40;
const round2 = x => +x.toFixed(2);
const gridKey = (x,z) => Math.floor(x/CELL)+','+Math.floor(z/CELL);
const distance = (a,b) => Math.hypot(b[0]-a[0], b[1]-a[1]);

// Insert every touched grid cell, including grazing hits at corners and negative coordinates.
// The hash is only a broad phase. Distance, direction and bridge fractions use the original line.
function index() {
  const cells = new Map();
  function add([x,z], [x1,z1], pad, data, filter) {
    const dx=x1-x, dz=z1-z, length=Math.hypot(dx,dz);
    if (!Number.isFinite(length) || Math.max(Math.abs(x),Math.abs(z),Math.abs(x1),Math.abs(z1))>100000)
      throw Error('invalid Seoul line');
    if (!length) return;
    const seg={x,z,dx,dz,length,data};
    for (let i=Math.floor((Math.min(x,x1)-pad)/CELL); i<=Math.floor((Math.max(x,x1)+pad)/CELL); i++)
      for (let j=Math.floor((Math.min(z,z1)-pad)/CELL); j<=Math.floor((Math.max(z,z1)+pad)/CELL); j++) {
        const k=i+','+j;
        if (filter && !filter.has(k)) continue;
        if (!cells.has(k)) cells.set(k,[]);
        cells.get(k).push(seg);
      }
  }
  return {cells,add,at:(x,z)=>cells.get(gridKey(x,z)) || []};
}

function lines(paths,pad) {
  const grid=index();
  for (const {points, ...meta} of paths) {
    const d=[0];
    for (let i=1; i<points.length; i++) d.push(d[i-1]+distance(points[i-1],points[i]));
    for (let i=1; i<points.length; i++)
      grid.add(points[i-1],points[i],pad,{...meta,start:d[i-1],length:d.at(-1)});
  }
  return grid;
}

// Any matching bridge tag wins over a closer untagged line. Use a 2 m tag buffer as at deck joints.
// Splitting at a change of source ID avoids stitching together the two sides of a junction.
function classify(zone,osm,x,z,ux,uz) {
  let name, id, nearest=ZONE, best=R;
  for (const grid of [zone,osm]) {
    for (const s of grid.at(x,z)) {
      if (Math.abs(ux*s.dx+uz*s.dz) < .85*s.length) continue;
      const projection=((x-s.x)*s.dx+(z-s.z)*s.dz)/s.length;
      const along=Math.max(0,Math.min(s.length,projection));
      const t=along/s.length, dist=Math.hypot(s.x+t*s.dx-x,s.z+t*s.dz-z);
      const w=s.data;
      if (grid===zone) {
        if (dist<nearest) { nearest=dist; name=w.name; }
      } else if (dist<R) {
        const station=w.start+along;
        if (w.br.some(([a,b])=>station>=a*w.length-STEP && station<=b*w.length+STEP))
          return {name,tagged:true};
        // A bend can project onto an interior vertex. Do not extrapolate past a source endpoint.
        if (w.start===0 && projection < -1e-7 || w.start+s.length===w.length && projection>s.length+1e-7) continue;
        if (dist<best) { best=dist; id=w.id; }
      }
    }
    if (name===undefined) return {};
  }
  return {name,id};
}

// Inclusive at vertices, unlike the draft's strict interior check on re-sampled chords.
function touchesGround([x,z],[x1,z1],s) {
  const dx=x1-x, dz=z1-z, u=s.x-x, v=s.z-z, det=dx*s.dz-dz*s.dx;
  if (Math.abs(det)<1e-9) {
    if ((!dx && !dz) || Math.abs(u*dz-v*dx)>1e-8) return false;
    const len=dx*dx+dz*dz, a=u*dx+v*dz, b=a+s.dx*dx+s.dz*dz;
    return Math.max(a,b)>=0 && Math.min(a,b)<=len;
  }
  const t=(u*s.dz-v*s.dx)/det, q=(u*dz-v*dx)/det;
  return t>=-1e-8 && t<=1+1e-8 && q>=-1e-8 && q<=1+1e-8;
}

// --near selects complete ribbons. Never turn the search boundary into a fake deck end.
function nearRoad(p,[x,z],radius) {
  for (let i=2; i<p.length; i+=2) {
    const u=x-p[i-2], v=z-p[i-1], dx=p[i]-p[i-2], dz=p[i+1]-p[i-1];
    const t=Math.max(0,Math.min(1,(u*dx+v*dz)/(dx*dx+dz*dz || 1)));
    if (Math.hypot(u-t*dx,v-t*dz)<=radius) return true;
  }
  return false;
}

function samples(road,zone,osm) {
  const p=road.pts, out=[];
  let start=0;
  for (let i=2; i<p.length; i+=2) {
    const x=p[i-2], z=p[i-1], dx=p[i]-x, dz=p[i+1]-z, len=Math.hypot(dx,dz);
    if (!len) continue;
    const n=Math.ceil(len/STEP), ux=dx/len, uz=dz/len;
    for (let j=0; j<=n; j++) {
      const a=x+dx*j/n, b=z+dz*j/n;
      out.push({p:[a,b],d:j===n?start+len:start+len*j/n,ux,uz,...classify(zone,osm,a,b,ux,uz)});
    }
    start+=len;
  }
  return out;
}

function inspect(road, points, a, b, ground, {terrain, han, caps, air, groundJoints}) {
  const reasons=new Set(), endCaps=[], joints=[];
  const tier=(road.flags & RFLAG_LAYER_MASK) >>> RFLAG_LAYER_SHIFT;
  if (tier) reasons.add('upper-tier');
  for (const [end,bit,remain] of [[points[0],RFLAG_CONT0,points[a].d],
    [points.at(-1),RFLAG_CONT1,points.at(-1).d-points[b].d]]) {
    const [x,z]=end.p, key=Math.round(x)+','+Math.round(z);
    const cap=caps[Math.round(x/4)+','+Math.round(z/4)] ?? null;
    const joint=air.has(key)?'air':groundJoints.has(key)?'ground':null;
    endCaps.push(cap);
    joints.push(joint);
    // Do not interpret a capped CONT end as a free-standing 6.5 m deck.
    if (remain<1e-6) {
      if (joint==='air') reasons.add('air-joint');
      if (cap===0) reasons.add('graded-landing');
      else if (road.flags & bit) reasons.add('continuation');
    } else if (remain<15) reasons.add('short-stub');
    // build-deck-ends uses 5% along the deck chain. Flag a short approach even if
    // there is no baked cap and only a nominal layer height is available.
    if (cap!=null && cap>remain*.05+.05) reasons.add('ramp-cap');
    if (cap==null && remain>0 && (road.flags & bit) && WORKER_TABLES[17][1][tier]>remain*.05+.05)
      reasons.add('short-approach');
  }
  let peak=0;
  const profile=[], halfSteps=Math.max(1,Math.ceil(road.w/10));
  for (let i=a; i<=b; i++) {
    const {p:[x,z],d,ux,uz}=points[i];
    if (i<b && ground.at(x,z).some(s=>touchesGround(points[i].p,points[i+1].p,s))) reasons.add('ground-contact');
    for (let j=-halfSteps; j<=halfSteps; j++) {
      const off=road.w*j/(2*halfSteps);
      const u=x-off*uz,v=z+off*ux;
      if (han(u,v)!=null) reasons.add('han-profile');
      const sample=terrain(u,v);
      if (!sample || !Number.isFinite(sample.h)) reasons.add('missing-terrain');
      else if (sample.water) reasons.add('waterside');
      if (!j) profile.push([d,sample?.h]);
    }
  }
  // Terrain under the game centreline, not a current or proposed road elevation.
  for (let i=0,j=1; i<profile.length; i++) {
    while (j<profile.length && profile[j][0]-profile[i][0]<9) j++;
    if (j===profile.length) break;
    const slope=Math.abs(profile[j][1]-profile[i][1])/(profile[j][0]-profile[i][0]);
    if (Number.isFinite(slope)) peak=Math.max(peak,slope);
  }
  if (peak>.08) reasons.add('steep-terrain');
  const maxTerrainGradePct=reasons.has('missing-terrain')?null:round2(peak*100);
  return {status:reasons.size?'protected':'review',guards:[...reasons].sort(),maxTerrainGradePct,tier,endCaps,joints};
}

export function preview({ways,segments,origin,chunks,near,...ctx}) {
  const zone=lines(ways.map(w=>({points:w.p,name:w.n || 'link'})),ZONE);
  const {kx,kz,lat,lon}=origin;
  const xz=([lo,la])=>[(lo-lon)*kx,(lat-la)*kz];
  const ll=([x,z])=>[+(lon+x/kx).toFixed(7),+(lat-z/kz).toFixed(7)];
  const ref=[];
  for (const s of segments) {
    if (!['motorway','trunk','primary'].includes(s.c) || !s.br.length) continue;
    if (!s.id || !s.br.every(([a,b])=>Number.isFinite(a) && Number.isFinite(b) && a>=0 && b<=1 && a<b)) throw Error('invalid bridge extent');
    ref.push({points:s.pts.map(xz),br:s.br,id:s.id});
  }
  const osm=lines(ref,R), ground=index(), decks=new Map();
  const centre=near && xz([near[1],near[0]]);
  for (const {file,roads} of chunks) for (const [i,r] of roads.entries()) {
    const f=r.flags, p=r.pts;
    if (r.c>5 || p.length<4) continue;
    if (!(f & RFLAG_BRIDGE)) {
      for (let j=2; j<p.length; j+=2)
        ground.add([p[j-2],p[j-1]],[p[j],p[j+1]],STEP,null,osm.cells);
    } else if (r.c<=2 && (f & RFLAG_EXPLICIT) && (f & RFLAG_LAYER_MASK)!==RFLAG_LAYER_MASK) {
      if (near && !nearRoad(p,centre,near[2])) continue;
      // Identical ribbons can occur in adjacent chunks. Retain every locator, count the line once.
      const key=[r.c,r.w,f,...p].join(',');
      if (!decks.has(key)) decks.set(key,{road:r,locations:[]});
      decks.get(key).locations.push(file+'#'+i);
    }
  }
  const features=[], summary={inZoneM:0,taggedM:0,unknownM:0,outsideTagM:0,shortM:0,review:0,protected:0};
  for (const {road,locations} of decks.values()) {
    const points=samples(road,zone,osm);
    let start=-1;
    function finish(end) {
      if (start<0) return;
      const a=start, b=end, length=points[b].d-points[a].d;
      start=-1;
      if (length<MIN_RUN-1e-7) { summary.shortM+=length; return; }
      const props=inspect(road,points,a,b,ground,ctx);
      summary[props.status]++;
      const path=points.slice(a,b+1).filter((p,i)=>!i || p.d>points[a+i-1].d);
      features.push({type:'Feature',properties:{
        ...props,name:points[a].name,segment:points[a].id,locations,flags:road.flags,
        fromM:round2(points[a].d),toM:round2(points[b].d),lengthM:round2(length),
      },geometry:{type:'LineString',coordinates:path.map(s=>ll(s.p))}});
    }
    for (let i=1; i<points.length; i++) {
      const a=points[i-1], b=points[i], len=b.d-a.d;
      if (!len && a.id===b.id) continue;
      if (a.name===undefined || b.name===undefined) {
        finish(i-1);
        continue;
      }
      summary.inZoneM+=len;
      if (a.id && a.id===b.id) {
        summary.outsideTagM+=len;
        if (start<0) start=i-1;
      } else {
        finish(i-1);
        if (a.tagged && b.tagged) summary.taggedM+=len;
        else summary.unknownM+=len;
      }
    }
    finish(points.length-1);
  }
  features.sort((a,b)=>a.properties.guards.length-b.properties.guards.length || b.properties.lengthM-a.properties.lengthM);
  for (const k of Object.keys(summary)) summary[k]=round2(summary[k]);
  return {type:'FeatureCollection',source:'Overture Maps, OpenStreetMap contributors (ODbL), selected stream crossings',
    note:'Outside known bridge tags on selected segments. Coverage is partial. Review manually. No road changes.',summary,features};
}

const read=file=>readFileSync(new URL('../'+file,import.meta.url));
const json=file=>JSON.parse(read(file));
const bin=name=>read('public/chunks/'+name);
function* chunks(manifest) {
  for (const key of Object.keys(manifest.chunks).sort()) {
    if (!/^-?\d+,-?\d+$/.test(key)) throw Error('invalid chunk key');
    const file='c_'+key.replace(',','_')+'.bin', ch=decodeChunk(bin(file));
    if (key!==ch.tx+','+ch.tz) throw Error('bad chunk '+file);
    yield {file,roads:ch.roads};
  }
}

function terrainAt(names) {
  const tiles=new Map();
  return (x,z)=>{
    const tx=Math.floor(x/TERRAIN_TILE_SIZE), tz=Math.floor(z/TERRAIN_TILE_SIZE), k=tx+','+tz;
    if (!names.has(k)) return null;
    if (!tiles.has(k)) tiles.set(k,decodeTerrainTile(bin('height_'+tx+'_'+tz+'.bin'),true));
    const {x0,z0,n,cell,heights:H,cover:C}=tiles.get(k);
    const u=(x-x0)/cell, v=(z-z0)/cell, i=Math.floor(u), j=Math.floor(v), q=j*n+i;
    if (!(i>=0 && j>=0 && i+1<n && j+1<n)) return null;
    const corners=[q,q+1,q+n,q+n+1], water=corners.some(k=>C[k]===3);
    const heights=corners.map(k=>C[k]===3 && H[k]<5.8?Math.min(H[k],3.2):H[k]);
    return {water,h:quadH(...heights,u-i,v-j,quadFlip(H,C,q,n))};
  };
}

export function seoul(near) {
  const manifest=json('public/chunks/manifest.json'), river=json('public/data/han-river.json');
  setHanBridgePacked(river.packed,river.rail);
  const {air,ground}=json('data/roads/deck-joints-osm.json');
  return preview({
    near,chunks:chunks(manifest),origin:manifest.origin,
    ways:json('data/roads/expressway-ref.json').ways,
    segments:json('data/roads/osm-stream-crossings.json').segments,
    caps:json('public/data/deck-ends.json'),air:new Set(air),groundJoints:new Set(ground),
    terrain:terrainAt(new Set(manifest.terrain.tiles)),han:bridgeSurfaceAt,
  });
}

export function options(args) {
  const {values:v}=parseArgs({args,options:{
    near:{type:'string'},top:{type:'string'},geojson:{type:'boolean'},help:{type:'boolean'},
  }});
  const near=v.near?.split(',').map(Number), top=Number(v.top??10);
  if (near && (near.length!==3 || !near.every(Number.isFinite) || !(near[2]>0) ||
    Math.abs(near[0])>90 || Math.abs(near[1])>180 || v.near.split(',').some(p=>!p.trim())))
    throw Error('expected --near=lat,lon,metres');
  if (!Number.isSafeInteger(top) || top<0 || v.top?.trim()==='' || (v.geojson && v.top!=null))
    throw Error('expected --top=N or --geojson');
  return {...v,near,top};
}

if (process.argv[1] && pathToFileURL(process.argv[1]).href===import.meta.url) {
  try {
    const {near,top,geojson,help}=options(process.argv.slice(2));
    if (help) console.log('Read only. --near=lat,lon,metres (whole ribbons)  --top=10 (text) or --geojson (all to stdout)');
    else {
      const result=seoul(near);
      if (geojson) console.log(JSON.stringify(result));
      else {
        console.log(result.source+'\n'+result.note);
        console.log(JSON.stringify(result.summary));
        for (const feature of result.features.slice(0,top)) {
          const [lon,lat]=feature.geometry.coordinates[0];
          console.log(JSON.stringify({lat,lon,...feature.properties}));
        }
      }
    }
  } catch (err) {
    console.error('[expressway-bridges] '+err.message);
    process.exitCode=2;
  }
}
