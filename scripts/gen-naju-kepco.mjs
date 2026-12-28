// Korea Electric Power Corporation headquarters, 55 Jeollyeok-ro, Naju.
// OpenStreetMap contributors (ODbL), building 594386007, not the enclosing
// grounds 508052678. The 31 floors include the three levels of the podium.
// Details and reference photographs in audit/regional-landmarks/naju-kepco.md.
import {addBox,addStrut,addPolyFrustum,addBlob,addZelkovaTree} from './lib/heritage-park-kit.mjs';
import {farBox,flat,inset,letters,parapet,prism,rect,toWorld,wallFrame,outward} from './lib/modern-kit.mjs';
import {civicGlass} from './lib/civic-glass.mjs';
import {writeOffice} from './lib/songdo-office.mjs';

const x=-17075,z=281817,ry=.1131,top=154,deck=15.26,skirt=-9;
const outline=[[87.34,12.47],[25.15,13.18],[24.84,25.2],[18.99,25.62],[9.86,26.26],[2.18,26.81],
  [1.69,13.69],[-37.05,13.88],[-37.39,10.52],[-80.87,10.16],[-80.89,-21.33],[-76.44,-21.33],
  [-76.36,-33.75],[-57.62,-33.74],[-57.65,-29.48],[84.2,-29.41],[84.08,-12.74],[87.52,-12.74]];
const projected=P=>P.map(p=>toWorld(...p,ry).map(t=>+t.toFixed(4)));
// Keep the survey footprint for the masonry above. Reserve the south
// walk and garden too when placing generic parking, trees and lamps.
const plan=projected([
  [-81.59,10.87],[-81.61,-21.61],[-77.13,-26.46],[-77.08,-34.09],[-76.62,-34.47],[-56.89,-34.47],
  [-56.93,-30.2],[-6.48,-30.59],[-6.48,-34.41],[26.82,-34.41],[26.82,-30.59],[35.86,-30.59],
  [36.29,-30.16],[84.77,-30.14],[84.81,-13.47],[88.08,-13.47],[88.24,-12.83],[88.06,12.84],
  [40.57,13.72],[40.57,28.41],[26.59,28.41],[23.34,59.23],[57.58,56.99],[82.16,73.83],
  [81.19,91.2],[71.43,105.09],[51.06,117.14],[18.55,113.7],[18.19,119.72],[0.76,119.72],
  [-1.52,92.02],[0.2,28.41],[-18.22,28.41],[-18.22,14.51],[-37.7,14.6],[-38.04,11.23]
]),coll=[],plat=[];
const facade=civicGlass({seed:594386007,base:[27,79,103],occupancy:.27,rough:.25,metal:.18});
const {b,lit,glass,wrap}=facade;
const white=0xf8f8f3,cloud=0xe1e4e3,shell=0xd6d1bf,silver=0x9aaeb7,slate=0x55606a;
const dark=0x202f40,blue=0x1e5877,teal=0x296276,stone=0xb7afa2,ochre=0xb89465,olive=0x738658;
const box=(...a)=>addBox(b,...a);
const beam=(a,d,r,c)=>addStrut(b,a,d,r,c);
const face=(P,c)=>b.pushQuad(0,...P,c);
const front=(a,d,y,h,v)=>[[a,y,v],[d,y,v],[d,h,v],[a,h,v]];
const back=(a,d,y,h,v)=>front(d,a,y,h,v);
const cap=(P,a,d,c)=>prism(b,P,a,d,c,{bottom:true});
const pier=(u,v,y,h,r,R,c,n=10)=>addPolyFrustum(b,{cx:u,cz:v,r0:r,r1:R,y0:y,y1:h,hex:c,sides:n});
const short=(a,d,y,h,v,w,c)=>addBox(b,a,d,y,h,v,w,c,0,{bottom:true});
const skirtWall=(P,h,c)=>prism(b,P,skirt,h,c);
const west=-13.58,east=35.94,north=-29.14,south=10.66;
const eaves=135.1,story=(eaves-deck)/28;
const rake=u=>138.89+(u-west)*.203;
const tower=rect(west,east,north,south);
wrap(tower,deck,eaves,28,{pitch:1.49,floor:2});
flat(b,tower,eaves,slate);
coll.push({pts:tower,low:deck,h:eaves});

