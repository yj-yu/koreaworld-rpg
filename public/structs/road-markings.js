import {alignDashes,sejongKerb} from './road-paint.js';
import {roadJoins} from './road-joins.js';
import {turnCaps,pinBays} from '../traffic-ext/turn-caps.js';

// One transverse row describes all the lanes at a station on the road.
// Observations can change the paint at that station, never the driving path.
// Distances and association tolerances are in metres, not map pixels.
const {abs,min,max,round,hypot,floor}=Math;
const bin=(i,j)=>i*131072+j;
export const junctionMark=([,,,,type])=>type===14 || type>=32 && type<52;
// All asphalt reds are linear and below .25. Encode a marked row as
// -(flags/4 + red). The vertex shader unpacks it before interpolation.
// Leave the blue channel entirely available to the HD clearance masks.
const SOLID=1, DASH=8, SINGLE=64, OPEN=128, TURN=256, MEDIAN=512, BUS=131072;
function mark(col,j,bits) {
  const red=col[3*j];
  col[3*j]=red<0 ? red-.25*(bits&~floor(-4*red)) : -red-.25*bits;
}
function indexLines() {
  const cells=new Map(),centres=new Map(),bays=new Map();
  function add(x,z,X,Z,type,city) {
    const len=hypot(X-x,Z-z);
    if(!(len>.25 && len<131))return;
    const s={x,z,ux:(X-x)/len,uz:(Z-z)/len,len,type,city};
    if(!city && (type<200 || type===502)) {
      const table=type===502?bays:centres;
      for(let i=floor((min(x,X)-36)/64);i<=floor((max(x,X)+36)/64);i++)
        for(let j=floor((min(z,Z)-36)/64);j<=floor((max(z,Z)+36)/64);j++) {
          const id=bin(i,j);
          if(!table.has(id))table.set(id,[]);
          table.get(id).push(s);
        }
    }
    if(type===502)return;
    const pad=!city && type===111 ? 3 : 2;
    for(let i=floor((min(x,X)-pad)/16);i<=floor((max(x,X)+pad)/16);i++)
      for(let j=floor((min(z,Z)-pad)/16);j<=floor((max(z,Z)+pad)/16);j++) {
        const id=bin(i,j);
        if(!cells.has(id))cells.set(id,[]);
        cells.get(id).push(s);
      }
  }
  function match(x,z,ux,uz,centre,bus=false,paired=false) {
    const rows=cells.get(bin(floor(x/16),floor(z/16)));
    if(!rows)return 0;
    let best=Infinity,result=0;
    for(const s of rows) {
      if((s.type===17)!==bus || (s.type<200)!==centre || abs(ux*s.ux+uz*s.uz)<.985)continue;
      const dx=x-s.x,dz=z-s.z,t=dx*s.ux+dz*s.uz;
      if(t<-.75 || t>s.len+.75)continue;
      const d=abs(dx*s.uz-dz*s.ux);
      if(d>(paired && s.type===121?1.6:centre?1.15:.72))continue;
      // Prefer the national survey to older city observations. A nearby
      // endpoint can fill a small sampling gap, but never win over a hit.
      const cost=(s.city?4:0)+d+(t<0 || t>s.len?1:0)+max(0,-t,t-s.len);
      if(cost<best || cost===best && s.type<result) {best=cost;result=s.type;}
    }
    return result;
  }
  // B2 can describe a solid double line as two oppositely surveyed
  // 501/111s. Intersect at the same station on the carriageway. Never
  // join successive segments, a repeated trace or a pair on one side.
  function gap(x,z,ux,uz) {
    const rows=cells.get(bin(floor(x/16),floor(z/16)));
    if(!rows)return 0;
    let forward,back,up,down;
    for(const s of rows) {
      if(s.city || s.type!==111)continue;
      const dot=ux*s.ux+uz*s.uz;
      // Near a median nose one line can turn 15 degrees away from the
      // road axis. Allow the fan, but reject lines crossing each other.
      if(abs(dot)<.946)continue;
      const dx=x-s.x,dz=z-s.z,t=(dx*ux+dz*uz)/dot;
      if(t<-.02 || t>s.len+.02)continue;
      const d=(dx*s.uz-dz*s.ux)/dot;
      if(abs(d)>2.8)continue;
      if(dot>0) {
        if(forward!==undefined && abs(forward-d)>.08)return 0;
        forward=d; up=s;
      } else {
        if(back!==undefined && abs(back-d)>.08)return 0;
        back=d; down=s;
      }
    }
    if(!up || !down || forward*back>=0 || up.ux*down.ux+up.uz*down.uz>-.94)return 0;
    const width=abs(forward-back);
    if(width<.22 || width>3.75 || abs(forward+back)>.26+.49*width)return 0;
    return width/2;
  }
  // Intersect both directions of the survey at the same station. Some
  // approaches have a turn pocket: both yellow lines stop and resume in
  // parallel. Continue the lane frame across that gap, not the yellow.
  function offset(x,z,ux,uz,wide,bus,radius=5.6) {
    const rows=centres.get(bin(floor(x/64),floor(z/64)));
    if(!rows)return;
    let lo=Infinity,hi=-Infinity,pair=0;
    let start=-Infinity,end=Infinity,from,to,prev=0,next=0;
    for(const s of rows) {
      const dot=ux*s.ux+uz*s.uz;
      if(abs(dot)<(wide?.945:.985))continue;
      const dx=x-s.x,dz=z-s.z,t=(dx*ux+dz*uz)/dot;
      const d=(dx*s.uz-dz*s.ux)/dot;
      const direction=s.type===121?3:dot>0?1:2;
      if(t>=-.2 && t<=s.len+.2) {
        if(abs(d)>(wide?radius:1.1))continue;
        pair|=direction;
        lo=min(lo,d);
        hi=max(hi,d);
      } else if(wide) {
        const k=(t<0?0:s.len)-t,l=k*dot,v=d+k*(s.uz*ux-s.ux*uz);
        if(abs(l)>35 || abs(v)>5.6)continue;
        if(l<0 && l>=start-.65) {
          if(l>start+.65){from=v;prev=direction;}
          else if(abs(from-v)<1.1){from=(from+v)*.5;prev|=direction;}
          start=max(start,l);
        }
        if(l>0 && l<=end+.65) {
          if(l<end-.65){to=v;next=direction;}
          else if(abs(to-v)<1.1){to=(to+v)*.5;next|=direction;}
          end=min(end,l);
        }
      }
    }
    if(bus && pair===3 && hi-lo>=1.2 && hi-lo<2.03)
      return {shift:(lo+hi)*.5,confirmed:true,divided:true};
    if(hi>=lo && hi-lo<1.2 && (pair===3 || max(abs(lo),abs(hi))<=1.1))
      return {shift:(lo+hi)*.5,confirmed:pair===3};
    if(!pair && prev && next && end-start<26 && abs(to-from)<.22*(end-start) &&
       (prev===3 && abs(to)<1.5 || next===3 && abs(from)<1.5))
      return {shift:(from*end-to*start)/(end-start)};
    if(!pair && prev===3 && next===3 && end-start<=35 && abs(to-from)<1.3)
      return {shift:(from*end-to*start)/(end-start),gap:end-start};
  }
  // Some 502 lines are multipart, with different splits in each
  // direction. Intersect the measured segments at this row, never join
  // their endpoints across a bend or a break in the survey.
  function bay(x,z,ux,uz,radius) {
    const rows=bays.get(bin(floor(x/64),floor(z/64)));
    if(!rows)return;
    let best=Infinity,hit;
    for(const s of rows) {
      const dot=ux*s.ux+uz*s.uz;
      if(abs(dot)<.97)continue;
      const dx=x-s.x,dz=z-s.z,t=(dx*ux+dz*uz)/dot;
      const d=(dx*s.uz-dz*s.ux)/dot,over=max(0,-t,t-s.len);
      if(over>3 || abs(d)>radius)continue;
      const cost=abs(d)+2*over+(over>.15?6:0);
      if(cost<best) {
        best=cost;
        hit={shift:d,open:over<=.15};
      }
    }
    return hit;
  }
  return {add,match,offset,bay,gap};
}

