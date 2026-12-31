// Run from repository root. Source plans and estimates in audit/regional-landmarks/regional-highrises.md.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {createKoreaTiles} from './lib/korea-tiles.mjs';
import {sites} from './lib/regional-tower-sites.mjs';
import {writeOffice} from './lib/songdo-office.mjs';
import {residentialShell,edges,roof,shadow,silver,stone} from './lib/residential-shell.mjs';
import {BUCKET} from './lib/heritage-park-kit.mjs';

import { additions } from './lib/unjeong/sites.mjs';
import { buildBlock } from './lib/unjeong/build.mjs';
import { neighbours } from './lib/regional-highrises/sites.mjs';
import { buildTower } from './lib/regional-highrises/build.mjs';
import { registerFiles } from './watermark-assets.mjs';

const tiles=createKoreaTiles('.');
const files=[], all=sites.concat(neighbours, additions);
const selected=process.argv.slice(2);
const batch=selected.length?all.filter(s=>selected.includes(s.id)):all;
assert.ok(!selected.length||batch.length===selected.length,'Unknown or duplicate tower ID');

function footprint(site) {
  const {x,z,top,id}=site;
  const matches=[];
  // A centroid can sit across a tile boundary from the bounding box centre.
  for(const dx of [-1,0,1])for(const dz of [-1,0,1])
    tiles.loadBlds(Math.floor(x/500)+dx,Math.floor(z/500)+dz,(P,h)=>{
    if(h===(site.encoded??top) && tiles.pip(x,z,P)) matches.push(P);
  });
  assert.equal(matches.length,1,id??String(site.number));
  const P=matches[0];
  return P.flatMap((a,i)=>i%2?[]:[[+(a-x).toFixed(2),+(P[i+1]-z).toFixed(2)]]);
}

