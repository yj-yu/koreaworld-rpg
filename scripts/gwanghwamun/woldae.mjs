// Original geometry. Compare Gwanghwamun_Woldae(20240413)_1.jpg and _2.jpg
// (S stair and the low pair of seosu), Gwanghwamun_20240413_02.jpg (E/W facing
// haechi, bracket posts) and Gwanghwamun_Haechi2.JPG (detail, before the move)
// on Wikimedia Commons. No reference image, survey data or runtime code is shipped.
// Mapped outline: the same plaza opening as gen_square.py. Stair heights,
// relief and pigments are visual estimates. A 10 m grid rises by 2.7 m here.
// Fit only the walk surface above it, keeping the surrounding roads unchanged.
import assert from 'node:assert/strict';
import { heightAt } from '../bake-props.mjs';

const up=[0,0,1], south=[0,-1,0], east=[1,0,0], west=[-1,0,0];
const diff=(a,b)=>a.map((v,i)=>v-b[i]);
const cross=([a,b,c],[x,y,z])=>[b*z-c*y,c*x-a*z,a*y-b*x];
const dot=(a,b)=>a.reduce((s,v,i)=>s+v*b[i],0);
const unit=a=>a.map(v=>v/Math.hypot(...a));
const tone=(c,k)=>c.map(v=>Math.min(255,Math.round(k*v)));
const granite=[181,174,159], grey=[139,134,126], lion=[172,142,107];
const rnd=n=>+n.toFixed(3);
const lo=-14.31,hi=14.92,top=2.15,rise=15.75,crest=25.65,end=43.28;
const road=3.27; // 7 m royal walk including edge stones
// (u, v) = across the stairs, towards the gate. World axes +X east, -Z north.
const world=([u,v,y])=>[-105.302+u+.027*v,y,-994.667+.0266*u-v];
const ground=(u,v)=>{const [x,,z]=world([u,v,0]);return heightAt(x,z)};
const point=(x,z,h)=>{
  const v=(-994.667+.0266*(x+105.302)-z)/1.0007182;
  return [x+105.302-.027*v,v,h];
};

function deck() {
  const edge=(v,y)=>u=>[u,v,y+.014*u];
  const a=edge(top,36.546),b=edge(rise,38.578),c=edge(crest,38.62);
  const panels=[
    [a(lo),a(hi),b(hi),b(lo)], [b(lo),b(hi),c(hi),c(lo)]
  ];
  // Meet the threshold continuously. Split where the 10 m grid or its
  // diagonal crosses the palace edge. Each panel is also a walk plane.
  const [x,,z]=world([0,end,0]), summit=-100-x;
  const ends=[lo,-110-x,(-1140-x-z)/1.0266,summit,(-1130-x-z)/1.0266,-90-x,hi];
  const door=u=>[u,end,ground(u,end)+.048];
  panels.push([c(lo),c(hi),door(summit)]);
  for (let i=1;i<ends.length;i++)
    panels.push([c(ends[i]<=summit ? lo : hi),door(ends[i-1]),door(ends[i])]);
  return panels;
}

function cut(poly,u,k) {
  const out=[];
  for(let i=0;i<poly.length;i++){
    const p=poly[i],q=poly[(i+1)%poly.length];
    const a=k*(p[0]-u),b=k*(q[0]-u);
    if (a>=0) out.push(p);
    if (a*b<0) out.push(p.map((v,j)=>v+(q[j]-v)*a/(a-b)));
  }
  return out;
}

