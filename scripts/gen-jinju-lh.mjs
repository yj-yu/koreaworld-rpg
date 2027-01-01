// Korea Land and Housing Corporation, 19 Chungui-ro, Jinju.
// Connected footprint from OpenStreetMap contributors (ODbL), ways
// 890736013, 1112618186 and 1112618187. Narae Hall stays separate.
// Storey count and facade study in audit/regional-landmarks/jinju-lh.md.
import {addBox,addStrut,addBlob,addZelkovaTree,addPolyFrustum} from './lib/heritage-park-kit.mjs';
import {farBox,flat,inset,letters,parapet,prism,rect,wallFrame,outward} from './lib/modern-kit.mjs';
import {civicGlass} from './lib/civic-glass.mjs';
import {writeOffice} from './lib/songdo-office.mjs';

const x=103084,z=264989,ry=0,top=99.7,deck=10.84,skirt=-5,eaves=87.4;
const plan=[[6.56,95.81],[34.18,78.67],[30.6,69.64],[24.32,61.72],[17.86,53.42],
  [11.41,49.18],[3.39,43.83],[-6.49,26.17],[-8.65,12.28],[-7.2,3.17],[-2.06,-4.87],
  [3.71,-9.32],[13.19,-13.98],[23.7,-16.95],[30.09,-17.16],[108.13,-12.27],[136.33,-15.38],
  [141.17,-41.7],[99.73,-45.22],[78.37,-49.46],[11,-72.63],[-26.37,-91.27],[-65.92,-32.4],
  [-52.53,-4.03],[-45.94,15.24],[-40.38,33.03],[-34.81,44.89],[-28.63,57.17],
  [-24.11,63.47],[-12.09,78.67],[-.61,89.18]];
const facade=civicGlass({seed:890736013,base:[27,55,65],occupancy:.24,rough:.35,metal:.1});
const {b,lit,glass,wrap}=facade,coll=[],plat=[];
const pearl=0xf5f5ee,shell=0xd9e2e7,silver=0xa0b0bc,shadow=0x48606e,slate=0x314655;
const ink=0x192937,blue=0x254556,sage=0x808948,moss=0x5d7a42,sand=0xc7bdb1,bronze=0x947457;
const box=(...a)=>addBox(b,...a);
const beam=(p,q,r,c)=>addStrut(b,p,q,r,c);
const face=(P,c)=>b.pushQuad(0,...P,c);
const cap=(P,y,h,c)=>prism(b,P,y,h,c,{bottom:true});
const mix=(a,d,t)=>a.map((v,i)=>v+(d[i]-v)*t);
const point=([u,v],y)=>[u,y,v];
const arc=(a,b,c,d,n)=>Array.from({length:n},(_,i)=>{
  const t=i/n,A=mix(a,b,t),B=mix(b,c,t),C=mix(c,d,t);
  return mix(mix(A,B,t),mix(B,C,t),t);
});

// A two-storey plinth curls around the square. Interpolate the glass line
// between survey corners but keep the survey points for tile exclusion.
const court=[
  ...arc(plan[1],[26.85,55.3],[6.82,51.79],plan[6],8),
  ...arc(plan[6],[-7.9,27.36],[-10.45,16.3],plan[9],8),
  ...arc(plan[9],[-3.24,-10.09],[17.4,-17.95],plan[14],10),
  [30.09,-17.16],[67.3,-14.82],[108.13,-12.27],
];
const sweep=[...arc(plan[22],[-38.12,26.44],[-44.1,42.86],plan[28],11),
  ...arc(plan[28],[-15.2,75.53],[-6.68,84.73],plan[0],6)];
