// Offline vertical alignment on the graph of explicit Seoul carriageways.
// Absolute heights include terrain. Endpoints shared by several tiles have
// one variable. Portal, fixed ground contact and free ends are hard anchors.
import {nodeKey,segmentGrid} from './road-reference.mjs';
const {min,max,hypot,round,abs}=Math;
const clamp=(y,a,b)=>max(a,min(y,b));

export function inspectProfile(d,y) {
  let steep=0,kinks=0,peak=0;
  for(let i=0;i<d.length;i++) {
    let b=i;
    while(b+1<d.length && d[b]-d[i]<9)b++;
    if(d[b]-d[i]<8)continue;
    const g=(y[b]-y[i])/(d[b]-d[i]);
    peak=max(peak,abs(g));
    if(abs(g)>.10)steep++;
    let c=b;
    while(c+1<d.length && d[c]-d[b]<9)c++;
    if(d[c]-d[b]>=8 && abs((y[c]-y[b])/(d[c]-d[b])-g)>.06)kinks++;
  }
  return {steep,kinks,peak};
}

function graph(rows) {
  const joints=new Map(),all=[];
  for(const r of rows) {
    // A portal cut can retain its boundary sample twice.
    for(let i=r.d.length-1;i>0;i--)if(r.d[i]===r.d[i-1] && r.Y[i]===r.Y[i-1])
      for(const list of [r.P,r.Y,r.G,r.d,r.wet||[]])list.splice(i,1);
    r.before=inspectProfile(r.d,r.Y);
    r.nodes=r.P.map(([x,z],i)=>{
      const end=i===0 || i===r.P.length-1;
      const k=end && nodeKey(x,z);
      const value=r.Y[i],ground=r.G[i];
      let v=end && joints.get(k);
      if(!v) {
        const low=ground==null?value:min(value,max(ground+.18,r.wet?.[i] ? 8.05 : -Infinity));
        v={x,z,value,base:value,low,high:low<value?value+4.5:value,adj:[],arms:[]};
        if(end)joints.set(k,v);
        all.push(v);
      }
      // Regraded ground can part two deck ends by a few centimetres. They share one node, so the fit joins them again.
      if(abs(v.base-value)>.25)throw Error('Deck joint already split '+k);
      if(r.pinned || r.constrained || end && (!(r.f&(i===0?8:16)) || r.f>=224))v.low=v.high=v.base;
      v.arms.push(r);
      return v;
    });
    for(let i=1;i<r.P.length;i++) {
      const a=r.nodes[i-1],b=r.nodes[i],d=r.d[i]-r.d[i-1];
      if(!(d>0))throw Error('Coincident deck samples');
      a.adj.push([b,d]);
      b.adj.push([a,d]);
    }
  }
  for(const v of joints.values())if(v.adj.length<2)v.low=v.high=v.base;
  const active=[],components=[];
  for(const r of rows) {
    if(r.component || !(r.before.steep || r.before.kinks))continue;
    const group=new Set([r]);
    for(const q of group) {
      q.component=group;
      for(const n of [q.nodes[0],q.nodes.at(-1)])if(n.low<n.base)for(const p of n.arms)group.add(p);
    }
    components.push(group);
  }
  for(const v of all)if(v.low<v.base && v.arms[0].component)active.push(v);
  return {active,components};
}

// Constrain the underside before easing the vertical alignment. Where a
// crossing already has less than the target separation retain that gap.
// The minimum height is a model constraint, not measured headroom.
function protect(active,rows,ground) {
  const below=segmentGrid(40);
  for(const row of rows)below.add({row,pts:row.P.flat(),w:row.w});
  for(const v of active) {
    function limit(s,d,t) {
      const q=s.r.row;
      if(q && v.arms.includes(q))return;
      const i=s.k/2;
      const level=q ? q.Y[i-1]*(1-t)+q.Y[i]*t : s.r.elevation(s.x+t*s.dx,s.z+t*s.dz);
      if(level==null || !q && level>=v.base-.6)return;
      for(const r of v.arms) {
        if(d>(r.w+s.r.w)/2+1)continue;
        if(q && (q.nodes[0]===r.nodes[0] || q.nodes.at(-1)===r.nodes[0] ||
                 q.nodes[0]===r.nodes.at(-1) || q.nodes.at(-1)===r.nodes.at(-1))) {
          const j=q.nodes[0]===r.nodes[0] || q.nodes.at(-1)===r.nodes[0]?r.nodes[0]:r.nodes.at(-1);
          if(hypot(v.x-j.x,v.z-j.z)<r.w+q.w)continue;
        }
        const parallel=v.adj.every(([n,L])=>abs((n.x-v.x)*s.u+(n.z-v.z)*s.v)>.92*L);
        if(parallel && (d>s.r.w/2 || abs(v.base-level)<3))continue;
        if(q && level>v.base) {
          v.high=min(v.high,v.base+.25*max(0,level-v.base-5.6));
        } else {
          v.low=max(v.low,v.base-(q?.75:1)*max(0,v.base-level-5.6));
        }
      }
    }
    ground.near(v.x,v.z,36,limit);
    below.near(v.x,v.z,36,limit);
  }
}

