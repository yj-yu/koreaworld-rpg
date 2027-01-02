// The ground floor in an unnamed bay has a deterministic interior. Use
// the game's own trade vocabulary and choice for its sign, never invent
// names or change the set of interactive businesses.
import { run,gridIndex } from '../../../src/street-props.js';
import { REACH,shopWords } from '../../../public/props-ext/shop-words.js';
import { hash } from '../../../public/props-ext/floor-signs.js';
import { isMotel } from '../../../public/props-ext/motels.js';
import { prepareShopStyles } from './shop-rooms.mjs';

function nearby(sets,x,z,r) {
  const out=[];
  for(const a of sets) if(Math.abs(x-a[0])<=r+a[4] && Math.abs(z-a[1])<=r+a[4]) out.push(...a);
  return out;
}

// Group by a source endpoint, not the sign centre. shopWords accepts
// every front touching a 300 m square. Submit each source face once with
// one endpoint guaranteed to be in range. A long face can cross cells.
function* squares({pos,norm,uv},ox,oz) {
  if(!pos?.length || !norm?.length || !uv?.length) return;
  const groups=new Map(),step=2*REACH;
  for(let a=0;a+11<pos.length;a+=12) {
    const i=Math.floor((pos[a]-ox)/step),j=Math.floor((pos[a+2]-oz)/step);
    const id=i+','+j;
    if(!groups.has(id))groups.set(id,{x:ox+(i+.5)*step,z:oz+(j+.5)*step,faces:[],r:REACH});
    const b=groups.get(id);
    b.faces.push(a);
    b.r=Math.max(b.r,Math.abs(pos[a+3]-b.x),Math.abs(pos[a+5]-b.z));
  }
  for(const {x,z,faces,r} of groups.values()) {
    const section=(a,n)=>{
      const array=new Float32Array(n*faces.length);
      for(let k=0;k<faces.length;k++) {
        const from=faces[k]/12*n;
        for(let j=0;j<n;j++) array[k*n+j]=a[from+j];
      }
      return {array};
    };
    yield {x,z,r,attributes:{position:section(pos,12),normal:section(norm,12),uv:section(uv,8)}};
  }
}

// The loose villa entrance is a fitted model. It need not have a porch
// collider. Reserve its projected interval on the actual fascia, including
// the canopy. Dimensions are the union of the source and detail meshes.
function stairIndex(rows,ox,oz) {
  const doors=[];
  for(const row of rows) {
    if(row.asset!=='models/villa-stair-entry')continue;
    const {location:[n,e,y],yaw,scale:[sz,sx,sy]}=row;
    const angle=-yaw*Math.PI/180,c=Math.cos(angle),s=Math.sin(angle);
    const x=ox+e*.01+s*.546*sz,z=oz-n*.01+c*.546*sz;
    const w=1.77*sx,d=.746*sz;
    doors.push({x,z,w,d,c,s,lo:y*.01-.4*sy,hi:y*.01+5.6*sy});
  }
  if(!doors.length)return;
  return gridIndex(doors,q=>{
    // A bay can be at most 24 m wide. The index is queried at its centre.
    const r=14+Math.hypot(q.w,q.d);
    return [q.x-r,q.z-r,q.x+r,q.z+r];
  });
}

function openBay(stairs,x,z,nx,nz,free,y) {
  const cuts=[],half=.5*free;
  for(const q of stairs(x,z)) {
    if(q.lo>y+.52 || q.hi<y-.52)continue;
    const dx=q.x-x,dz=q.z-z;
    const c=Math.abs(nx*q.s+nz*q.c),s=Math.abs(nx*q.c-nz*q.s);
    const normal=dx*nx+dz*nz,reach=q.d*c+q.w*s;
    if(normal+reach<-.05 || normal-reach>.75)continue;
    const at=dx*nz-dz*nx,r=q.w*c+q.d*s+.10;
    if(at+r>-half && at-r<half) cuts.push([at-r,at+r]);
  }
  if(!cuts.length)return;
  cuts.sort((a,b)=>a[0]-b[0]);
  let start=-half,width=0,centre=0;
  for(const [a,b] of cuts.concat([[half,half]])) {
    if(a-start>width){width=a-start; centre=.5*(a+start);}
    start=Math.max(b,start);
  }
  return {width,centre};
}

