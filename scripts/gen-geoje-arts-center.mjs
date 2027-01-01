// Geoje Culture and Arts Center, Jangseungpo. OpenStreetMap contributors
// (ODbL), ways 471740995, 471740994, 1249857355 and 1249857548.
// The two halls open east above the annex garden. The shell profiles,
// levels, steps and glazing divisions are estimates from exterior views.
import {BUCKET,addBox,addStrut} from './lib/heritage-park-kit.mjs';
import {outward,inset,rect,prism,flat,parapet,farBox} from './lib/modern-kit.mjs';
import {civicGlass} from './lib/civic-glass.mjs';
import {civicGrade} from './lib/civic-grade.mjs';
import {writeLandmarkPads} from './lib/landmark-pads.mjs';
import {clearLandmarkTrees} from './lib/landmark-tree-clear.mjs';
import {writeOffice} from './lib/songdo-office.mjs';

const x=154000,z=299490,ry=0,id='geoje-arts-center',name='거제문화예술회관';
const skirt=-5.42,entry=.34,garden=13.94,quay=24.82,top=46.12;
const skin=civicGlass({seed:471740995,base:[29,79,87],occupancy:.306,rough:.275,metal:.225});
const {b,glass,lit,entrance}=skin;
const {grade,plane,plat,project}=civicGrade(b,ry);
const coll=[],viewColl=[],viewWalls=[];
const snow=0xeeefeb,pearl=0xe2e6e4,alloy=0xc4cdd0,dull=0xa2adb0,slate=0x72818a;
const ink=0x20333a,basalt=0x435258,copper=0xac6a3d,wood=0x985a34;
const plaster=0xe3e0d6,marble=0xc7c6b8,stone=0xa8a99f,flint=0x8b8c84;
const {sin,cos,PI,hypot,round,min,max}=Math;
const box=(...a)=>addBox(b,...a),beam=(p,q,w,c)=>addStrut(b,p,q,w,c);
const quad=(p,q,r,s,c)=>b.pushQuad(0,p,q,r,s,c);
const east=(u,a,d,y,h)=>[[u,y,d],[u,y,a],[u,h,a],[u,h,d]];
const south=(a,d,y,h,v)=>[[a,y,v],[d,y,v],[d,h,v],[a,h,v]];
const plan=project([[-40.4,6.2],[-29,-2],[-23,-39],[-26,-78.3],[-16,-82.4],
  [18.8,-56],[42.4,-39],[55.78,-42.5],[72.53,-12.27],[81.8,-10.35],
  // Follow the ends of the parking rows below the garden. Include
  // their last stripes where the service lane bends toward the port.
  [90.8,7.2],[96,10.1],[96,25.7],[92.12,28.45],[92.13,67.2],
  [94.8,73.24],[88.53,83.53],[86.71,84.21],[78.93,95.08],[53.69,106.32],
  // Trace the lower edge of the cut from the garden to the west.
  // At the last five bays the cross slope changes within a stripe.
  [49.53,103.8],[34,70.64],[17.1,69.1],[-12.07,56.42],[-16.21,59.73],
  [-18.51,50.36],[-27.56,44.16],[-41.17,47.4],[-49.72,40.32],[-47.47,35.6],[-43.14,32.97]]);
function barrier(P,h,low){
  viewColl.push(coll.length);
  coll.push({pts:project(outward(P)),h,...(low==null?{}:{low})});
}
function block(P,y,h,c,roofHex=c){
  prism(b,P,y,h,c,{bottom:y>0,roofHex});
  barrier(P,h,y<=skirt?undefined:y);
}
function deck(P,y,h,c,r){
  prism(b,P,y,h,c,{bottom:true,roofHex:r});
  plane(P,h);
}
const cornerPosts=new Set();
function rail(p,q,y,h,c=pearl,w=.14){
  const [a,v]=p,[d,t]=q,L=hypot(d-a,t-v),nx=(t-v)/L,nz=(a-d)/L;
  const end=(x,z,t)=>[x-nz*t,z+nx*t];
  const [l,s]=end(a,v,.179),[r,k]=end(d,t,-.179);
  const P=[[l+nx*w,s+nz*w],[r+nx*w,k+nz*w],[r-nx*w,k-nz*w],[l-nx*w,s-nz*w]];
  prism(b,P,y,h,c);
  // Return the concrete around the upright. Adjacent caps stop short
  // of this corner instead of sharing a horizontal face.
  const key=[a,v,y].join(',');
  if(!cornerPosts.has(key))box(a-.155,a+.155,y-.016,h+.022,v-.155,v+.155,dull);
  cornerPosts.add(key);
  barrier(P,h,y-.076);
}
const main=[[-35,8.77],[-28,10],[-23.52,-1.06],[-19.64,-28.4],[-22.73,-74.09],[-17.9,-75.78],
  [14.02,-51.99],[31.29,-31.27],[40.25,-12.85],[43.16,3.11],[43.67,18.24],
  [49.24,18.24],[49.24,23.64],[40.41,23.64],[39.89,39.91],[37.23,53.81],
  [32.08,60.88],[25.42,64.06],[17.4,63.13],[2.34,48.07],[-40.53,30.99]];

