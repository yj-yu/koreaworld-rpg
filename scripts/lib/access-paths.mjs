// Only connect motorways through a service area if there is a continuous,
// drivable route in the source. Neighbouring car parks are not a connection.
// The graph below uses the original node IDs even when roads coincide in XY.
import {referenceWays} from './road-reference.mjs';

const {floor,hypot}=Math;
const cell=(x,z)=>floor(x/500)*65536+floor(z/500);
function append(map,k,v) {
  if(!map.has(k))map.set(k,[]);
  map.get(k).push(v);
}

function terminals(rows) {
  const pins=new Map();
  for(const {pts:p,ids,link,one} of rows) {
    for(const end of [0,1]) {
      const i=end?ids.length-1:0,id=ids[i];
      if(!pins.has(id))pins.set(id,{x:p[i*2],z:p[i*2+1],incoming:0,outgoing:0,n:0});
      const pin=pins.get(id);
      pin.n++;
      if(!one || end)pin.incoming++;
      if(!one || !end)pin.outgoing++;
      if(!link)pin.main=true;
    }
  }
  for(const {ids} of rows)for(let i=1;i<ids.length-1;i++)pins.delete(ids[i]);
  for(const [id,p] of pins) {
    p.open=p.n===1 || !(p.incoming && p.outgoing);
    if(!p.open && (p.main || p.n>2))pins.delete(id);
  }
  return pins;
}

// Settle the first legal exit along the least-cost path. A drive aisle is
// allowed when it is the only way out. Avoid an unnecessary parking circuit.
function trace(graph,pins,start,reverse) {
  const pending=[{id:start,d:0,c:0}],cost=new Map([[start,0]]);
  let fallback;
  while(pending.length) {
    const curr=pending.pop();
    if(curr.c>cost.get(curr.id))continue;
    if(curr.id!==start) {
      const other=pins.get(curr.id);
      if(other) {
        if((reverse?other.incoming:other.outgoing) && curr.d>10)return curr;
        if(other.street && !fallback)fallback=curr;
        continue;
      }
    }
    for(const arc of graph.get(curr.id)||[]) {
      if(arc.r.one && arc.back!==reverse)continue;
      const d=curr.d+arc.L,c=curr.c+arc.L*(arc.r.aisle?2:1);
      if(d>1750 || c>=(cost.get(arc.next)??Infinity))continue;
      cost.set(arc.next,c);
      const step={id:arc.next,d,c,prev:curr,arc};
      let i=pending.length;
      while(i && pending[i-1].c<c)i--;
      pending.splice(i,0,step);
    }
  }
  return fallback;
}

export function accessPaths(rows,pins) {
  const graph=new Map(),selected=new Map(),stats={paths:0,km:0,streets:0};
  for(const r of rows) {
    const {pts:p,ids}=r;
    for(let i=1;i<ids.length;i++) {
      const j=i*2,L=hypot(p[j]-p[j-2],p[j+1]-p[j-1]);
      append(graph,ids[i-1],{r,i,L,back:false,next:ids[i]});
      append(graph,ids[i],{r,i,L,back:true,next:ids[i-1]});
    }
  }
  const served=new Set();
  for(const [id,p] of pins) {
    if(served.has(id) || !p.open || p.street || !graph.has(id))continue;
    let hit=trace(graph,pins,id,!p.incoming);
    if(!hit)continue;
    if(pins.get(hit.id)?.street)stats.streets++;
    else served.add(hit.id);
    stats.paths++;
    while(hit.arc) {
      const {r,i,L}=hit.arc;
      if(!selected.has(r))selected.set(r,new Set());
      if(!selected.get(r).has(i))stats.km+=L/1000;
      selected.get(r).add(i);
      hit=hit.prev;
    }
  }
  const ways=[];
  for(const [r,indices] of selected)for(let i=1;i<r.ids.length;) {
    if(!indices.has(i)){i++;continue;}
    const start=i-1;
    while(indices.has(i))i++;
    ways.push({...r,access:true,link:1,pts:r.pts.slice(2*start,2*i),ids:r.ids.slice(start,i)});
  }
  return {ways,stats};
}

export async function servicePaths(file,rows) {
  const pins=terminals(rows),region=new Set(),service=[],used=new Set(rows.map(r=>r.id));
  const local=new Map();
  for(const {x,z,open} of pins.values())if(open) {
    const k=cell(x,z);
    for(let a=-3;a<=3;a++)for(let b=-3;b<=3;b++)region.add(k+a*65536+b);
  }
  for await(const r of referenceWays(file)) {
    if(used.has(r.id))continue;
    const {ids,pts:p,cls}=r;
    if(cls<5 || cls===9) {
      for(let i=0;i<ids.length;i++) {
        const id=ids[i];
        if(!pins.has(id) && !region.has(cell(p[2*i],p[2*i+1])))continue;
        const k=i===ids.length-1?i-1:i+1;
        const dx=p[2*k]-p[2*i],dz=p[2*k+1]-p[2*i+1],L=hypot(dx,dz);
        if(L && (!local.has(id) || local.get(id).cls>cls))
          local.set(id,{cls,u:dx/L,v:dz/L,bridge:r.bridge,tunnel:r.tunnel});
      }
    } else if(ids.some((id,i)=>region.has(cell(p[2*i],p[2*i+1]))))service.push(r);
  }
  for(const r of service)for(const id of r.ids)
    if(local.has(id) && !pins.has(id))pins.set(id,{});
  for(const [id,pin] of pins)pin.street=local.get(id);
  const result=accessPaths(service,pins);
  return {...result,local};
}