export function tradeBoards({tx,tz,coll,shops,signs},clear,fixtures=[]) {
  const occupied=[],entrances=[],out=[],ox=tx*1000,oz=tz*1000;
  for(const [face,t,w,,lo,hi,floor,category,name] of signs) {
    const x=face[0]+face[8]*t,z=face[1]+face[9]*t;
    if(floor!==5) occupied.push([x,z,lo,hi,w,face[6],face[7]]);
    if(typeof name==='string' && isMotel(name,category)) entrances.push([x,z,5]);
  }
  for(const items of coll.byChunk.values()) for(const b of items) if(b.porch) entrances.push(b.porch);
  // The lettering layer must agree with the renderer's actual fronts
  // and stay local. A facade at the tile edge belongs to its source chunk.
  const sources=[];
  for(let j=0;j<2;j++) for(let i=0;i<2;i++) {
    const group=shops.get((tx*2+i)+','+(tz*2+j));
    if(!group?.pos?.length) continue;
    for(const page of squares(group,ox,oz)) sources.push(page);
  }
  if(!sources.length || !prepareShopStyles())return out;
  const stairs=stairIndex(fixtures,ox,oz),occupiedByBar=[];
  for(const s of sources) {
    const {x,z,r}=s;
    const rects=nearby(occupied,x,z,r+2);
    const porches=entrances.filter(([a,b,d])=>Math.abs(a-x)<r+d+1&&Math.abs(b-z)<r+d+1);
    run(shopWords(s,rects,x,z,(a,b,nx,nz,depth,word,w,y,h,dark,free)=>{
      // Exclude main gates, custom shop plates and shortened worker
      // fronts. The standard source casing is 82 cm high and up to 94%
      // of its opening. Do not put it on a low transom or a canopy.
      if(!free || h<.47 || h>.57 || free>24 || a<ox || a>=ox+1000 || b<oz || b>=oz+1000) return;
      const seed=hash(word+Math.round(a*2)+','+Math.round(b*2));
      const gap=stairs && openBay(stairs,a,b,nx,nz,free,y);
      if(gap) {
        if(gap.width<Math.max(1.5,.29*word.length))return;
        a+=gap.centre*nz;
        b-=gap.centre*nx;
        if(a<ox || a>=ox+1000 || b<oz || b>=oz+1000)return;
        free=gap.width;
        w=Math.min(free,w);
      }
      if(!clear(a,b,nx,nz,free,depth+.35,y,1.04)) return;
      const box=!gap && (seed>>>21)%5<2 && clear(a,b,nx,nz,free,1.05,y+1,1.16);
      occupiedByBar.push({x:a,z:b,nx,nz,depth,word,free,y,box,seed:seed|1,w,h,dark,inset:!!gap});
    },porches));
  }
  // Suppress repeated or near-coincident fronts only. Use the same
  // orientation checks as the game's wall-sign clearance.
  const near=gridIndex(occupiedByBar,p=>{
    const r=p.free*.5+.15;
    return [p.x-r,p.z-r,p.x+r,p.z+r];
  });
  const used=new Set();
  for(const p of occupiedByBar) {
    const overlap=near(p.x,p.z).some(t=>{
      if(!used.has(t) || Math.abs(t.y-p.y)>1.05 || t.nx*p.nx+t.nz*p.nz<.9) return false;
      const a=t.x-p.x,b=t.z-p.z;
      return Math.abs(a*p.nx+b*p.nz)<.45 && Math.abs(a*p.nz-b*p.nx)<.48*(t.free+p.free);
    });
    if(!overlap){used.add(p); out.push(p);}
  }
  return out;
}