// Seen from the harbour the projecting decks form two slender white
// lines. The upper one turns into a long elevated approach at the north.
function rim(P,h,y=0){
  for(let j=0;j<P.length;j++){
    const p=P[j],q=P[(j+1)%P.length];
    if(j===12)continue;
    const len=hypot(p[0]-q[0],p[1]-q[1]);
    if(j===2||j===4||j>=6&&j<=10||j>=13&&j<=18){
      rail(p,q,h,h+.286,pearl,.117);
      const n=Math.ceil(len/3.66);
      for(let i=0;i<=n;i++){
        const a=p[0]+(q[0]-p[0])*i/n,d=p[1]+(q[1]-p[1])*i/n;
        if(i<n){
          box(a-.046,a+.046,h+.268,h+1.06,d-.046,d+.046,slate);
          if(y)box(a-.218,a+.218,y-.08,h-.48,d-.218,d+.218,pearl);
        }
      }
      for(const dy of [.62,1.038])beam([p[0],h+dy,p[1]],[q[0],h+dy,q[1]],.056,alloy);
    }else rail(p,q,h,h+.82,pearl,.156);
  }
}
const base=[[-36.35,29.53],[-27.51,5.13],[-22.24,-2.47],[-17.29,-30.38],
  [12.25,-48.18],[26.76,-29.58],[35.08,-10],[37.61,4.8],
  [37.82,22.17],[35.13,41.67],[30.76,53.09],[21.32,57.08],[2.63,43.36]];
block(base,skirt,quay-.153,slate);
const lower=quay-4.38;
deck(main,quay-.593,quay,snow,marble);
barrier(main,quay-.017,quay-.593);
rim(main,quay);
const nose=main.slice(3,11);
const stands=[...nose,[37,22.56],[33.3,1.8],[19,-32.3],[10.6,-44.7],[-18.1,-69.1]];
prism(b,stands,lower-.58,lower,pearl,{roofHex:flint,bottom:true});
barrier(stands,lower,lower-.58);
for(let j=0;j<nose.length-1;j++){
  const [u,v]=nose[j],[a,d]=nose[j+1],L=hypot(a-u,d-v);
  const n=Math.ceil(L/5.82);
  for(let i=0;i<n;i++){
    const t=i/n,k=u+(a-u)*t,l=v+(d-v)*t;
    const X=k-.71*(d-v)/L,Z=l+.71*(a-u)/L;
    box(X-.26,X+.26,skirt-.05,quay-.53,Z-.26,Z+.26,plaster);
    barrier(rect(X-.26,X+.26,Z-.26,Z+.26),quay-.52);
  }
  if(j)beam([u,lower+.9,v],[a,lower+.9,d],.089,dull);
}
for(let j=0;j<base.length;j++){
  const [u,v]=base[j],[a,d]=base[(j+1)%base.length],L=hypot(a-u,d-v);
  const P=(t,H,r)=>[u+(a-u)*t+(d-v)*r/L,H,v+(d-v)*t-(a-u)*r/L];
  for(const y of [4.13,8.3,12.47,16.64,20.81]){
    glass([P(1,y,.027),P(0,y,.027),P(0,y+2.86,.027),P(1,y+2.86,.027)],round(L/1.9),1,j,14+j);
    quad(P(1,y-.21,.084),P(0,y-.21,.084),P(0,y+.12,.084),P(1,y+.12,.084),plaster);
  }
}


// The large auditorium has five full-height metal shells, the recital
// hall a second fan of smaller ones. Each sheet has its own radius and
// inclined return. Glass remains visible through the reveals from below.
const large=[[-30.18,32.42],[-23.1,2.44],[-16.08,-3.43],[5.13,-5.08],[21,-3.7],
  [29.72,1.12],[29.72,17.44],[26.46,27.86],[20.66,36.02],[11.63,43.22],[2.17,42.03]];
const small=[[-18.11,-31.19],[-3.89,-38.4],[6.71,-38.28],[12.22,-29.75],
  [16.38,-21.93],[16.38,-11.27],[10.42,-9.51],[-17.22,-13.88]];
