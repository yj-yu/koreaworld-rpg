// Join the original road name and surveyed width to an existing address
// pack by geometry. No names or raw archives go into the streaming data.
import fs from 'node:fs';
import { join } from 'node:path';
import { unzipSync } from 'three/addons/libs/fflate.module.js';
import { section, utmkToXZ, readDbfHeader, dbfStr, simplifyLine } from './road-projection.mjs';
import { approachDirection, laneChain } from './approach-links.mjs';
import {
  REGIONAL_UNDERPASS, REGIONAL_VIADUCT, REGIONAL_MEDIAN,
  RFLAG_BRIDGE, RFLAG_ONEWAY,
} from '../../src/chunk-decode.js';

const text=new TextDecoder('euc-kr');
const round=x=>Math.round(x*10);
const key=(x,z)=>round(x)*16777216+round(z);

function files(dir,name) {
  const path=join(dir,name);
  if(name.endsWith('.zip')) {
    const header=/(?:^|\/)TL_SPRD_MANAGE\.(dbf|shp)$/i;
    const source=unzipSync(fs.readFileSync(path),{filter:f=>header.test(f.name)});
    const find=ext=>Buffer.from(source[Object.keys(source).find(k=>k.toLowerCase().endsWith(ext))]);
    return [find('.shp'),find('.dbf')];
  }
  return ['shp','dbf'].map(ext=>fs.readFileSync(join(path,'TL_SPRD_MANAGE.'+ext)));
}

// Accept an archive directory, or just the two TL_SPRD_MANAGE files per
// province in their original five-digit subdirectories.
export function* addressPaths(dir,curated=false) {
  const list=fs.readdirSync(dir).filter(n=>/^\d{5}$/.test(n) || n.endsWith('.zip')).sort();
  if(!list.length)throw Error('No road address data');
  for(const input of list) {
    const [shp,dbf]=files(dir,input);
    const {fields:f,nRec,hdrLen,recLen}=readDbfHeader(dbf);
    if(!f.ROAD_BT || !f.ROA_CLS_SE || !f.RN || !f.RDS_DPN_SE || shp.readUInt32BE(0)!==9994 ||
       shp.readUInt32BE(24)*2!==shp.length)throw Error('Invalid TL_SPRD_MANAGE');
    let k=0;
    for(let off=100;off<shp.length;k++) {
      const s=off+8,r=hdrLen+k*recLen;
      off=s+2*shp.readUInt32BE(off+4);
      if(k>=nRec || off>shp.length)throw Error('Truncated address data');
      if(![3,13,23].includes(shp.readInt32LE(s)) || dbf[r]===42)continue;
      const width=+dbfStr(dbf,r,f.ROAD_BT) || 6;
      const cls=+dbfStr(dbf,r,f.ROA_CLS_SE) || 4,dep=+dbfStr(dbf,r,f.RDS_DPN_SE);
      if(curated && dep && (cls!==2 || width>12))continue;
      const name=text.decode(dbf.subarray(r+f.RN.off,r+f.RN.off+f.RN.len)).replace(/[\0 ]+$/,'');
      const level=dep?0:/지하(?:도|차)로$/.test(name)?-1:/고가(?:도|차)로$/.test(name)?1:0;
      if(curated && !level && !dep)continue;
      const {c,w10}=section(cls,width);
      const parts=shp.readInt32LE(s+36),n=shp.readInt32LE(s+40),base=s+44+4*parts;
      if(parts<1 || n<2 || base+n*16>off)throw Error('Invalid address record');
      for(let j=0;j<parts;j++) {
        const start=shp.readInt32LE(s+44+4*j),end=j+1<parts?shp.readInt32LE(s+48+4*j):n;
        if(start<0 || end>n || end-start<2)throw Error('Invalid address part');
        const raw=[];
        for(let m=start;m<end;m++) {
          const t=base+16*m;
          raw.push(...utmkToXZ(shp.readDoubleLE(t),shp.readDoubleLE(t+8)));
        }
        const pts=simplifyLine(raw,.75).map(v=>round(v)/10);
        yield {c,w10,pts,width,level,dep};
      }
    }
    if(k!==nRec)throw Error('Road shape and attribute counts differ');
  }
}

// Both ends and every interior point must match a contiguous subpath.
// A repeated line with conflicting attributes is left unchanged.
export function attributeIndex(paths) {
  const at=new Map(),records=[];
  for(const r of paths) {
    records.push(r);
    const p=r.pts;
    for(let i=0;i<p.length-2;i+=2) {
      const k=key(p[i],p[i+1]);
      if(!at.has(k))at.set(k,[]);
      at.get(k).push({r,i});
    }
  }
  function find({c,w10,pts:p}) {
    const list=at.get(key(p[0],p[1]));
    if(!list)return;
    let hit;
    for(const {r,i} of list) {
      if(c!==r.c || w10!==r.w10 || i+p.length>r.pts.length)continue;
      if(!p.every((v,j)=>round(v)===round(r.pts[i+j])))continue;
      if(hit && hit!==r)return;
      hit=r;
    }
    return hit;
  }
  return {find,records};
}

// The river road is one surface carriageway above two named underpass
// lines. ROAD_BT includes the reservation. The paved width and divider
// are estimates based on the four visible lanes, not survey dimensions.
const divided=[
  [144300,188503.6,144169.1,187982.5],
  [144169.1,187982.5,144037.5,187796.1],
  [144037.5,187796.1,143943.8,187733.8],
];
const ends=(p,x,z,X,Z)=>p[0]===x && p[1]===z && p.at(-2)===X && p.at(-1)===Z;

export function applyAddress(r,attr,survey,stats) {
  if(r.fl&~RFLAG_BRIDGE)return r;
  const p=r.pts;
  if(r.c===1 && r.w10===260 && divided.some(d=>ends(p,...d)))
    return {...r,w10:168,fl:r.fl|REGIONAL_MEDIAN};
  if(!attr)return r;
  if(attr.level) {
    const up=attr.level>0;
    if(stats)stats[up?'viaduct':'underpass']++;
    return {...r,fl:up?RFLAG_BRIDGE|REGIONAL_VIADUCT:REGIONAL_UNDERPASS};
  }
  if(!survey || attr.dep!==1 || attr.c!==1 || attr.width>12)return r;
  // Gijang southbound. Only replace this exact, truncated address stub
  // with a verified chain. The two short links to the centreline nodes are
  // estimates. The survey itself ends at the outside lane of the main road.
  if(p.length===14 && ends(p,196741.7,261807,196808.8,261657.4)) {
    const chain=laneChain(survey,196557.9,260948.7,196778.6,261749.4,999.3);
    if(chain) {
      if(stats)stats.reconnected++;
      return {...r,fl:RFLAG_ONEWAY,w10:60,pts:[196647.9,260737.8,...chain,p[0],p[1]]};
    }
  }
  const {sign}=attr.dir ||= approachDirection(attr,survey);
  if(!sign)return r;
  if(stats)stats.ramps++;
  const pts=[];
  if(sign<0)for(let i=p.length-2;i>=0;i-=2)pts.push(p[i],p[i+1]);
  return {...r,fl:r.fl|RFLAG_ONEWAY,pts:sign>0?p:pts,w10:Math.max(50,Math.min(60,round(attr.width)))};
}