for(const site of batch){
  const {x,z,top,entry,style,tint,id}=site;
  if (site.form === 'unjeong') {
    files.push(await buildBlock(site, footprint));
    continue;
  }
  const plan=footprint(site);
  if(site.form){
    files.push(await buildTower(site,plan));
    continue;
  }
  const deck=9,peak=top-10,rows=Math.round((peak-deck)/3.25);
  const {b,beam,box,trim,uv,day,night}=residentialShell({
    x,plan,peak,deck,rows,entries:[entry],bayWidth:2.05,dimLobby:true,
    rowPixels:Math.min(9,Math.floor(450/rows)),trimRGB:style==='sail'?[119,179,202]:[186,164,127]
  },({len,p,band,beam,rise,bays})=>{
    beam(p(0,deck,.12),p(0,peak,.12),.19,stone);
    // Turn narrow returns into solid cores. Leave a slit between the piers.
    const pier=Math.min(.42,(style==='frame'?1.25:.78)/len);
    for(const a of [0,1-pier])band(a,a+pier,deck,peak,.21,tint);
    if(style==='lantern'&&len>8){
      // Paired fins flank a recessed glass strip. Stop them at alternate heights.
      const w=1/len;
      band(.5-w,.5+w,deck,peak,.14,shadow);
      for(const sign of [-1,1]){
        const a=.5+sign*w;
        band(a-.25*w,a+.25*w,deck,peak,.36,stone);
        beam(p(a,deck,.44),p(a,peak+(sign<0?3:5),.44),.2,tint);
      }
      for(let j=1;j<rows;j+=2){
        const y=deck+j*rise;
        band(.5-w,.5+w,y,y+.34,.27,silver);
      }
    }
    if(len<5)return;
    const stride=style==='sail'?4:style==='frame'?3:5;
    for(let j=stride;j<bays;j+=stride){
      const s=j/bays,w=.43/len;
      band(s-w,s+w,deck,peak,.22,stone);
      beam(p(s-w,deck,.26),p(s-w,peak,.26),.09,silver);
    }
    // Projecting floor edges split the glass field into groups of storeys.
    const interval=style==='step'?5:style==='frame'?9:12;
    for(let j=rows-interval;j>0;j-=interval){
      const y=deck+j*rise;
      band(0,1,y-.45,y+.18,.32,tint);
      beam(p(0,y-.45,.3),p(1,y-.45,.3),.1,shadow);
    }
    if(style==='step'&&len>10){
      for(let j=0;j<3;j++){
        const a=.1+j*.14;
        band(a,a+.105,peak-(j+2)*rise,peak,.35,stone);
      }
    }
  });
  roof(b,plan,peak);
  edges(b,plan,(i,len,p,band)=>{
    band(0,1,peak,peak+1,0,tint);
    beam(p(0,peak+1),p(1,peak+1),.16,silver);
    band(0,1,deck-.9,deck-.24,.24,tint);
    if(len>7)trim(band,.08,.92,deck-.26,deck-.10,.28,true);
    if(style==='lantern'){
      // Dark backing and bronze blades screen the plant deck.
      const high=peak+Math.min(7,2+len*.22);
      band(0,1,peak+.9,high-.45,0,shadow);
      const n=Math.ceil(len/2.3);
      for(let k=0;k<n;k++){
        const a=k/n;
        band(a,a+.23/n,peak+.94,high,.14,0xbfa988);
      }
      beam(p(0,high),p(1,high),.22,stone);
      if(len>7)trim(band,.03,.97,high-.48,high-.17,.23,true);
      return;
    }
    // Height along a common plane keeps the rake continuous across corners.
    const level=s=>style==='sail'?peak+4.5+.12*p(s,0)[0]:
      style==='step'?peak+(len>20?6:3):peak+5.7;
    const count=Math.ceil(len/4);
    for(let j=0;j<count;j++){
      const a=j/count;
      beam(p(a,peak),p(a,level(a)),.21,stone);
      if(style==='frame'&&len>8)beam(p(a,level(a)),p(a,level(a),-1.6),.14,silver);
    }
    beam(p(0,level(0)),p(1,level(1)),.28,tint);
    if(style==='frame')beam(p(0,level(0),-1.6),p(1,level(1),-1.6),.18,stone);
    if(style==='sail'&&len>9)beam(p(0,peak+1),p(1,level(1)),.16,silver);
    if(len>6){
      band(0,1,peak-2,peak-.4,.36,shadow);
      trim(band,.04,.96,peak-.44,peak-.12,.41);
      if(style==='step')trim(band,.12,.88,level(0)-.32,level(0),.2);
    }
  });
  box(-3,3,peak,top-4,-3,3,tint);
  box(-3.25,3.25,top-4.4,top-4,-3.25,3.25,shadow);
  edges(b,[[-3,-3],[3,-3],[3,3],[-3,3]],(i,len,p,band)=>{
    for(let j=0;j<6;j++)band(.12,.88,peak+1+j*.62,peak+1.42+j*.62,.04,shadow);
  });
  beam([0,top-4,0],[0,top-.4,0],.14);
  box(-.25,.25,top-.45,top,-.25,.25,0xff3720,BUCKET.GLOW);
  const area=Math.abs(plan.reduce((s,[a,c],i)=>{
    const [u,v]=plan[(i+1)%plan.length];
    return s+a*v-u*c;
  },0))/2;
  const r=Math.round(Math.sqrt(area/2.83));
  const far=[['f',0,-7,0,r,r,r,r,peak+7,8,.39,tint],
    ['f',0,peak,0,r,r,r-2,r-2,6,8,.39,stone],
    ['f',0,top-4,0,.3,.3,.3,.3,4,4,0,silver]];
  const radius=Math.ceil(Math.max(...plan.map(p=>Math.hypot(...p))))+5;
  await writeOffice({...site,deck,plan,coll:[{pts:plan,h:peak}],far,walls:[2,10,0],radius,
    treeRadius:Math.min(12,r),b,uv,day,night,glassShadow:true,
    notes:'Original procedural model from scripts/gen-regional-highrises.mjs. KO-OP regional footprint and encoded height. Estimated facade, entrance, floors, lighting and crown. See audit/regional-landmarks/regional-highrises.md.'});
}
if(files.length)registerFiles(files);
// Keep the production table in its compact format.
const world='public/data/world-static.json';
fs.writeFileSync(world,JSON.stringify(JSON.parse(fs.readFileSync(world)))+'\n');
