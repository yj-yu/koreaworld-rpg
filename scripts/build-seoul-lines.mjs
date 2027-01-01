// Seoul T-GIS A058_L, OA-15537, EPSG:5186. Unzip A058_L_차선.zip into a
// private directory. node scripts/build-seoul-lines.mjs <directory> [--write]
// Keep just the styles missing from the road model. No facility identifiers.
import fs from 'node:fs';
import path from 'node:path';
import {createHash} from 'node:crypto';
import {parseDbf,parseShp,tmToWgs84,wgs84ToLocal} from './lib/ngii-hdmap.js';

const input=process.argv[2], write=process.argv.includes('--write');
const dir='public/data/seoul-lines';
const read=ext=>fs.readFileSync(path.join(input,'A058_L.'+ext));
const hash=data=>createHash('sha256').update(data).digest('hex');
const dbf=read('dbf'), shp=read('shp');
const {records}=parseShp(shp), {rows}=parseDbf(dbf,{shapeCount:records.length});
if(!read('prj').toString().includes('600000')) throw Error('Expected matching EPSG:5186 A058_L files');
const bins=new Map(), counts={};
for(let i=0;i<rows.length;i++) {
  const r=rows[i], g=records[i]?.geometry;
  if(!r || r.STAT_CDE!=='001' || r.VIEW_CDE!=='002' || r.EVE_CDE!=='001' || g?.type!=='PolyLine')continue;
  const kind=+r.A058_KND_C, style=+r.A058_KND2_;
  // See the A058 definition, pp. 3-4. Mixed pairs need a confirmed
  // direction. Keep central bus lines separate from general dividers.
  const type=(kind===12 || kind===14) && style===1 ? kind : kind===17 ? 17 : kind===1 ? [0,111,112,121][style] :
    kind===6 ? [0,211,212][style] : kind===8 && style===1 ? 211 : 0;
  if(!type)continue;
  counts[type]=(counts[type]||0)+1;
  for(const part of g.parts) {
    let a,b,arc=0;
    for(const [e,n] of part) {
      const [lon,lat]=tmToWgs84(e,n), [x,,z]=wgs84ToLocal(lat,lon);
      if(a!=null) {
        const length=Math.hypot(x-a,z-b);
        if(length>2000) throw Error('Invalid segment');
        const steps=Math.ceil(length/40);
        for(let j=0;j<steps;j++) {
          const u=a+(x-a)*j/steps,v=b+(z-b)*j/steps;
          const X=a+(x-a)*(j+1)/steps,Z=b+(z-b)*(j+1)/steps;
          const tx=Math.floor((X+u)/8000),tz=Math.floor((Z+v)/8000),id=tx+'_'+tz;
          if(!bins.has(id))bins.set(id,new Set());
          const q=(p,t)=>Math.round((p-4000*t-2000)*10);
          // Code 12 is a surveyed guide, not a lane divider. Store its
          // phase across curves and pack boundaries. The 1 m on, 1 m off repeat is
          // a visual estimate, not a dimension supplied by the survey.
          const code=type===12 ? 32+Math.round(10*(arc+length*j/steps))%20 : type;
          if(length>=.3)bins.get(id).add([q(u,tx),q(v,tz),q(X,tx),q(Z,tz),code].join(','));
        }
        arc+=length;
      }
      a=x;b=z;
    }
  }
}
if(!Object.keys(counts).length)throw Error('No usable lane records');
if(write)fs.mkdirSync(dir,{recursive:true});
const index={};
let segments=0;
function publish(name,bytes) {
  if(write)fs.writeFileSync(dir+'/'+name,bytes);
  else if(!fs.readFileSync(dir+'/'+name).equals(bytes))throw Error('Stale '+name);
}
for(const [id,set] of bins) {
  // 64 cells of 500 m. Store the range of each cell so a near request
  // never has to decode or scan the entire 4 km pack.
  const buf=Buffer.alloc(134+9*set.size);
  buf.write('SLN1');
  const cells=Array.from({length:64},()=>[]);
  const cell=(a,b)=>Math.max(0,Math.min(7,Math.floor((a+b+40000)/10000)));
  for(const row of set) {
    const a=row.split(',').map(Number);
    cells[cell(a[0],a[2])+8*cell(a[1],a[3])].push(a);
  }
  let n=0;
  for(let i=0;i<cells.length;i++) {
    buf.writeUInt16LE(n,4+2*i);
    for(const a of cells[i]) {
      const off=134+9*n++;
      for(let j=0;j<4;j++)buf.writeInt16LE(a[j],off+2*j);
      buf[off+8]=a[4];
    }
  }
  buf.writeUInt16LE(n,132);
  publish(id+'.bin',buf);
  segments+=set.size;
  index[id]=hash(buf).slice(0,10);
}
const source={source:'Seoul OA-15537 A058_L',dbf:hash(dbf),shp:hash(shp),records:rows.length,counts,segments};
publish('index.json',Buffer.from(JSON.stringify({source,index})+'\n'));
console.log(source,Object.keys(index).length);