const low=[plan[0],...court,...plan.slice(16,22),...sweep];
const hall=[...low.slice(0,court.length),[71,-14.54],[74.51,-21.29],[96.45,-20.15],[99.12,-12.88],...low.slice(court.length)];
prism(b,hall,skirt,-1.74,shadow);
wrap(hall,-1.74,deck-.68,2,{pitch:1.55,floor:8});
cap(low,deck-.68,deck,shell);
flat(b,low,deck+.015,silver);
coll.push({pts:hall,h:deck-.68},{pts:low,low:deck-.68,h:deck+1.21});
const fascia=inset(low,.84);
cap(fascia,deck,deck+.82,pearl);
parapet(b,fascia,deck+.82,.39,shell,{t:.18});
for(let i=0;i<court.length-2;i++){
  const {L,at}=wallFrame(court[i],court[i+1]);
  const n=Math.max(1,Math.round(L/1.63));
  for(let j=0;j<n;j++)beam(at(j*L/n,-2,-.08),at(j*L/n,deck,-.08),.073,j%4?shadow:silver);
  for(const y of [3.34,5.3,9.6])beam(at(0,y,-.08),at(L,y,-.08),.079,shadow);
}
// South and east end walls fold around deep picture windows.
for(const i of [0,court.length,court.length+1,court.length+2]){
  const f=wallFrame(low[i],low[(i+1)%low.length]);
  const panel=(a,d,y,h,c)=>{
    const A=f.at(a,y,-.29),B=f.at(d,y,-.29);
    face([A,B,f.at(d,h,-.29),f.at(a,h,-.29)],c);
  };
  panel(0,f.L,skirt,.89,shell);
  panel(0,f.L,9.71,deck+.17,pearl);
  const gap=i===0?1.41:4.62;
  for(const a of [0,f.L-gap])panel(a,a+gap,.88,9.72,shell);
  for(let j=gap;j<f.L-gap;j+=1.61)beam(f.at(j,.87,-.19),f.at(j,9.79,-.19),.11,slate);
  // The band of the gallery returns across the glass behind the stone.
  panel(gap,f.L-gap,4.54,5.21,slate);
  for(const y of [1.14,4.57,5.22,9.37]){
    beam(f.at(gap,y,-.34),f.at(f.L-gap,y,-.34),.076,silver);
  }
  for(let j=gap+3.22;j<f.L-gap;j+=4.83){
    beam(f.at(j,1.18,-.38),f.at(j,9.37,-.38),.119,shadow);
  }
}
const south=wallFrame(plan[0],plan[1]),[sx,sy,sz]=south.at(south.L/2,10.49,-1.03);
letters(b,'한국토지주택공사',{x:sx,y:sy,z:sz,h:.8,weight:.085,track:.23,dir:[.85,-.527],hex:slate,depth:.027});

// Eighteen office levels sit above the hall. The south glazing is set
// behind the white lattice. A gap between them shows the depth at sunset.
const line=u=>-22+.0626*u,run=(u,y,d=0)=>[u,y,line(u)+d];
const tower=[[-14,line(-14)],[46,line(46)],[99,line(99)],[99,-44.82],[76,-48.69],
  [48,-54.62],[20,-58.34],[-7.82,-59.01],[-15.98,-48.52]];
wrap(tower,deck+.83,eaves,18,{pitch:1.41,floor:2});
flat(b,tower,eaves,silver);
coll.push({pts:tower,low:deck,h:eaves});
for(let j=0;j<=18;j++){
  const y=deck+.83+j*(eaves-deck-.83)/18;
  beam(run(-14,y,.1),run(99,y,.1),.176,ink);
  if(j<18)face([run(-14,y,.08),run(99,y,.08),run(99,y+.91,.08),run(-14,y+.91,.08)],slate);
}
for(let i=0;i<=72;i++){
  const u=-14+113*i/72;
  beam(run(u,deck+.83,.1),run(u,eaves,.1),.086,i%6?ink:shadow);
}

