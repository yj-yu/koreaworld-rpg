// Opt-in cook experiment for the single original Gyeongju Tower podium.
// The two feet, entry, sign, upper structure, placement and game contacts
// stay in the source frame. Project the paving on the actual terrain split.
// Tread colours and widths are original. Shallow relief is an estimate:
// there are no matching raised steps in the game's walking surfaces.
import {createHash} from 'node:crypto';
import {readFileSync} from 'node:fs';
import {approachHeight} from '../../../src/landmarks/ground-reference.js';

export const gyeongjuAsset='models/heroes/gyeongju-tower';
const digest=b=>createHash('sha256').update(b).digest('hex');
const siteKey='eaa86497f79e7377f2021095ac2e8fbeea4b260fb06581f668b486efc1f7e280';
const sources={
  base:'e4eb43ce4bb5c5e88bd0389d0767f07ae2310a00fb2f99596f18d360366909e2',
  detail:'c5bcc6bf1d240dbe8162e04ad2829e9d491a4aa0b1c21c39183174d316bdb286',
};
const decoded={
  base:'34191ab5a28c90f26dcec51bb7748c57c08bf093c5cc838bfcf426d8bb0ea981',
  detail:'9b9ff623ffcd9bdc8f330dd64ecf6cad8464f529bddc723a45ccff2df559a05d',
};
// Both authorised source models use a uniform 1/256 m transform and the
// same indexed, vertex-coloured apron. Check again at the point of use.
const unit=256,top=77/unit,extent=5990/unit,margin=27;
function key(doc){
  const h=createHash('sha256');
  for(const n of doc.getRoot().listNodes())for(const p of n.getMesh()?.listPrimitives()??[]){
    h.update(JSON.stringify([n.getName(),n.getWorldMatrix(),p.listSemantics()]));
    for(const a of [...p.listAttributes(),p.getIndices()]){
      h.update(JSON.stringify([a.getType(),a.getComponentType(),a.getNormalized()]));
      h.update(new Uint8Array(a.getArray().buffer,a.getArray().byteOffset,a.getArray().byteLength));
    }
  }
  return h.digest('hex');
}
const cross=(a,b,c)=>(b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0]);
const bounds=p=>{
  const x=p.map(a=>a[0]),z=p.map(a=>a[1]);
  return [Math.min(...x),Math.max(...x),Math.min(...z),Math.max(...z)];
};

// Intersect each source rectangle with the original terrain triangles.
// No fixed sampling grid and no interpolation across a DEM diagonal.
function clip(polygon,box) {
  for(let edge=0;edge<4 && polygon.length>=3;edge++) {
    const axis=edge>>1,sign=edge%2?-1:1,e=box[edge],out=[];
    for(let i=0;i<polygon.length;i++) {
      const p=polygon[i],q=polygon[(i+1)%polygon.length];
      const a=(p[axis]-e)*sign,b=(q[axis]-e)*sign;
      if(a>=0)out.push(p);
      if(a*b<0) {
        const t=a/(a-b),r=p.map((v,j)=>v+(q[j]-v)*t);
        r[axis]=e;
        out.push(r);
      }
    }
    polygon=out;
  }
  return polygon;
}