function surface(add,sample) {
  // Machined faces retain hard edges. Round carvings share normals.
  function face(ps,col,hint,light,{scale,family,patch}={}) {
    const n=cross(diff(ps[1],ps[0]),diff(ps[2],ps[0]));
    if(Math.hypot(...n)<1e-6) return;
    const back=hint && dot(n,hint)<0;
    const m=ps.map(world), normal=unit(cross(diff(m[1],m[0]),diff(m[2],m[0]))).map(v=>back?-v:v);
    const ids=m.map((v,i)=>add(v,normal,light?tone(col,light[i]):col,scale,family));
    if(patch) ids.forEach((id,i)=>sample(id,...patch[i]));
    if(back) ids.reverse();
    for(let i=2;i<ids.length;i++) add.face(ids[0],ids[i-1],ids[i]);
  }
  function post(u,v,y,profile,col,cap=true,patch) {
    let prev,k;
    if(col===granite) {
      for(const [h,w,d,value] of profile){
        const ny=h>.93?.78:h>.75?.48:h>.62?-.25:.12;
        const ring=[[-1,-1],[1,-1],[1,1],[-1,1]].map(([a,b])=>
          add(world([u+a*w,v+b*d,y+h]),unit([a,ny,-b]),tone(col,value)));
        if(prev) for(let i=0;i<4;i++){
          const j=(i+1)%4;
          add.face(prev[i],prev[j],ring[i]);
          add.face(ring[i],prev[j],ring[j]);
        }
        prev=ring;
      }
      if(cap) {
        add.face(prev[0],prev[1],prev[2]);
        add.face(prev[0],prev[2],prev[3]);
      }
      return;
    }
    for (const [h,w,d,value] of profile) {
      const ring=[[-1,-1],[1,-1],[1,1],[-1,1]].map(([a,b])=>[u+a*w,v+b*d,y+h]);
      if(prev) for(let i=0;i<4;i++){
        const j=(i+1)%4;
        face([prev[i],prev[j],ring[j],ring[i]],col,null,[k,k,value,value]);
      }
      prev=ring;k=value;
    }
    face(prev,col,up,null,{patch});
  }
  return {face,post};
}

function platforms(square,panels,X,Y,Z) {
  assert.equal(square.plat.length,14);
  const opening=square.plat[13].pts;
  for(const [i,u,v] of [[0,hi,0],[2,3.55,-3.95],[3,-3.55,-3.95],[5,lo,0],[6,lo,end],[25,hi,end]]){
    const [x,,z]=world([u,v]);
    assert(Math.hypot(opening[i][0]+X-x,opening[i][1]+Z-z)<.23,'review the new plaza outline');
  }
  function plane(poly) {
    const [p,q,r]=poly.map(world), [a,b,c]=cross(diff(q,p),diff(r,p));
    const dx=-a/b, dz=-c/b, s=+(-(p[2]-Z)).toFixed(3);
    return {
      pts:poly.map(p=>{const [x,,z]=world(p);return [rnd(x-X),rnd(z-Z)];}),
      h:rnd(Math.max(...poly.map(p=>p[2]))-Y),
      slope:[rnd(p[1]-Y+dx*(X-p[0])),+dz.toFixed(6),s,+dx.toFixed(6)]
    };
  }
  square.walkSlope=1; // Ground-level stairs and ramps, no accessible space below.
  square.plat[7]=plane(panels[0]);
  square.plat.push(...panels.slice(1).map(plane));
  for (const [i,side] of [[1,-1],[2,1]]) {
    const box=square.coll[i];
    const x=side<0?-117.9:-91.9;
    assert(Math.abs((box[0]+box[1])/2+X-x)<.01);
    square.coll[i]=[rnd(x-X-1.54),rnd(x-X+1.54),rnd(-988-Z-.9),rnd(-988-Z+.9),box[4]];
  }
}

function staircase(royal) {
  const front=royal?-3.99:-.057, w=royal?road:hi;
  const bottom=royal?35.871:35.81, summit=36.546+(royal?.09:0);
  return Array.from({length:4},(_,i)=>{
    const v=front+(top-front)*i/4;
    const p=(u,n)=>[u,v+n*(top-front)/4,bottom+(summit-bottom)*(i+1)/4+.014*u];
    const a=royal?-road:lo;
    return [p(a,0),p(w,0),p(w,1),p(a,1)];
  });
}
function edging([u,v,y]) {
  return [u,v,y+.09*Math.max(0,(rise-v)/(rise-top))];
}

// The foreground of the April 2024 views is closer in colour to the packed
// surface above the stairs than to the grey square. Blend on the existing
// terrain vertices; keep the surrounding walks and their original UV phase.
export function approach(x,z,col) {
  const [u,v]=point(x,z);
  const amount=Math.min(1,(v+11)/3,(1.2-v)/1.1,(15.6-Math.abs(u))/2);
  if(amount<=0)return col;
  return col.map((c,i)=>Math.round(c+amount*([255,187,121][i]-c)));
}

function paving(b,panels) {
  const edges=[lo,lo+.39,lo+.96,-3.72,-road,road,3.72,hi-.96,hi-.39,hi];
  const light=[.35,.48,1,1,.87,.87,1,1,.48,.35];
  for(const poly of panels) for(let i=1;i<edges.length;i++){
    const a=edges[i-1],z=edges[i];
    const ps=cut(cut(poly,a,1),z,-1);
    if(ps.length<3) continue;
    const royal=i===5;
    const ao=ps.map(([u])=>light[i-1]+(light[i]-light[i-1])*(u-a)/(z-a));
    // The material family supplies the integer UV origin. Using the red
    // channel here moved shadows up to eight entire tiles off their neighbours.
    b.face(royal?ps.map(edging):ps,royal?[246,197,136]:[235,181,118],up,ao,
      royal?{scale:3,family:198}:{scale:3.6,family:177});
  }
}