// The screen widens towards the east and leans toward the garden. Real
// louvres have an underside as well as a bright face. Each direction
// occupies its own depth plane so crossing strips cannot fight for pixels.
const columns=8,rows=20;
function skin(s,t,d=0){
  const a=s/columns,h=t/rows,u=-15.82+a*(117.17+h*5.14);
  const foot=12.02-a*1.38;
  const y=foot+(top-9.86*(1-a)-foot)*h;
  return run(u,y,2.31+h*2.36+d);
}
function field(a,c,v,w,d,hex){
  face([skin(a,v,d),skin(c,v,d),skin(c,w,d),skin(a,w,d)],hex);
}
for(let u=0;u<columns;u++){
  field(u,u+1,18.31,20,-.64,shell);
  field(u,u+1,0,.22,-.48,silver);
  field(u,u+1,19.85,20,.85,pearl);
}
field(7.26,8,0,18.31,-.54,shell);
field(0,.094,0,20,.85,pearl);
field(7.9,8,0,20,.85,pearl);
for(let j=0;j<rows;j++){
  field(7.28,7.33,j,j+1,-.43,silver);
  field(7.85,7.88,j,j+1,-.43,silver);
}
for(const sign of [-1,1]){
  const d=sign>0?.63:0;
  for(let u=0;u<columns;u++)for(let k=0;k<rows;k++){
    const a=k+(sign===1?0:1),c=k+(sign===1?1:0);
    const pts=(y,depth)=>[skin(u,Math.min(rows,Math.max(0,a+y)),depth),
      skin(u+1,Math.min(rows,Math.max(0,c+y)),depth)];
    const [A,B]=pts(-.058,d),[D,C]=pts(.058,d);
    const [E,F]=pts(-.058,d-.58),[H,G]=pts(.058,d-.58);
    face([A,B,C,D],pearl);
    face([A,E,F,B],silver);
    face([D,C,G,H],shell);
    face([E,H,G,F],silver);
  }
}
const screen=[[106.49,-9.5],[106.49,-15.82],[99,-15.82],[-15.82,-23.24],[-15.82,-17.34]];
coll.push({pts:screen,low:10.64,h:top,fall:[9.86,122.31]});
const [lx,,lz]=skin(.53,19,1.11);
letters(b,'LH',{x:lx,y:84.47,z:lz,h:3.06,weight:.12,dir:[.998,.0625],hex:0x346586});

// White chevrons on the tall east stair. Their open ends line up with the
// six three-storey atrium groups behind the north glass.
const end=(z,y,d=.18)=>[99+d,y,z];
function strip(a,c,y,h,d=.18){
  face([end(a,y,d),end(c,y,d),end(c,h,d),end(a,h,d)],pearl);
}
for(let j=0;j<18;j++){
  const y=deck+.83+j*(eaves-deck-.83)/18;
  const at=t=>-22-12.65*Math.abs(t-5.5)/12.5;
  strip(at(j),-44.72,y,y+1.4);
  face([end(at(j)+1.5,y,.28),end(at(j)-1.02,y,.28),end(at(j+1)-1.02,y+4.23,.28),end(at(j+1)+1.5,y+4.23,.28)],pearl);
}
for(let j=0;j<6;j++){
  const y=deck+.83+j*(eaves-deck-.83)/6;
  strip(-15.92,-21.52,y,y+1.67);
  const f=wallFrame(tower[5],tower[6]),v=j%2?1.01:11.94;
  glass([f.at(v,y+.9,-.29),f.at(v+12,y+.9,-.29),f.at(v+12,y+12.11,-.29),f.at(v,y+12.11,-.29)],7,1,20+3*j,34+j);
  for(const u of [v,v+12])beam(f.at(u,y+.67,-.45),f.at(u,y+12.5,-.45),.31,shell);
  for(const h of [y+.72,y+12.29])beam(f.at(v,h,-.45),f.at(v+12,h,-.45),.28,shell);
}
for(let i=3;i<tower.length;i++){
  const {L,at}=wallFrame(tower[i],tower[(i+1)%tower.length]);
  for(let j=0;j<L;j+=1.62)beam(at(j,deck,-.15),at(j,eaves,-.15),.084,silver);
}