// The thin green strip opens up towards the base. The office wall to
// its right has five deep white ribs and a lighter blade in each bay.
const l=-5.9,gap=(east-l)/5,wing=y=>l-(y-deck)*.046;
for(let j=0;j<28;j++){
  const y=deck+j*story,h=y+story;
  face([[west,y,10.77],[wing(y),y,10.77],[wing(h),h,10.77],[west,h,10.77]],j%2?teal:blue);
  glass([[west+.3,y+.91,10.8],[wing(y)-.06,y+.91,10.8],[wing(h)-.06,h-.19,10.8],[west+.3,h-.19,10.8]],4,1,7,j+4);
  beam([west,y,10.81],[wing(y),y,10.81],.123,silver);
  // Spandrel, opaque blue solar panels and an individual weather rail.
  face(front(l,east,y,y+1.21,10.75),dark);
  for(let k=0;k<10;k++){
    const u=l+k*gap*.5;
    face(front(u+.16,u+gap*.5-.16,y+.09,y+1.09,10.81),k%2?0x2177a6:0x246794);
    face(front(u+.23,u+gap*.5-.24,y+1.06,y+1.12,10.85),silver);
  }
  beam([l,y+1.28,10.85],[east,y+1.28,10.85],.07,slate);
  face(front(l,east,y+2.83,y+2.92,10.78),silver);
}
const topEnd=rake(west)-.21;
for(const [a,c,u] of [[l-.12,l+.42,wing(topEnd)],[west-.07,west+.17,west]]){
  const P=[[a,deck,11.45],[c,deck,11.45],[u+c-a,topEnd,11.45],[u,topEnd,11.45]];
  face(P,white);
  for(const i of [0,1])beam(P[i],P[3-i],.13,silver);
}
for(let k=0;k<=10;k++){
  const u=l+k*gap*.5,w=k%2?.18:.49;
  box(u-w,u+w,deck-.45,rake(u),10.62,k%2?11.18:11.74,k%2?cloud:white);
  if(k<10){
    const t=u+gap*.25;
    beam([t,deck,10.79],[t,rake(t),10.79],.103,slate);
    beam([u+.13,deck,11.17],[u+.13,rake(u),11.17],.055,white);
  }
}