// A planar square has no crease. Keep the original split at every
// change of slope, including the shallow northern path.
function patches(cells) {
  const surfaces=[],pending=new Map();
  for(const cell of cells) {
    const {p,box,det}=cell,[l,r,t,b]=box;
    if(-det!==(r-l)*(b-t)) {
      surfaces.push(cell);
      continue;
    }
    const id=box.join(',');
    if(!pending.has(id))pending.set(id,cell);
    else {
      const previous=pending.get(id),both=previous.p.concat(p);
      const corners=[[l,t],[l,b],[r,b],[r,t]].map(([x,z])=>both.find(v=>v[0]===x&&v[1]===z));
      if(corners.every(Boolean) && corners[0][2]+corners[2][2]===corners[1][2]+corners[3][2])
        surfaces.push({box,p:corners});
      else surfaces.push(previous,cell);
      pending.delete(id);
    }
  }
  return surfaces.concat([...pending.values()]);
}
function profile(tile,row) {
  if(!tile?.pos?.length || !tile.idx?.length || tile.idx.length%3)return;
  const {pos,idx}=tile,cells=[];
  const point=i=>[pos[i]-row.x,pos[i+2]-row.z,pos[i+1]];
  const box=[-margin,margin,-margin,margin];
  let area=0;
  for(let i=0;i<idx.length;i+=3) {
    const a=idx[i]*3,b=idx[i+1]*3,c=idx[i+2]*3;
    if(Math.min(pos[a],pos[b],pos[c])>row.x+margin || Math.max(pos[a],pos[b],pos[c])<row.x-margin ||
       Math.min(pos[a+2],pos[b+2],pos[c+2])>row.z+margin || Math.max(pos[a+2],pos[b+2],pos[c+2])<row.z-margin)continue;
    const p=[point(a),point(b),point(c)];
    if(!p.every(q=>q.every(Number.isFinite)))return;
    const d=cross(...p);
    if(!d)continue;
    if(d>0)p.reverse();
    const local=clip(p,box);
    if(local.length<3)continue;
    for(let j=2;j<local.length;j++)area+=Math.abs(cross(local[0],local[j-1],local[j]))/2;
    cells.push({p,box:bounds(p),det:-Math.abs(d)});
  }
  if(Math.abs(area-4*margin*margin)>1e-5)return;
  function height(x,z) {
    const q=[x-row.x,z-row.z];
    for(const {p:[a,b,c],det}of cells) {
      const u=cross(a,q,c)/det,v=cross(a,b,q)/det;
      if(u>=-1e-7 && v>=-1e-7 && u+v<=1.0000001)
        return a[2]*(1-u-v)+b[2]*u+c[2]*v;
    }
  }
  const y=approachHeight(row,height);
  if(!Number.isFinite(y))return;
  const anchor=y+row.yOff;
  for(const {p}of cells) {
    for(const v of p)v[2]-=anchor;
    // Refuse a new heightfield that exceeds the source footing or canopy.
    if(clip(p,box).some(q=>q[2]<-4 || q[2]>3.35))return;
  }
  return {cells:patches(cells),anchor,at:(x,z)=>height(x+row.x,z+row.z)};
}

// Capture the source top colour and extent of each strip. Buried faces
// of stacked boxes never become visible layers on the new ground.
function paving(pos,indices,col) {
  const kept=[],seams=new Map(),runs=new Map();
  let floor;
  for(let i=0;i<indices.length;i+=3) {
    const a=indices[i]*3,b=indices[i+1]*3,c=indices[i+2]*3;
    const lo=Math.min(pos[a+1],pos[b+1],pos[c+1]),hi=Math.max(pos[a+1],pos[b+1],pos[c+1]);
    if(hi>80 || hi===77 && lo===77 &&
        ![a,b,c].every(k=>Math.abs(pos[k])===5990 && Math.abs(pos[k+2])===5990)) {
      kept.push(a/3,b/3,c/3);
      continue;
    }
    if(lo!==hi)continue;
    const box=bounds([a,b,c].map(k=>[pos[k]/unit,pos[k+2]/unit]));
    const rgb=Array.from(col.subarray(a,a+3));
    if(hi===77)floor={box,rgb,raise:.008};
    else if(hi===80)seams.set(box.join(','),{box,rgb,raise:.008+3/unit});
    else {
      const reach=Math.max(Math.abs(box[0]),Math.abs(box[1]));
      if(!runs.has(hi) || runs.get(hi).reach<reach)runs.set(hi,{reach,rgb});
    }
  }
  if(!floor || seams.size!==22 || runs.size!==7)throw Error('Unexpected Gyeongju paving');
  const rectangles=[floor,...seams.values()];
  let from=extent;
  for(const {reach,rgb} of [...runs.values()].sort((a,b)=>a.reach-b.reach)) {
    for(const s of [1,-1])rectangles.push({box:s>0?[from,reach,-9,9]:[-reach,-from,-9,9],rgb,raise:.008});
    from=reach;
  }
  return {kept,rectangles};
}

