// Circular shade on the green by the first pair of farm houses.
// Positions are relative to the village origin, in metres.
import { footprint, workshop, plotHeight } from './north-display-kit.js';

const {PI,sin,cos,atan2,ceil,max,min,hypot}=Math,tau=PI*2;
const limestone=0xe5ddcc,cream=0xf7f4e7,white=0xfefdf4,zinc=0x909ca2;
const brick=0xa96e52,clay=0xc78366,sand=0xd8b89a,pale=0xd5c6ab;
const curb=0xaaa697,grout=0x827565,concrete=0xb8b5a5,flint=0x68696a;
const wood=0xb3764d,honey=0xd19a6e,umber=0x744733;
const C=55,Z=-79,R=6.493;
function point(a,r,y){return [C+r*cos(a),y,Z+r*sin(a)];}

// Rings of stone, slats and enamel. Keep each face oriented outwards
// so the upper faces respond to the sun and the undersides stay dark.
function sweep({face},a,b,r0,r1,y,t,paint,edge=paint,closed=false){
  const A=point(a,r0,t),B=point(a,r1,t),D=point(b,r0,t),E=point(b,r1,t);
  const L=point(a,r0,y),M=point(a,r1,y),N=point(b,r0,y),P=point(b,r1,y);
  face(A,D,E,B,paint);
  face(M,B,E,P,edge,null,.79);
  face(N,D,A,L,edge,null,.81);
  if(!closed)return;
  face(L,M,P,N,edge);
  if(closed===2)return;
  face(M,L,A,B,edge,null,.73);
  face(N,P,E,D,edge,null,.73);
}

function platform(kit,y){
  const {face}=kit,n=48;
  for(let i=0;i<n;i++){
    const a=tau*i/n,b=tau*(i+1)/n;
    const wedge=(r,d,k,col)=>{
      const A=point(a,d,y+k),B=point(b,d,y+k);
      if(!r)face([C,y+k,Z],B,A,null,col);
      else face(point(a,r,y+k),point(b,r,y+k),B,A,col);
    };
    if(i%2===0){
      const s=tau*(i+2)/n;
      face([C,y,Z],point(s,.974,y),point(a,.974,y),null,i%4?brick:clay);
    }
    wedge(.968,1.117,.004,limestone);
    wedge(1.117,4.533,0,i%3?sand:0xd3b598);
    wedge(4.533,4.699,.004,limestone);
    wedge(4.699,6.247,0,i%5?clay:0xb8775d);
    sweep(kit,a,b,6.247,R,y-.35,y+.006,i%3?concrete:curb,curb);
    for(const [l,r] of [[1.117,4.534],[4.698,6.236]]){
      face(point(a,l,y+.006),point(a+.028/l,l,y+.006),point(a+.028/r,r,y+.006),point(a,r,y+.006),grout);
    }
  }
}

function lattice(kit,base){
  const {box,face,place,solid}=kit;
  const y=base+3.031;
  // Eight paired columns stand just outside the curved benches.
  for(let i=0;i<8;i++){
    const a=tau*(i+.5)/8,[x,,z]=point(a,5.174,0),angle=a*180/PI;
    place(x,base,z,angle);
    solid(x,z,angle,.438,.626,base,3.071);
    box(0,.093,0,.443,.186,.629,concrete);
    box(0,.236,0,.391,.103,.563,limestone);
    for(const d of [-.173,.173]){
      box(0,1.524,d,.172,2.519,.153,cream);
      box(0,2.646,d,.217,.168,.195,limestone);
    }
    box(0,2.785,0,.348,.178,.532,cream);
    box(0,2.886,0,.598,.161,.629,white);
  }
  place(0,0,0,0);
  for(let i=0;i<40;i++){
    const a=tau*i/40,b=tau*(i+1)/40;
    for(const [l,r] of [[1.292,1.494],[5.034,5.309]])
      sweep(kit,a,b,l,r,y-.175,y+(l>4?.102:.041),white,limestone,2);
    const beam=(r,w,h)=>point(a+w/r,r,y+h);
    const tip=(k,h)=>beam(5.815,k*.166,h+.072);
    const eye=(k,h)=>beam(1.294,k*.061,h);
    const hi=.297,lo=.026;
    for(const [q,k]of [[hi,1],[lo,-1]]){
      face(eye(-k,q),eye(k,q),tip(k,q),tip(-k,q),k>0?white:limestone);
      face(eye(k,q),eye(k,k>0?lo:hi),tip(k,k>0?lo:hi),tip(k,q),cream,null,.826);
    }
    face(eye(1,lo),eye(1,hi),eye(-1,hi),eye(-1,lo),limestone);
    face(tip(-1,lo),tip(-1,hi),tip(1,hi),tip(1,lo),white,null,.915);
  }
}