// The much paler north elevation has five three-window bays. The recess
// in each stone frame leaves the curtain wall visible behind the sill.
const step=(28.15-west)/5;
for(let j=0;j<27;j++){
  const y=deck+story*j;
  face(back(west,28.15,y,y+1.83,-29.31),j%3===0?0xcecbbd:shell);
  face(back(west,28.15,y+3.93,y+story,-29.31),shell);
  for(let i=0;i<5;i++){
    const u=west+i*step+.81;
    glass(back(u,u+6.75,y+1.78,y+3.96,-29.26),3,1,5+i*4,2+j);
    face([[u,y+1.83,-29.24],[u+6.75,y+1.83,-29.24],[u+6.75,y+1.83,-29.61],[u,y+1.83,-29.61]],stone);
  }
}
for(let k=0;k<=5;k++){
  const u=west+k*step;
  box(u-.77,u+.77,deck,eaves-1,-29.55,-29.12,shell);
  if(k===5)continue;
  for(const d of [3.04,5.31]){
    box(u+d-.144,u+d+.144,deck,eaves-.045,-29.4,-29.13,shell);
  }
}
for(let j=0;j<=28;j++){
  const y=deck+story*j;
  box(28.52,east,y,y+.32,-29.47,-29.13,dark);
  for(const k of [west,east]){
    const dx=k<0?-.28:.28;
    // Glazing closes the back. From the plaza the exposed face is the
    // underside, and from the upper floors it is the top of the sill.
    const edge=rect(Math.min(k,k+dx),Math.max(k,k+dx),north,south);
    const tint=j%3?slate:silver,h=y+.48;
    flat(b,edge,h,tint);
    if(j>0)flat(b,edge,y,tint,{up:false}); // The lowest sill meets the podium.
    for(const [i,p] of edge.entries()){
      const q=edge[(i+1)%4];
      if(p[0]===k&&q[0]===k)continue;
      face([[q[0],y,q[1]],[p[0],y,p[1]],[p[0],h,p[1]],[q[0],h,q[1]]],tint);
    }
  }
}
for(const u of [west-.11,east+.11]){
  for(let i=0;i<20;i++){
    const v=north+i*1.98;
    beam([u,deck,v],[u,rake(u)-.1,v],.074,i%5?dark:silver);
  }
}
// A slot runs from the southwest gutter to the northeast one. The skin
// turns down both long edges of the slot, exposing the depth of the roof.
const roof=(u,v,d=0)=>[u,rake(u)+d,v];
const soffit=p=>roof(...p,-.43);
const A=[west,south],B=[east,south],C=[east,north],D=[west,north];
const E=[west,south-4.6],F=[east-5.72,north],G=[west+5.72,south],H=[east,north+4.6];
for(const P of [[D,E,F],[B,H,G]]){
  const Q=outward(P).reverse();
  b.pushTri(0,...Q.map(p=>roof(...p)),white);
  for(let i=0;i<3;i++){
    const p=Q[i],q=Q[(i+1)%3];
    face([roof(...p),soffit(p),soffit(q),roof(...q)],silver);
  }
}
const interp=(p,q,t)=>p.map((u,i)=>u+(q[i]-u)*t);
const strip=(p,q,i,d=0)=>roof(...interp(p,q,i),d);
for(let i=0;i<=15;i++){
  const t=i/16;
  for(const [a,c,d] of [[D,E,F],[B,G,H]]){
    beam(strip(a,c,t,.018),strip(d,c,t,.018),.047,cloud);
  }
  beam(strip(E,F,t,-.17),strip(G,H,t,-.17),.124,white);
  if(i%4===0)beam(strip(E,F,t,-.12),strip(G,H,t,-.12),.22,cloud);
}
glass([E,G,H,F].map(soffit),4,16,20,2);
for(const [p,q,r] of [[A,G,E],[C,F,H]]){
  const Q=outward([p,q,r]).reverse();
  b.pushTri(0,...Q.map(soffit),teal);
}
for(const [a,c] of [[A,B],[B,C],[C,D],[D,A]]){
  glass([[a[0],eaves,a[1]],[c[0],eaves,c[1]],soffit(c),soffit(a)],26,2,5,29);
  beam(roof(...a),roof(...c),.223,white);
  for(let i=0;i<18;i++){
    const [u,v]=interp(a,c,i/18);
    beam([u,eaves-.12,v],roof(u,v),.118,slate);
  }
}
coll.push({pts:[C,B,A,D],low:eaves,h:rake(east),fall:[rake(east)-rake(west),east-west]});

// Fixed base, cross-head and counterweight of the facade maintenance rig.
const lift=rect(27.6,30.74,-18.52,-13.37);
cap(lift,145.45,152.98,cloud);
coll.push({pts:lift,low:145.45,h:152.98});
const rail=[[25,-25.75],[26.53,-26.14],[33.46,-6.68],[31.75,-6.24]];
cap(rail,152.98,top,white);
coll.push({pts:rail,low:152.98,h:top});
for(let i=0;i<4;i++)box(26.85,28.48,151.91,152.98,-24.11+.48*i,-23.75+.48*i,slate);
for(const [u,v] of [A,B,C,D]){
  const y=rake(u);
  pier(u,v,y-.3,y+.37,.168,.155,slate,6);
  for(const d of [-1,1])lit(front(u-d*.177,u+d*.177,y+.36,y+.69,v+.12*d),'red');
}

// Channel letters use the small white light swatch in the window atlas.
const sign={pushQuad:(_,a,b,c,d)=>lit([a,b,c,d],'white')};
for(const side of [1,-1]){
  const v=side>0?11.91:-29.91,u=side>0?17.6:9.21,y=side>0?134.16:131.86;
  // The glazing remains visible behind the raised letters. Two narrow
  // rails bridge the fins and carry the dark returns and luminous faces.
  for(const k of [.91,3.18])box(u-10.13,u+10.13,y+k,y+k+.121,v-.09,v+.09,slate);
  const label={x:u,y,h:4.18,dir:[side,0],track:.25,depth:.031};
  letters(b,'한국전력',{...label,z:v+.127*side,weight:.15,hex:dark});
  letters(sign,'한국전력',{...label,z:v+.208*side,weight:.096});
}
// The low wings are the wider footprint. Keep the recessed doors clear
// at ground level on both sides, including the projection over the drive.
const plinth=[outline[0],outline[1],[22.94,13.21],[22.94,9.94],[2.81,10.07],[2.81,13.58],
  ...outline.slice(6,15),[-12.87,-29.46],[-12.87,-25.09],[33.84,-25.09],[33.84,-29.42],...outline.slice(15)];