function emit(plan,ground,site) {
  const pos=[],col=[],norm=[],indices=[];
  const vertex=([x,z,y],rgb,n)=>{
    pos.push(x*unit,y*unit,z*unit);
    col.push(...rgb);
    norm.push(...n);
  };
  for(const {box,rgb,raise} of plan.rectangles) {
    const [l,r,t,b]=box;
    for(const {p,box:[L,R,T,B]} of ground.cells) {
      if(l>=R || r<=L || t>=B || b<=T)continue;
      const region=clip(p,box);
      if(region.length<3)continue;
      const start=pos.length/3;
      const [a,u,v]=p;
      const nx=(u[2]-a[2])*(v[1]-a[1])-(v[2]-a[2])*(u[1]-a[1]);
      const nz=(v[2]-a[2])*(u[0]-a[0])-(u[2]-a[2])*(v[0]-a[0]);
      const ny=-cross(a,u,v),scale=127/Math.hypot(nx,ny,nz);
      const n=[nx,ny,nz].map(k=>Math.round(k*scale));
      for(const [x,z,y] of region)vertex([x,z,y+raise],rgb,n);
      for(let j=2;j<region.length;j++) {
        if(Math.abs(cross(region[0],region[j-1],region[j]))>1e-8)
          indices.push(start,start+j-1,start+j);
      }
    }
  }
  // The collision outline has three strips per foot. The plinth stays
  // strictly on those two solid footprints and never spans the passage.
  const {rgb}=plan.rectangles[0];
  for(const side of [-1,1]) {
    const strips=site.coll.filter(([x])=>Math.sign(x)===side);
    const l=Math.max(...strips.map(v=>v[0])),r=Math.min(...strips.map(v=>v[1]));
    const t=Math.min(...strips.map(v=>v[2])),b=Math.max(...strips.map(v=>v[3]));
    const ring=[[l,t],[r,t],[r,b],[l,b]];
    const first=pos.length/3;
    for(const [x,z] of ring)vertex([x,z,top],rgb,[0,127,0]);
    indices.push(first,first+2,first+1,first,first+3,first+2);
    for(let i=0;i<4;i++) {
      const [x,z]=ring[i],[X,Z]=ring[(i+1)%4];
      const start=pos.length/3,n=[127*Math.sign(Z-z),0,-127*Math.sign(X-x)];
      for(const p of [[x,z,-4],[x,z,top],[X,Z,top],[X,Z,-4]])vertex(p,rgb,n);
      indices.push(start,start+1,start+2,start,start+2,start+3);
    }
  }
  // Weld only the new pavement. A colour break, crease or riser keeps
  // its own vertex. All original shading and vertex ownership stay intact.
  const shared=new Map(),remap=[];
  for(let i=0;i<pos.length;i+=3) {
    const key=[Math.fround(pos[i]),Math.fround(pos[i+1]),Math.fround(pos[i+2]),
      col[i],col[i+1],col[i+2],norm[i],norm[i+1],norm[i+2]].join(',');
    if(!shared.has(key))shared.set(key,i/3);
    remap.push(shared.get(key));
  }
  return {pos,col,norm,indices:indices.map(i=>remap[i])};
}

// Translate each original bollard and its matching luminous cap together.
// The canopy is stationary. Extend only the foot of its existing posts.
function details(pos,ground,out) {
  for(let i=0;i<pos.length;i+=3) {
    const x=pos[i]/unit,y=pos[i+1],z=pos[i+2]/unit;
    if(y<77 || y>303)continue;
    const cx=Math.sign(x)*10.6,cz=Math.round(z/14)*14;
    if(Math.abs(x-cx)<.16 && Math.abs(z-cz)<.16 && Math.abs(cz)<=14) {
      out[i+1]+=unit*(ground.at(cx,cz)+.008-top);
    }else if(y===77 && Math.abs(Math.abs(z)-19.5)<.1 &&
        Math.min(Math.abs(Math.abs(x)-12.7),Math.abs(Math.abs(x)-16.5))<.25) {
      out[i+1]=Math.min(y,ground.at(x,z)*unit);
    }
  }
}