function steps(b,royal) {
  const treads=staircase(royal), n=royal?3:4;
  const ranges=royal?[[-road,road]]:[[lo,-road],[road,hi]];
  for(const [i,[[u0,v0,h],,,[,v1]]] of treads.entries()) for(const [a,z] of ranges) {
    const point=(u,v,d=0)=>[u,v,h+.014*(u-u0)+d];
    const drop=i?.196:.46;
    const grout=tone(grey,.38);
    b.face([point(a,v0+.013,-drop),point(z,v0+.013,-drop),point(z,v0+.013,-.018),point(a,v0+.013,-.018)],grout,south);
    b.face([point(a,v0+.013,-.018),point(z,v0+.013,-.018),point(z,v1+.015,-.018),point(a,v1+.015,-.018)],grout,up);
    // Staggered joints, chamfer and contact shadows across the riser.
    let x=a;
    for(let j=1;x<z-.001;j++) {
      const y=Math.min(z,a+(z-a)*(j-(i%2)*.5)/n);
      const c=tone(granite,1.09-.039*((j*17+i)%4));
      const X=x+(x>a?.009:0),Y=y-(y<z?.009:0);
      // Both surfaces meet a shadow at the inside of the joint. Reverse the
      // grain between blocks and tuck the first riser into the sloping ground.
      const [left,right]=(i+j)%2?[267,341]:[341,267];
      const cut=[[left,4],[right,4],[right,20],[left,20]];
      const low=i?.54:.11, back=i===3?.98:.84;
      const l=x===a?.79:1, r=y===z?.79:1;
      b.face([point(X,v0,-drop),point(Y,v0,-drop),point(Y,v0,-.025),point(X,v0,-.025)],c,south,
        [low*l,low*r,.98*r,.98*l],{patch:cut.slice().reverse()});
      b.face([point(X,v0,-.025),point(Y,v0,-.025),point(Y,v0+.024),point(X,v0+.024)],tone(c,1.13),up);
      b.face([point(X,v0+.024),point(Y,v0+.024),point(Y,v1),point(X,v1)],c,up,
        [1.09*l,1.09*r,back*r,back*l],{patch:cut});
      x=y;
    }
    if(!royal) {
      const end=z===hi?hi:lo;
      b.face([point(end,v0),point(end,v1),[end,v1,35.19],[end,v0,35.19]],grey,z===hi?east:west);
    }
  }
}

// Each rail and curb follows the walk surface, including its changes of grade.
function section(panels,u) {
  const nodes=panels.flatMap(p=>cut(p,u,1).filter(a=>Math.abs(a[0]-u)<1e-6))
    .sort((a,b)=>a[1]-b[1]).filter((a,i,t)=>!i||a[1]-t[i-1][1]>.001);
  function sample(v) {
    const i=Math.max(1,nodes.findIndex(p=>p[1]>=v-1e-5));
    const [[,,h],[,,k]]=nodes.slice(i-1,i+1);
    return h+(v-nodes[i-1][1])*(k-h)/(nodes[i][1]-nodes[i-1][1]);
  }
  return {sample,nodes};
}

function ribbon(b,nodes,profile,col) {
  let prev;
  for (const [u,v,y] of nodes) {
    const ring=profile.map(([w,h])=>[u+w,v,y+h]);
    if(!prev) b.face(ring,col,south);
    if(prev) for(let i=1;i<ring.length;i++){
      const a=profile[i-1][2],d=profile[i][2];
      b.face([prev[i-1],prev[i],ring[i],ring[i-1]],col,null,[a,d,d,a]);
    }
    prev=ring;
  }
  b.face(prev,col,[0,1,0]);
}