const podium=[outline[0],outline[1],...outline.slice(6)];
prism(b,plinth,skirt,-1.74,slate);
wrap(plinth,-1.74,deck-1.2,3,{pitch:1.58,floor:32});
coll.push({pts:plinth,h:deck-1.2},{pts:podium,low:deck-1.2,h:deck+.48});
const fascia=inset(podium,.36);
cap(fascia,deck-1.2,deck,cloud);
flat(b,podium,deck+.017,slate);
parapet(b,fascia,deck,.48,cloud,{t:.24});
for(const [y,h,color] of [[5.65,1.31,shell],[10.1,.91,cloud],[13.26,.84,shell]]){
  prism(b,inset(plinth,.37),y,y+h-.13,color,{bottom:true,top:false});
  cap(inset(plinth,.42),y+h-.13,y+h,slate);
}
const Q=outward(plinth);
for(let i=0;i<Q.length;i++){
  const {at,L}=wallFrame(Q[i],Q[(i+1)%Q.length]);
  const n=Math.max(1,Math.round(L/2.18));
  for(let k=0;k<n;k++){
    const u=k*L/n;
    beam(at(u,-2,.06),at(u,deck-.28,.06),k%5?.079:.152,k%5?dark:silver);
  }
  if(L<14)continue;
  for(const y of [4.41,9.35,12.71])beam(at(0,y,.09),at(L,y,.09),.098,silver);
}
// A narrow lower service level is exposed on the downhill east side.
for(const [a,c] of [[outline[0],outline[1]],[outline[15],outline[16]],[outline[17],outline[0]]]){
  const {at,L}=wallFrame(a,c);
  for(let u=0;u<L-1;u+=3.52){
    const k=Math.min(u+3.38,L);
    face([at(k,-7,.126),at(u,-7,.126),at(u,-.5,.126),at(k,-.5,.126)],stone);
    for(let i=0;i<6;i++){
      const y=-1.32-i*.266;
      face([at(k-.25,y,.18),at(u+.24,y,.18),at(u+.24,y+.146,.18),at(k-.25,y+.146,.18)],dark);
    }
  }
}