const seat=quay+4.31;
const smallTop=40.96;
block(large,quay-.52,seat+.45,plaster,alloy);
block(small,quay-.49,seat+.42,marble,alloy);
const wide=[
  [34.39,-7.33,34.27,4.08,25.68,-5.03,25.44,4.06],
  [38.24,4.96,36.02,17.38,28.05,4.87,26.64,15.76],
  [37.88,18.26,33.29,29.58,27.51,16.81,23.78,26.21],
  [35.19,30.68,27.36,41.82,24.59,27.52,18.31,35.57],
  [28.61,43.33,18.31,54.51,17.68,37.04,10.21,44.79]
];
const narrow=[
  [12.17,-44.36,13.04,-38.18,5.79,-39.84,7.46,-34.75],
  [15.32,-37.95,16.76,-31.57,8.3,-34.19,9.34,-29.16],
  [19.55,-31.22,20.16,-23.58,10.51,-28.39,11.93,-22.33],
  [23.69,-23.12,21.06,-15.07,12.69,-21.84,12.52,-15.11],
  [24.71,-14.68,22.58,-6.93,13.43,-14.29,11.62,-9.85]
];
function hall(leaves,h,back,depth){
  const tint=[0xe8edee,0xe5ecef,0xe2e9eb,0xe0e7e9,0xd8e0e4];
  const high=h-seat;
  // The crown folds toward the back of house. Splitting the two
  // bands keeps the seam in line with the slope on the side cheeks.
  const roof=[...back,...leaves.flatMap(r=>[[r[4],r[5]],[r[6],r[7]]])];
  const core=roof.map(([u,v],i)=>i<back.length?[u,v]:[u-.18,v]);
  prism(b,core,seat+.081,h-.361,stone,{roofHex:alloy});
  barrier(core,h-.34,seat);
  // The service elevations are visible from the road above the
  // harbour. Trace the joints of the precast panels around the turn,
  // with two inset bands of ventilation below the roof coping.
  for(let i=0;i<back.length;i++){
    const [a,v]=core[(i+core.length-1)%core.length],[d,w]=core[i];
    const L=hypot(d-a,w-v),n=Math.ceil(L/3.18);
    const point=(t,y,r)=>[a+t*(d-a)+r*(w-v)/L,y,v+t*(w-v)-r*(d-a)/L];
    function panel(l,r,y0,y1,s){
      return [point(r,y0,s),point(l,y0,s),point(l,y1,s),point(r,y1,s)];
    }
    const plinth=seat+1.337;
    quad(...panel(.003,.997,seat+.627,plinth,.044),dull);
    quad(...panel(.003,.997,h-1.413,h-.453,.062),plaster);
    for(const y of [plinth+1.03,h-3.44]){
      quad(...panel(.047,.952,y,y+.945,.064),basalt);
      for(let j=0;j<4;j++)quad(...panel(.048,.951,y+.061+j*.219,y+.127+j*.219,.098),slate);
    }
    for(let j=1;j<n;j++){
      const t=j/n;
      quad(...panel(t-.039/L,t+.039/L,plinth+.013,h-1.382,.121),marble);
    }
    for(const y of [plinth+.11,plinth+2.31,h-3.67,h-2.282])
      quad(...panel(.001,.999,y,y+.082,.157),alloy);
  }
  const steps=12;
  const mix=(p,q,t)=>p.map((a,i)=>a+(q[i]-a)*t);
  const U=(r,s)=>[r[s*2],r[s*2+1]];
  function sheet(i,t,s){
    const r=leaves[i],A=mix(U(r,0),U(r,1),s),B=mix(U(r,2),U(r,3),s);
    const a=t*PI/2,u=1-cos(a);
    const [X,Z]=mix(A,B,u);
    return [X+depth*sin(PI*t)*.029,seat+high*sin(a),Z];
  }
  const n=leaves.length;
  for(let i=0;i<n;i++){
    const A=sheet(i,0,0),D=sheet(i,0,1);
    const r=leaves[i],L=hypot(D[0]-A[0],D[2]-A[2]),bays=round(L/1.36);
    // A continuous clerestory beneath the eaves, divided into panes.
    function line(t,y,dx=0){
      const [u,,v]=mix(A,D,t);
      return [u+dx*(D[2]-A[2])/L,y,v-dx*(D[0]-A[0])/L];
    }
    const lip=(low,high,d)=>[line(1,low,d),line(0,low,d),line(0,high,d),line(1,high,d)];
    glass(lip(seat-1.13,seat+.046,-.127),bays,1,i*9,34);
    for(let j=0;j<=bays;j++)beam(line(j/bays,seat-1.23,-.075),line(j/bays,seat+.16,-.075),.061,alloy);
    quad(...lip(seat-1.34,seat-1.133,.064),snow);
    quad(line(0,seat-1.34,.064),line(1,seat-1.34,.064),line(1,seat-1.34,-.49),line(0,seat-1.34,-.49),slate);
    const U0=[r[0],r[1]],U1=[r[2],r[3]];
    const bounds=[U0,U1,...[1,0].map(j=>[r[4+2*j]-1,r[5+2*j]])];
    barrier(bounds,h,seat-1.36);
    const at=(j,s)=>sheet(i,j/steps,s);
    for(let j=0;j<steps;j++){
      const a=at(j,0),d=at(j,1),g=at(j+1,0),k=at(j+1,1);
      quad(d,a,g,k,tint[i]);
      const w=j%3===0?.071:.023;
      // A reveal in shadow separates the metal panels. The ribs stop
      // at the crown to leave the upper rain channel continuous.
      if(j)quad(d.map((p,m)=>m?p:p+.022),a.map((p,m)=>m?p:p+.022),
        mix(a,g,w).map((p,m)=>m?p:p+.022),mix(d,k,w).map((p,m)=>m?p:p+.022),j%3?dull:slate);
      const flange=([u,y,v])=>[u-.44,y-.21,v];
      for(const [p,q] of [[a,g],[d,k]])quad(p,q,flange(q),flange(p),pearl);
      if(i){
        const r0=sheet(i-1,j/steps,1),r1=sheet(i-1,(j+1)/steps,1);
        glass([flange(a),flange(r0),flange(r1),flange(g)],2,.74,4*i,1+j);
        if(j%3===0)beam(flange(a),flange(r0),.062,basalt);
      }
      for(const side of [0,1])if(side?i===n-1:i===0){
        const p=flange(side?d:a),q=flange(side?k:g);
        const V=([u,y,v])=>[u-depth*.85,y,v+(side?-3:3)];
        const c=V(p),e=V(q);
        glass([p,c,e,q],7,.79,17,1+j);
        if(j%2===0)beam(p,c,.064,ink);
        for(let s=1;s<6;s++)beam(mix(p,c,s/6),mix(q,e,s/6),.052,basalt);
      }
    }
    const a=at(steps,0),d=at(steps,1),low=([u,y,v])=>[u-.09,y-.39,v];
    quad(a,d,low(d),low(a),alloy);
  }
}
hall(wide,top,[[-26.83,32.04],[-21.19,5.9],[-16.06,-.19],[3.24,-3.49]],10.3);
hall(narrow,smallTop,[[-15.65,-15.3],[-15.31,-31.32],[-4.21,-35.58]],8.53);


// The upper doors open onto pale stone. Stagger the joints by half
// a leaf and lead the two dark borders out past the canopy. The
// recessed lenses share the trim height and the glazing draw.
function approach(u,v){
  const y=quay+.024;
  const stones=[0xb3b3a9,0xb7b8ad,0xbfbeb5,0xc0c0b8,0xb8b8b3];
  const tile=(x,r,a,d)=>[[x,y,d],[r,y,d],[r,y,a],[x,y,a]];
  for(let i=0;i<10;i++){
    const x=u+.178+i*.783,r=x+.764;
    const half=i%2;
    for(let j=0;j<6+half;j++){
      const left=-3.78+1.26*j-half*.63;
      const a=v+max(-3.78,left)+.009,d=v+min(3.78,left+1.26)-.009;
      quad(...tile(x,r,a,d),stones[(i*i+3*j+half)%stones.length]);
    }
    for(const s of [-1,1]){
      const k=v+s*3.93,a=k-.131,d=k+.131;
      if(i%3===1){
        quad(...tile(x,x+.269,a,d),basalt);
        lit(tile(x+.269,r-.269,a,d),'amber');
        quad(...tile(r-.269,r,a,d),basalt);
      }else quad(...tile(x,r,a,d),slate);
    }
  }
}