function rails(b,panels,side) {
  const x=(side<0?lo:hi)-side*.21;
  const {nodes,sample}=section(panels,x);

  // Split the outer retaining wall at grade changes, with its contact in
  // the soil. The ends and lower courses have no hidden horizontal faces.
  const outer=side<0?west:east;
  for(let i=1;i<nodes.length;i++){
    const [a,d]=nodes.slice(i-1,i+1);
    const p=([u,v,y],h)=>[u+side*.19,v,y+h];
    b.face([p(a,0),p(d,0),p(d,-.33),p(a,-.33)],granite,outer,[.68,.68,.96,.96]);
    b.face([p(a,-.33),p(d,-.33),[x+side*.19,d[1],35.18],[x+side*.19,a[1],35.18]],grey,outer,[.8,.8,.37,.37]);
  }
  ribbon(b,nodes,[[-.19,-.06,.31],[-.19,.23,.96],[.19,.23,.96],[.19,-.06,.31]],granite);
  ribbon(b,nodes,[[-.085,.63,.46],[-.085,.77,1.13],[.085,.77,1.13],[.085,.63,.46]],granite);
  const n=13;
  for(let i=0;i<=2*n;i++) {
    const v=top+.19+i/(2*n)*(end-top-.47);
    if(i%2) b.post(x,v,sample(v),[[.215,.105,.102,.41],[.44,.063,.065,1.07],[.64,.139,.137,.57]],granite,false);
    else b.post(x,v,sample(v),[
      [.19,.161,.155,.39],[.54,.106,.101,1],[.65,.18,.17,.55],
      [.765,.18,.17,1.13],[.805,.13,.125,.64],[1.02,.048,.046,1.15]
    ],granite);
  }

  // A single sloping sleeve ends in the low guardian at the foot of the stairs.
  const u=side*(road+.197), y0=35.874+.014*u, y1=36.546+.014*u;
  const start=[u,-3.47,y0+.303],stop=[u,top,y1+.27];
  ribbon(b,[start,stop],[[-.229,-1,.22],[-.229,-.061,.79],[-.175,0,1.08],[.175,0,1.08],[.229,-.061,.79],[.229,-1,.22]],granite);
  b.post(u,top,y1,[[-.12,.243,.233,.69],[.17,.243,.233,.9],[.196,.279,.269,1],[.292,.235,.228,1.08]],granite);
  const c=section(panels,side*(road+.144)).nodes.map(edging);
  ribbon(b,c,[[-.147,-.14,.63],[-.147,.027,.91],[-.117,.057,1],[.117,.057,1],[.147,.027,.9],[.147,-.14,.63]],granite);
  const foot=ground(u,-3.6)+.121;
  b.post(u,-3.52,foot,[[-.22,.451,.681,.17],[.074,.451,.681,.68],[.098,.416,.65,1]],grey,true,
    [[267,124],[341,124],[341,140],[267,140]]);
}

// Hand-drawn longitudinal sections. Each row specifies the centre, width,
// height and shadow of a cross section. Share vertices around closed loops.
function sculpt(add,u,v,y,yaw,scale,col) {
  const a=Math.sin(yaw),c=Math.cos(yaw);
  return (rings,n,shade=1)=>{
    const data=rings.map(([s,h,w,r,k=1,z=0])=>Array.from({length:n},(_,i)=>{
      const phi=i*2*Math.PI/n, d=z+w*Math.cos(phi), t=Math.sin(phi);
      return {p:world([u+scale*(a*s+c*d),v+scale*(a*d-c*s),y+scale*(h+r*t)]),
        col:tone(col,k*shade*(.93+(w?.13*t:0)))};
    }));
    let prev;
    data.forEach((ring,i)=>{
      const pole=!rings[i][2];
      const index=ring.map(({p,col},j)=>{
        const x=diff(ring[(j+1)%n].p,ring[(j+n-1)%n].p);
        const z=diff((data[i+1]||ring)[j].p,(data[i-1]||ring)[j].p);
        const dir=pole?[a*(i?1:-1),0,c*(i?1:-1)]:unit(cross(x,z));
        return add(p,dir,col,1);
      });
      if(prev) for(let j=0;j<n;j++){
        const k=(j+1)%n;
        if(rings[i-1][2])add.face(prev[j],prev[k],index[j]);
        if(!pole)add.face(prev[k],index[k],index[j]);
      }
      prev=index;
    });
  };
}