// Each branch rises from the low planted roof into the west end of the
// office block. The two rolled edges have different curvature and width.
function branch(line){
  let prev;
  for(const [u,y,v,w] of line){
    const A=[u,y,v],B=[u+w,y-.43,v-1.27],C=[u+w,deck+.85,v-1.27],D=[u,deck+.85,v];
    if(prev){
      const [P,Q,R,S]=prev;
      face([P,A,B,Q],pearl);
      face([A,P,S,D],shell);
      face([Q,B,C,R],silver);
      beam(P,A,.19,pearl);
      beam(Q,B,.1,silver);
      if(Math.abs(Q[1]-B[1])>.66)beam(Q,R,.055,silver);
    }
    prev=[A,B,C,D];
  }
}
const turn=[
  ...arc([-49,12.37,13,8],[-34,12.7,4,7],[-21.9,13.1,-16.3,6],[-19.74,31.52,-22.67,5.3],17),
  ...arc([-19.74,31.52,-22.67,5.3],[-18.7,42.3,-24.8,4],[-18.65,74.4,-26.6,3],[-18.6,88.93,-28.9,3],11),
  [-18.6,88.93,-28.9,3],
];
branch(turn);
branch([...arc([-55,12.37,-38,9],[-31.12,12.59,-50,8],[-23.5,16.03,-55.75,7],[-19.03,43.3,-55.13,6],15),
  [-19.03,43.3,-55.13,6]]);
const core=[[-16.3,-26.2],[-11.36,-25.7],[-11.35,-54.11],[-18.39,-55.24],[-19.34,-40.18]];
wrap(core,deck+.82,87.59,18,{pitch:1.36,floor:21});
flat(b,core,87.59,silver);
coll.push({pts:core,low:deck,h:87.59});
for(let i=0;i<turn.length-1;i+=4){
  const [u,y,v,w]=turn[i],[U,Y,V]=turn[Math.min(turn.length-1,i+4)];
  coll.push({pts:[[u,v],[U,V],[U+w,V-1.27],[u+w,v-1.27]],low:deck,h:Y});
}

// Return the lattice into the soffit where the concourse meets the west
// elevation. A narrow reveal separates the two continuous white edges.
for(let j=0;j<2;j++){
  const curve=arc([-15.49,34.52,-20.61-j*.67],[-15.4,15.26,-20.61-j*.67],[-6.9,12.08,-16.6-j*.67],[19.86,11.85,-16.6-j*.67],20);
  for(let i=1;i<curve.length;i++)beam(curve[i-1],curve[i],j?.26:.39,j?silver:pearl);
}
for(let i=0;i<8;i++){
  const u=i*12.85-8;
  const y=eaves+.05;
  cap(rect(u,u+11.34,-40.24,-30.15),y,y+.47,shell);
  for(let j=0;j<4;j++){
    const v=-40.12+j*2.48;
    box(u+.22,u+11.12,y+.47,y+.59,v,v+2.18,j%2?blue:slate);
    for(let k=1;k<6;k++){
      const a=u+1.84*k;
      flat(b,rect(a,a+.04,v,v+2.18),y+.61,silver);
    }
  }
}
parapet(b,tower,eaves,.48,shell,{t:.19});
for(const [a,c,v] of [[-6,12,-53],[26.7,54.5,-49],[80,94,-27.51]]){
  const body=rect(a,c,v,v+6.87);
  prism(b,body,eaves,eaves+2.09,shell,{roofHex:silver});
  coll.push({pts:body,low:eaves,h:eaves+2.09});
  for(let i=a+.6;i<c-1;i+=1.73)box(i,i+1.28,eaves+.2,eaves+1.96,v-.08,v,slate);
}
// Three planted terraces above Gonggam, with open gaps between soil beds.
const soil=[
  [[6.82,92.83],[31.88,77.93],[28.25,70.16],[20.79,60.51],[-6.4,78.63]],
  [[-7.13,77.76],[20.27,59.51],[13.94,53.21],[3.22,46.04],[-21.23,63.47]],
  [[-21.76,62.24],[2.29,44.74],[-2.87,35.01],[-37.08,36.64],[-32.61,47.73]],
];
for(let i=0;i<soil.length;i++){
  prism(b,soil[i],deck+.82,deck+1.06,i===1?0x939554:sage);
  parapet(b,soil[i],deck+1.06,.12,shell,{t:.23});
}
const eastRoof=[[108.91,-15.36],[134.8,-17.96],[138.12,-39.45],[103,-42.09]];
prism(b,eastRoof,deck+.82,deck+1.06,0x6a8154);
for(let j=0;j<4;j++){
  const v=-38.51+j*5.6;
  box(111,133,deck+1.06,deck+1.18,v,v+.93,j%2?bronze:sand);
  for(let i=0;i<4;i++)addBlob(b,{x:112.81+i*5.8,y:deck+1.39,z:v+2.43,rx:1.76,ry:.57,rz:1.12,hex:(j+i)%2?moss:0x506a46,seed:310+j*10+i,sub:0});
}
for(let i=0;i<10;i++)box(119.3,122.41,deck+1.06,deck+1.19,-39+i*2.12,-37.01+i*2.12,bronze);