// Planted roof plots, gravel walks and long photovoltaic racks.
for(const [a,c] of [[-76.44,-18.15],[42.1,82.11]]){
  const step=(c-a)/5;
  for(let j=0;j<3;j++){
    const v=-19.76+9.3*j;
    for(let k=0;k<5;k++){
      const u=a+k*step,color=[olive,0x87904f,0x586e4b,0x827f52,0x77804c][(2*k+3*j)%5];
      box(u,u+step-.49,deck+.02,deck+.31,v,v+8.35,stone);
      box(u+.18,u+step-.67,deck+.31,deck+.54,v+.18,v+8.17,color);
      for(let r=1;r<=3;r++)flat(b,rect(u+.58,u+step-1,v+2.03*r,v+2.03*r+.2),deck+.56,0xa69f78);
    }
  }
  coll.push({pts:rect(a,c,-19.76,7.2),low:deck,h:deck+.54});
  const room=rect(a+1,c-1,-27.76,-21);
  prism(b,room,deck,deck+1.88,silver,{roofHex:cloud});
  coll.push({pts:room,low:deck,h:deck+2.69});
  for(let j=0;j<2;j++){
    const v=-27.62+j*3.36;
    const n=Math.floor((c-a-2)/3.25),w=(c-a-2)/n;
    for(let k=0;k<n;k++){
      const u=a+1+k*w,d=u+w-.125;
      face([[u,deck+2.68,v],[u,deck+2.03,v+3.18],[d,deck+2.03,v+3.18],[d,deck+2.68,v]],k%2?dark:blue);
      beam([u,deck+2.68,v],[d,deck+2.68,v],.05,white);
    }
  }
}
const hall=rect(3.66,22.2,8.62,14.52);
wrap(hall,-.45,6.52,1,{pitch:1.31,floor:28});
coll.push({pts:hall,h:6.52});
const portico=outline.slice(1,7);
cap(portico,6.52,6.95,silver);
coll.push({pts:portico,low:6.52,h:7.08});
for(let j=0;j<13;j++){
  const u=2.47+j*1.82;
  beam([u,7,13.53],[u,7,26.78-.071*(u-2.47)],.093,cloud);
}
for(let j=0;j<6;j++){
  const v=14.3+j*2.09;
  beam([2.4,7,v],[24.58,7,v-.93],.07,white);
  for(let k=0;k<2;k++){
    const u=6.05+8*k;
    lit([[u,6.475,v],[u+5.81,6.475,v],[u+5.81,6.475,v+.096],[u,6.475,v+.096]],'warm');
  }
}
for(const u of [3.03,22.92]){
  for(const v of [16.05,23.52]){
    pier(u,v,skirt,6.57,.29,.26,white,10);
    coll.push({pts:rect(u-.27,u+.27,v-.27,v+.27),h:6.57});
    for(const k of [-1,1])beam([u,4.54,v],[u+1.13*k,6.52,v],.082,silver);
  }
}
for(let i=0;i<4;i++){
  const a=3.89+i*4.53;
  lit(front(a,a+4.46,.42,4.81,14.56),'lobby');
  for(const u of [0,2.23,4.46])box(a+u-.06,a+u+.06,.25,4.86,14.54,14.72,dark);
  for(const y of [1.59,3.75,4.76])box(a,a+4.46,y,y+.1,14.57,14.69,silver);
}
box(3.57,22.31,4.85,6.51,14.56,14.91,slate);
letters(sign,'한국전력공사',{x:13,y:5.26,z:14.95,h:.9,weight:.106,track:.17,depth:.025});
const gate=rect(-10.76,31.15,-29.37,-24.02);
wrap(gate,-.52,deck-1.2,3,{pitch:1.68,floor:29});
coll.push({pts:gate,h:deck-1.2});
for(let i=0;i<6;i++){
  const u=-10.73+i*8.36;
  box(u-.67,u+.67,skirt,deck,-29.87,-28.24,shell);
  coll.push({pts:rect(u-.67,u+.67,-29.87,-28.24),h:deck});
  if(i===0||i===5)continue;
  box(u-3.39,u+3.39,5.31,5.74,-33.69,-29.4,cloud);
  coll.push({pts:rect(u-3.39,u+3.39,-33.69,-29.4),low:5.31,h:5.74});
}
// Walkable forecourt. Use the same profile for the paved surface and the
// platform query. The east garden is on a terrace above falling terrain.
function plate(P,y,slope,c,wall=stone,base=skirt){
  const h=(_,v)=>y+v*slope;
  prism(b,P,base,h,wall);
  // Keep the original winding for the outer wall and the vent reveals.
  const Q=[...outward(P)].reverse();
  const p=i=>[Q[i][0],h(...Q[i]),Q[i][1]];
  if(c!==null)for(let i=2;i<Q.length;i++)b.pushTri(0,p(0),p(i-1),p(i),c);
  const [du,dv]=toWorld(0,slope,ry);
  plat.push({pts:projected(P),slope:[y,dv,0,du]});
}
const level=v=>v<28?.46:v<92?.18+.01*v:1.1-(v-92)*.099;
plate(rect(.93,25.91,14.46,28),.46,0,0xb9b6b0);
plate([[.93,28],[25.91,28],[19.15,92],[-.8,92]],.18,.01,0xc2bdb0);
plate([[-.8,92],[19.15,92],[17.51,119],[1.42,119]],10.208,-.099,null);
const lane=v=>13-(v-28)*.065;
function band(a,c,v,w,y,h,t,k,color,dy=.018){
  face([[a,y+dy,v],[t,h+dy,w],[k,h+dy,w],[c,y+dy,v]],color);
}
for(let i=0;i<25;i++){
  const v=28+2.56*i,w=v+2.56;
  for(let j=0;j<5;j++){
    const a=lane(v)+3.4*(j-2),u=lane(w)+3.4*(j-2);
    band(a-1.13,a+1.13,v,w-.093,level(v),level(w-.093),u-1.13,u+1.13,(i+j)%4?cloud:0xcccbc7);
  }
  const u=lane(v);
  band(u-8.52,u+8.52,v+.014,v+.086,level(v),level(v+.086),u-8.52,u+8.52,slate,.029);
  for(const k of [-1,1]){
    const a=u+k*8.17,d=lane(w)+k*8.17;
    band(a-.119,a+.119,v,w,level(v),level(w),d-.119,d+.119,slate);
  }
}
// Continue the five pale runs onto the narrowing ramp. These strips
// meet edge to edge on the walking plane so the joints have no lip.
{
  const spacing=27/11;
  const at=(v,t)=>{
    const p=(v-92)/27;
    return lane(92)+(9.465-lane(92))*p+t*(1-.104*p);
  };
  const left=v=>-.8+(v-92)*2.22/27,right=v=>19.15-(v-92)*1.64/27;
  for(let i=0;i<11;i++){
    const v=92+spacing*i,w=v+spacing,joint=v+.068;
    const strip=(a,d,c)=>band(a(v),d(v),v,joint,level(v),level(joint),a(joint),d(joint),c,0);
    const run=(a,d,c)=>band(a(joint),d(joint),joint,w,level(joint),level(w),a(w),d(w),c,0);
    const edge=t=>z=>at(z,t);
    strip(left,right,slate);
    run(left,edge(-8.23),stone);
    run(edge(8.23),right,stone);
    for(const s of [-1,1])run(edge(8.17*s-.06),edge(8.17*s+.06),slate);
    let start=edge(-8.11);
    for(let j=-2;j<=2;j++){
      const a=edge(j*3.4-1.13),d=edge(j*3.4+1.13);
      run(start,a,0xc2bdb0);
      run(a,d,(i+j+27)%4?cloud:0xcccbc7);
      start=d;
    }
    run(start,edge(8.11),0xc2bdb0);
  }
}
for(let j=0;j<8;j++)flat(b,rect(3.45,22.4,15.3+1.63*j,15.38+1.63*j),.491,slate);
for(const u of [5.66,19.8]){
  flat(b,rect(u,u+.47,14.74,27.96),.504,ochre);
  for(let j=0;j<3;j++)flat(b,rect(u+.095+j*.123,u+.139+j*.123,14.74,27.96),.519,0xe0c792);
}
for(const u of [1.68,24.94]){
  for(const v of [17.38,21.59,25.62]){
    box(u-.204,u+.204,.45,1.27,v-.204,v+.204,dark);
    lit(front(u-.193,u+.193,.94,1.18,v+.209),'warm');
    coll.push({pts:rect(u-.2,u+.2,v-.2,v+.2),h:1.27});
  }
}