function head(add,u,v,y,yaw,k,col) {
  const carve=sculpt(add,u,v,y,yaw,k,col);
  carve([[-.45,-.03,0,0],[-.34,.025,.235,.27],[-.186,.05,.326,.347],
    [.01,.052,.346,.352],[.145,.036,.308,.287],[.231,-.003,.269,.213,.83],
    [.276,-.012,.17,.108],[.294,.018,0,0]],10);
  // Shadow under the muzzle, two raised cheeks and the tracery over the eyes.
  carve([[.078,-.081,0,0],[.255,-.104,.244,.077],[.344,-.081,0,0]],6,.56);
  for(const j of [-1,1]) {
    const z=.131*j;
    carve([[.123,.018,0,0,1,z],[.251,-.011,.15,.096,1,z],[.339,.006,.094,.064,1,z],[.375,.019,0,0,1,z]],8,1.05);
    carve([[.078,.19,0,0,1,z],[.218,.198,.135,.061,1,z],[.291,.19,0,0,1,z]],5,1.09);
    carve([[.135,.116,0,0,1,z],[.247,.124,.095,.062,1,z],[.313,.122,0,0,1,z]],5,.48);
    carve([[.21,.121,0,0,1,z],[.284,.127,.046,.037,1,z],[.312,.116,0,0,1,z]],4,.92);
    carve([[.293,-.082,0,0,1,z],[.307,-.097,.026,.037,1,z],[.327,-.071,0,0,1,z]],4,1.05);
  }
  carve([[.222,.063,0,0],[.326,.07,.138,.083],[.398,.052,.079,.058],[.421,.041,0,0]],8,.94);
  carve([[.055,-.206,0,0],[.217,-.174,.17,.102],[.318,-.14,0,0]],6,.86);
}

// The little seosu turn out from the ends of the stair sleeves. The April
// photograph shows a single ridged forepaw and a sweeping carved lip. Join
// the face, cheeks and neck on one grid to avoid floating eyes and whiskers.
function seosu(add,side,sample) {
  const u=side*(road+.197),v=-3.72,h=ground(u,-3.6)+.22;
  const a=Math.sin(side*.33),c=Math.cos(side*.33),tris=[];
  const vertex=(x,z,y,k,uv)=>({p:world([u+x,v+z,h+y]),n:[0,0,0],k,uv});
  function tri(A,B,C) {
    const n=unit(cross(diff(B.p,A.p),diff(C.p,A.p)));
    for(const p of [A,B,C])p.n=p.n.map((s,i)=>s+n[i]);
    tris.push([A,B,C]);
  }
  function quad(A,B,C,D) {
    tri(A,B,C);tri(A,C,D);
  }
  // Height, half-width, depth, shade across the brow, muzzle and chin.
  const rows=[[.136,.18,.087,.51],[.226,.238,.261,.79],[.251,.26,.254,.24],
    [.297,.273,.304,1.04],[.36,.284,.244,1],[.414,.291,.215,.88],
    [.495,.267,.236,1.05],[.564,.218,.169,1],[.616,.131,.069,1.05]];
  const face=rows.map(([y0,w,z,k0],j)=>Array.from({length:11},(_,i)=>{
    const t=(i-5)/5,r=Math.abs(t);
    let y=y0,k=k0,d=z-(j>=7?.059:.134)*r*r;
    if(j>0 && j<5)y+=(j===4?.034:.052)*r*r;
    if(j>5)y-=.041*r*r;
    if(j===4) {
      d+=.116*(1-r)**2;
      if(r===.2) k=.47;
    }
    if(j===5 && r===.6) {d-=.042;k=.24;}
    if(j===6 && r===.6) {d+=.028;y+=.027;}
    const x=t*w;
    return vertex(a*d+c*x,a*x-c*d,y,k*(1-.23*r**4),[304+34*t,18-j*1.74]);
  }));
  for(let j=0;j<8;j++)for(let i=0;i<10;i++)quad(face[j][i],face[j][i+1],face[j+1][i+1],face[j+1][i]);
  const ring=fn=>[...Array.from({length:10},(_,i)=>fn(i,0)),...Array.from({length:8},(_,j)=>fn(10,j)),
    ...Array.from({length:10},(_,i)=>fn(10-i,8)),...Array.from({length:8},(_,j)=>fn(0,8-j))];
  let prev=ring((i,j)=>face[j][i]);
  for(const rear of [false,true]) {
    const row=ring((i,j)=>{
      const s=j/8,t=(i-5)/5;
      if(rear) return vertex(.149*t,.55,.194*s-.02,.67);
      const neck=vertex(.254*t,.47,.45*s-.14,.52+.42*s,[304+33*t,18-14*s]);
      neck.p=neck.p.map((v,k)=>(v+face[j][i].p[k])*.5);
      return neck;
    });
    for(let i=0;i<row.length;i++) {
      const j=(i+1)%row.length;
      quad(prev[i],row[i],row[j],prev[j]);
    }
    prev=row;
  }
  // Fluted forepaw tapers back into the block below the jaw.
  for(let i=0;i<=14;i++) {
    const t=(i-7)/7,k=i%2,r=t*t;
    const row=[vertex(.264*t,-.409+.049*r,-.009,.36+.24*k),
      vertex(.261*t,-.357+.063*r-.015*k,.084-.019*r+.017*k,.58+.47*k),
      vertex(.222*t,.074,.192-.053*r,.45+.19*k)];
    if(i)for(let j=0;j<2;j++)quad(prev[j],row[j],row[j+1],prev[j+1]);
    if(!i||i===14) {
      const heel=vertex(.222*t,.074,-.008,.56);
      if(i)quad(row[0],heel,row[2],row[1]);
      else quad(row[0],row[1],row[2],heel);
    }
    prev=row;
  }
  for(const t of tris)add.face(...t.map(p=>{
    if(p.id==null) {
      p.id=add(p.p,unit(p.n),tone(lion,p.k));
      if(p.uv)sample(p.id,...p.uv);
    }
    return p.id;
  }));
}