// Lobby doors face the harbour. Both halls and the separate annex have
// a transom, a line of brass pulls and downlights on the soffit.
function foyer(u,v,y,slot,reach){
  if(y===quay)approach(u,v);
  const a=v-4.62,d=v+4.62,sill=y+.016,shade=y+2.626;
  glass(east(u+.031,a,d,sill,y+3.49),8,1,42,21+slot);
  const start=v-2.52;
  const pane=entrance({left:2+slot*128,top:36,leaves:4,slot,glow:.956});
  for(let i=0;i<4;i++){
    const z0=start+1.26*i,z1=z0+1.26;
    pane(east(u+.067,z0,z1,sill,y+2.31),3-i);
    const edge=i%2?z0+.126:z1-.126;
    box(u+.142,u+.195,y+.74,y+1.624,edge-.023,edge+.023,copper);
    for(const t of [.79,1.577])box(u+.068,u+.147,y+t-.021,y+t+.021,edge-.019,edge+.019,alloy);
  }
  for(const a of [-4.62,-3.561,-2.52,-1.26,0,1.26,2.52,3.561,4.62])
    box(u+.043,u+.126,y-.01,y+2.554,v+a-.044,v+a+.044,basalt);
  box(u+.04,u+.131,y+2.297,y+2.358,a-.061,d+.061,slate);
  box(u-.05,u+reach,shade,shade+.236,a-.19,d+.19,snow,0,{bottom:true});
  for(const [left,right] of [[a-.181,v-1.014],[v+1.014,d+.181]]){
    quad(...east(u+reach+.012,left,right,shade+.036,shade+.113),slate);
    lit(east(u+reach+.013,left+.18,right-.18,shade+.135,shade+.164),'warm');
  }
  const face=u+reach;
  box(face-.037,face+.024,shade-.061,shade+.297,v-1.009,v+1.009,ink,0,{bottom:true});
  skin.channelLetters(['대극장','소극장','별관'][slot],{x:face+.025,y:shade-.008,z:v,dir:[0,-1],
    h:.251,weight:.102,track:.283,depth:.021,hex:alloy},'white');
  // Dark kick plates, transom lights and two narrow joints in the
  // jamb make the leaf size legible at standing eye height.
  for(let i=0;i<4;i++){
    const z0=start+i*1.26;
    quad(...east(u+.097,z0+.052,z0+1.208,y+.026,y+.16),slate);
    lit(east(u+.072,z0+.064,z0+1.196,y+2.398,y+2.494),'lobby');
  }
  for(const sign of [-1,1]){
    const k=v+sign*4.46;
    for(const h of [.664,1.527,2.229])quad(...east(u+.376,k-.2,k+.2,y+h,y+h+.023),flint);
    quad(...east(u+.381,k-.14,k+.14,y+1.71,y+2.021),basalt);
    lit(east(u+.396,k-.109,k+.109,y+1.756,y+1.979),'frost');
  }
  for(const side of [-1,1]){
    const w=v+side*4.46;
    box(u+.031,u+.368,y-.031,shade+.08,w-.206,w+.206,pearl);
    for(const offset of [.66,1.96,3.32]){
      const z=v+side*offset;
      lit([[u+.41,shade-.031,z+.17],[u+reach-.289,shade-.031,z+.17],
        [u+reach-.289,shade-.031,z-.17],[u+.41,shade-.031,z-.17]],'warm');
    }
  }
  viewWalls.push([u-.21,u+.316,a,d,y,shade+.06],[u-.14,u+reach+.12,a-.3,d+.3,shade-.12,shade+.36]);
}
foyer(29.72,9.14,quay,0,3.812);
foyer(16.38,-16.66,quay,1,3.41);
const middle=[[-18.94,-12.31],[9.62,-9.53],[18.44,-5.42],[18.44,-1.16],
  [4.18,3.1],[-15.63,5.16]];
block(middle,quay-.24,seat-.23,plaster,stone);
glass(east(18.501,-5.42,-1.16,quay+.04,seat-.433),4,1,3,8);
for(const p of [-5.42,-4.36,-3.29,-2.24,-1.16])
  box(18.49,18.591,quay-.02,seat-.431,p-.046,p+.046,slate);

// A low fly tower at the hill end. A roof seam lays out each bank
// of louvres. The service walls follow the rotation of the stage.
const fly=[[-26.87,29.93],[-20.85,8.07],[-5.5,12.26],[-11.98,34.36]];
prism(b,fly,seat+.319,top-.24,slate,{roofHex:dull});
parapet(b,fly,top-.24,.213,pearl);
for(let i=0;i<7;i++){
  const X=-21.12-.62*i,V=11.54+2.31*i;
  const P=[[X,V],[X+12.49,V+3.4],[X+12.24,V+4.42],[X-.256,V+.94]];
  prism(b,P,top-.36,top-.109,basalt,{roofHex:alloy});
}


// The roof is visible from the west road and from the ferry approach.
// Folded standing seams turn with the stage, ending in a gravel margin.
function seam(u,v,w,length,h,c){
  const p=(a,d)=>[u+.9649*a-.2625*d,v+.2625*a+.9649*d];
  flat(b,[p(0,0),p(w,0),p(w,length),p(0,length)],h,c);
}
for(let i=0;i<19;i++){
  const u=-1.82+1.166*i,v=4.67+.315*i;
  seam(u,v,.064,25.4-max(0,i-14)*.99,top-.322,dull);
}
for(let i=0;i<12;i++)seam(-11.4+1.241*i,-31.39+.316*i,.057,12.28,smallTop-.317,dull);
for(const [a,d,h] of [[-6.32,-26.64,smallTop],[10.31,6.18,top],[16.34,6.18,top]]){
  box(a,a+4.92,h-.381,h-.168,d,d+2.86,slate);
  for(let j=0;j<7;j++)
    box(a+.081,a+4.831,h-.182,h-.09,d+.125+j*.398,d+.374+j*.398,pearl);
}