// Anchor the freestanding screen back to each second floor. Cap both
// wedge-shaped ends and turn the pale crown over its service gallery.
for(const u of [0,8]){
  const wallX=u===0?-14:99;
  const edge=t=>{
    const A=skin(u,t,-.58),B=run(wallX,Math.min(A[1],eaves),0);
    return [A,B];
  };
  for(let k=0;k<20;k++){
    const [A,B]=edge(k),[C,D]=edge(k+1);
    if(k<17)face(u===8?[B,A,C,D]:[A,B,D,C],k%2?slate:shadow);
    if(k%2===0)beam(A,B,.168,silver);
  }
  beam(skin(u,0,.63),skin(u,20,.63),.14,shell);
}
for(let i=0;i<8;i++){
  const edge=s=>[skin(s,20,-.6),run(-14+113*s/8,eaves,-1.39)];
  const [A,B]=edge(i),[C,D]=edge(i+1);
  face([A,C,D,B],silver);
  beam(A,B,.143,shell);
}
for(let j=0;j<7;j++){
  for(let i=0;i<4;i++){
    const stop=s=>skin(s,18.55+j*.201,-.76);
    beam(stop(2*i),stop(2*i+2),.054,shadow);
  }
}
for(const i of [1,3,5,7]){
  for(const t of [2,5,8,11,14,17]){
    const A=skin(i,t,-.39);
    beam(A,run(A[0],A[1],.09),.116,shadow);
  }
}

// The auditorium end is stone. Small square reveal lights trace the
// descent towards the Hall, away from the shaded windows at the corner.
for(let i=0;i<12;i++){
  const f=wallFrame(sweep[i],sweep[i+1]),a=f.at(0,-4,-.14),c=f.at(f.L,-4,-.14);
  const z=deck+.12;
  face([a,c,f.at(f.L,z,-.14),f.at(0,z,-.14)],i%4?shell:0xd0dadf);
  const n=Math.max(1,Math.round(f.L/1.55));
  for(let k=0;k<n;k++){
    const s=(k+.5)*f.L/n,h=5.63+1.46*Math.cos(i*.42+k*.31);
    lit([f.at(s-.142,h,-.162),f.at(s+.142,h,-.162),f.at(s+.142,h+.23,-.162),f.at(s-.142,h+.23,-.162)],k%4?'shade':'amber');
  }
}

// Reflecting panes and double doors beneath a cantilevered canopy.
const vestibule=rect(16.12,34.4,-19,-14.44);
prism(b,vestibule,skirt,-.24,slate);
wrap(vestibule,-.24,4.61,1,{pitch:1.4,floor:12});
flat(b,vestibule,4.61,shadow);
coll.push({pts:vestibule,h:4.61});
const entrance=[...arc([8.1,-11.49],[11.25,-4.55],[35.1,-1.71],[40.8,-7.06],15),
  [40.8,-7.06],[34.8,-18.78],[14.75,-17.19]];