// Sandstone seat walls and clipped borders flank the drop-off canopy.
const bed=(a,c,v,w,y)=>{
  const P=rect(a,c,v,w);
  skirtWall(P,y,stone);
  cap(inset(P,.17),y,y+.19,cloud);
  flat(b,inset(P,-.31),y+.22,olive);
  coll.push({pts:P,h:y+.25});
  for(let k=0;k<5;k++){
    const u=a+(k+.5)*(c-a)*.2;
    for(const z of [v+1.29,w-1.29]){
      addBlob(b,{x:u,y:y+.55,z,rx:(c-a)*.11,ry:.69,rz:1.14,hex:k%2?0x57794c:0x406247,seed:840+k,sub:0});
    }
  }
};
bed(-17.5,.52,15.55,27.69,2.22);
bed(26.27,39.85,15.55,27.69,1.04);
for(const u of [-13.61,-4.74,29.82,36.43]){
  addZelkovaTree(b,{x:u,y:u<0?2.39:1.19,z:21.6,seed:122+Math.round(u),scale:u<0?1.08:.95,detail:'low'});
}
const lamp=(u,v,y)=>{
  pier(u,v,skirt,y+.08,.87,.81,slate,8);
  pier(u,v,y,y+4.1,.117,.089,slate,8);
  short(u-.47,u+.47,y+4.03,y+4.22,v-.47,v+.47,dark);
  for(const k of [-1,1])lit(front(u-k*.34,u+k*.34,y+3.69,y+4.03,v+.31*k),'warm');
  coll.push({pts:rect(u-.22,u+.22,v-.22,v+.22),h:y+4.22});
};
for(const v of [32,48,64,80]){
  lamp(lane(v)-8.84,v,level(v));
  lamp(lane(v)+8.84,v,level(v));
}