function replace(p,ground,site,panel) {
  const a=p.getAttribute('POSITION'),pos=a.getArray();
  const c=p.getAttribute('COLOR_0'),n=p.getAttribute('NORMAL'),idx=p.getIndices();
  const plan=panel?paving(pos,idx.getArray(),c.getArray()):null;
  const extra=plan && emit(plan,ground,site);
  const xyz=new Float32Array(pos.length+(extra?.pos.length??0));
  xyz.set(pos);
  details(pos,ground,xyz);
  if(extra)xyz.set(extra.pos,pos.length);
  if(!xyz.every(Number.isFinite))throw Error('Missing Gyeongju footing');
  if(!extra)return ()=>p.setAttribute('POSITION',a.clone().setArray(xyz));
  const start=pos.length/3;
  const source=plan.kept.concat(extra.indices.map(i=>i+start));
  const used=new Uint8Array(xyz.length/3),map=new Uint32Array(used.length);
  for(const i of source)used[i]=1;
  let count=0;
  for(let i=0;i<used.length;i++)if(used[i])map[i]=count++;
  if(count>65535)throw Error('Gyeongju index overflow');
  const pack=(attr,old,values)=>{
    const data=new old.constructor(count*3);
    for(let i=0;i<used.length;i++)if(used[i]) {
      const j=map[i]*3,k=(i<start?i:i-start)*3,from=i<start?old:values;
      data[j]=from[k];data[j+1]=from[k+1];data[j+2]=from[k+2];
    }
    return attr.clone().setArray(data);
  };
  const indices=idx.clone().setArray(Uint16Array.from(source,i=>map[i]));
  const position=pack(a,xyz,extra.pos),color=pack(c,c.getArray(),extra.col),normal=pack(n,n.getArray(),extra.norm);
  return ()=>p.setAttribute('POSITION',position).setAttribute('COLOR_0',color)
    .setAttribute('NORMAL',normal).setIndices(indices);
}

function fit(site,tier,ground,stamp) {
  const hash=digest(stamp+sources[tier]);
  return {hash,apply(doc) {
    if(key(doc)!==decoded[tier])throw Error('Wrong Gyeongju source tier');
    const changes=[];
    for(const node of doc.getRoot().listNodes()) {
      const name=node.getName();
      if(name!=='gyeongju-tower_panel' && name!=='gyeongju-tower_glow')continue;
      for(const p of node.getMesh().listPrimitives())
        changes.push(replace(p,ground,site,name.endsWith('_panel')));
    }
    for(const change of changes)change();
  }};
}

// Use the original GLB bytes, never a material override or generated LOD.
// A missing detail tier leaves the verified base available. A new owner,
// placement, contact mask or unrecognised model declines the entire fit.
export async function gyeongjuBase(sites,source={},open) {
  const output=new Map();
  const matching=sites.filter(v=>v.row.asset===gyeongjuAsset || v.row.id==='gyeongju-tower');
  if(matching.length!==1 || !source.base || source.ultra)return output;
  const {site,row}=matching[0];
  if(digest(JSON.stringify({site,row}))!==siteKey)return output;
  const tiers=source.detail?['base','detail']:['base'];
  // Select the decoded fingerprint by the actual bytes. The reviewed
  // detail GLB also ships as base now. Legacy base-only packs still work.
  const models=new Map();
  for(const tier of tiers) {
    if(!ArrayBuffer.isView(source[tier]))return output;
    const hash=digest(source[tier]);
    const model=hash===sources.detail?'detail':tier;
    if(hash!==sources[model])return output;
    models.set(tier,model);
  }
  const map=await (open??(await import('./terrain.mjs')).openMap)();
  try {
    const ground=profile(await map.mesh(...row.tile),row);
    if(!ground)return output;
    const stamp=digest(readFileSync(new URL(import.meta.url)))+siteKey+digest(JSON.stringify(ground));
    for(const [tier,model] of models)output.set(tier,fit(site,model,ground,stamp));
    return output;
  }finally{map.restore();}
}