// The pool and classes occupy the low crescent facing the quay.
// Open bays and the projecting end wall give the parking structure
// its depth, even through the breaks between the stair flights.
const annex=[[50.82,-32.36],[54.61,-35.04],[65.79,-13.16],[70.76,1.89],
  [73.95,8.4],[73.95,28.7],[75.6,33.62],[75.6,61.38],[71.26,76.02],
  [63.57,84.78],[54.35,90.52],[45.06,80.09],[40.91,66.22],
  [41.73,58.33],[51.15,57.76],[51.15,22.48],[47.52,13.54],[47.09,-12.16]];
const ledge=inset(annex,.68);
const lawn=[[50.33,-37.41],[54.24,-39.39],[67.67,-14.81],[74.81,2.68],
  [74.223,9.31],[74.223,30.36],[79.32,34.82],[79.32,69.86],
  [90,69.86],[90,75.13],[77.19,91.44],[54.87,101.74],[41.56,81.36],
  [38.72,70.58],[39.97,56.82],[50.13,56.82],[50.13,21.91],
  [45.76,13.94],[45.32,-13.6]];
block(annex,skirt-.32,garden-.253,basalt);
// Reuse the unused strip east of the glass bays. The two runs of
// festoon lighting also determine the falloff across the mown turf.
const strings=[[52.33,18.26,63.13],[72.46,23.12,79.42]];
function gardenLight(x,z){
  let glow=0;
  for(const [u,a,d] of strings){
    const v=max(a,min(z,d)),r=hypot(u-x,v-z);
    const shade=.81-.19*cos(10*PI*(v-a)/(d-a));
    glow+=shade*max(0,1-r*r/24)**2;
  }
  const l=round(24*glow);
  return [5+3*l,8+2*l,6+l];
}
const scale=1.72;
for(let j=105;j<=362;j++)for(let i=410;i<=507;i++){
  const x=37+(i-413)/scale,z=-40+(j-110)/scale;
  const band=Math.floor((z+x*.21)/3.75)&1;
  const k=band*6+round(1.8*sin(x*3.1+z*2.2)+1.8*cos(z*.46-x*.11));
  skin.setPixel(i,j,[112+k,149+k,65+k],gardenLight(x,z));
}
prism(b,lawn,garden-.668,garden,snow,{bottom:true,top:false});
flat({pushTri(bucket,p,q,r,color){
  if(!b.pushTri(bucket,p,q,r,color))throw Error('Degenerate garden');
  for(const [u,,v] of [p,q,r])
    skin.uv.push((413.5+(u-37)*scale)/512,(110.5+(v+40)*scale)/512);
}},lawn,garden,0xffffff,{bucket:BUCKET.WATER});
plane(lawn,garden);
barrier(lawn,garden-.021,garden-.668);
for(let i=0;i<annex.length;i++){
  const [a,v]=annex[i],[d,w]=annex[(i+1)%annex.length],L=hypot(d-a,w-v);
  const bays=Math.max(1,round(L/4.9));
  const [x0,z0]=ledge[i],[x1,z1]=ledge[(i+1)%annex.length];
  const rim=(t,y)=>[x0+(x1-x0)*t,y,z0+(z1-z0)*t];
  const F=(t,y,s)=>[a+(d-a)*t+(w-v)*s/L,y,v+(w-v)*t-(d-a)*s/L];
  for(let j=0;j<3;j++){
    const y=entry+.2+j*4.36;
    if(i===4&&!j)continue;
    const panel=(t,u)=>[F(1,y+t,u),F(0,y+t,u),F(0,y+3.097,u),F(1,y+3.097,u)];
    if(j===0||i<4||i>=8&&i<13)
      glass(panel(0,.059),round(L/1.56),1,i*2,11+j);
    else lit(panel(0,.058),'shade');
    const h=y+3.108;
    quad(rim(1,h),rim(0,h),rim(0,h+.993),rim(1,h+.993),j===2?pearl:plaster);
    quad(rim(0,h),rim(1,h),F(1,h,0),F(0,h,0),stone);
    quad(rim(1,h+.993),rim(0,h+.993),F(0,h+.993,0),F(1,h+.993,0),stone);
    if(!j||i>=13)continue;
    quad(F(0,y-.06,.48),F(1,y-.06,.48),F(1,y+.55,.48),F(0,y+.55,.48),marble);
    beam(F(.007,y+.897,.46),F(.993,y+.897,.46),.053,dull);
  }
  if(i===4)continue;
  for(let j=0;j<bays;j++){
    const [u,,z]=F(j/bays,0,.33);
    box(u-.221,u+.221,skirt-.31,garden-.46,z-.221,z+.221,pearl);
    barrier(rect(u-.225,u+.225,z-.225,z+.225),garden-.44);
  }
}
foyer(73.95,17.05,entry,2,2.961);
// Bury the last edge of the apron below both resolutions of the
// harbour slope. Leave the road and the straight stair landing intact.
grade(73.82,89.59,10.66,23.61,entry,marble);
grade(89.59,94.96,10.66,23.61,[entry,-.65,-.65,entry],stone);
grade(82.04,89.59,23.61,29.26,entry,marble);
// The apron has a stone plinth, including the two returns beside
// the first landing. Stop the solid part where the ramp begins.
const landing=[[89.59,23.61],[89.59,29.26],[82.04,29.26],[82.04,23.61],[73.82,23.61]];
prism(b,[[73.82,10.66],[89.59,10.66],[94.96,10.66],[94.96,23.61],...landing],
  skirt,u=>u>89.59?-.65:entry,flint);