function seats(kit,y){
  const {solid,face,box,place}=kit;
  for(let i=0;i<8;i++){
    const a=tau*(i+.5)/8;
    const [x,,z]=point(a,4.384,0);
    const start=a-.175;
    // Three narrow boards per seat. The backs rake away from the
    // central aisle. Keep the ends short of the four paths.
    for(let j=0;j<5;j++){
      const l=start+.07*j,r=l+.0696;
      for(let k=0;k<3;k++){
        const d=4.028+.152*k;
        sweep(kit,l,r,d,d+.141,y+.398,y+.466,k===1?honey:wood,umber,true);
      }
      for(let k=0;k<2;k++){
        const d=4.471+k*.054,h=y+.641+k*.157;
        const back=(p,x,v)=>point(p,d+x+v*.344,h+v);
        const A=back(l,0,0),B=back(r,0,0),D=back(l,0,.125),E=back(r,0,.125);
        const F=back(l,.054,0),G=back(r,.054,0),H=back(l,.054,.125),I=back(r,.054,.125);
        face(A,B,E,D,honey,null,.792);
        face(G,F,H,I,wood,null,.81);
        face(D,E,I,H,honey);
        face(A,F,G,B,umber);
        if(!j)face(F,A,D,H,wood);
        if(j===4)face(B,G,I,E,wood);
      }
    }
    for(const s of [-1,1]){
      const angle=a+s*.137,[u,,v]=point(angle,4.244,0);
      place(u,y,v,angle*180/PI);
      box(0,.041,0,.592,.082,.235,flint);
      box(0,.234,0,.292,.351,.146,zinc);
      box(0,.362,0,.548,.073,.155,cream);
      box(.264,.434,0,.139,.274,.073,limestone);
      // Raked supports behind the boards and two pairs of bolt heads.
      const P=(t,d,k)=>[.276+.344*(t-.641)+d,t,k];
      const at=(s,k)=>P(s,0,k);
      for(const e of [-1,1]){
        const l=e>0?.086:0,b=e*.037;
        face(P(.529,l,-b),P(.529,l,b),P(.933,l,b),P(.933,l,-b),limestone);
        face(at(.529,b),P(.529,.086,b),P(.933,.086,b),at(.933,b),cream);
      }
      face(at(.933,-.037),at(.933,.037),P(.933,.086,.037),P(.933,.086,-.037),limestone);
      for(const t of [.706,.858])box(.222+(t-.641)*.344,t,0,.041,.032,.031,zinc);
    }
    place(0,0,0,0);
    solid(x,z,a*180/PI,.696,1.54,y,.913);
  }
}

// Four passes cross the grass. The paths are estimates from the
// aerial view. Stop each at the edge of the mapped road.
export const footways=[
  [[47.918,-86.082],[43.4,-85.1],[40.437,-89.394]],
  [[40.911,-79],[23.979,-66.404],[30.834,-45.07]],
  [[C,-64.285],[60.178,-57.849],[61.058,-47.328]],
  [[63.908,-70.092],[65.21,-62.01],[75.964,-60.594]],
];

export function trace([B,D,E],t){
  // Inside the pergola the gaps between benches are radial. Do not
  // start turning until the footpath has passed the last pair.
  const dx0=B[0]-C,dz0=B[1]-Z,d=hypot(dx0,dz0),a=dx0/d,b=dz0/d;
  const split=R/hypot(E[0]-C,E[1]-Z);
  if(t<=split)return [C+a*R*t/split,Z+b*R*t/split,a,b];
  t=(t-split)/(1-split);
  const A=[C+R*a,Z+R*b],u=1-t;
  const f=i=>A[i]*u*u*u+3*t*u*(B[i]*u+D[i]*t)+E[i]*t*t*t;
  const rise=i=>u*u*(B[i]-A[i])+2*u*t*(D[i]-B[i])+t*t*(E[i]-D[i]);
  const dx=rise(0),dz=rise(1),length=hypot(dx,dz);
  return [f(0),f(1),dx/length,dz/length];
}

