// 남해 가천마을 다랑이 논. 동쪽 논배미와 남쪽 농로를 항공과 사진에 맞췄다.
// 남해안 일반 계단식 논과 겹치지 않는 네 구획이다. 기존 마을과 길은 그대로 둔다.
import { model } from './steel.js';

const { abs, sin, cos, min, max, floor } = Math;
const grid = 10;
// Each column runs south, from the upper lane to the next bank. A and B
// are shared rims. Distances between them and the field divisions are estimates.
const A = [-59,-50,-42,-35,-29,-21,-14,-8,-4,-1,2,4,3,-1];
const B = [8,18,28,31,31,31,30,24];
const plots = [
  [-60,5,[-84,-80,-74,-66,-60,-54,-48,-40,-34,-28,-23,-21,-21,-21],A],
  [0,5,A.slice(6),B],
  [10,5,B.slice(1),[42,57,63,64,67,67,61]],
  [-60,7,[-34,-41,-37,-30,-24,-13],[44,51,49,47,37,21],true],
];
const fork = [-5,38];
const path = [
  [-88.3,54.5],[-86,55],[-70,57.5],[-57,59.5],[-44,58],[-29,57],[-19,62],[-9,51],
  fork,[3.6,46.3],[17.5,58.7],[29.4,75.7],[42,88],[52.4,95.8],[54,97],
];
const spur = [[-69.4,-52],[-68,-50],[-60,-47],[-50,-45],[-40,-39.5],[-30,-32.5],[-19.7,-26.9],
  [-8.9,-18],[-3,-10.2],[-4,34],fork];
// Only the 10 m terrain vertices touched by these strips and the paths.
const columns = [[5,6],[5,6],[-6,7],[-9,7],[-9,6],[-8,6],[-8,7],[-7,7],
  [-6,6],[-6,6],[-5,7],[-4,8],[-4,9],[-3,10],[-3,10],[-3,10],[-3,7]];
export function samples({x,z}) {
  return columns.flatMap(([a,b],i) =>
    Array.from({length:b-a+1},(_,j)=>[x+(i-9)*grid,z+(a+j)*grid]));
}

// Four tiles meet here. Wait for matching edges during a partial DEM load.
export function ready({x,z,height}) {
  for (const d of [-30,30]) {
    if (abs(height(x+d,z-.04)-height(x+d,z+.04))>.18 ||
        abs(height(x-.04,z+d)-height(x+.04,z+d))>.18) return false;
  }
  return true;
}