barrier([[73.82,10.66],[89.59,10.66],...landing],entry);
for(const u of [82.04,89.59])rail([u,23.61],[u,29.26],entry,entry+.312,stone,.133);

for(let j=0;j<4;j++){
  const v=12.81+j*2.86;
  quad([74.73,entry+.012,v+.088],[89.57,entry+.012,v+.088],
    [89.57,entry+.012,v],[74.73,entry+.012,v],flint);
}
for(const v of [10.66,23.61]){
  const end=v<16?89.54:81.93;
  rail([74.51,v],[end,v],entry,entry+.228,stone,.166);
}


// Each landing resets the walking grade. Both runs have a 17 cm rise.
// The stair cheeks descend to the hillside. A tall collision wall here
// would catch the player's camera beside the lower end of a flight.
function stair(u,r,a,d,y,count,going){
  const dir=Math.sign(d-a),n=16,rise=.17;
  const rest=(Math.abs(d-a)-count*n*going)/(count-1);
  const flight=(v,z,p,q,steps)=>{
    const l=min(v,z),t=max(v,z),g=(q-p)/(z-v);
    const H=w=>p+g*(w-v);
    if(steps){
      plane(rect(u,r,l,t),p-v*g,0,g);
      for(let i=0;i<n;i++){
        const m=v+i*dir*going,b=m+dir*going,h=p+(i+1)*rise;
        quad(...south(u,r,h-rise,h,m),stone);
        const tread=(Y,V,Z,c)=>quad([u,Y,max(V,Z)],[r,Y,max(V,Z)],[r,Y,min(V,Z)],[u,Y,min(V,Z)],c);
        tread(h,m,b,i%4?marble:plaster);
        tread(h+.008,m+dir*.019,m+dir*.074,flint);
        if(i%4===3)for(const x of [u+.49,r-.91])
          lit(south(x,x+.42,h-.116,h-.071,m-dir*.019),'warm');
      }
    }else grade(u,r,l,t,p,marble);
    for(const x of [u,r]){
      const outer=x===r?1:-1;
      const X=x+outer*.13,I=x-outer*.13;
      const U=(k,z,offset)=>[k,H(z)+offset,z],S=skirt-.146;
      quad([I,S,l],[I,S,t],U(I,t,.28),U(I,l,.28),marble);
      quad(U(I,l,.28),U(I,t,.28),U(X,t,.28),U(X,l,.28),pearl);
      quad(U(X,l,-.59),U(X,t,-.59),U(X,t,.28),U(X,l,.28),pearl);
      quad(U(X,l,-.59),U(X,t,-.59),U(I,t,-.59),U(I,l,-.59),slate);
      const wall=x-outer*.076;
      for(const end of [l,t])if(Math.abs(end-a)<.001||Math.abs(end-d)<.001){
        const k=end+(end===l?.029:-.029);
        quad([I,S,k],[X,S,k],U(X,k,.28),U(I,k,.28),stone);
      }
      const panels=steps?4:1;
      for(let j=0;j<panels;j++){
        const a=l+(t-l)*j/panels,d=l+(t-l)*(j+1)/panels;
        const bottom=max(S+.1,H(a)-19.06);
        const pane=[[wall,bottom,d],[wall,bottom,a],U(wall,a,-.585),U(wall,d,-.585)];
        if(steps)glass(pane,1,4,22+j,28);
        else lit(pane,'shade');
        const side=x+outer*.015;
        box(side-.105,side+.105,S-.11,H(a)-.417,a-.068,a+.068,slate);
        // The white bands align with the annex floors and disappear
        // into the stringer as the stair descends.
        for(let k=0;k<5;k++){
          const y=entry+.38+4.36*k,h=min(H(a),H(d));
          if(y+.44>h-.58)break;
          const f=x+outer*.098;
          quad([f,y,a],[f,y,d],[f,y+.44,d],[f,y+.44,a],plaster);
        }
      }
      const e=steps?4:1;
      for(let i=0;i<e;i++){
        const z0=l+i*(t-l)/e,z1=l+(i+1)*(t-l)/e;
        barrier(rect(x-.13,x+.13,z0,z1),max(H(z0),H(z1))+.43);
        box(x-.043,x+.043,H(z0)+.24,H(z0)+1.045,z0-.044,z0+.044,slate);
      }
      for(const h of [.674,1.053])beam([x,H(v)+h,v],[x,H(z)+h,z],.058,alloy);
    }
  };
  for(let i=0;i<count;i++){
    const v=a+dir*i*(n*going+rest),z=v+dir*n*going;
    flight(v,z,y,y+n*rise,true);
    y+=n*rise;
    if(i<count-1)flight(z,z+dir*rest,y,y,0);
  }
}
stair(83.23,89.12,29.26,69.86,entry,5,.435);
stair(42.07,48.15,56.82,23.64,garden,4,.44);
for(const [p,q] of [[[40.41,23.64],[42.07,23.64]],[[48.15,23.64],[49.24,23.64]]])
  rail(p,q,quay,quay+.88);
for(let i=0;i<lawn.length;i++){
  const a=lawn[i],d=lawn[(i+1)%lawn.length];
  if(i===7||i===14)continue;
  rail(a,d,garden,garden+.32,plaster,.12);
  const L=hypot(a[0]-d[0],a[1]-d[1]),n=Math.ceil(L/3.19);
  for(let j=0;j<n;j++){
    const u=a[0]+(d[0]-a[0])*j/n,v=a[1]+(d[1]-a[1])*j/n;
    box(u-.068,u+.068,garden+.256,garden+1.068,v-.065,v+.065,slate);
  }
  for(const h of [.664,1.068])beam([a[0],garden+h,a[1]],[d[0],garden+h,d[1]],.068,dull);
}
for(const [p,q] of [[[79.32,69.86],[83.23,69.86]],[[89.12,69.86],[90,69.86]],
  [[39.97,56.82],[42.07,56.82]],[[48.15,56.82],[50.13,56.82]]])rail(p,q,garden,garden+.841);