// Minimize the integral of slope squared plus a penalty on moving the
// original profile. Weight by actual length so a cluster of short segments
// does not move a crest. Shared endpoints participate in all incident runs.
function relax(points,scale) {
  // Dense indices avoid walking object graphs for each sweep.
  const neighbours=[],fixed=new Set(),n=points.length;
  for(const v of points) {
    v.index=neighbours.length;
    neighbours.push(v);
    for(const [a] of v.adj)if(a.low>=a.high)fixed.add(a);
  }
  for(const v of fixed) {
    v.index=neighbours.length;
    neighbours.push(v);
  }
  const y=Float64Array.from(neighbours,v=>v.base);
  const low=Float64Array.from(points,v=>v.low),high=Float64Array.from(points,v=>v.high);
  const ends=new Uint32Array(n+1);
  for(let i=0;i<n;i++)ends[i+1]=ends[i]+points[i].adj.length;
  const links=new Uint32Array(ends[n]),weight=new Float64Array(ends[n]);
  const factor=new Float64Array(n),bias=new Float64Array(n);
  let t=0;
  for(const v of points) {
    let sum=0,span=0;
    for(const [a,d] of v.adj) {
      if(neighbours[a.index]!==a)throw Error('Missing profile neighbour');
      links[t]=a.index;
      sum+=weight[t++]=1/d;
      span+=d;
    }
    const keep=span/(2*scale*scale);
    factor[v.index]=1/(sum+keep);
    bias[v.index]=keep*v.base;
  }
  let iterations=0;
  for(;iterations<600;iterations++) {
    let largest=0;
    for(let i=0;i<n;i++) {
      let h=bias[i];
      for(let j=ends[i];j<ends[i+1];j++)h+=weight[j]*y[links[j]];
      const z=clamp(y[i]+1.82*(factor[i]*h-y[i]),low[i],high[i]);
      largest=max(largest,abs(z-y[i]));
      y[i]=z;
    }
    if(largest<.00005)break;
  }
  for(let i=0;i<n;i++)points[i].value=y[i];
  return iterations;
}

// Piecewise linear vertical curves. Keep both ends and recursively bound
// the maximum difference from the solved profile in metres.
export function simplify(d,y,slack=.009) {
  const last=d.length-1,out=[0,round(y[0]*1000)];
  function part(a,b) {
    const slope=(y[b]-y[a])/(d[b]-d[a]);
    let split=-1,err=slack;
    for(let i=a+1;i<b;i++) {
      const delta=abs(y[i]-y[a]-slope*(d[i]-d[a]));
      if(delta>err) {err=delta;split=i;}
    }
    if(split>=0) {part(a,split);part(split,b);}
    else out.push(round(d[b]*1000),round(y[b]*1000));
  }
  part(0,last);
  return out;
}

// Profiles are stored in steps of 0.1 m along the road and 1 cm in height.
export function coarse(path) {
  const out=[];
  for(let i=0;i<path.length;i+=2) {
    const s=round(path[i]/100)*100,y=round(path[i+1]/10)*10;
    if(i && s<=out.at(-2)) {
      if(i+2<path.length || out.length===2)continue;
      out.length-=2;
    }
    out.push(s,y);
  }
  return out;
}

export function sample(path,d) {
  let j=2;
  return d.map((m,i)=>{
    if(i===0)return path[1]/1000;
    if(i===d.length-1)return path.at(-1)/1000;
    const x=m*1000;
    while(j+2<path.length && path[j]<x)j+=2;
    const t=clamp((x-path[j-2])/(path[j]-path[j-2]),0,1);
    return (path[j-1]*(1-t)+path[j+1]*t)/1000;
  });
}

// Evaluate the quantized result, including approaches sharing a joint.
// Never buy a reduction on one road by adding a steep run on its neighbour.
function evaluate(group,blend) {
  let gain=0;
  const proposal=[];
  for(const r of group) {
    const y=r.nodes.map((v,i)=>r.Y[i]+blend*(v.value-r.Y[i]));
    if(y.every((h,i)=>abs(h-r.Y[i])<.001))continue;
    const profile=simplify(r.d,y),target=sample(profile,r.d);
    const a=r.before,b=inspectProfile(r.d,target);
    if(b.steep>a.steep || b.kinks>a.kinks || b.peak>max(.098,a.peak+.0003))return;
    gain+=a.steep-b.steep+2*(a.kinks-b.kinks)+60*(max(.09,a.peak)-max(.09,b.peak));
    proposal.push({r,profile,target});
  }
  if(gain>(group.gain||.2)) {
    group.proposal=proposal;
    group.gain=gain;
  }
}

export function fitDeckGrades(rows,ground) {
  const {active,components}=graph(rows);
  protect(active,rows,ground);
  const points=active.filter(v=>v.low<v.high);
  const profiles=new Map(),totals={groups:components.length,vertices:points.length,iterations:[]};
  for(const scale of [12,35,90]) {
    totals.iterations.push(relax(points,scale));
    for(const group of components)for(const blend of [1,.8,.5,.25])evaluate(group,blend);
  }
  for(const group of components) {
    for(const {r,profile,target} of group.proposal||[]) {
      r.target=target;
      profiles.set(r,profile);
    }
  }
  for(const r of rows)if(r.constrained) {
    const path=simplify(r.d,r.Y);
    r.target=sample(path,r.d);
    profiles.set(r,path);
  }
  return {profiles,totals};
}