cap(entrance,5.53,6.38,pearl);
parapet(b,entrance,6.38,.19,shell,{t:.14});
coll.push({pts:entrance,low:5.53,h:6.57});
for(const [u,v] of [[13.54,-10.73],[37.6,-10.58]]){
  addPolyFrustum(b,{cx:u,cz:v,r0:.37,r1:.25,y0:skirt,y1:5.6,hex:shadow,sides:9});
  coll.push({pts:rect(u-.34,u+.34,v-.34,v+.34),h:5.56});
  for(const k of [-1,1])beam([u,3.9,v],[u+1.83*k,5.56,v],.15,slate);
}
const front=(a,c,y,h,v)=>[[a,y,v],[c,y,v],[c,h,v],[a,h,v]];
for(let i=0;i<5;i++){
  const u=16.31+i*3.59;
  lit(front(u+.06,u+3.48,.31,4.17,-14.42),'lobby');
  for(const q of [0,1.76,3.5])box(u+q-.07,u+q+.07,.29,4.63,-14.42,-14.23,shadow);
  for(const y of [1.32,3.27,4.1])box(u+.1,u+3.48,y,y+.07,-14.4,-14.3,silver);
  lit([[u,5.48,-13.12],[u+.29,5.48,-13.12],[u+.29,5.48,-7.63],[u,5.48,-7.63]],'warm');
}
box(15.96,34.58,4.61,5.59,-17.99,-14.22,shell);
letters(b,'한국토지주택공사',{x:25.21,y:4.71,z:-14.19,h:.71,track:.2,weight:.086,hex:slate,depth:.027});
for(const [u,v] of [[73,-15.92],[81.34,-15.39],[89.68,-14.86],[98.02,-14.34]]){
  addPolyFrustum(b,{cx:u,cz:v,r0:.61,r1:.48,y0:skirt,y1:deck+.24,hex:shell,sides:12});
  coll.push({pts:rect(u-.56,u+.56,v-.56,v+.56),h:deck});
}

// Walk from the court onto a low ramp. Keep one profile for the faces
// and the platform system. The entire path follows the entry sample.
const floor=(v0,v1,w0,w1,a,d,c)=>{
  const P=[[25-w0,v0],[25+w0,v0],[25+w1,v1],[25-w1,v1]];
  const slope=(d-a)/(v1-v0),h=(_,z)=>a+(z-v0)*slope;
  prism(b,P,skirt,h,silver);
  face([...P].reverse().map(p=>point(p,h(...p))),c);
  plat.push({pts:P,slope:[a,slope,-v0]});
  for(const side of [-1,1]){
    const x0=25+side*(w0-.37),x1=25+side*(w1-.37);
    beam([x0,a+.019,v0],[x1,d+.019,v1],.073,slate);
  }
};
floor(-14.6,-5.28,10.12,14.26,.34,.48,sand);
floor(-5.28,14,14.26,10.82,.48,1.22,0xc1bfba);
floor(14,41,10.82,4.32,1.22,1.6,0xbab8b4);
// Lay each stretch of the promenade on one continuous plane. The same
// outline drives the game surface, retaining wall and tapered paving.
function pave(path,y0,y1,stone,edge){
  const v0=path[0][1],slope=(y1-y0)/(path.at(-1)[1]-v0);
  const h=(_,v)=>y0+slope*(v-v0);
  const lane=side=>path.map(([u,v,w])=>[u+side*w,v]);
  const P=[...lane(-1),...lane(1).reverse()];
  prism(b,P,skirt,h,sand);
  plat.push({pts:P,slope:[y0,slope,-v0]});
  const row=(i,t,dy=0)=>{
    const [u,v,w]=path[i];
    return [u+w*t,h(u,v)+dy,v];
  };
  for(let j=1;j<path.length;j++){
    const panel=(l,r,c,d)=>face([row(j-1,l,d),row(j,l,d),row(j,r,d),row(j-1,r,d)],c);
    panel(-1,1,j%3?stone:stone-0x060607,0);
    for(const side of [-1,1]){
      const l=side>0?.85:-1;
      panel(l,l+.15,edge,.012);
      const t=side>0?.79:-.818;
      panel(t,t+.028,bronze,.016);
    }
  }
}
const promenade=[
  ...arc([25,41,4.32],[23.9,47,2.86],[23.65,53.6,2.67],[29.58,58.53,3.51],8),
  ...arc([29.58,58.53,3.51],[33.54,63.05,4.26],[37.85,69.11,5.09],[47.81,73,5.5],9),
  [47.81,73,5.5],
];
pave(promenade,1.6,2.18,0xc4c3bb,shell);
pave([...arc([47.81,73,5.5],[55,76,6],[61,80,7.5],[63.3,105,4],8),[63.3,105,4]],2.18,-1.01,0xbab8b4,shell);
for(let i=0;i<8;i++){
  const v=-4.95+i*2.34,y=.48+(v+5.28)*.74/19.28;
  const w=13.62-i*.42;
  beam([25-w,y+.022,v],[25+w,y+.022,v],.036,shadow);
}
for(const u of [14.15,35.85]){
  for(const v of [-3.66,1.08,5.82]){
    const y=.48+(v+5.28)*.74/19.28;
    box(u-.18,u+.18,y,y+.83,v-.18,v+.18,slate);
    lit(front(u-.16,u+.16,y+.53,y+.74,v+.185),'warm');
    coll.push({pts:rect(u-.18,u+.18,v-.18,v+.18),h:y+.83});
  }
}