// East court. The upper walk overlooks a lower parking apron. End its
// retaining walls below walking height instead of sealing off the top.
const plaza=[[22.53,60],[57.36,57.71],[81.42,74.2],[80.55,90.85],[70.93,104.55],
  [50.9,116.4],[28.6,114.04],[19.15,92]];
plate(plaza,.18,.01,0xb5b0a8,0x897e75);
coll.push({pts:plaza,h:.65});
for(let i=0;i<plaza.length-1;i++){
  const a=plaza[i],c=plaza[i+1];
  const [u,v]=a,[U,V]=c;
  beam([u,level(60)+(v-60)*.01,v],[U,.18+V*.01,V],.21,cloud);
  const n=Math.max(1,Math.round(Math.hypot(U-u,V-v)/2.47));
  for(let j=0;j<n;j++){
    const [p,q]=interp(a,c,j/n);
    beam([p,skirt,q],[p,.16+.01*q,q],.115,stone);
    if(i<1||i>5)continue;
    const [nextU,nextV]=interp(a,c,(j+1)/n);
    const edge=wallFrame([p,q],[nextU,nextV]);
    const grate=(low,h,d,color)=>face([edge.at(edge.L-.32,low,d),edge.at(.32,low,d),
      edge.at(.32,h,d),edge.at(edge.L-.32,h,d)],color);
    const H=.18+.01*q;
    grate(H-.52,H-.35,.061,slate);
    if(j%3!==1)continue;
    grate(H-2.27,H-.84,.075,dark);
    for(let k=0;k<6;k++)grate(H-2.17+k*.212,H-2.061+k*.212,.138,silver);
  }
}
function ring(u,v,r,n){
  return Array.from({length:n},(_,i)=>[u+r*Math.cos(2*Math.PI*i/n),v+r*Math.sin(2*Math.PI*i/n)]);
}
function annulus(u,v,r,R,y,c,n=32){
  const p=ring(u,v,r,n),q=ring(u,v,R,n);
  for(let i=0;i<n;i++){
    const j=(i+1)%n;
    const at=([a,d])=>[a,typeof y==='function'?y(d):y,d];
    face([at(p[i]),at(p[j]),at(q[j]),at(q[i])],c);
  }
}
// Glazed cone, steel mullions and a high circular vent.
const cx=64.41,cz=87.34;
pier(cx,cz,.93,1.64,10.87,10.39,stone,32);
pier(cx,cz,1.64,2.29,9.53,9.48,silver,32);
annulus(cx,cz,9.55,10.21,1.653,cloud);
const radial=(i,r,h)=>[cx+r*Math.cos(i*Math.PI/16),h,cz+r*Math.sin(i*Math.PI/16)];
for(let i=0;i<32;i++){
  const a=radial(i,9.39,2.29),d=radial(i+1,9.39,2.29);
  const k=radial(i,1.58,9.75),t=radial(i+1,1.58,9.75);
  if(i%4===0)face([d,a,k,t],white);
  else glass([d,a,k,t],2,2,i,33);
  beam(a,k,.113,cloud);
  for(const f of [.24,.5,.75])beam(interp(a,k,f),interp(d,t,f),.058,slate);
}
pier(cx,cz,9.72,10.66,1.64,1.72,dark,16);
pier(cx,cz,10.66,10.92,2.04,1.89,cloud,16);
coll.push({pts:ring(cx,cz,10.69,24),h:1.64},{pts:ring(cx,cz,9.48,24),low:1.64,h:2.29});
for(let j=0;j<8;j++){
  coll.push({pts:ring(cx,cz,9.39-j*.976,16),low:2.29+j*.9325,h:3.2225+j*.9325});
}
coll.push({pts:ring(cx,cz,1.82,12),low:9.75,h:10.92});