// Two adjacent cross sections must support the double. Join only
// unambiguous ends of equivalent streets, at the original way node.
// The overlapping asphalt tips extend past that node in both directions.
function solidPairs(rows,col) {
  const tips=new Map(),work=[];
  for(const row of rows) {
    // Keep measured double or broken styles and white turning bays.
    for(let j=row.a;j<=row.end;j++) {
      const red=col[3*j];
      if(col[3*j+2]&(1|32|64|128) || red<=-MEDIAN/4) {
        row.space=0;
        break;
      }
    }
    if(!row.space)continue;
    if(row.prev?.space)row.prev.next=row;
    else row.prev=null;
    if(row.node) {
      const key=row.node[0]+','+row.node[1];
      if(!tips.has(key))tips.set(key,[]);
      tips.get(key).push(row);
    }
  }
  for(const ends of tips.values()) {
    if(ends.length!==2)continue;
    const [a,b]=ends;
    if(a.count!==b.count || a.ux*b.ux+a.uz*b.uz>-.985 ||
        !(a.prev || a.next) || !(b.prev || b.next))continue;
    a.mate=b;
    b.mate=a;
  }
  for(const row of rows)if(row.space && (row.prev || row.next)) {
    if(!row.mate && (!row.prev || !row.next))row.space=.15;
    work.push(row);
  }
  // Limit lateral drift to 18 cm per metre. A split has zero length,
  // so its two ends agree even if the next way is stored backwards.
  function limit(row,space) {
    if(row && row.space>space) {
      row.space=space;
      work.push(row);
    }
  }
  for(let i=0;i<work.length;i++) {
    const row=work[i];
    if(row.prev)limit(row.prev,row.space+.18*row.step);
    if(row.next)limit(row.next,row.space+.18*row.next.step);
    limit(row.mate,row.space);
  }
  for(const row of rows)if(row.space && (row.prev || row.next)) {
    // The default half-gap in the shader is 14.5 cm. Wider reservations
    // are quantized down to the last 5 cm still within the lane budget.
    const gap=floor(20*row.space+1e-5);
    for(let j=row.a;j<=row.end;j++) {
      col[3*j+2]|=34;
      if(gap>=4)mark(col,j,(gap+1)*MEDIAN);
    }
  }
}

// Bound the lateral rate where two surveys disagree, a neighbour ends
// or a width estimate changes. The midpoint of the upper and lower slope
// envelopes keeps already consistent stations exactly on their survey.
// A missing partner pins the ordinary 52 cm edge instead of borrowing
// a median across an island. The 1:5 taper is a display estimate.
function fairMedian(P,rows,edge=.52) {
  const low=[],high=[],reach=[];
  function sweep(i,j) {
    if(rows[i]?.end && !rows[j])return;
    // Taper to the nearer edge of a diverging yellow pair. Using
    // the centre of the growing gap bends both stripes too early.
    const half=!rows[j] && rows[i]?.bus?.gap>1.15 && rows[i].target<edge?
      .5*rows[i].bus.gap:0;
    const d=.2*hypot(P[i][0]-P[j][0],P[i][1]-P[j][1])+half;
    low[i]=min(low[i],low[j]+d);
    high[i]=max(high[i],high[j]-d);
    reach[i]=min(reach[i],reach[j]+d);
  }
  for(let i=0;i<rows.length;i++) {
    low[i]=high[i]=rows[i]?.target??edge;
    reach[i]=rows[i]?Infinity:0;
    if(i)sweep(i,i-1);
  }
  for(let i=rows.length-1;i>=0;i--) {
    if(i<rows.length-1)sweep(i,i+1);
    if(rows[i])rows[i].target=max(edge-reach[i],min(edge+reach[i],(low[i]+high[i])*.5));
  }
}

// Match the opposing 3 m dash in an 8 m cycle. Reflect its station
// so both arcs still increase in their own direction of travel. Take
// the nearest period to avoid a reset where the facing road changes.
// Every vertex in a transverse row must keep the same V. HD projection
// uses the equal-V edge to find the local direction across a triangle.
function sharePhase(pairs,ribbons,uv,pos) {
  const paths=new Map(ribbons.map(row=>[row.r,row]));
  let previous,cursor=0,shift=0;
  for(const pair of pairs) {
    const {a,end,x,z,other}=pair;
    const row=paths.get(other);
    if(!row) { previous=undefined; continue; }
    const {P,n,start}=row;
    const distance=i=>(x-P[i][0])**2+(z-P[i][1])**2;
    const next=previous && a===previous.end+1 && pair.r===previous.r;
    if(next && previous.other===other) {
      while(cursor && distance(cursor-1)<distance(cursor))cursor--;
      while(cursor+1<P.length && distance(cursor+1)<distance(cursor))cursor++;
    } else {
      cursor=0;
      for(let i=1;i<P.length;i++)if(distance(i)<distance(cursor))cursor=i;
    }
    const first=start+n*cursor,last=first+n-1,m=first+(n>>1);
    const dx=pos[3*first+2]-pos[3*last+2],dz=pos[3*last]-pos[3*first];
    const w=hypot(dx,dz)||other.w,u=dx/w,v=dz/w;
    const delta=.6-uv[2*m+1]-.2*((x-pos[3*m])*u+(z-pos[3*m+2])*v)-uv[2*a+1];
    shift=delta-1.6*round((delta-(next?shift:0))/1.6);
    pair.shift=shift;
    previous=pair;
  }

  // Preserve the longitudinal phase set at a join. An opposing lane may
  // leave the tile, or end before this one. Ease its correction to zero
  // at each such break. Bound the change to 10 cm per metre so that
  // shorter rows cannot reverse the dash direction near a bend.
  function constrain(i,step) {
    let last;
    for(;i>=0 && i<pairs.length;i+=step) {
      const p=pairs[i],s=uv[2*p.a+1];
      if(p.shift==null) { last=undefined; continue; }
      if(last && last.r===p.r && (step>0?last.end+1===p.a:p.end+1===last.a)) {
        const d=.1*abs(s-uv[2*last.a+1]);
        p.shift=max(last.shift-d,min(last.shift+d,p.shift));
      } else {
        const {P,start,n,ends}=paths.get(p.r),at=step>0?0:1;
        if(p.a!==start+(at?P.length-1:0)*n || P.arc!=null || ends?.[at]?.other)
          p.shift=0;
      }
      last=p;
    }
  }
  constrain(0,1);
  constrain(pairs.length-1,-1);
  for(const {a,end,shift} of pairs)if(shift) {
    for(let j=a;j<=end;j++)uv[2*j+1]+=shift;
  }
}

// Detect short, turning one-way branches which share a fork with
// a wider network. Their map width often describes the entire arterial.
// Painting six extra lanes on a right turn cuts straight across the mainline.
function isTurn(r,nearby,ways) {
  if(!r.o || r.u || r.v || r.c===0 || (r.f&176)===48)return false;
  const p=r.pts,a=p[0],b=p[1],c=p.at(-2),d=p.at(-1);
  const dx=b[0]-a[0],dz=b[1]-a[1],ux=d[0]-c[0],uz=d[1]-c[1];
  const cos=(dx*ux+dz*uz)/(hypot(dx,dz)*hypot(ux,uz));
  if(r.w>=11 && !(cos<.94))return false;
  let length=0;
  for(let i=1;i<p.length;i++)length+=hypot(p[i][0]-p[i-1][0],p[i][1]-p[i-1][1]);
  if(length>125)return false;
  // A straight slip can also peel away diagonally. Require a wider
  // through road entering and leaving the exact same node, in that order.
  function slip([x,z],tx,tz) {
    const L=hypot(tx,tz);
    let incoming,outgoing;
    for(const s of nearby(x,z)) {
      if(s[9] || s[8]>r.c || s[4]<.85*r.w || !ways[s[7]].o)continue;
      const dot=tx*s[5]+tz*s[6];
      if(dot<.5*L || dot>.98*L)continue;
      if(x===s[0] && z===s[1])outgoing=s;
      if(x===s[2] && z===s[3])incoming=s;
    }
    return incoming && outgoing && incoming[5]*outgoing[5]+incoming[6]*outgoing[6]>.97;
  }
  if(r.w<11 && (slip(a,dx,dz) || slip(d,ux,uz)))return true;
  if(r.w<8 || !(cos<.94) || length>7*r.w)return false;
  const fork=([x,z])=>nearby(x,z).filter(s=>!s[9] && ways[s[7]]!==r && s[4]>=3.5 &&
    (x===s[0] && z===s[1] || x===s[2] && z===s[3])).length>=2;
  return cos<.82 ? fork(a) || fork(d) : fork(a) && fork(d);
}

