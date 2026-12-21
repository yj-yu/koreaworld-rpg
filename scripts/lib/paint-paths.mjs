import { paintKey, stripeFlags } from '../../public/traffic-ext/paint-key.js';
import { RFLAG_BRIDGE, RFLAG_ONEWAY, RFLAG_CONT0, RFLAG_EXPLICIT, RFLAG_LAYER_MASK, REGIONAL_ROUTED, REGIONAL_VIADUCT } from '../../src/chunk-decode.js';

// Use decoded Float32 positions, including the rounding in distant regions.
// Shared 10 cm points agree exactly. Never snap across a divider or junction.
const key=(x,z)=>Math.round(x*10)*16777216+Math.round(z*10);
const angle=(r,end)=>{
  const a=r.pts, i=end?a.length-2:0, j=end?i-2:2;
  const x=a[j]-a[i], z=a[j+1]-a[i+1], len=Math.hypot(x,z);
  return [x/len,z/len,len/Math.ceil(len/3)];
};
const mod=x=>((x%8)+8)%8;
const bearing=(x,z)=>1+(Math.round(Math.atan2(z,x)*32767/Math.PI)+65534)%65534;
const pathLength=a=>{
  let sum=0;
  for(let i=2;i<a.length;i+=2) sum+=Math.hypot(a[i]-a[i-2],a[i+1]-a[i-1]);
  return sum;
};

// A half-edge is 2*road + end (0=start, 1=end). At most one continuation
// is allowed. Mark all interior vertices before matching, including T junctions.
export function paintGraph(match, near) {
  const edges=[], decks=[], nodes=new Map(), stats={ roads:0, joins:0, crossTile:0,
    chains:0, ringRoads:0, supported:0, multiLaneJoins:0, maxErrorMm:0, examples:[] };
  const seen=(p,i)=>{
    const prev=nodes.get(p);
    if(prev==null) nodes.set(p,i);
    else if(typeof prev==='number' && prev>=0 && i>=0) nodes.set(p,[prev,i]);
    else if(Array.isArray(prev) && prev.length===2 && i>=0)prev.push(i);
    else nodes.set(p,-1);
  };
  function add({tx,tz,roads},local=true) {
    const tile=tx+','+tz;
    for(const {c,w,flags:bits,pts} of roads) {
      const flags=stripeFlags(c,w,bits);
      if (c>4 || pts.length<4) continue;
      if(flags&RFLAG_BRIDGE) {
        if(w>=5 || !local && (flags&(RFLAG_EXPLICIT|REGIONAL_ROUTED))===REGIONAL_ROUTED)
          decks.push({tile,local,c,w,flags,pts,length:pathLength(pts),
            next:[-1,-1], normal:[0,0], phase:0, count:0, visited:false});
        continue;
      }
      const idx=edges.length*2, n=pts.length-2;
      for(let i=0;i<=n;i+=2) seen(key(pts[i],pts[i+1]),w<5?-1:i===0?idx:i===n?idx+1:-1);
      if(w>=5) edges.push({tile,local,c,w,flags,pts,length:pathLength(pts),
        next:[-1,-1], normal:[0,0], phase:0, count:0, visited:false});
    }
  }
  function bake() {
    stats.roads=edges.length;
    for(const pair of nodes.values()) {
      if(pair.length!==2)continue;
      const [u,v]=pair, a=edges[u>>1], b=edges[v>>1], e=u&1, f=v&1;
      if(a===b || a.c!==b.c || a.flags!==b.flags || a.w!==b.w || (a.flags&RFLAG_ONEWAY && e===f)) continue;
      const [x,z,l]=angle(a,e),[X,Z,L]=angle(b,f);
      // A common transverse row cannot turn farther than the nearest sampled
      // row. Leave very short kinks to normal junction handling.
      if(!(x*X+z*Z<-.95 && a.w*.25*Math.abs(x*Z-z*X)<.65*Math.min(l,L)))continue;
      a.next[e]=v; b.next[f]=u;
      a.normal[e]=bearing((e?-1:1)*(x-X),(e?-1:1)*(z-Z));
      b.normal[f]=e===f ? 1+(a.normal[e]-1+32767)%65534 : a.normal[e];
    }
    const out=new Map();
    for(let i=0;i<edges.length;i++) {
      const r=edges[i];
      if(r.visited || r.next[0]>=0 && r.next[1]>=0) continue;
      const chain=[], votes=new Float64Array(10);
      let distance=0;
      for(let h=2*i+(r.next[0]<0?0:1);h>=0;) {
        const a=edges[h>>1], reverse=h&1;
        a.visited=true;
        // The shader paints [0,3] modulo 8. Reversing a centreline reflects
        // the painted interval about 1.5 m, not about zero.
        a.phase=Math.round(mod(reverse?3-distance-a.length:distance)*512)&4095;
        chain.push([a,reverse]);
        if(match && a.local) match(a).forEach((v,k)=>{votes[k]+=v;});
        distance+=a.length;
        h=a.next[1-reverse];
      }
      const count=votes.findIndex(n=>n>.6*distance);
      if(chain.length>1) stats.chains++;
      for(let j=0;j<chain.length;j++) {
        const [a,reverse]=chain[j];
        if(count>0) {a.count=count; stats.supported++;}
        if(j>0) {
          const [p,rev]=chain[j-1];
          stats.joins++;
          if(a.tile!==p.tile) stats.crossTile++;
          const err=(s,t)=>{
            const diff=mod((rev?3-s:s+p.length)-(reverse?3-t-a.length:t));
            return Math.min(diff,8-diff);
          };
          // Baseline uses raw chain length only. End extensions are measured
          // separately by the renderer tests.
          const before=err(0,0), after=err(p.phase/512,a.phase/512);
          const one=!!(a.flags&RFLAG_ONEWAY), half=Math.min(200,Math.round(a.w*5))/10;
          const n=a.count || Math.max(1,Math.floor((half-.5)*(one?2:1)/(one?3.2:3.15)+.35));
          if(n>1)stats.multiLaneJoins++;
          stats.maxErrorMm=Math.max(stats.maxErrorMm,1000*after);
          if(after>.002)throw Error('Broken phase at '+a.tile);
          const k=reverse?a.pts.length-2:0, x=a.pts[k], z=a.pts[k+1];
          if(near ? Math.hypot(x-near.x,z-near.z)<=near.radius :
            n>1 && before>3 && p.tile!==a.tile && stats.examples.length<4) {
            stats.examples.push({from:p.tile,to:a.tile,x,z,one,width:a.w,lanes:n,
              source:a.count?'map':'width',resetErrorM:before,phaseErrorMm:after*1000});
          }
        }
        if(chain.length===1 && !a.count) continue;
        const id=paintKey(a.c,a.w,a.flags,a.pts);
        let records=out.get(a.tile);
        if(!records) out.set(a.tile,records=new Map());
        if(records.has(id))throw Error('Duplicate paint key in '+a.tile);
        records.set(id,[a.phase+(a.count<<12),...a.normal]);
      }
    }
    // Closed rings use a different shader period and have no natural origin.
    stats.ringRoads=edges.reduce((n,r)=>n+!r.visited,0);
    stats.continuity=connectPaint(edges,decks,nodes,out);
    nodes.clear();
    return {out,stats};
  }
  return {add,bake};
}