// A pair of rolled metal arcs and a circular garden mark the open plaza.
const pole=(u,v,y,h,r,R,c,sides=22)=>addPolyFrustum(b,{cx:u,cz:v,y0:y,y1:h,r0:r,r1:R,hex:c,sides});
const cx=55,cz=48;
pole(cx,cz,skirt,2.84,6.09,5.42,sand);
pole(cx,cz,2.84,3,5.43,5.43,silver);
pole(cx,cz,3,3.32,3.3,2.84,shell);
const rim=Array.from({length:16},(_,i)=>[cx+5.78*Math.cos(i*Math.PI/8),cz+5.78*Math.sin(i*Math.PI/8)]);
coll.push({pts:rim,h:3.26});
for(const side of [1,-1]){
  const loop=(t,a,d)=>{
    const theta=side*.91+t*2.68,r=1.13+Math.sin(t*Math.PI)*2.84;
    return [cx+side*Math.sin(theta)*(r+a),3.32+t*9.62+.48*a,cz+side*Math.cos(theta)*(r*.54+a)+d];
  };
  for(let i=0;i<24;i++){
    const t=i/24,k=(i+1)/24,w=t=>.056+.85*Math.sin(t*Math.PI);
    const A=loop(t,-w(t),0),B=loop(t,w(t),0),C=loop(k,w(k),0),D=loop(k,-w(k),0);
    face([A,B,C,D],side===1?pearl:0xd7ab56);
    face([A,D,C,B],side===1?silver:bronze);
    beam(B,C,.058,pearl);
  }
}
coll.push({pts:rect(51.42,58.58,45.53,50.47),low:3.32,h:13.06});

for(const [u,v,h,seed] of [[4,8,1.84,1],[4.51,19.2,2.04,2],[9.13,29.82,2.54,3],[18.26,41.43,3.28,4],
  [31.09,52.14,3.09,5],[43.9,64.8,2.94,6],[74.6,23.42,2.21,7],[69.81,7.04,1.3,8]]){
  pole(u,v,skirt,h,2.31,2.23,sand,12);
  pole(u,v,h,h+.11,2.18,2.18,moss,12);
  addZelkovaTree(b,{x:u,y:h,z:v,seed:103084+seed,scale:.89,detail:'low'});
  const P=rect(u-1.89,u+1.89,v-1.89,v+1.89);
  coll.push({pts:P,h:h+.45});
  for(let j=0;j<4;j++){
    const a=j*Math.PI/2;
    addBlob(b,{x:u+1.32*Math.cos(a),y:h+.43,z:v+1.32*Math.sin(a),rx:.83,ry:.56,rz:.81,hex:j%2?moss:0x657f48,seed:111+j*5+seed,sub:0});
  }
}