function haechi(b,add,side) {
  const x=side<0?-117.9:-91.9;
  const [u,v]=point(x,-988,0), h=heightAt(x,-988)+.07;
  // Broad lotus base and inset middle course. The plinth sits on terrain,
  // turns across the path and leaves both stair approaches open.
  b.post(u,v,h,[
    [-.21,1.54,.90,.52],[.164,1.54,.90,.78],[.217,1.37,.788,.92],
    [.54,1.37,.788,.84],
    [.85,1.37,.788,.61],[.886,1.49,.886,.77],[.95,1.49,.886,1.07],
    [1.092,1.397,.783,1],[1.123,1.229,.674,.74],[1.366,1.229,.674,.66],
    [1.396,1.321,.721,.89],[1.53,1.419,.838,.81],
    [1.594,1.421,.845,1],[1.683,1.421,.845,1.07],[1.718,1.373,.801,.91]
  ],lion);
  const base=h+1.677, facing=-side*Math.PI/2;
  const body=sculpt(add,u,v,base,facing,1,lion);
  body([[-1.217,.527,0,0],[-1.107,.526,.267,.323],[-.867,.61,.386,.434],
    [-.54,.683,.441,.467],[-.204,.754,.396,.475],[.212,.838,.424,.46],
    [.492,.908,.398,.414],[.714,.962,.318,.31],[.865,.995,0,0]],10);
  for(const j of [-1,1]){
    const r=.274*j;
    body([[-1.197,.232,0,0,1,r*.59],[-1.107,.32,.154,.309,1,r*.72],[-.889,.408,.236,.419,1,r],
      [-.638,.386,.231,.392,.98,r],[-.466,.216,.172,.219,.9,r],[-.303,.133,.108,.119,.92,r],[-.23,.101,0,0,1,r]],8);
    body([[.013,.754,0,0,1,r],[.203,.742,.194,.314,1,r],[.347,.53,.239,.473,.97,r],
      [.569,.356,.226,.36,.89,r],[.694,.183,.219,.191,1,r],[.811,.14,.154,.141,1,r],[.878,.087,0,0,1,r]],8);

  }
  body([[.33,.94,0,0],[.631,.903,.289,.34,.85],[.79,.905,.242,.247,.94],[.941,.978,0,0]],8);
  head(add,u-.846*side,v-.099,base+1.17,-side*.527,1,lion);
}

// The source square omits the light from the separate gate model and the
// small south-facing shoulder lights are too narrow for the fixture scan.
// Bake their spill into the existing paving map; no added lights or fixtures.
export function woldaeLights(gx,gz) {
  const out=[];
  function pool(x,z,intensity,range) {
    out.push({l:x,h:x,a:z,c:z,intensity,range});
  }
  for(const u of [lo+.21,hi-.21]) {
    const [x,,z]=world([u,top-.025]);
    pool(x,z,.65,12.4);
  }
  // Offsets match the wash swatch and front face in gen_gwanghwamun_gate.py.
  for(const u of [-12.5,-4.3,4.3,12.5]) pool(gx+u,gz+5.74,.46,9.1);
  return out;
}