function flagstones(kit,way,floor){
  const {face,read}=kit;
  const pts=[];
  for(let i=0;i<=48;i++){
    const p=trace(way,i/48),[x,z]=p,d=hypot(x-C,z-Z);
    if(d>R-.181)pts.push(p);
  }
  let last;
  for(let i=0;i<pts.length;i++){
    const [x,z,c,s]=pts[i];
    const at=(w,offset=0)=>{
      let a=x-s*w,b=z+c*w;
      if(i===0){
        const f=(R-.041)/hypot(a-C,b-Z);
        a=C+(a-C)*f;b=Z+(b-Z)*f;
      }
      const k=max(0,min(1,(hypot(a-C,b-Z)-R)*.562));
      return [a,(1-k)*floor+k*(read(a,b)+.042)+offset,b];
    };
    if(last){
      const slab=(l,r,h,col)=>face(last(l,h),last(r,h),at(r,h),at(l,h),col);
      if(hypot(x-C,z-Z)<R+3.223)
        kit.ramp(last(-1.284),last(1.284),at(1.284),at(-1.284));
      const shade=i%6<3;
      slab(-1.184,-.014,0,shade?concrete:0xb2af9f);
      slab(.014,1.184,0,shade?0xb7b5a7:concrete);
      slab(-.014,.014,0,grout);
      for(const sign of [-1,1]){
        const a=1.184*sign,b=1.279*sign;
        slab(min(a,b),max(a,b),.016,limestone);
        face(last(b,-.062),last(b,.016),at(b,.016),at(b,-.062),curb);
      }
    }
    last=at;
  }
}

// Low white rails by the two red houses south of the open lawn.
// Follow the fall of the ground. Give each gate a clear opening.
function frontYard(kit,x,z){
  const {place,face,box,solid,read}=kit;
  const yaw=-3.35,a=PI*yaw/180,c=cos(a),s=sin(a);
  const point=(u,v)=>[x+c*u-s*v,z+s*u+c*v];
  const height=(u,v)=>read(...point(u,v));
  function rail(u,v,d,f){
    const [cx,cz]=point(u,v),[ex,ez]=point(d,f);
    const l=hypot(d-u,f-v),angle=atan2(ez-cz,ex-cx);
    const center=[(cx+ex)*.5,(cz+ez)*.5];
    solid(...center,angle*180/PI,l,.093,read(...center),.374);
    place(cx,0,cz,angle*180/PI);
    const n=ceil(l/1.193),span=l/n;
    const y=t=>height(u+(d-u)*t/l,v+(f-v)*t/l);
    const p=(t,h,k)=>[t,y(t)+h,k];
    const slat=(t,end,h,k)=>{
      const a=p(t,h,.013),b=p(end,k,.013);
      face(a,b,p(end,k+.042,.013),p(t,h+.042,.013),white);
      face(p(t,h+.042,.013),p(end,k+.042,.013),p(end,k+.042,-.022),p(t,h+.042,-.022),cream);
    };
    for(let i=0;i<=n;i++){
      const t=span*i,e=t+span;
      const last=i===n||i===0;
      const w=last?.095:.059,r=last?.395:.331;
      box(t,y(t)+r*.5-.04,0,w,r+.08,w,cream);
      if(last)box(t,y(t)+r,0,.121,.033,.121,white);
      if(i===n)continue;
      for(const h of [.044,.296]){
        face(p(t,h,.033),p(e,h,.033),p(e,h+.051,.033),p(t,h+.051,.033),cream);
        face(p(e,h,-.033),p(t,h,-.033),p(t,h+.051,-.033),p(e,h+.051,-.033),white);
        face(p(t,h+.051,.033),p(e,h+.051,.033),p(e,h+.051,-.033),p(t,h+.051,-.033),limestone);
      }
      slat(t,e,.073,.284);
      slat(t,e,.284,.073);
    }
  }
  const gate=1.262,half=1.714,end=-11.67;
  for(const side of [-1,1]){
    rail(side*10.26,-5.73,side*10.26,end+.11);
    rail(side*10.26,end,gate+side*half,end);
    rail(gate+side*half,end+.089,gate+side*half,-7.611);
  }
  place(x,0,z,yaw);
  const paving=(u,v,extra=0)=>[u,height(u,v)+.046+extra,v];
  for(let i=0;i<7;i++){
    const v=-7.37-i*.84;
    for(const sign of [-1,1]){
      const l=gate+(sign<0?-1.488:.016),r=l+1.471;
      face(paving(l,v),paving(r,v),paving(r,v-.84),paving(l,v-.84),i%3?concrete:pale);
      const a=sign<0?l:r,b=a+.081*sign;
      face(paving(a,v,.012),paving(b,v,.012),paving(b,v-.84,.012),paving(a,v-.84,.012),limestone);
    }
  }
  place(0,0,0,0);
}