// Curved retaining walls separate the lawn, sunken planting and the
// footpath. All raised edges sit outside the walk to the lobby.
const gardenA=[
  ...arc([41.2,5.7],[47.05,-.7],[61.55,2.41],[66.42,11.25],9),
  ...arc([66.42,11.25],[72.16,20.88],[61.23,38.91],[57.12,39.48],11),
  ...arc([57.12,39.48],[52.81,34.82],[40.64,12.83],[41.2,5.7],10),
];
const gardenB=[
  ...arc([38.44,17.57],[35.61,26.4],[27.01,41.75],[34.24,48.76],11),
  ...arc([34.24,48.76],[38.41,53.2],[46.62,51.93],[47.97,45.27],9),
  ...arc([47.97,45.27],[49.2,39.7],[41.46,24.33],[38.44,17.57],10),
];
function lawn(P,a,d,c){
  const Q=outward(P),y=v=>a+d*v,h=(_,v)=>y(v);
  const [u,v]=Q.reduce(([a,b],[x,z])=>[a+x/Q.length,b+z/Q.length],[0,0]);
  prism(b,Q,skirt,h,sand);
  const A=point([u,v],y(v));
  for(let i=0;i<Q.length;i++){
    const p=Q[i],q=Q[(i+1)%Q.length];
    const B=point(p,y(p[1])),C=point(q,y(q[1]));
    b.pushTri(0,A,C,B,c);
    beam(B,C,.105,shell);
  }
  coll.push({pts:Q,h:Math.max(...Q.map(p=>y(p[1])))+.06});
}
lawn(gardenA,1.62,.045,0x74894d);
lawn(gardenB,2.22,.039,0x869a55);
const lane=[
  ...arc([36.27,-1.29],[38.98,14.69],[44.42,21.8],[48.85,31.92],16),
  ...arc([48.85,31.92],[52.43,40.61],[53.31,40.1],[54.48,42.32],7),[54.48,42.32],
];
pave(lane.map(([u,v])=>[u,v,1.38]),.7+lane[0][1]*.055,.7+lane.at(-1)[1]*.055,0xb17f67,sand);
for(const [u,v,h] of [[55,9,2.03],[58,28,2.89],[59,24,2.7],[34.1,35,3.57],[38,44,3.93]]){
  for(let j=0;j<6;j++){
    const a=j*Math.PI/3;
    addBlob(b,{x:u+1.47*Math.cos(a),y:h+.46,z:v+1.47*Math.sin(a),rx:1.28,ry:.76,rz:1.04,hex:j%2?0x4b6a47:0x547948,seed:191+u*j,sub:0});
  }
}

// Readable silhouette beyond the range of the near shell.
const far=[
  farBox(42,-35.5,113.2,34,skirt,eaves-skirt,'#3b5969',ry,-.0625),
  farBox(72,-15.38,62,3.5,eaves,top-eaves,'#b6c6ce',ry,-.0625),
  farBox(12,-19.93,58,3.5,eaves,6,'#b6c6ce',ry,-.0625),
  farBox(-24,-36,51,59,skirt,deck-skirt,'#c4c9c9',ry,-.42),
  farBox(-25,15,33,63,skirt,deck-skirt,'#acbcca',ry,.38),
  farBox(0,63,34,57,skirt,deck-skirt,'#bcc8cf',ry,.66),
  farBox(118,-29,38,29,skirt,deck-skirt,'#bdc5c8',ry,-.09),
];
await writeOffice({id:'jinju-lh',name:'한국토지주택공사 본관',title:'Korea Land and Housing Corporation Headquarters, Jinju',
  gu:'경남 진주시',x,z,top,deck,ry,groundOffset:[25,-14.44,0],dem:19.07,treeOffset:[39,40],treeRadius:49,plan,coll,plat,
  far,walls:[2,0,0,2,2,2,2],radius:152,...facade,glassShadow:true,
  notes:'Original geometry and lighting by scripts/gen-jinju-lh.mjs. Plan informed by OpenStreetMap contributors (ODbL), ways 890736013, 1112618186 and 1112618187. Dimensions, facade and planting estimated. See audit/regional-landmarks/jinju-lh.md.'});