export function woldae({pave,stone,name,original,list,add,X,Y,Z,square,sample}) {
  const skip=new Set();
  if (!pave && !stone && name!=='Square_Glow_Emissive') return skip;
  for(let i=0;i<list.length;i+=3){
    const tri=[original[list[i]],original[list[i+1]],original[list[i+2]]];
    if (tri.every(t=>t.xyz[2]<-975) && (!pave||[177,198].includes(tri[0].col[0]))) skip.add(i);
  }
  assert.equal(skip.size,pave?405:stone?3332:10,'review source square geometry');
  const b=surface(add,sample), panels=deck();
  if(pave) {
    const raised=cut(cut(panels[0],-road,1),road,-1).map(edging);
    platforms(square,[...panels,raised,...staircase(false),...staircase(true)],X,Y,Z);
    paving(b,panels);
  } else if(stone) {
    steps(b,false);
    steps(b,true);
    for(const side of [-1,1]) {
      rails(b,panels,side);
      seosu(add,side,sample);
      haechi(b,add,side);
    }
  } else {
    // Recess the original glowing strip under each stone shoulder.
    for(const u of [lo+.21,hi-.21]) {
      const y=36.68+.014*u;
      b.face([[u-.155,top-.025,y],[u+.155,top-.025,y],[u+.155,top-.025,y+.033],[u-.155,top-.025,y+.033]],[209,149,66],south);
    }
  }
  return skip;
}