// On the garden a sinuous band of stone joins two round clearings.
// A warm string of low lights follows the open side facing the port.
function clearing(cx,cz,r,n,height,fill,rim=0){
  const vertex=(i,R,h=height)=>[cx+R*cos(i*2*PI/n),garden+h,cz+R*sin(i*2*PI/n)];
  for(let i=0;i<n;i++){
    const p=vertex(i,r),q=vertex(i+1,r);
    const a=rim?vertex(i,r-rim):p,d=rim?vertex(i+1,r-rim):q;
    b.pushTri(0,[cx,garden+height,cz],d,a,fill);
    if(rim)quad(a,d,q,p,marble);
    quad(vertex(i+1,r,-.012),vertex(i,r,-.012),p,q,stone);
  }
}
clearing(60.6,44.26,6.42,44,.017,plaster,.29);
clearing(62.73,73.42,3.96,36,.023,marble);
// A gravel path bends east around the main clearing, then turns west
// to meet the top of the lower stairs without crossing the other lawn.
function promenade(t,w){
  const a=t*2*PI,z=17.81+64.9*t;
  const x=61.12-7.84*cos(a+.49);
  const d=7.84*2*PI*sin(a+.49),L=hypot(d,64.9);
  return [x+64.9*w/L,garden+.043,z-d*w/L];
}
// Unwrap the gravel along the path. A sample under a string should
// see the same wash of light on both sides of the edging.
const sections=54;
for(let j=402;j<=428;j++)for(let i=214;i<=492;i++){
  const [x,,z]=promenade((i-218)/(sections*5),(j-415)*(-.97/9));
  const k=round(2*sin(i*22+j*j)+cos(i*i+3*j)*1.5)*6;
  skin.setPixel(i,j,[169+k,165+k,154+k],gardenLight(x,z));
}
const foot=([u,,v])=>[u,garden-.013,v];
for(let i=0;i<sections;i++){
  const edge=w=>[promenade(i/sections,w),promenade((i+1)/sections,w)];
  const [a,d]=edge(-.97),[e,f]=edge(.97);
  skin.paint([a,d,f,e],218+5*i,223+5*i,406,424);
  for(const side of [-1,1]){
    const [p,q]=edge(side*1.19);
    const color=i%2?plaster:snow;
    if(side<0)quad(p,q,d,a,color);
    else quad(e,f,q,p,color);
    const [l,h]=side<0?[p,q]:[q,p];
    quad(foot(l),foot(h),h,l,stone);
  }
}
for(const t of [0,1]){
  const q=t?1.19:-1.19,p=promenade(t,-q),r=promenade(t,q);
  quad(foot(p),foot(r),r,p,stone);
}
for(const [u,v] of [[53.25,27],[75.42,41.51],[75.42,57.6],[51.72,71.12],[56.15,85.43]]){
  for(const x of [-.216,0,.216])box(u+x-.094,u+x+.094,garden+.39,garden+.47,v-1.48,v+1.48,wood);
  for(const z of [v-1.16,v+1.16])box(u-.274,u+.274,garden-.01,garden+.41,z-.071,z+.071,basalt);
  barrier(rect(u-.307,u+.307,v-1.48,v+1.48),garden+.47,garden);
}
for(const [u,a,d] of strings){
  const n=5,L=(d-a)/n;
  for(let i=0;i<n;i++){
    const A=a+i*L,B=A+L,Y=garden+3.11;
    for(const z of (i===n-1?[A,B]:[A])){
      box(u-.061,u+.061,garden-.03,Y,z-.061,z+.061,slate);
      barrier(rect(u-.064,u+.064,z-.064,z+.064),Y,garden);
    }
    const H=t=>Y-.34*sin(PI*t);
    // Share the cross section at each bend to meet the pendant
    // without gaps or end caps between adjacent lengths of cable.
    function cable(j){
      const y=H(j/6),v=A+j*L/6;
      return [[u,y+.017,v],[u-.016,y-.009,v],[u+.016,y-.009,v]];
    }
    let section=cable(0);
    for(let j=1;j<=6;j++){
      const next=cable(j);
      for(let k=0;k<3;k++){
        const m=(k+1)%3;
        quad(section[k],section[m],next[m],next[k],ink);
      }
      section=next;
      if(j<6){
        const v=A+j*L/6,y=H(j/6),k=y-.162;
        lit([[u+.012,k,v+.069],[u+.012,k,v-.069],
          [u+.012,y-.006,v-.037],[u+.012,y-.006,v+.037]],'warm');
        lit([[u-.069,k,v],[u+.069,k,v],[u+.037,y-.006,v],[u-.037,y-.006,v]],'warm');
      }
    }
  }
}