// Reflecting pool and a round paved lookout. The water is a fixed surface.
const px=44.53,pz=101.36;
pier(px,pz,.82,1.82,10.33,10.08,slate,36);
annulus(px,pz,9.2,10.19,1.89,cloud,36);
flat(b,ring(px,pz,9.24,36),1.86,0x366c75);
for(const r of [2.46,4.61,4.89,7.6])annulus(px,pz,r,r+.076,1.88,0x61939a,36);
coll.push({pts:ring(px,pz,10.19,24),h:1.9});
for(let i=0;i<12;i++){
  const a=i*Math.PI/6,u=px+9.56*Math.cos(a),v=pz+9.56*Math.sin(a);
  lit([[u-.23,1.91,v-.23],[u-.23,1.91,v+.23],[u+.23,1.91,v+.23],[u+.23,1.91,v-.23]],'sky');
}
// Follow the crossfall of the surrounding paving. The former flat
// disc left a 22 cm kerb on its north side.
plate(ring(39.43,76.14,8.85,30),.245,.01,cloud,stone,.74);
const inlay=v=>.265+v*.01;
annulus(39.43,76.14,6.96,7.52,inlay,stone,30);
annulus(39.43,76.14,8.41,8.68,inlay,slate,30);
// Use the existing window atlas for flush marker lights in alternate
// stones. The outer edge follows the same crossfall as the lookout.
for(let i=0;i<30;i+=2){
  const a=(i+.5)*Math.PI/15;
  const mark=(t,r)=>{
    const v=76.14+Math.sin(a)*r+Math.cos(a)*t;
    return [39.43+Math.cos(a)*r-Math.sin(a)*t,inlay(v)+.009,v];
  };
  lit([mark(-.22,8.44),mark(.22,8.44),mark(.22,8.57),mark(-.22,8.57)],'warm');
}
// Keep a passing strip beside the diagonal exit from the paving.
for(const [u,v] of [[28,66.54],[55.23,66.81],[74,77.17],[29.13,107.34]]){
  pier(u,v,.7,1.83,2.26,2.17,stone,12);
  pier(u,v,1.83,1.95,2.11,2.09,olive,12);
  // Fit six shaded lights to the sloping faces of the twelve-sided pot.
  for(let j=0;j<6;j++){
    const a=j*Math.PI/3,c=Math.cos(a),s=Math.sin(a);
    function panel(w,y,h,d){
      const at=(t,k)=>{
        const r=(2.26-(k-.7)*.09/1.13)*Math.cos(Math.PI/12)+d;
        return [u+r*c+t*s,k,v+r*s-t*c];
      };
      return [at(-w,y),at(w,y),at(w,h),at(-w,h)];
    }
    face(panel(.364,1.418,1.607,.012),slate);
    lit(panel(.295,1.462,1.536,.024),'amber');
  }
  addZelkovaTree(b,{x:u,y:1.89,z:v,seed:34021+Math.round(v),scale:.87,detail:'low'});
  coll.push({pts:ring(u,v,2.26,10),h:2.03});
}
const far=[
  farBox(11.18,-9.24,east-west,south-north,skirt,eaves-skirt,'#33647c',ry),
  farBox(11.18,-9.24,east-west,south-north,eaves,6.21,'#436270',ry),
  farBox(24.8,-9.24,22.25,south-north,eaves+6.21,5.31,'#c5d5db',ry),
  farBox(29.18,-15.96,3.12,5.15,eaves+11.52,top-eaves-11.52,'#d9e2e6',ry),
  farBox(-47.22,-7.5,67.31,35.3,skirt,deck-skirt,'#abacaa',ry),
  farBox(61.69,-8.11,51.49,41.42,skirt,deck-skirt,'#b5b9b6',ry),
];
await writeOffice({id:'naju-kepco',name:'한국전력공사 본사',title:'Korea Electric Power Corporation Headquarters, Naju',
  gu:'전남 나주시',x,z,top,deck,dem:37.22,ry,groundOffset:[...toWorld(13,14.52,ry),0],treeRadius:27,
  plan,excludeYards:true,coll,plat,far,walls:[2,1,0,0,2,2],radius:128,...facade,glassShadow:true,shareVertices:true,
  notes:'Original geometry and window maps by scripts/gen-naju-kepco.mjs. Footprint from OpenStreetMap contributors (ODbL), way 594386007. Details, lighting and landscaping estimated. See audit/regional-landmarks/naju-kepco.md.'});