// Keep the carved granite in the left 144 px. Use the same material and
// sampler for the planter turf, separated by a white gutter. UVs are u8.
export async function stoneRelief(doc,p,pts,base,step,stoneUv) {
  const { default: sharp } = await import('sharp');
  const width=352,height=144;
  const elev=(x,y)=>{
    const bell=(a,r)=>Math.exp(-((a/r)**2));
    function scales(x,y,r) {
      const row=Math.floor(y/r+.5);
      const a=x/r+.5*(row&1),u=(a-Math.round(a))*1.92,v=(y/r-row)*1.92;
      const d=Math.hypot(u,v);
      return .29*bell(d,.67)-.43*bell(d-.82,.19);
    }
    function curl(cx,cy,r) {
      const sx=(x-cx)/r,sy=(y-cy)/r,l=Math.hypot(sx,sy);
      const t=l*2.32-Math.atan2(sy,sx)/(2*Math.PI);
      return l<1 ? .77*bell(t-Math.round(t),.21)-.21*bell(l-.92,.1) : 0;
    }
    const knee=Math.hypot((x+.72)*.94,(y-.48)*1.09);
    if(y<.182) return .27*Math.cos((x+.125)*64);
    if(y>1.232||x>.56) return 0;
    if(knee<.43) return .04+curl(-.64,.515,.245)+.52*bell(knee-.382,.035)-.31*bell(knee-.421,.017);
    if(x>.142&&y<.84) return curl(.32,.718,.151)+curl(.405,.513,.118)+curl(.553,.355,.104);
    return scales(x,y,.15);
  };
  const raw=Buffer.alloc(width*height,255);
  let seed=3991;
  const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)-.5;
  for(let i=4;i<140;i++) for(let j=4;j<140;j++) {
    let k=243+7*rand();
    if(j<90) {
      const x=(i-72)/49,y=(87-j)/49;
      const d=elev(x,y);
      k+=39*d+73*(elev(x-.008,y-.013)-elev(x+.008,y+.013));
    } else if(j>94) {
      // Interlocking lotus petals and the turned lower course.
      const u=(i-72)*.61, h=(j-94)%15;
      const edge=3.2+4.7*(1-Math.cos(u)),d=h-edge;
      k+=d>-.9&&d<.5?-58:d>1&&d<2.5?14:-11*(.5+.5*Math.cos(u));
      if(j>124) k=226+19*Math.sin(u*1.78+.23*h);
    }
    raw[j*width+i]=Math.min(255,Math.max(88,k));
  }
  // Broad areas of regrowth, irregular clumps and blades at the near edge.
  // Use fixed noise grids to keep the asset reproducible across rebuilds.
  const field=(size,weight)=>{
    const stride=Math.ceil(112/size)+2;
    const noise=Array.from({length:stride*(Math.ceil(height/size)+2)},()=>rand()*weight);
    return (i,j)=>{
      const x=i/size,y=j/size, k=Math.floor(y)*stride+Math.floor(x);
      const a=x%1,b=y%1;
      return (noise[k]*(1-a)+noise[k+1]*a)*(1-b) +
        (noise[k+stride]*(1-a)+noise[k+stride+1]*a)*b;
    };
  };
  const beds=[field(19,31),field(7,34),field(2,39),field(1,47)];
  for(let y=0;y<height;y++)for(let x=152;x<256;x++){
    const luma=beds.reduce((s,noise)=>s+noise(x-152,y),218);
    raw[y*width+x]=Math.min(255,Math.round(luma));
  }
  // Inset stone edge, joints and a soft radial shadow around the trunk.
  for(let j=-44;j<44;j++) for(let i=-44;i<44;i++) {
    const u=i+.5,v=j+.5,d=Math.max(Math.abs(u),Math.abs(v));
    const joint=(i===0||j===0)?-75:0;
    const stone=d>42?115:d>41?179:d>38?226+joint+rand()*17:d>37?247:155;
    const soil=114+rand()*66+8*Math.cos(i*.57+j*.12)+6*Math.sin(i*.31-j*.74)
      -64*Math.exp(-(((u+3)/14)**2+((v-4)/13)**2)) - .57*Math.max(0,d-23);
    raw[(72+j)*width+304+i]=Math.max(10,Math.round(d>=36?stone:soil));
  }
  // Two free strips around the planting pit. The first is cut granite with
  // a shadow against the next riser. The second grounds the crouching pair.
  for(let y=0;y<24;y++)for(let x=-40;x<40;x++) {
    const grain=rand()*28+(rand()<-.43?-29:0);
    const bevel=1-.29*Math.exp(-Math.abs(y-21)*.59)-.17*Math.exp(-Math.abs(Math.abs(x)-38)*.81);
    const feet=Math.exp(-((x/23)**4+((y-12)/8)**4));
    raw[y*width+304+x]=Math.min(255,Math.round((239+grain)*bevel));
    raw[(y+120)*width+304+x]=Math.round(244*(1-.53*feet));
  }
  const image=await sharp(raw,{raw:{width,height,channels:1}}).toColourspace('b-w')
    .jpeg({quality:79,mozjpeg:true}).toBuffer();
  const tex=doc.createTexture('Carved granite and grass').setMimeType('image/jpeg').setImage(image);
  const mat=p.getMaterial();
  mat.setBaseColorTexture(tex);
  mat.getBaseColorTextureInfo().setWrapS(33071).setWrapT(33071);
  // Reflect the tile at terrain grid lines so adjacent faces share a UV.
  const tile=v=>1-Math.abs(Math.abs(v/10%2)-1);
  const pair=(u,v)=>[Math.round(u*255/width),Math.round(v*255/height)];
  const uv=pts.flatMap(vertex=>{
    if(stoneUv.has(vertex))return pair(...stoneUv.get(vertex));
    const {q,n,scale,col}=vertex;
    const [x,y,z]=q.map((v,i)=>base[i]+step*v);
    const [r,g,b]=col;
    if (b===12 && ((r===28&&g===52)||(r===29&&g===37))) return pair(157+95*tile(x),4+136*tile(z));
    // Plain balusters, flutes and chamfers. Encode reflected light along
    // the white atlas gutter. Use the same two shoulders and the gate, with
    // stronger grazing light on the inside of the outer rails.
    if(z< -990 && z> -1039) {
      const [u,v]=point(x,z);
      const shoulder=(u<0?lo:hi), d=Math.hypot(u-shoulder,v-top);
      const fall=1/(1+(d/12.4)**2)+.72/(1+((end-v)/10)**2);
      const incidence=Math.max(0,(n[1]-.57*n[0]*Math.sign(u))/127);
      const reflected=Math.min(.98,.085+fall*(.28+.33*incidence))*Math.min(1,.36+r/240);
      return pair(146,Math.round(16*reflected)*9);
    }
    const c=x< -105?-117.9:-91.9;
    if(Math.abs(z+988)>1.01||Math.abs(x-c)>1.61)return [0,0];
    const h=y-heightAt(c,-988)-.07;
    if(scale) return pair(72+49*(x-c)*(c< -105?1:-1),87-49*(h-1.677));
    const u=Math.abs(n[0])>Math.abs(n[2])?1.56*(z+988):x-c;
    const v=h<.93?141:h>1.61?92:h>1.38?94+15*(1.6-h)/.22:h>1.11?110+14*(1.38-h)/.27:125+14*(1.11-h)/.18;
    return pair(72+41*u,v);
  });
  assert(uv.every(v=>v>=0&&v<=255));
  p.setAttribute('TEXCOORD_0',doc.createAccessor().setBuffer(p.getAttribute('POSITION').getBuffer())
    .setType('VEC2').setArray(new Uint8Array(uv)).setNormalized(true));
}