// The street layer samples the earth, several floors below this walk.
// Follow the lamp row from the mapped hillside path onto the rail line
// and keep the four posts by the low wing on its roof. The 4 m post,
// flared lantern and cap follow the park lamps in grounds/points/posts.
function lantern(u,v,y){
  const ring=(h,r)=>Array.from({length:6},(_,i)=>{
    const a=(i+.5)*PI/3;
    return [u+r*cos(a),y+h,v+r*sin(a)];
  });
  let low=ring(-.031,.15);
  function band(h,r,c){
    const high=ring(h,r);
    for(let i=0;i<6;i++){
      const j=(i+1)%6,face=[low[j],low[i],high[i],high[j]];
      if(c==='warm')lit(face,c);
      else quad(...face,c);
    }
    low=high;
  }
  band(.067,.139,basalt);
  band(.116,.086,slate);
  band(.493,.071,ink);
  band(.539,.068,copper);
  band(.583,.047,slate);
  band(3.91,.039,ink);
  band(3.978,.101,slate);
  band(4,.101,copper);
  band(4.34,.135,'warm');
  band(4.342,.192,basalt);
  band(4.379,.192,copper);
  for(let i=0;i<6;i++)b.pushTri(0,low[(i+1)%6],low[i],[u,y+4.46,v],slate);
  barrier(rect(u-.11,u+.11,v-.11,v+.11),y+4.46,y);
}
for(const [u,v] of [[-1.57,-63.06],[2.3,-60.17],[10.39,-54.14],[13.85,-51.51],
  [18.21,-46.28],[22,-41.73],[25.92,-37.02],[38.37,-15.71],[41.22,-5.09],[48.8,22.2]])
  lantern(u,v,quay);
for(const [u,v] of [[47.9,4.9],[48.5,9.5],[49,16.1],[50.8,42.3]])lantern(u,v,garden);

// The tile boundary runs through both auditoriums. Reference the same
// untouched vertex on the south flank in each tile, including its apron
// of two shared cells. Keep the harbour walk at its own sampled height.
function hillside(){
  const rows=[];
  for(const tx of [153,154]){
    const key=(u,v)=>105*(51+v/10)+(tx===153?102:2)+u/10;
    const ref=key(0,80),cells=[];
    for(let v=-80;v<=70;v+=10)for(let u=-40;u<=30;u+=10){
      if(tx===153&&u>20||tx===154&&u< -20)continue;
      if(u<=-30&&(v< -10||v>40)||u<=-20&&v>50||u>10&&v< -50||u===30&&v< -30)continue;
      // Return to the original slope south of the upper terrace.
      // A wider step here tips the parking rows below the retaining wall.
      if(u===-20&&v===50||(u===-10||u===0)&&v>=60)continue;
      const rise=max(-4.3,min(1.08,.78-.028*u-.044*max(0,Math.abs(v)-21)));
      cells.push([key(u,v)-ref,round(10*rise)]);
    }
    rows.push([tx,299,ref,cells,1]);
  }
  const local=(u,v)=>105*(51+v/10)+2+u/10;
  const ref=local(90,20),toe=[],terrace=[];
  for(let v=-30;v<=90;v+=10)for(let u=40;u<=100;u+=10){
    if(u>=70&&v<0||u>=80&&v>=80||u>=90&&v>40||u===100&&(v<10||v>20)||u===40&&v>=90)continue;
    const k=local(u,v);
    if(k===ref)continue;
    if(u>=70){
      if(u<=90&&v<=50&&v>=0)toe.push([k-ref,-2]);
    }else{
      // Step the hill down beneath the western lip of the roof garden.
      // Keep the outer grade below the stairs and by the harbour.
      const crown=u<=50&&v<=20?15.6:18.9-.14*max(0,v-8);
      const slope=crown-(u-40)*.483;
      terrace.push([k-ref,round(10*max(.31,slope))]);
    }
  }
  rows.push([154,299,ref,toe]);
  const second=local(80,20);
  rows.push([154,299,second,terrace.map(([k,h])=>[ref+k-second,h+2]),1]);
  writeLandmarkPads(rows);
}
hillside();

// Keep the two unequal scalloped ridges in the skyline and at the far
// side of the harbour, where the separate glass sections disappear.
const far=[
  farBox(1,7,62,61,skirt,quay-skirt,'#a6afb5',0,-.28),
  farBox(5,-22,32,32,quay,smallTop-quay,'#becbd0',0,.25),
  farBox(0,20,50,38,quay,top-quay,'#bbc8ce',0,-.236),
  farBox(59,5,25,57,skirt,garden-skirt,'#c0c5c3',0,.27),
  farBox(62,55,35,59,skirt,garden-skirt,'#b7bfbc',0,-.09),
  farBox(62,85,24,17,skirt,garden-skirt,'#b4bcbb',0,-.46),
  farBox(63,57,32,66,garden,.088,'#78954a',0,.027)
];
for(const [line,h] of [[wide,top],[narrow,smallTop]]){
  for(const [x0,z0,x1,z1,m,n] of line){
    const w=Math.abs(x0-m);
    far.push(farBox((x0+x1)/2-w*.44,(z0+z1)/2,w+2,hypot(x1-x0,z1-z0),seat-.66,h-seat+.57,
      '#dae2e6',0,Math.atan2(x1-x0,z1-z0)));
  }
}
await writeOffice({id,name,title:'Geoje Culture and Arts Center',gu:'경남 거제시',
  x,z,ry,top,deck:quay,dem:8.3,groundOffset:[90,20,0],plan,coll,plat,viewColl,viewWalls,
  treeOffset:[31,16],treeRadius:47.29,far,excludeYards:true,preserveYardRows:true,groundsByOutline:true,
  walls:far.map(()=>0),radius:138,...skin,shareVertices:true,packColors:true,repeatedPixels:true,glassShadow:true,
  notes:'Two fan-shaped shells, entrance decks, annex and roof walk generated by scripts/gen-geoje-arts-center.mjs. OpenStreetMap contributors (ODbL), ways 471740995, 471740994, 1249857355 and 1249857548. Approximate facade, lighting, levels and circulation. See audit/regional-landmarks/geoje-arts-center.md.'});
clearLandmarkTrees({name,x,z,ry},[
  [-1,18,43.08,'대극장'],[-1,-26,31.32,'소극장'],[-9,-60,23.11,'산쪽 진입로'],
  [63,1,33.89,'별관'],[72,38,34.33,'바닷가 계단'],[64,72,35.96,'옥상 정원']
]);