export function build({THREE,x,z,height}) {
  const {face,solid,finish}=model(THREE,0,0);
  const base=height(x,z);
  const terrain=columns.map(([a,b],i)=>
    Array.from({length:b-a+1},(_,j)=>height(x+(i-9)*grid,z+(a+j)*grid)-base));
  function y(i,j) { return terrain[i+9][j-columns[i+9][0]]; }
  // The dry inland cells of sampleTri split on x+z. No lake or sea
  // masks cross this part of the hillside.
  function ground(u,v) {
    const i=floor(u/grid), j=floor(v/grid), a=u/grid-i, b=v/grid-j;
    const h=y(i,j);
    if (!a) return b ? h+(y(i,j+1)-h)*b : h;
    const w=y(i+1,j);
    if (!b) return h+(w-h)*a;
    const s=y(i,j+1);
    if (a+b<=1) return h+(w-h)*a+(s-h)*b;
    const t=y(i+1,j+1);
    return t+(s-t)*(1-a)+(w-t)*(1-b);
  }
  const mix=(a,b,t)=>a+(b-a)*t;
  const moss=[0x55723d,0x798e48,0x60903e,0x8a954c];
  const plants=[0x557f39,0x8c9e43,0x6f833f,0x4a7039,0x999450,0x738d46,0x71623a];
  const stone=[0x6b6456,0x817b6b,0x68695b,0x7e7c6b,0x817360,0x72624a,0x565845,0x736648];
  const pale=[0xb8ad91,0xb4b19b,0xd1c7ae,0xb0a486,0xc7b797,0xc9c5ae,0xc1b7a1,0xa2a376];
  const bank=[0x9aa764,0x8b9f51,0x9aab68,0x92a36b,0xb0b568];
  const vertices=new Map(), fields=[], sides=new Map();
  function station(u,v) {
    const key=u+','+v;
    if (!vertices.has(key)) {
      const h=ground(u,v);
      vertices.set(key,{u,v,h,top:h+.125,key});
    }
    return vertices.get(key);
  }
  // Extrema of clearance along an uphill edge occur at the crossings
  // with the terrain grid or its diagonals. Share any lift at both ends.
  function fit(a,b) {
    let lift=.125;
    for (const d of [0,1]) {
      const p=a.v+a.u*d,q=b.v+b.u*d;
      for(let e=(floor(min(p,q)/grid)+1)*grid;e<max(p,q);e+=grid) {
        const t=(e-p)/(q-p);
        lift=max(lift,.125+ground(mix(a.u,b.u,t),mix(a.v,b.v,t))-mix(a.h,b.h,t));
      }
    }
    a.top=max(a.top,a.h+lift);
    b.top=max(b.top,b.h+lift);
  }
  // Opposite edges of adjoining fields share the same boundary. Only
  // the outside of the farm needs a skirt into the ground.
  function edge(a,b,h) {
    const back=b.key+'|'+a.key;
    if (!sides.delete(back)) sides.set(a.key+'|'+b.key,[a,b,h]);
  }
  for (const [start,n,upper,lower,western] of plots) {
    const rows=Array.from({length:n+1},(_,j)=>upper.map((from,i)=>{
      const t=j/n, u=start+i*grid;
      if (!j || j===n) return station(u,j?lower[i]:from);
      const bend=sin(Math.PI*t);
      const warp=western ? (.5-i/5)*.49*bend : 0;
      return station(u,mix(from,lower[i],t+warp)+sin(i*1.7+j*.68)*bend*.85);
    }));
    for(let j=0;j<n;j++) for(let i=0;i+1<upper.length;i++) {
      const a=rows[j][i], b=rows[j][i+1], c=rows[j+1][i+1], d=rows[j+1][i];
      fit(a,b);
      fields.push({a,b,c,d,i,j,western});
      edge(a,b); edge(b,c,b); edge(c,d); edge(d,a,a);
    }
  }
  // Follow the slope across the village. Each field is level downhill.
  // The same oblique plate supports people and the camera on every tier.
  for (const {a,b,c,d} of fields.slice().reverse()) {
    a.top=max(a.top,d.top+.085);
    b.top=max(b.top,c.top+.085);
  }
  let seed=17;
  const random=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
  // Three blades on each small tuft. Both roots sit slightly below
  // the shoulder and all three points share a vertical plane.
  function tuft(u,y,v,t,steep=false) {
    for(let j=-1;j<=1;j++) {
      const w=(steep ? .009 : .039)*sin(t+2*j),z=v+j*.071;
      const tip=[u+w*1.7*j,y+.245+.052*cos(t*7+j),z+.071*j];
      face([u-w,y,z-.042],[u+w,y,z+.042],tip,tip,j<0?0x587439:j?0x76883a:0x66813e);
    }
  }
  const tint=()=>stone[floor(random()*stone.length)];
  const paver=()=>pale[floor(random()*pale.length)];
  // A drainage furrow above each crop and a raised grassy lip below it.
  // Use the same section to close the ends of exposed banks.
  const rim=[[0,0],[.058,0],[.11,.024],[.32,.024],[.55,.024],[.83,.024],
    [.894,0],[.945,.089],[1,.052]];
  const greens=[0x49723c,0x788c38,0x6b793e,0x476035,0x897f3f,0x6a8245,0x806a44];
  // Keep the cap and bank on the same section. Vary the boundary
  // between planting strips without a crack along a shared edge.
  function offsetAt(p,t) {
    const swing=t===.32 || t===.55 ? .068 : t===.83 ? .022 : 0;
    return t+swing*sin(p.v*.61+t*7+p.u*.4);
  }
  for (const {a,b,c,d,i,j,western} of fields) {
    const lo=min(a.h,b.h,c.h,d.h)-1.5, high=max(a.top,b.top);
    const plate=solid([a,b,c,d].map(p=>[x+p.u,z+p.v]),base+lo,base+high);
    plate.walkableRoof=true;
    plate.rise=[a.u,base+a.top,b.u,base+b.top];
    const kind=(j*3+floor((i+j)/6)+(western?2:0))%plants.length;
    const crop=plants[kind], grass=moss[(i+j*2)%moss.length];
    const paint=[0x6b5f39,grass,crop,greens[kind],crop,0x615432,grass,0x8a983f];
    function along(p,q,t,h) { return [p.u,p.top+h,mix(p.v,q.v,offsetAt(p,t))]; }
    let L=along(a,d,0,0),R=along(b,c,0,0);
    for(let k=1;k<rim.length;k++) {
      const l=along(a,d,...rim[k]),r=along(b,c,...rim[k]);
      if (rim[k][1]===rim[k-1][1]) face(L,l,r,R,paint[k-1]);
      else {
        face(L,l,r,r,paint[k-1]);
        face(L,r,R,R,paint[k-1]);
      }
      L=l; R=r;
    }
    // Moss trails down from the lip to irregular stone joints.
    const point=(t,lift)=>[mix(d.u,c.u,t),
      mix(mix(d.top,c.top,t),mix(a.top,b.top,t)+.052,lift),mix(d.v,c.v,t)];
    const count=4+floor(2.28*random());
    const seam=t=>point(t,.3+.36*random());
    let foot=point(0,0),joint=seam(0),cap=point(0,1);
    for(let k=1;k<=count;k++) {
      const cut=()=>k===count?1:(k+.48*(random()-.5))/count;
      const F=point(cut(),0),J=seam(cut()),C=point(cut(),1);
      face(foot,F,J,joint,tint());
      if((i+j*2+k)%8===0) {
        face(joint,J,C,C,tint());
        face(joint,C,cap,cap,0x62703d);
      } else face(joint,J,C,cap,tint());
      foot=F; joint=J; cap=C;
    }
  }
  for(const [a,b,h] of sides.values()) {
    const foot=min(a.h,b.h)-1.5;
    if (!h) {
      face([a.u,a.top,a.v],[b.u,b.top,b.v],[b.u,foot,b.v],[a.u,foot,a.v],0x716950);
      continue;
    }
    const next=h===a?b:a;
    // The grassy shoulder flares out from the field. Points along
    // each course share one batter, so the faces remain planar even
    // with a ragged joint. Keep the entire foot within 36 cm.
    const sign=h===a?1:-1, pitch=.52;
    const flare=.112/(h.top+.089-foot);
    const lip=rim.map(([t,y])=>[h.u,h.top+y,mix(h.v,next.v,offsetAt(h,t))]);
    const ledge=lip.map(([u,y,v])=>{
      const width=.104+.14*random();
      return [u+sign*width,y-width/pitch,v];
    });
    function lower([u,y,v],target) {
      return [u+sign*flare*(y-target),target,v];
    }
    const toe=ledge.map(p=>lower(p,foot));
    const joint=ledge.map((p,i)=>{
      const soil=mix(h.h,next.h,rim[i][0]);
      return lower(p,min(p[1]-.073,mix(p[1],soil,.31+.35*random())));
    });
    function wall(l,r,L,R,color) {
      if (h===a) face(l,r,R,L,color);
      else face(r,l,L,R,color);
    }
    for(let i=1;i<rim.length;i++) {
      wall(lip[i-1],lip[i],ledge[i-1],ledge[i],bank[floor(random()*bank.length)]);
      if(i>=3&&i<=5){
        wall(ledge[i-1],ledge[i],joint[i-1],joint[i],paver());
        wall(joint[i-1],joint[i],toe[i-1],toe[i],paver());
      } else wall(ledge[i-1],ledge[i],toe[i-1],toe[i],paver());
    }
    if(next.v-h.v>4.4 && sin(h.v)>.34){
      const mid=mix(lip[3][2],lip[5][2],.5);
      tuft(h.u+sign*.078,h.top-.176,mid,h.v,true);
    }
    for(const i of [0,rim.length-1]){
      const A=lip[i],B=ledge[i],C=toe[i],D=[A[0],foot,A[2]];
      if((i>0)===(h===a))face(A,D,C,B,stone[4]);
      else face(A,B,C,D,stone[2]);
    }
  }

  // Lay the footpaths on the original ground. Split each strip along the
  // same triangle edges, so nobody steps onto an invisible bridge.
  function clip(poly,take) {
    const result=[];
    for(let i=0;i<poly.length;i++) {
      const p=poly[i], q=poly[(i+1)%poly.length], a=take(...p), b=take(...q);
      if(a>=0)result.push(p);
      if(a*b<0)result.push(p.map((v,j)=>mix(v,q[j],a/(a-b))));
    }
    return result;
  }
  const pos=([u,v,h])=>[u,ground(u,v)+h,v];
  const area=(a,b,c)=>abs((b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0]));
  function ribbon(poly,color) {
    const ux=poly.map(p=>p[0]),vz=poly.map(p=>p[1]);
    for (let i=floor(min(...ux)/grid)*grid;i<max(...ux);i+=grid) {
      const p=clip(clip(poly,u=>u-i),u=>i+grid-u);
      for (let j=floor(min(...vz)/grid)*grid;j<max(...vz);j+=grid) {
        const q=clip(clip(p,(u,v)=>v-j),(u,v)=>j+grid-v);
        for(const sign of [-1,1]) {
          const r=clip(q,(u,v)=>sign*(u+v-i-j-grid));
          // Drop zero-area corners and reuse the shared diagonal on
          // level treads that lie within a single terrain triangle.
          for(let m=2;m<r.length;m++) {
            if (!(r[0][2]+r[m-1][2]+r[m][2])) continue;
            const a=r[0],b=r[m-1],c=r[m],d=r[m+1];
            if(area(a,b,c)<=1e-5)continue;
            const A=pos(a),B=pos(b),C=pos(c);
            if(d&&a[2]===b[2]&&a[2]===c[2]&&a[2]===d[2]&&area(a,c,d)>1e-5){
              face(A,pos(d),C,B,color);
              m++;
            } else face(A,C,B,B,color);
          }
        }
      }
    }
  }
  const tread=[-1,-.74,-.19,.19,.74,1], lane=[-1,-.72,.72,1];
  function trail(points,width,tail) {
    const angle=(a,b)=>Math.atan2(b[1]-a[1],b[0]-a[0]);
    const offset=tail?lane:tread;
    // Keep the two outer limits fixed. The worn middle and verges
    // meander in shorter reaches between the same original corners.
    let prev,join,section=0;
    for(let i=0;i<points.length;i++) {
      const p=points[i];
      const a=i ? angle(points[i-1],p) : angle(p,points[1]);
      const b=i+1<points.length ? angle(p,points[i+1]) : a;
      const m=(a+b)/2, r=width/cos((a-b)/2);
      const crown=!i || i===points.length-1 ? 0 : .067;
      const row=tail && p===fork ? tail :
        offset.map(t=>[p[0]-sin(m)*r*t,p[1]+cos(m)*r*t,abs(t)===1?0:crown]);
      // Stop the narrow lane precisely at the shoulder of the main path.
      if (!tail && p===fork) {
        const [u,v,h]=row[0];
        join=lane.map(t=>[u+cos(b)*.65*(1-t),v+sin(b)*.65*(1-t),h]);
      }
      const length=prev?Math.hypot(p[0]-points[i-1][0],p[1]-points[i-1][1]):0;
      const n=1+floor(length/7);
      const L=prev||row, last=row.length-1;
      for(let k=1;k<=n;k++){
        const sample=j=>L[j].map((v,m)=>mix(v,row[j][m],k/n));
        const left=sample(0),right=sample(last);
        const next=offset.map((t,j)=>{
          const q=sample(j);
          if(!j||j===last||p===fork&&tail) return q;
          const shift=.071*sin(section*2.34+t*4);
          const wear=i && i<points.length-1 ? .23*sin(section+t*5) : 0;
          return [q[0]+(right[0]-left[0])*shift+cos(m)*wear,
            q[1]+(right[1]-left[1])*shift+sin(m)*wear,q[2]];
        });
        if(prev)for(let j=0;j<last;j++){
          const grass=(section+j)%3?0x72813e:0x988053;
          const track=(section+j)%3?0x9c8662:0xa7926d;
          const center=section%3===2?0x798541:0x99845a;
          const color=!j||j===last-1?grass:j===2?center:track;
          ribbon([prev[j],next[j],next[j+1],prev[j+1]],color);
        }
        if(prev && section%2 && length>4) {
          const edge=section%4===1?last:0;
          const [u,v]=prev[edge].map((v,j)=>mix(v,next[edge][j],.35));
          tuft(u,ground(u,v)-.055,v,section);
        }
        prev=next;
        section++;
      }
    }
    return join;
  }
  trail(spur,.65,trail(path,1.12));
  const result=finish();
  result.mesh.position.set(x,base,z);
  result.axis=[1,0];
  return result;
}