// Intersect the surveyed axis with a transverse row between two
// directed roads. Use the original 501 pair as an independent guard.
function busAxis(paths,x,z,ux,uz,expect) {
  let best=Infinity,hit;
  for(const p of paths)for(let i=4;i<p.length;i+=2) {
    const a=p[i-2],b=p[i-1],u=p[i]-a,v=p[i+1]-b,dot=u*ux+v*uz;
    if(dot*dot<.97*(u*u+v*v) || !dot)continue;
    const t=((x-a)*ux+(z-b)*uz)/dot,shift=((x-a)*v-(z-b)*u)/dot;
    const beyond=max(0,-t,t-1)*abs(dot),error=abs(shift-expect);
    if(error>.48 || beyond>1.4 || error+beyond>=best)continue;
    hit={shift,path:p,k:i,gap:p[0],width:p[1],clearance:p.clearance??2.7,
      own:p.sides?.[+(dot>0)],facing:p.sides?.[+(dot<0)],refs:p.refs};
    best=error+beyond;
  }
  return hit;
}

// Only a separately drawn, measured platform can cover a continuation
// below a footway. Its inboard kerb must be alongside this 501 pair.
function platformAt(platforms,x,z,ux,uz) {
  if(!platforms)return false;
  for(const {profile} of platforms)for(let i=1;i<profile.length;i++) {
    const [a,b]=profile[i-1],[X,Z]=profile[i];
    const u=X-a,v=Z-b,dot=u*ux+v*uz;
    if(dot*dot<.92*(u*u+v*v) || !dot)continue;
    const t=((x-a)*ux+(z-b)*uz)/dot;
    // A rounded nose can end several samples before the clearance
    // of the next stored section changes. Only continue the adjacent
    // carriageway where the two measured 501s still agree.
    if(max(0,-t,t-1)*abs(dot)>7)continue;
    const offset=((b-z)*u-(a-x)*v)/Math.hypot(u,v);
    if(offset>=2.65 && offset<5.5)return true;
  }
  return false;
}

// When a paired municipal crossing cuts a 501, either carriageway can
// end in the middle of the walk. Interpolate between the two measured
// ends, including the road on the next tile. Start from a confirmed
// bus row on this ribbon and stop at a bay or a change in direction.
function throughWalk(P,rows,hw,[,,,,,,,x,z,X,Z]) {
  const u=X-x,v=Z-z,L=hypot(u,v);
  for(let i=0;i<P.length;i++) {
    const a=rows[i];
    if(!a?.bus || a.end)continue;
    for(const step of [-1,1]) {
      if(!P[i+step] || rows[i+step]?.bus)continue;
      let last=a.target;
      for(let j=i;P[j] && (i===j || !rows[j]?.bus);j+=step) {
        if(rows[j]?.bay || rows[j]?.opening)break;
        const [A,B]=P[max(0,j-1)],[C,D]=P[min(j+1,P.length-1)];
        const [c,d]=P[j],dx=C-A,dz=D-B,len=hypot(dx,dz),dot=dx*u+dz*v;
        if(!len || abs(dot)<.97*L*len)break;
        const t=((c-x)*dx+(d-z)*dz)/dot;
        if(max(0,-t,t-1)*L>(i===j?5:2))break;
        const target=hw+((z+t*v-d)*dx-(x+t*u-c)*dz)/len;
        if(abs(target-last)>(i===j?.85:.16+.2*hypot(c-P[j-step][0],d-P[j-step][1])))break;
        if(i!==j)rows[j]={...a,target,end:true};
        last=target;
      }
    }
  }
}

// Boundaries stop at a zebra even when the underlying road continues.
// The opposite carriageway can split into two records at that crossing.
function continuation(a,b) {
  if(a.c!==b.c || abs(a.w-b.w)>2.5)return false;
  const p=a.pts,q=b.pts,[x,z]=p.at(-1);
  if(q[0][0]!==x || q[0][1]!==z)return false;
  const u=x-p.at(-2)[0],v=z-p.at(-2)[1],U=q[1][0]-x,V=q[1][1]-z;
  return u*U+v*V>.985*hypot(u,v)*hypot(U,V);
}
function acrossZebras(P,profile,hw,crossings) {
  for(let i=0;i<profile.length-2;i++) {
    const a=profile[i];
    if(!a?.bus || a.end || profile[i+1] || !a.partner)continue;
    let j=i+2;
    while(j<profile.length && !profile[j])j++;
    const b=profile[j];
    if(!b?.bus || b.end || !b.partner || a.partner!==b.partner &&
      !continuation(a.partner,b.partner) && !continuation(b.partner,a.partner))continue;
    const [x,z]=P[i],dx=P[j][0]-x,dz=P[j][1]-z,len=hypot(dx,dz);
    if(len>28 || len<1 || abs(a.target-b.target)>.15*len)continue;
    const u=dx/len,v=dz/len,bands=[];
    const zebra=crossings.some(p=>{
      if(!p)return false;
      const [X,Z,U,V,w,h]=p;
      const along=u*(X-x)+v*(Z-z),side=u*(Z-z)-v*(X-x);
      const offset=hw-a.target+(a.target-b.target)*along/len;
      if(abs(U*u+V*v)<.96 || w<2.8 || abs(side+offset)+1>=w ||
          along<=0 || along>=len)return false;
      if(w>=6 && len<=19 && abs(along-len*.5)<h+2)return true;
      // The narrow half of a platform crossing or a longer break
      // needs two distinct, aligned bands over the same centre.
      if(bands.some(([t,s,H])=>abs(s-side)<1.7 && abs(abs(along-t)-H-h)<1.1 &&
          abs(t+along-len)<10 && abs(t-along)>2.6))return true;
      bands.push([along,side,h]);
      return false;
    });
    if(!zebra)continue;
    for(let k=i+1;k<j;k++) {
      const t=hypot(P[k][0]-x,P[k][1]-z)/len;
      profile[k]={...a,target:a.target+(b.target-a.target)*t,bus:t<.5?a.bus:b.bus};
    }
    i=j-1;
  }
}

// Lanes count from the bus lane where one is measured and from the centre
// line elsewhere, up to a metre apart. Where the survey pauses at a crossing
// or a junction, carry the frame on the straight line between both ends.
function bridgeBus(P,profile) {
  for(let i=0;i<profile.length-2;i++) {
    const a=profile[i];
    if(!a?.bus || a.end || profile[i+1]?.bus)continue;
    let j=i+1;
    while(profile[j] && !profile[j].bus && !profile[j].bay && !profile[j].opening)j++;
    const b=profile[j],[x,z]=P[i];
    if(j===i+1 || !b?.bus || b.end)continue;
    const dx=P[j][0]-x,dz=P[j][1]-z,len=hypot(dx,dz);
    if(len>28 || abs(a.target-b.target)>.15*len)continue;
    const rows=[];
    for(let k=i+1;k<j;k++) {
      const t=hypot(P[k][0]-x,P[k][1]-z)/len,mix=(u,v)=>u+(v-u)*t;
      const target=mix(a.target,b.target);
      if(abs(profile[k].target-target)>1)break;
      rows.push({...profile[k],target,wide:true,bus:{...(t<.5?a.bus:b.bus),
        width:mix(a.bus.width,b.bus.width)}});
    }
    if(rows.length===j-i-1)for(const [k,row] of rows.entries())profile[i+1+k]=row;
    i=j-1;
  }
  // Each surveyed stretch has one lane width. Ease from one to the next
  // over 11 m to either side of the joint. The blue line is painted from
  // this width, so keep it within 8 cm of its survey.
  const width=profile.map(p=>p?.bus?.width);
  for(let i=1;i<P.length;i++) {
    const a=width[i-1],b=width[i];
    if(!(abs(a-b)>.1))continue;
    const [x,z]=P[i];
    for(const step of [-1,1])for(let k=step<0?i-1:i;profile[k]?.bus && width[k]===(step<0?a:b);k+=step) {
      const d=hypot(P[k][0]-x,P[k][1]-z);
      if(d>11)break;
      const row=profile[k],ease=(b-a)*(d/22-.5)*step;
      profile[k]={...row,bus:{...row.bus,width:width[k]+max(-.08,min(.08,ease))}};
    }
  }
}