function approach(kit){
  // The paths meet the front edge of a common paved walk. The far
  // end of the walk fades under the raised lane to the east.
  const pairs=[[44.34,62.61],[70.25,60.6]];
  const a=-3.35*PI/180,c=cos(a),s=sin(a);
  const edge=(x,z,u)=>[x+c*u+13.25*s,z+s*u-13.25*c];
  const along=[];
  for(const p of pairs){
    frontYard(kit,...p);
    along.push(edge(...p,-.307),edge(...p,2.831));
  }
  along.push(edge(...pairs[1],14.05));
  const {face,read}=kit;
  const q=([x,z],r,h=0)=>{
    const u=x+s*r,v=z-c*r;
    return [u,read(u,v)+.046+h,v];
  };
  for(let i=0;i<along.length-1;i++){
    const [x,z]=along[i],[u,v]=along[i+1],n=ceil(hypot(u-x,v-z)/1.53);
    const t=j=>[x+(u-x)*j/n,z+(v-z)*j/n];
    for(let j=0;j<n;j++){
      const p=t(j),r=t(j+1);
      face(q(p,0),q(r,0),q(r,2.465),q(p,2.465),j%4?concrete:pale);
      face(q(p,2.465,.012),q(r,2.465,.012),q(r,2.56,.012),q(p,2.56,.012),limestone);
      if(i%2)face(q(p,-.089,.012),q(r,-.089,.012),q(r,0,.012),q(p,0,.012),limestone);
    }
  }
}

export function createScenery({T,scene,terrain,collider,sites:[origin]}){
  const ox=origin.x,oz=origin.z,tx=Math.floor(ox/1000),tz=Math.floor(oz/1000),bounds=[];
  // Only the last two metres of paving rise to meet the round pad.
  // Record those slopes with the pad for footsteps at its edge.
  const ramps=[],edge=R+2.216;
  const surface={x0:ox+C-edge,z0:oz+Z-edge,x1:ox+C+edge,z1:oz+Z+edge,
    floor(x,z){
      if(!mesh||done)return;
      const u=x-ox,v=z-oz,r=(u-C)**2+(v-Z)**2;
      if(r<=R*R)return level;
      if(r>edge*edge)return;
      for(const [x0,y0,z0,a,b,c,d,h,t] of ramps){
        const u0=u-x0,v0=v-z0,l=u0*a+v0*b,k=u0*c+v0*d;
        if(l>=-.001 && k>=-.001 && l+k<=1.001)return y0+h*l+t*k;
      }
    }
  };
  let job,mesh,level,done=false;
  function* build(tile){
    const kit=workshop(T),read=plotHeight(tx,tz,tile);
    kit.read=(x,z)=>read(ox+x,oz+z);
    kit.solid=(x,z,angle,w,d,y,h)=>bounds.push(footprint({x:ox+x,z:oz+z,angle,y},w*.5,-d*.5,d*.5,h));
    function triangle([x,y,z],p,q){
      const a=p[0]-x,b=p[2]-z,c=q[0]-x,d=q[2]-z,det=a*d-b*c;
      if(Math.abs(det)>.00001)
        ramps.push([x,y,z,d/det,-c/det,-b/det,a/det,p[1]-y,q[1]-y]);
    }
    kit.ramp=(p,q,r,s)=>{
      triangle(p,q,r);
      triangle(p,r,s);
    };
    level=kit.read(C,Z);
    for(let i=0;i<32;i++){
      const [x,,z]=point(i*tau/32,R,0);
      level=max(level,kit.read(x,z));
    }
    level+=.063;
    platform(kit,level);
    lattice(kit,level);
    yield;
    seats(kit,level);
    for(const way of footways){
      flagstones(kit,way,level);
      yield;
    }
    approach(kit);
    const material=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide});
    mesh=new T.Mesh(kit.finish(),material);
    mesh.name='KP Jungphyong green';
    mesh.position.set(ox,0,oz);
    mesh.castShadow=mesh.receiveShadow=true;mesh.updateMatrix();mesh.matrixAutoUpdate=false;
    scene.add(mesh);
    collider?.addExtra(bounds);
  }
  const ready=terrain(tx,tz).then(tile=>{
    if(done)return;
    job=build(tile);
    if(globalThis.__koopWork)return globalThis.__koopWork.run(job);
    while(!job.next().done){ /* local viewer */ }
  });
  return {ready,surface,dispose(){
    if(done)return;
    done=true;
    if(!mesh){job?.return();return;}
    collider?.removeExtra(bounds);
    scene.remove(mesh);
    globalThis.__koopRest?.discard(mesh.geometry);
    mesh.geometry.dispose();mesh.material.dispose();
    bounds.length=ramps.length=0;
    mesh=job=null;
  }};
}