// Resolve painted distance separately from the lane-count vote. A bridge,
// driveway or width transition must never propagate a guessed lane count or
// change a shared road normal, the centreline, or the route passed to traffic.
function connectPaint(edges,decks,nodes,out) {
  const stats={decks:decks.length,approaches:0,spans:0,minorArms:0,exits:0,widths:0,tapers:0,
    acrossTiles:0,wrongHeightEnds:0,maxErrorMm:0,examples:[]};
  const extended=new Set(), tips=new Map();
  const isDeck=r=>r.flags&RFLAG_BRIDGE;
  const routed=r=>!r.local && (r.flags&REGIONAL_ROUTED)===REGIONAL_ROUTED;
  const cont=(r,end)=>!!(r.flags&(RFLAG_CONT0<<end));
  const count=r=>r.count || Math.max(1,Math.floor((Math.round(r.w*5)/10-.5)*
    (r.flags&RFLAG_ONEWAY?2/3.2:1/3.15)+.35));
  const endKey=(r,e)=>{
    const j=e?r.pts.length-2:0;
    return key(r.pts[j],r.pts[j+1]);
  };
  function indexDeck(a) {
    const i=edges.length;
    edges.push(a);
    for(let e=0;e<2;e++) {
      const k=endKey(a,e);
      const group=tips.get(k);
      if(!group)tips.set(k,[i*2+e]);
      else group.push(i*2+e);
    }
  }
  for(const a of decks)if(a.w>=5)indexDeck(a);
  function join(u,v,kind) {
    const a=edges[u>>1],b=edges[v>>1],e=u&1,f=v&1;
    if(a===b || a.c!==b.c || a.next[e]>=0 || b.next[f]>=0 ||
       (a.flags^b.flags)&RFLAG_ONEWAY || a.flags&RFLAG_ONEWAY && e===f)return;
    const [x,z]=angle(a,e),[X,Z]=angle(b,f);
    const curve=kind==='spans' && !a.local && !b.local;
    if(!(x*X+z*Z<(curve?-.86:-.975)))return;
    if(a.w!==b.w && a.c===0 && routed(a) && routed(b) && a.flags&RFLAG_ONEWAY) {
      if((a.flags^b.flags)&~RFLAG_BRIDGE || x*X+z*Z>-.975)return;
      const wide=a.w>b.w?a:b, end=wide===a?e:f;
      const delta=Math.round(10*Math.abs(a.w-b.w));
      // Two bits per end on directed motorways. A single lane has
      // a shoulder, so 2 to 1 changes the paved width by only 2.4 m.
      const code=delta===34?1:delta===68?2:delta===24?3:0;
      if(!code || wide.length<delta*.7)return;
      wide.taper=(wide.taper||0)|(code<<(2*end));
      kind='tapers';
    } else if(kind==='exits') {
      if(a.w!==b.w || !routed(a) || !routed(b) || (a.flags^b.flags)&~RFLAG_BRIDGE)return;
    } else if(kind==='spans' || kind==='approaches') {
      if(a.w!==b.w || (a.flags^b.flags)&4)return;
      if(kind==='spans') {
        if((a.flags^b.flags)&RFLAG_EXPLICIT ||
           a.flags&RFLAG_EXPLICIT && (a.flags^b.flags)&RFLAG_LAYER_MASK ||
           (a.flags&RFLAG_EXPLICIT) && (!cont(a,e)||!cont(b,f)))return;
      } else if(a.flags&RFLAG_EXPLICIT && cont(a,e))return;
    } else if((a.flags^b.flags)&~4 || Math.abs(a.w-b.w)>.08*Math.min(a.w,b.w) ||
              count(a)!==count(b) || count(a)<2)return;
    a.next[e]=v;
    b.next[f]=u;
    // A joint between two regional spans stays up even if the neighbour
    // belongs to another worker, or the original road was cut inside a
    // tile. The distance pass below can still lower it for an approach.
    if(kind==='spans' && !a.local && !b.local)a.normal[e]=b.normal[f]=1602;
    // 65535 is outside the 65534 quantized bearings. Phase only.
    if(!isDeck(a))a.normal[e]=65535;
    if(!isDeck(b))b.normal[f]=65535;
    extended.add(a);
    extended.add(b);
    stats[kind]++;
    if(a.tile!==b.tile)stats.acrossTiles++;
    return true;
  }
  function through(group) {
    if(group.length!==3)return;
    // A controlled-access exit is an additional arm. Its presence must
    // not reset the two through carriageway dashes on either deck level.
    const arms=group.filter(h=>edges[h>>1].c===0);
    if(arms.length===2 && group.every(h=>routed(edges[h>>1])))return join(arms[0],arms[1],'exits');
  }
  for(const [k,group] of tips) {
    const g=nodes.get(k);
    if(through(Array.isArray(g)?group.concat(g):g>=0?group.concat(g):group))continue;
    if(group.length===2)join(group[0],group[1],'spans');
    else if(group.length===1) {
      if(typeof g==='number' && g>=0 && join(group[0],g,'approaches'))continue;
      // A deck can end directly at a fork. Set the abutment height there
      // without imposing the dash phase of either outgoing ramp.
      const h=group[0],road=edges[h>>1],e=h&1;
      if(road.local || !Array.isArray(g))continue;
      const [x,z]=angle(road,e);
      if(g.some(u=>{
        const q=edges[u>>1],[uX,uZ]=angle(q,u&1);
        return !q.local && !isDeck(q) && !(q.flags&64) && x*uX+z*uZ<-.78;
      })) {
        road.normal[e]=1;
        extended.add(road);
      }
    }
  }
  for(const [k,group] of nodes) {
    if(!Array.isArray(group) || tips.has(k))continue;
    if(group.length===2) {
      const [a,b]=group;
      if(edges[a>>1].w!==edges[b>>1].w)join(a,b,'widths');
      continue;
    }
    if(through(group))continue;
    for(let i=0;i<3;i++) {
      const r=edges[group[i]>>1],u=group[(i+1)%3],v=group[(i+2)%3],main=edges[u>>1];
      if(r.c>main.c && r.w<=Math.min(6,.36*main.w) && join(u,v,'minorArms'))break;
    }
  }
  // For regional roads the old tile-edge heuristic could hold an abutment
  // in mid-air. Encode confirmed ground contacts (1) and the distance in
  // decimetres to the nearest confirmed contact along this bridge (2+).
  // Zero keeps the existing profile, including all explicit Seoul layers.
  for(const a of decks)if(!a.local)for(let e=0;e<2;e++) {
    const i=a.next[e];
    if(a.normal[e]!==1 && (i<0 || isDeck(edges[i>>1])))continue;
    a.normal[e]=1;
    const k=e?a.pts.length-2:0,x=a.pts[k],z=a.pts[k+1];
    const [tx,tz]=a.tile.split(',').map(Number);
    if(Math.max(Math.abs(x-500*tx-250),Math.abs(z-500*tz-250))>228) {
      stats.wrongHeightEnds++;
      if(stats.examples.length<4 && count(a)>1)stats.examples.push({x,z,tile:a.tile,w:a.w,c:a.c});
    }
    let d=a.length,h=a.next[1-e];
    while(h>=0 && d<160) {
      const b=edges[h>>1],f=h&1;
      if(!isDeck(b) || b.local)break;
      const prev=edges[b.next[f]>>1],value=2+Math.round(d*10);
      if(b.normal[f] && b.normal[f]<=value)break;
      b.normal[f]=prev.normal[b.next[f]&1]=value;
      d+=b.length;
      h=b.next[1-f];
    }
  }
  // Unmarked routed ramps carry traffic across the same deck joints.
  // Add them only to the height pass, after line matching and tapers.
  for(const a of decks)if(a.w<5)indexDeck(a);
  // At an elevated fork a single paint chain cannot represent all
  // the branches. Compute a shared cap from the shortest distance to any
  // actual ground leg, independently of lane count, width and direction.
  const height=new Map(),queue=[],spans=new Set(decks.filter(a=>!a.local && a.flags&REGIONAL_VIADUCT));
  // Include the whole attached deck. A width change must not leave the
  // untagged half of a joint using the former tile-edge heuristic.
  for(const r of spans)for(const e of [0,1])for(const h of tips.get(endKey(r,e))) {
    const q=edges[h>>1];
    if(!q.local)spans.add(q);
  }
  function lower(k,d) {
    if(d>=(height.get(k)??128))return;
    height.set(k,d);
    queue.push(k);
  }
  for(const [k,group] of tips) {
    if(!group.some(h=>spans.has(edges[h>>1])))continue;
    if(group.some(h=>routed(edges[h>>1]))) {
      if(group.length===1 || nodes.has(k))lower(k,0);
    } else if(group.some(h=>edges[h>>1].normal[h&1]===1))lower(k,0);
  }
  for(let i=0;i<queue.length;i++) {
    const k=queue[i];
    for(const h of tips.get(k)) {
      const a=edges[h>>1];
      if(spans.has(a))lower(endKey(a,1-(h&1)),height.get(k)+a.length);
    }
  }
  for(const a of spans) {
    extended.add(a);
    for(const e of [0,1]) {
      const k=endKey(a,e);
      // A clipped address line by itself is not evidence that the bridge
      // lands here. Preserve its existing endpoint unless a surface arm
      // has been identified. Through joints still share the same cap.
      if(!routed(a) && tips.get(k).length===1)continue;
      // At 5% grade the 5.8 m cap of lower road classes is reached at
      // 116 m. A through road with a higher cap must meet its ramp there.
      let d=height.get(k)??116;
      if(d>116) {
        const group=tips.get(k);
        if(group.some(h=>edges[h>>1].c>=3 && spans.has(edges[h>>1])) &&
           group.some(h=>edges[h>>1].c<3 && spans.has(edges[h>>1])))d=116;
      }
      a.normal[e]=d===0 ? 1 : 2+Math.round(10*d);
    }
  }
  for(let i=0;i<edges.length;i++) {
    const r=edges[i];
    if(r.next[0]>=0 && r.next[1]>=0 || r.done)continue;
    let h=2*i+(r.next[0]<0?0:1),changed=false;
    const chain=[];
    while(h>=0) {
      const a=edges[h>>1];
      a.done=true;
      if(extended.has(a))changed=true;
      chain.push(h);
      h=a.next[1-(h&1)];
    }
    if(!changed)continue;
    let distance=0,previous;
    for(const half of chain) {
      const a=edges[half>>1],reverse=half&1;
      const phase=Math.round(mod(reverse?3-distance-a.length:distance)*512)&4095;
      const origin=reverse ? 3-phase/512-a.length : phase/512;
      if(previous!=null) {
        const delta=mod(origin-previous),mm=Math.min(delta,8-delta)*1000;
        if(mm>2)throw Error('Discontinuous painted approach '+a.tile);
        stats.maxErrorMm=Math.max(stats.maxErrorMm,mm);
      }
      previous=origin+a.length;
      distance+=a.length;
      const id=paintKey(a.c,a.w,a.flags,a.pts);
      if(!out.has(a.tile))out.set(a.tile,new Map());
      // Regional directed motorways derive their count from the packed
      // width. Only these roads can reuse the local survey count nibble.
      if(a.taper && a.count)throw Error('Overlapping lane encodings');
      out.get(a.tile).set(id,[phase+((a.taper || a.count)<<12),...a.normal]);
    }
  }
  return stats;
}