// The two B3 bands after a bus stop can precede the cross street by
// over ten metres. Keep both ribbons on the same surveyed chord. Use
// it beyond the crossing only with an opposing 501 endpoint and an
// aligned A2 lane on each side at the crossing.
function stopApproach(hd,row,x,z,dx,dz) {
  const {path:p,k}=row.bus;
  if(!row.partner || !p || !(hd.crossings?.length || hd.station?.stopPairs))return;
  const sign=(p[k]-p[k-2])*dx+(p[k+1]-p[k-1])*dz>0?1:-1;
  const end=sign>0?k:k-2,X=p[end],Z=p[end+1];
  if(hypot(x-X,z-Z)>3.5)return;
  const a=X-p[end-2*sign],b=Z-p[end+1-2*sign],len=hypot(a,b);
  let u=a/len,v=b/len,through=0;
  // Two measured stop bars and four through lanes across a side street
  // can establish the join even without a zebra across the avenue.
  // The first matching ribbon row may come before the survey endpoint.
  if(row.bus.refs && (end===2 || end===p.length-2)) {
    const pair=hd.station?.stopPairs?.find(([A,B])=>X===A && Z===B);
    if(pair)return {X,Z,u,v,through:pair[2]+max(0,(X-x)*u+(Z-z)*v)};
  }
  const hits=[];
  for(const q of hd.crossings||[])if(q) {
    const [A,B,U,V,w,h]=q,t=(A-X)*u+(B-Z)*v,s=(B-Z)*u-(A-X)*v;
    if(t<2.5 || t>15 || w<3 || abs(s)>w-.6 || abs(U*u+V*v)<.95)continue;
    for(const [d,e,H] of hits)if(abs(t-d)>2.6 && abs(abs(t-d)-h-H)<1.25 && abs(s-e)<1.8)
      through=max(t+h,d+H);
    hits.push([t,s,h]);
  }
  if(!through)return;
  let best=86;
  for(const q of hd.survey.medians)if(q!==p)for(const j of [2,q.length-2]) {
    const A=q[j]-X,B=q[j+1]-Z,L=hypot(A,B);
    if(L<through+8 || L>=best || A*a+B*b<.988*L*len)continue;
    const n=j===2?j+2:j-2,r=q[n]-q[j],s=q[n+1]-q[j+1];
    if(r*a+s*b<.96*hypot(r,s)*len)continue;
    best=L;
    u=A/L;
    v=B/L;
  }
  let sides=0;
  for(const [A,B,C,D,lane] of hd.movements||[]) {
    const U=C-A,V=D-B,dot=U*u+V*v;
    if(lane>2 || lane<1 || !dot || abs(dot)<.965*hypot(U,V))continue;
    const t=((X-A)*u+(Z-B)*v+through-4)/dot;
    const s=((B-Z)+V*t)*u-((A-X)+U*t)*v;
    if(t>=-.02 && t<=1.02 && abs(s)<5.5 && dot*s>0)sides|=dot<0?1:2;
  }
  return {X,Z,u,v,through,long:sides===3 && best<86};
}

export function roadMarkings(ways,nearby,neighbours,dist,hd,bridges,fitted,height) {
  const ribbons=[],fills=[],lines=indexLines(),paired=[],solids=[];
  const turns=new Set(),removed=new Set();
  const joins=roadJoins(ways,nearby,neighbours,dist,turns);
  const hasTurns=hd?.survey?.turns?.length;
  const caps=hasTurns && !fitted && turnCaps(hd);
  const hasStyles=hd?.city?.length || hd?.lanes?.length || hasTurns;
  const openingEnds=hd?.station?.turn;
  const verge=hd?.station?.verge;
  const hasBay=openingEnds && [0,2].every(i=>hd.lanes?.some(([x,z,X,Z,k])=>k===501 &&
    min(hypot(x-openingEnds[i],z-openingEnds[i+1]),hypot(X-openingEnds[i],Z-openingEnds[i+1]))<.05));
  // A verified U-turn links the two ends of the yellow line. Keep a
  // continuous lane frame across it, but paint only a white broken line.
  function turnBay(x,z,ux,uz) {
    const [a,b,A,B]=openingEnds;
    const L=hypot(A-a,B-b),u=(A-a)/L,v=(B-b)/L,dot=u*ux+v*uz;
    if(abs(dot)<.99)return;
    const t=((x-a)*ux+(z-b)*uz)/dot,shift=((x-a)*v-(z-b)*u)/dot;
    if(t>=-5 && t<=L+5 && abs(shift)<5.6)return {shift,open:t>=0 && t<=L};
  }
  function add(start,P,r) {
    if(isTurn(r,nearby,ways))turns.add(r);
    if(fitted && (r.f!==2 || !r.c || r.c>3 || r.w<12.4 || turns.has(r)))return;
    let x0=Infinity,z0=Infinity,x1=-Infinity,z1=-Infinity;
    for(const [x,z] of r.pts) {
      x0=min(x0,x); x1=max(x1,x);
      z0=min(z0,z); z1=max(z1,z);
    }
    const pad=r.w*.5+2.3;
    ribbons.push({start,P,r,n:r.w>16?5:r.w>7?3:2,x0:x0-pad,z0:z0-pad,x1:x1+pad,z1:z1+pad});
  }
  function collect() {
    const guides=[];
    for(const path of hd?.survey?.turns||[])for(let j=3;j<path.length;j+=2)
      lines.add(path[j-2],path[j-1],path[j],path[j+1],502,false);
    for(const [x,z,X,Z,,type] of hd?.border||[])
      if(type===111 || type===121)lines.add(x,z,X,Z,type,false);
    if(fitted) {
      for(const [x,z,X,Z,k,type] of hd?.lanes||[])
        if(k===501 && (type===111 || type===121))lines.add(x,z,X,Z,type,false);
      return;
    }
    for(const row of hd?.city||[]) {
      const [x,z,X,Z,type]=row;
      if(junctionMark(row))guides.push(row);
      else lines.add(x,z,X,Z,type,true);
    }
    const slips=hd?.movements?.length && turns.size ? [...turns].map(r=>r.pts) : undefined;
    // Resolve fork arms after classifying every slip in the tile.
    for(const {r} of ribbons)if(!turns.has(r))joins.add(r);
    const gores=joins.ramps.size ? joins.gores() : undefined;
    if(!hd?.lanes?.length)return guides.length || gores?.length ? {...hd,guides,slips,gores} : hd;
    const lanes=hd.lanes.slice();
    for(let i=0;i<lanes.length;i++) {
      const row=lanes[i];
      if(!row)continue;
      const [x,z,X,Z,kind,type]=row;
      // Mixed/double pairs and expressways retain the directed projection
      // path. Ordinary street lines use exactly the same arc as the shader.
      if(kind===501 && (type===111 || type===121))lines.add(x,z,X,Z,type,false);
      const mx=(x+X)/2,mz=(z+Z)/2,dx=X-x,dz=Z-z,len=hypot(dx,dz);
      // Preserve measured tapers. Snapping a line which traverses a
      // lane to its nearest divider would jump at the halfway point.
      if(kind!==503 || type!==211 && type!==212 || nearby(mx,mz).some(s=>{
        const dot=abs(dx*s[5]+dz*s[6]);
        return (s[9] || s[8]===0 || dot>.95*len && dot<.996*len && len>5) &&
          dist(mx,mz,s[0],s[1],s[2],s[3])<s[4]+1;
      }))continue;
      lanes[i]=null;
      lines.add(x,z,X,Z,type,false);
    }
    return {...hd,lanes,phaseRows:hd.lanes,guides,slips,gores,caps};
  }
  // A short piece between measured through lanes can lack an A2 sample.
  // Accept a count only from two unambiguous, aligned neighbours. This
  // changes the display only, never the lane count reported to traffic.
  function link(r,hw,span,detail,start,n) {
    if(!r.o || r.c===0 || r.pts.length!==2)return;
    const [[x,z],[X,Z]]=r.pts,L=hypot(X-x,Z-z);
    if(!(L>0 && L<20))return;
    const ux=(X-x)/L,uz=(Z-z)/L;
    function arm(a,b,j) {
      let match;
      for(const s of nearby(a,b)) {
        if(s[j]!==a || s[j+1]!==b || s[9] || s[8]!==r.c || abs(s[4]-hw)>.6 ||
           ux*s[5]+uz*s[6]<.985)continue;
        const o=ways[s[7]];
        if(!o.o || o.t || turns.has(o))continue;
        if(match)return;
        match=o;
      }
      return match;
    }
    const a=arm(x,z,2),b=arm(X,Z,0);
    if(!a || !b || a===b)return;
    const lanes=!r.lanes && a.lanes && a.lanes===b.lanes ? a.lanes : 0;
    let change=lanes;
    // The bus lane bake requires 20 m of overlap. Fill a shorter link
    // only when the city bus line and both directed neighbours agree.
    if(a.u && b.u && !r.u && !r.v && hw>=6.5 && hd?.city) {
      const count=(r.lanes || lanes)*32 || max(1,floor(span/3.2+.35));
      const ac=hw-.5-span/count;
      if(lines.match((x+X)*.5+uz*ac,(z+Z)*.5-ux*ac,ux,uz,true,true))change+=2;
    }
    if(change)for(let j=start;j<start+n;j++)detail[j]+=change;
  }
  // Only erase the outer edge in the actual mouth of a connecting road.
  // A nearby parallel driveway or a passing flyover must not open the ring.
  function openRings({col,detail,pos},portals,limit) {
    if (!ways.some(r=>r.t)) return;
    const arms=[];
    function arm(P,w,end) {
      const i=end ? P.length-1 : 0, step=end ? -1 : 1;
      const [x,z]=P[i];
      for (const s of nearby(x,z)) {
        const ring=ways[s[7]]?.t;
        if (!ring || s[9] || dist(x,z,s[0],s[1],s[2],s[3])>1.2) continue;
        const [cx,cz]=ring, radius=hypot(x-cx,z-cz);
        for(let j=i+step;P[j];j+=step) {
          const [X,Z]=P[j];
          if(hypot(X-cx,Z-cz)<radius+min(2,s[4]*.7))continue;
          arms.push([x,z,X,Z,w*.5,cx,cz,radius]);
          break;
        }
        break;
      }
    }
    for (const r of ways) if (!r.t && !r.b && r.c<=5 && r.pts.length>1) {
      arm(r.pts,r.w,0);
      arm(r.pts,r.w,1);
    }
    for (const r of portals||[]) if (r.t===4) {
      arm(r.P,r.w,0);
      arm(r.P,r.w,1);
    }
    if (!arms.length) return;
    for (let j=0;j<limit;j++) {
      if (detail[j]<160 || (detail[j]&6)!==4) continue;
      const x=pos[3*j],z=pos[3*j+2];
      for (const [a,b,c,d,w,cx,cz,radius] of arms) {
        if (abs(x-a)>w+10 || abs(z-b)>w+10 || hypot(x-cx,z-cz)<radius+.5) continue;
        if (dist(x,z,a,b,c,d)<w+.4) {
          mark(col,j,OPEN);
          break;
        }
      }
    }
  }
  // Solve a whole carriageway before choosing divider slots. The inner
  // edge can lie metres inside the opposite road. A ribbon-relative
  // offset remains continuous on a bend where global X or Z would not.
  function medianProfile({r,P,n,start},hw,pos) {
    if(!r.o || !r.c || turns.has(r))return;
    const profile=[],urban=r.f<=10 && !r.t && r.c<=4;
    const narrow=hw<(fitted?6.2:6.5);
    const bus=!fitted && (r.f===6 || r.f===2 || r.f===10) && r.c<=3 && hw>=3.35 && !P.taper && hd?.survey?.medians;
    const minimum=bus?.length?3.35:4;
    if(narrow && (!urban || hw<minimum || fitted))return;
    let any=false;
    for(let i=0,a=start;i<P.length;i++,a+=n) {
      const [x,z]=P[i],end=a+n-1;
      const nx=(pos[3*a]-pos[3*end])/r.w,nz=(pos[3*a+2]-pos[3*end+2])/r.w;
      const ux=nz,uz=-nx;
      let best=Infinity,match;
      const inspect=(segments,foreign)=>{
        for(const s of segments) {
          const o=foreign?null:ways[s[7]],dot=ux*s[5]+uz*s[6];
          if(dot>-.985 || s[9] || s[4]<(urban && !fitted?minimum:fitted?6.2:6.5) ||
             o && (!o.o || o===r || o.c!==r.c || o.t || turns.has(o)))continue;
          const X=x-s[0],Z=z-s[1],gap=(Z*s[5]-X*s[6])/dot;
          const overlap=hw+round(10*s[4])*.1-gap;
          const wide=urban && (!o || o.f<=10);
          const small=narrow || s[4]<(fitted?6.2:6.5) || r.c===4;
          if(small && (!wide || overlap>min(hw,s[4])*.62))continue;
          // A four-lane arterial can overlap its opposite by more than
          // eight metres on a turn approach. Keep the pairing through
          // the width change while both axes are outside the other strip.
          const shared=max(8,min(9.6,.92*min(hw,s[4])));
          const canMeet=bus?.length && (!o || o.f===2 || o.f===6 || o.f===10);
          if(overlap<(canMeet?-13.6:0) || overlap>(wide?min(shared,1.1*min(hw,s[4])):min(6.2,hw*.5)))continue;
          const along=(X-gap*nx)*s[5]+(Z-gap*nz)*s[6];
          const beyond=max(0,-along,along-hypot(s[2]-s[0],s[3]-s[1]));
          if(beyond>(wide?4:2) || beyond>=best)continue;
          const base=round(10*overlap)*.05,ac=base-hw;
          let centre=lines.offset(x+nx*ac,z+nz*ac,ux,uz,wide,canMeet);
          // Only use the larger radius to locate an independent A2 and
          // B2 match. Keep the ordinary fit if either side is missing.
          const pair=canMeet && !centre?.confirmed?lines.offset(x+nx*ac,z+nz*ac,ux,uz,wide,true,10.5):centre;
          let axis=canMeet && pair?.confirmed &&
            busAxis(bus,x+nx*ac,z+nz*ac,ux,uz,pair.shift);
          // A pair that fans out at the start of a turn pocket is no
          // longer one shared 501. Fall back to the overlapping roads
          // there. Losing the whole row would also bend both approaches.
          if(pair?.divided && !(axis?.gap>=1.05)) {
            axis=undefined;
            if(centre===pair)centre=undefined;
          }
          // The OSM width can omit both dedicated lanes. Require a
          // measured, unobstructed route from each edge to the 501.
          const need=axis && abs(axis.shift)-base;
          // A platform can occupy most of the missing width on just
          // one side. Check both directions against the separate A2
          // and A4 limits and require the actual platform geometry.
          const corridor=axis?.refs && (abs(axis.shift)<=5.33 ||
            min(hw-base-axis.shift,s[4]-base+axis.shift)>=1.33+.5*axis.gap) &&
            -base-axis.shift<=axis.own && axis.shift-base<=axis.facing &&
            axis.refs.every(([a,b])=>hd.survey.platforms?.some(({profile:[p]})=>
              abs(p[0]-a)<.015 && abs(p[1]-b)<.015));
          // An outer road can share the bearing of an inner bus
          // carriageway. Never extend it across the nearer road.
          if(corridor && -base-axis.shift>3 && nearby(x,z).some(t=>{
            const inner=ways[t[7]];
            if(t[9] || inner===r || !inner?.o || inner.c!==r.c || inner.t ||
              t[4]<4.5 || ux*t[5]+uz*t[6]<.985 || turns.has(inner))return false;
            const d=(x-t[0])*nx+(z-t[1])*nz;
            return d>hw*.5 && d<hw+t[4] && dist(x+nx*(ac+axis.shift),z+nz*(ac+axis.shift),
              t[0],t[1],t[2],t[3])<t[4]+.5;
          }))continue;
          const driftLimit=overlap>=0 && need<=axis?.clearance?min(5.33,.48*min(hw,s[4])):4;
          const aligned=axis && abs(axis.shift)<=max(4,driftLimit);
          // A simplified axis can fall a few centimetres outside the
          // threshold. Beside a surveyed platform use the independent
          // 501 pair to confirm the row. Dropping it bends both approaches.
          const joined=corridor || axis && r.f!==10 && o?.f!==10 && hw>=4.5 && s[4]>=4.45 && overlap>=-10 &&
            (aligned && need<=axis.clearance || need<=7.6 &&
              (aligned || abs(pair.shift)<=4 && abs(axis.shift-pair.shift)<=.1) &&
              platformAt(hd.survey.platforms,x+nx*(ac+axis.shift),z+nz*(ac+axis.shift),ux,uz));
          if((hw<4 || s[4]<4) && !corridor)continue;
          // Neighbour strips carry no traffic flags. Require the two
          // surveyed sides before accepting a cross-tile continuation.
          if(foreign && !centre?.confirmed && !corridor)continue;
          const tentative=small && !joined && !centre?.confirmed &&
            lines.match(x+nx*ac,z+nz*ac,ux,uz,true,false,true)!==121;
          const bay=wide && (hasTurns && lines.bay(x+nx*ac,z+nz*ac,ux,uz,4.7) ||
            hasBay && turnBay(x+nx*ac,z+nz*ac,ux,uz));
          if(overlap<0 && (!joined || bay))continue;
          const shift=bay?.shift??centre?.shift??0;
          const target=joined && !bay?base+axis.shift:wide ? base+max(-base-2.55,min(base+2.55,shift)) :
            base+(abs(shift)<base-.25?shift:0);
          const opening=!hd?.survey && centre?.gap>=12 && hd?.movements?.some(([X,Z,A,B,k])=>k===91 &&
            abs((A-X)*ux+(B-Z)*uz)>.96*hypot(A-X,B-Z) &&
            dist(x+nx*(target-hw),z+nz*(target-hw),X,Z,A,B)<2.6);
          best=beyond;
          match={target,wide,bus:joined && !bay && axis,opening:bay?.open??opening,bay,tentative,
            partner:o,other:o && (abs(ux)>abs(uz)?ux:uz)<0?o:null};
          if(!best)break;
        }
      };
      inspect(nearby(x,z),false);
      if(urban && best>0)inspect(neighbours(x,z),true);
      profile.push(match);
      any ||= !!match;
    }
    if(!any)return;
    if(bus?.length && hd.station?.corridor) {
      for(const p of hd.station.walks||[])if(p.length>7)throughWalk(P,profile,hw,p);
      for(const p of hd.station.edges||[])throughWalk(P,profile,hw,p);
    }
    if(bus?.length && hd.crossings?.length)acrossZebras(P,profile,hw,hd.crossings);
    if(bus?.length)bridgeBus(P,profile);
    // A paired 501 can stop at the bus stop bar, a few metres before
    // the cross street starts. Carry the pavement to that street and
    // keep the last measured row pinned through the approach. Normal
    // stop and junction masks still cut the paint.
    if(bus?.length && hd.stops?.length)for(let i=0;i<P.length;i++) {
      const row=profile[i];
      if(!row?.bus || row.end)continue;
      for(const step of [-1,1]) {
        if(!P[i+step] || profile[i+step])continue;
        const a=3*(start+n*i),b=a+3*(n-1);
        const nx=(pos[a]-pos[b])/r.w,nz=(pos[a+2]-pos[b+2])/r.w;
        const x=P[i][0]+nx*(row.target-hw),z=P[i][1]+nz*(row.target-hw);
        if(!hd.stops.some(([X,Z,A,B])=>min(hypot(x-X,z-Z),hypot(x-A,z-B))<4 &&
            abs((X-A)*nx+(Z-B)*nz)>.95*hypot(X-A,Z-B)))continue;
        const approach=stopApproach(hd,row,x,z,step*nz,-step*nx);
        const reach=approach?approach.through+(approach.long?16:3):8.6;
        for(let j=i+step;P[j] && !profile[j];j+=step) {
          const dx=P[j][0]-P[i][0],dz=P[j][1]-P[i][1],d=hypot(dx,dz);
          // The final tessellation row can land just beyond the last
          // regular step. Only a measured approach can reach that end.
          const atEnd=approach && !P[j+step] && abs(d-approach.through)<7.5;
          if(d>max(8.6,reach) && !atEnd)break;
          const X=x+dx,Z=z+dz;
          const street=nearby(X,Z).some(s=>!s[9] && s[8]<=3 && abs(s[5]*nx+s[6]*nz)>.85 &&
            dist(X,Z,s[0],s[1],s[2],s[3])<s[4]+.35);
          if(!street && !atEnd)continue;
          if(d>8.6 && step*(dx*nz-dz*nx)<.965*d)break;
          // Include the next row inside the transverse pavement so
          // the last triangle cannot retreat before the overlap.
          if(approach?.long && street && P[j+step] && !profile[j+step] &&
              hypot(P[j+step][0]-P[j][0],P[j+step][1]-P[j][1])<=5)j+=step;
          const fill=[];
          let valid=true;
          for(let h=i+step;h!==j+step;h+=step) {
            let target=row.target;
            if(approach) {
              const {X,Z,u,v}=approach,c=3*(start+n*h),e=c+3*(n-1);
              const U=(pos[c]-pos[e])/r.w,V=(pos[c+2]-pos[e+2])/r.w;
              const dot=u*V-v*U;
              target=hw+((Z-P[h][1])*u-(X-P[h][0])*v)/dot;
              if(!(abs(dot)>=.94 && target<=hw-1.35 && target>=min(-7.65,row.target-.6)))valid=false;
            }
            fill.push({...row,target,end:true,apron:!!approach});
          }
          if(valid)for(let h=0;h<fill.length;h++)profile[i+(h+1)*step]=fill[h];
          break;
        }
      }
    }
    // A city line can end a few rows before the zebra. Only carry
    // a confirmed centre along the same overlapping pair, for up to
    // 14 m. Never use a provisional row to confirm the next one.
    if(profile.some(p=>p?.tentative))for(let i=0;i<profile.length;i++) {
      const row=profile[i];
      if(!row?.tentative)continue;
      const reaches=step=>{
        let d=0;
        for(let k=i+step;profile[k]?.partner===row.partner;k+=step) {
          d+=hypot(P[k][0]-P[k-step][0],P[k][1]-P[k-step][1]);
          if(d>14)break;
          if(!profile[k].tentative)return true;
        }
        return false;
      };
      if(!row.partner || !reaches(-1) && !reaches(1))profile[i]=undefined;
    }
    if(urban && caps)pinBays(caps,P,profile,hw,n,start,pos,r.w);
    if(urban)fairMedian(P,profile);
    return profile;
  }
  // Only extend the inner edge towards a surveyed, unobstructed
  // opposing bus pair. Keep the driving samples and outer kerb fixed.
  // The paint frame at the first divider follows the A2 bus lane width.
  function fitBus({pos,uv,bs},a,end,hw,nx,nz,target,bus) {
    const k=3*end,x=pos[k],z=pos[k+2];
    const reach=max(0,.32-target);
    if(reach>0) {
      const X=x-reach*nx,Z=z-reach*nz,h=height(X,Z)-height(x,z);
      if(!(abs(h)<.1+reach*.10))return;
      pos[k]=X;pos[k+1]+=h;pos[k+2]=Z;
      bs[3]=max(bs[3],hypot(X-bs[0],pos[k+1]-bs[1],Z-bs[2]));
    }
    const half=bus.gap?bus.gap*.5:.145;
    const scale=3.15/max(2.8,min(3.8,bus.width));
    const value=20*half*scale;
    const q=value>17?11:value>13.5?10:value>10.5?9:value>8?8:max(3,min(7,round(value)));
    const inset=.5+.05*(q===11?19:q>=8?3*q-15:q);
    // A wider inner half needs its own paint width. Otherwise its UV
    // range compresses the outer lanes or even reverses their order.
    // Use half metres up to 3.5 m, then metres through 10.5 m.
    // Keep nine half-gaps and 28 widths in the same eight bits.
    const units=13+2*(inset-hw+scale*(hw-target));
    const band=max(0,min(27,round(min(units,10+.5*units))));
    const origin=inset-hw-.5*(band-13+max(0,band-20));
    // Two-column strips have no middle vertex. Anchor their paint at
    // the original outside kerb as well as the surveyed centre.
    if(end===a+1) {
      const d=(pos[3*a]-x)*nx+(pos[3*a+2]-z)*nz;
      const step=(5*uv[2*a]-origin)/(d-target);
      uv[2*end]=.2*(origin+step*(-reach-target));
      return 1+9*band+(q-3);
    }
    uv[2*end]=.2*(origin+scale*(-reach-target));
    // On a large overlap the centre can lie beyond the innermost
    // quad. Use one scale throughout the inner half so that every
    // triangle there projects to the same yellow lines.
    const middle=(a+end)>>1;
    for(let j=middle;j<end;j++) {
      const d=(pos[3*j]-x)*nx+(pos[3*j+2]-z)*nz;
      uv[2*j]=.2*(origin+scale*(d-target));
    }
    if(middle-a===2)uv[2*a+2]=(uv[2*a]+uv[2*middle])*.5;
    return 1+9*band+(q-3);
  }
  function finish(road,portals,limit) {
    const {col,detail,pos,uv}=road;
    if(!fitted)openRings({col,detail,pos},portals,limit);
    const data=collect();
    const streets=data?.streets?.map(([id,i,j,x,z,u,v,dist,keep,mark])=>({
      side:ways[id],first:ways[i],next:ways[j],x,z,u,v,dist,keep,mark,
      lo:Infinity,hi:-Infinity,nearest:Infinity
    }));
    if(streets)data.approaches=streets;
    for(const ribbon of ribbons) {
      const {start,P,r,n}=ribbon;
      const hw=fitted ? round(5*r.w)*.1 : floor(detail[start]/16)*.1,one=!!r.o;
      const span=one?max(2.8,2*hw-1):max(2.2,hw-.5);
      const turn=turns.has(r);
      const mains=joins.main.get(r),ramps=joins.ramps.get(r);
      if(!turn && !fitted)link(r,hw,span,detail,start,n*P.length);
      const count=(!P.taper && round((detail[start]%1)*32))||max(1,floor(span/(one?3.2:3.15)+.35));
      const width=span/count;
      // Keep the lane count and at least 2.85 m per lane as the
      // space between two surveyed lines grows before a turning bay.
      const room=!one && !r.f && !r.t && !turn && r.c>=1 && r.c<=3 && !P.taper && count>=2 ?
        span-max(count*2.85,(count-.35)*3.15+.05) : 0;
      ribbon.count=count;
      if(!turn && !mains && !ramps && !hasStyles && r.c>3)continue;
      const profile=medianProfile(ribbon,hw,pos);
      const overlapsBridge=hasStyles && bridges.some(b=>ribbon.x0<=b.x1b && ribbon.x1>=b.x0 &&
        ribbon.z0<=b.z1b && ribbon.z1>=b.z0);
      for(let i=0,a=start;i<P.length;i++,a+=n) {
        const [x,z]=P[i],end=a+n-1;
        if(fitted && ((detail[a]&15)!==1 || detail[a]!==detail[end] || col[3*a+1]<0))continue;
        const surface=P.taper ? r.w-(P[i].n[2]-.375)*64 : r.w;
        const nx=(pos[3*a]-pos[3*end])/surface,nz=(pos[3*a+2]-pos[3*end+2])/surface;
        const ux=nz,uz=-nx;
        const local=nearby(x,z);
        // A negative junction channel is a visual cut only. Keep the
        // physical surface and routing points available to the simulation.
        if(!fitted && r.c>0 && r.c<=3 && !r.u && !r.v && joins.covered(local,x,z,ux,uz,r)) {
          for(let k=3*a+1;k<=3*end+1;k+=3)col[k]=-1;
          continue;
        }
        // Regional flags are disjoint from explicit deck layers. A road
        // above a named underpass keeps its own paint across the crossing.
        if(r.f===16 && !one)for(let j=a;j<=end;j++)mark(col,j,MEDIAN);
        if((r.f&192)===64) {
          const overlaps=s=>!s[9] && dist(x,z,s[0],s[1],s[2],s[3])<s[4]+.75;
          if(local.some(overlaps) || neighbours(x,z).some(overlaps))
            for(let j=a;j<=end;j++)mark(col,j,TURN|OPEN);
          continue;
        }
        if(turn) {
          // Lower the visual layer only. The main ribbon must win the
          // depth test even when the branch was emitted last. Keep the
          // outside edge where it leaves the shared carriageway.
          for(let j=a;j<=end;j++) {
            const X=pos[3*j],Z=pos[3*j+2];
            mark(col,j,TURN);
            for(const s of nearby(X,Z))if(!s[9] && s[8]<=4 && ways[s[7]]!==r &&
                dist(X,Z,s[0],s[1],s[2],s[3])<s[4]+.75)col[3*j+1]=0;
          }
          continue;
        }
        const ramp=joins.active(ramps,x,z),main=joins.active(mains,x,z);
        if(ramp) {
          let overlap=false;
          for(let j=a;j<=end;j++) {
            const d=joins.distance(pos[3*j],pos[3*j+2],ramp,false);
            if(d>1.4)continue;
            // Yield only the part that still shares the through pavement.
            // The outside edge reappears before the inside edge of the fork.
            if(d<.4)mark(col,j,TURN|OPEN);
            const k=3*j+1;
            // On a grade the two tessellations can differ by more than
            // the layer offset. Clip the buried portion, leaving a narrow
            // overlap for quantisation and curved outside shoulders.
            col[k]=min(col[k],d<.4?max(-2,-.45+.32*(d+.45)):(d+6)/24);
            overlap=true;
          }
          if(overlap)continue;
        }
        let median=profile?.[i];
        // The mesh uses the full decimetre width. The shader stores
        // its rounded half-width, which can differ by five centimetres.
        const fittedBus=median?.bus?fitBus(road,a,end,hw,nx,nz,median.target-hw+r.w*.5,median.bus):undefined;
        // A failed grade check leaves the edge in place. Keep its
        // original paint frame too, without projecting across the gap.
        if(median?.bus && fittedBus==null)median=undefined;
        if(median) {
          const {target,wide,opening,other}=median;
          const code=fittedBus??1+round(20*(wide?max(.5,target):min(3.1,target)));
          // Only the southbound three-lane stretch alongside the square.
          // Suppress the third divider until an actual fourth lane fits
          // between it and the measured footway edge.
          const curb=verge && ways[verge[0]]===r ? sejongKerb(verge[1],z) : undefined;
          const narrow=curb!=null && (x-curb)*abs(nx)+hw-target<3*3.15+2.4;
          if(wide) {
            // Put the same centre in the paint frame of both surfaces.
            // Retain the original kerb even if the centre lies just
            // beyond the edge of the narrower one.
            const drift=fittedBus==null?.05*(code-1)-target:0;
            for(let j=a+1;j<=end;j++)uv[2*j]+=.2*drift*min(1,2*(j-a)/(n-1));
            if(other)paired.push({a,end,x,z,other,r});
          }
          // The single-line bit is free on one-way streets.
          for(let j=a;j<=end;j++) {
            mark(col,j,code*MEDIAN|(fittedBus==null?0:BUS)|(opening?SINGLE:0));
            // HD centre styles otherwise belong only to two-way roads.
            if(median.bay?.open)col[3*j+2]|=2;
            if(narrow)col[3*j+2]|=16;
          }
        }
        if(fitted && (!median || !median.bay && col[3*(a+(n>>1))+1]<.29))continue;
        // A driveway opening interrupts the kerb line only. A full-width
        // crossing road or a conflicting carriageway still clears all lanes.
        if((r.c<=3 && r.w>=10 || median?.wide) && (main || median || col[3*(a+(n>>1))+1]<1 || turns.size)) {
          let minor=false,branch=false,limit=18,inner=18;
          const paired=median?.bus?.refs && !median.end && !median.opening && median.target<0;
          const visit=(s,other)=>{
            const turn=turns.has(other) || main && other===main.r;
            const dot=abs(ux*s[5]+uz*s[6]);
            if(!turn && dot>.85) {
              // A narrower, fully contained duplicate has yielded its
              // surface to this road. Keep the through lanes visible.
              if(!one && dot>=.985 && other && r.c<=other.c &&
                 r.w>=max(12,1.23*other.w) && dist(x,z,s[0],s[1],s[2],s[3])+s[4]<=hw+.05)minor=true;
              return;
            }
            // Measure the transverse road's actual footprint at the inner
            // edge. Its full half-width extends across its direction, not
            // past its endpoint. Keep the junction mask if it can reach
            // either bus lane, including space for the edge stripe.
            if(paired && !turn) {
              const X=pos[3*end],Z=pos[3*end+2];
              const p=(X-s[0])*nx+(Z-s[1])*nz,q=(X-s[2])*nx+(Z-s[3])*nz;
              if(p*q<=0 || min(abs(p),abs(q))-dot*s[4]<5.5)
                inner=min(inner,dist(X,Z,s[0],s[1],s[2],s[3])-s[4]-1.5);
            }
            const d=dist(x,z,s[0],s[1],s[2],s[3])-s[4]-1.5;
            if(d>=18)return;
            // The side street meets one kerb. Confirm the same fitted
            // bus axis on the mesh. Still visit every other road here
            // so a crossing street can clear the full intersection.
            if(streets && median?.bus && other && !turn && s[4]<=4.26)for(const e of streets) {
              if(e.side!==other || abs(e.u*ux+e.v*uz)<.94)continue;
              const t=(x-e.x)*e.u+(z-e.z)*e.v,l=(z-e.z)*e.u-(x-e.x)*e.v;
              const offset=l+(nz*e.u-nx*e.v)*(median.target-hw);
              if(abs(t)>23 || abs(l+e.dist)>e.dist+3 || abs(offset+e.dist)>4)continue;
              if(abs(l)<3 && (r===e.first || r===e.next)) {
                e.lo=min(e.lo,t);
                e.hi=max(e.hi,t);
                if(abs(t)<e.nearest) {
                  e.nearest=abs(t);
                  e.y=pos[3*(a+(n>>1))+1];
                }
              }
              minor=true;
              return;
            }
            if(turn)branch=true;
            else if(s[4]<=min(3,r.w*.18) && (!other || other.c>r.c))minor=true;
            else limit=min(limit,d);
          };
          for(const s of local)if(!s[9] && s[8]<=4 && ways[s[7]]!==r)visit(s,ways[s[7]]);
          for(const s of neighbours(x,z))visit(s);
          if((minor || branch || median) && limit>0)for(let j=a;j<=end;j++) {
            const k=3*j+1;
            if(j===a || j===end) {
              const X=pos[3*j],Z=pos[3*j+2];
              for(const s of nearby(X,Z))if(!s[9] && s[8]<=4 && ways[s[7]]!==r &&
                  (turns.has(ways[s[7]]) || main && ways[s[7]]===main.r || abs(ux*s[5]+uz*s[6])<.85) &&
                  dist(X,Z,s[0],s[1],s[2],s[3])<s[4]+1)mark(col,j,OPEN);
            }
            col[k]=max(col[k],(limit+6)/24);
          }
          // Only the inner column changes. Keep the outer junction mask.
          if(paired && inner>max(6,limit))col[3*end+1]=max(col[3*end+1],(inner+6)/24);
        }
        if(median?.apron)for(let j=a;j<=end;j++)col[3*j+1]=min(col[3*j+1],.25);
        if(fitted || !hasStyles || r.c===0 || one && count===1 ||
            local.some(s=>s[9] && dist(x,z,s[0],s[1],s[2],s[3])<s[4]+hw) ||
            overlapsBridge && bridges.some(b=>x>=b.x0-hw && x<=b.x1b+hw && z>=b.z0-hw && z<=b.z1b+hw))continue;
        if(!one) {
          // Undivided roads keep their common axis and both lane widths.
          // Use the measured 502 to change colour there. The low bit of
          // the paint byte maps to control 2 before interpolation.
          if(hasTurns && !r.t && r.f<=8 && r.c<=3 && hw>=5 && !P.taper &&
              lines.bay(x,z,ux,uz,min(hw*.4,4.2))?.open)
            for(let j=a;j<=end;j++)col[3*j+2]|=1;
          const type=lines.match(x,z,ux,uz,true);
          const pair=room>=.15 && (!type || type===111) && lines.gap(x,z,ux,uz);
          if(pair) {
            const last=solids.at(-1);
            const prev=a>start && last?.end+1===a ? last : null;
            const step=prev ? hypot(x-prev.x,z-prev.z) : 0;
            const row={a,end,prev,step,x,z,space:min(room,round(pair*20)*.05)};
            if(!i || i===P.length-1) {
              row.node=i?r.pts.at(-1):r.pts[0];
              row.count=count;
              row.ux=i?-ux:ux;
              row.uz=i?-uz:uz;
            }
            solids.push(row);
          }
          if(type)fills.push(a,end,type===121?34:2+(type===112?192:0));
        }
        // Each of the three repeating divider slots is local to a road
        // triangle. Only set its two bracketing transverse vertices.
        for(let side=one?1:-1;side<=1;side+=2)for(let m=1;m<count;m++) {
          const off=one?m*width-hw+.5:side*m*width;
          const type=lines.match(x+nx*off,z+nz*off,ux,uz,false);
          if(!type)continue;
          const slot=((one||side<0?m-1:-m)%3+3)%3;
          const bit=(type===211?SOLID:DASH)<<slot;
          const j=a+min(n-2,max(0,floor((.5-off/r.w)*(n-1))));
          for(let k=j;k<=j+1;k++)mark(col,k,bit);
        }
      }
    }
    if(!fitted)alignDashes(ribbons,turns,uv);
    if(paired.length)sharePhase(paired,ribbons,uv,pos);
    return data;
  }
  function clear({col,pos,detail,uv},deckStart,end) {
    const locked=i=>col[3*i]<0 && (floor(-4*col[3*i])&BUS);
    for(const row of ribbons)if(row.P.transition)joins.taper(row,uv,locked);
    if(solids.length)solidPairs(solids,col);
    // B2 centre styles, including mixed pairs, always have priority.
    for(let i=0;i<fills.length;i+=3)for(let j=fills[i];j<=fills[i+1];j++) {
      const k=3*j+2;
      if(!(col[k]&2))col[k]=(col[k]|0)|fills[i+2];
      if((col[k]&34)===2)mark(col,j,SINGLE);
    }
    // Worker pads follow the decks, ahead of the surveyed overlays. Keep
    // the clearance signed, as in hd-paint, even between sparse rows.
    for(let i=deckStart;i<end;i++) {
      if(detail[i]!==2 || uv[2*i+1]!==0 || uv[2*i]>=0 || removed.has(i))continue;
      const w=-uv[2*i],cols=w>7 ? 5 : 3,m=i+(cols>>1),t=m+3*cols;
      if(t>=end || detail[t]!==2)continue;
      const x=pos[3*m],z=pos[3*m+2],dx=pos[3*t]-x,dz=pos[3*t+2]-z;
      const len=hypot(dx,dz);
      if(!(len>3))continue;
      const ux=dx/len,uz=dz/len,stop=col[3*i+2]>.5;
      for(const {start,P,n,r,x0,z0,x1,z1} of ribbons) {
        if(x<x0-11 || x>x1+11 || z<z0-11 || z>z1+11 || turns.has(r))continue;
        for(let j=0,a=start;j<P.length;j++,a+=n) {
          const X=P[j][0]-x,Z=P[j][1]-z,s=X*ux+Z*uz;
          if(s< -5 || s>10 || abs(X*uz-Z*ux)>min(w,r.w*.5))continue;
          const l=3*a,h=3*(a+n-1);
          if(abs((pos[l]-pos[h])*uz-(pos[l+2]-pos[h+2])*ux)<.92*r.w)continue;
          for(let k=l;k<=h;k+=3) {
            const u=pos[k]-x,v=pos[k+2]-z,ac=u*uz-v*ux,along=u*ux+v*uz;
            const extent=stop && (r.o || ac>=0) ? 5.6 : 3.8;
            const q=64+Math.ceil(8*min(along+.25,extent-along));
            const b=col[k+2]|0;
            if(q>0 && q>(b>>16) && !(b&0xff00))
              col[k+2]=(b&255) | (255<<8) | (q<<16);
          }
        }
      }
      i+=4*cols-1;
    }
  }
  return {add,finish,clear,removed,ribbons};
}
