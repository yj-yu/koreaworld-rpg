// Chungnam Library, Hongseong. The folded white frame spans the drop
// from Hongye Park to the entrance on the north side. The low annex
// across the entrance drive is a separate footprint. OpenStreetMap
// contributors (ODbL), ways 890918470 and 890918471. See the site notes.
import {addBox,addStrut,addBlob,addPolyFrustum,addZelkovaTree,addKoreanPine,addParkBench,mulberry32} from './lib/heritage-park-kit.mjs';
import {ellipse,farBox,flat,inset,letters,outward,parapet,prism,rect,toWorld,wallFrame} from './lib/modern-kit.mjs';
import {civicGlass} from './lib/civic-glass.mjs';
import {clearLandmarkTrees} from './lib/landmark-tree-clear.mjs';
import {writeOffice} from './lib/songdo-office.mjs';

const x=-27212,z=101029,ry=-.193,top=24.36,skirt=-8.7,deck=6.59;
const main=[[38.83,21.55],[40.85,-21.85],[-22.06,-23.04],[-23.27,-9.65],[-35.76,-11.69],[-36.4,22.46]];
const annex=[[-12.43,-27.49],[-18.23,-58.77],[-59.31,-49.14],[-54.4,-27.31]];
const projected=P=>P.map(p=>toWorld(...p,ry).map(v=>+v.toFixed(4)));
// Include the sunken court between the main library and the annex.
const plan=projected([
  [-60.1,-49.63],[-13.33,-60.6],[-13.38,-64.61],[-20.93,-66.21],[-22.68,-66.87],[-25.33,-68.89],
  [-26.08,-70.19],[-26.34,-71.59],[-26.08,-72.99],[-25.33,-74.29],[-22.68,-76.31],[-18.99,-77.38],
  [-14.93,-77.38],[-12.99,-76.97],[-9.75,-75.4],[-7.62,-73.36],[8.89,-73.36],[8.89,-64.1],
  [11.07,-57.02],[15.65,-61.12],[16.82,-61.65],[19.38,-61.65],[22.34,-60.3],[25.3,-61.65],
  [26.58,-61.83],[29.03,-61.12],[29.96,-60.28],[30.58,-59.2],[30.79,-58],[29.94,-53.19],
  [34.44,-53.83],[35.72,-53.65],[37.82,-52.28],[38.44,-51.2],[39.22,-46.79],[44.89,-46.79],
  [36.15,-22.6],[41.13,-22.5],[41.53,-22.11],[39.47,22.21],[-37.07,23.13],[-36.95,-12.05],
  [-36.52,-12.48],[-23.63,-10.38],[-23.63,-22.29],[-29.96,-22.29],[-29.96,-26.75],[-54.8,-26.65],
]);
const facade=civicGlass({seed:890918470,base:[79,125,142],occupancy:.32,rough:.22,metal:.17});
const {b,day,night,glass,lit,wrap}=facade,coll=[],plat=[],viewColl=[];
const ivory=0xf8f6ec,white=0xfdfbf6,pale=0xe2e4df,shadow=0x9daeb3,ink=0x284451;
const steel=0x667983,tin=0xb6c2c7,glassBlue=0x749aa8,stone=0xcac3b5,grit=0x959992;
const grass=0x8b965a,soil=0x826646,wood=0xb4804c,copper=0xb07145,slate=0x39434c;
const box=(...a)=>addBox(b,...a),beam=(a,d,r,c)=>addStrut(b,a,d,r,c);
const quad=(P,c)=>b.pushQuad(0,...P,c),cap=(P,y,h,c)=>prism(b,P,y,h,c,{bottom:true});
const at=([u,v],y)=>[u,y,v],mix=(p,q,t)=>p.map((a,i)=>a+(q[i]-a)*t);
const pole=(u,v,y,h,r,R,c,n=12)=>addPolyFrustum(b,{cx:u,cz:v,y0:y,y1:h,r0:r,r1:R,hex:c,sides:n});
const north=u=>-22.622+.018916*u;
const south=u=>22.46-(u+36.4)*.0121;
const northPane=(a,d,y,h,g=0)=>[[d,y,north(d)-g],[a,y,north(a)-g],[a,h,north(a)-g],[d,h,north(d)-g]];

// The lending hall has a tall timber book wall. Reserve part of the
// existing glazing maps for the shelves, lights and inclined stair.
// The gaps between books and the frame lines are the same at night.
const random=mulberry32(890918471);
const spines=[[159,88,54],[214,192,143],[119,150,142],[215,212,195],[109,120,149],[180,141,83]];
for(let j=0;j<24;j++){
  for(let i=0;i<256;){
    const width=1+Math.floor(random()*2),height=5+Math.floor(random()*4);
    const col=spines[Math.floor(random()*spines.length)],light=.62+.31*random();
    for(let k=0;k<width&&i<256;k++,i++)for(let v=0;v<10;v++){
      const y=j*10+v,p=4*((511-y)*512+i);
      const band=i%32<2||v===0;
      const stringer=Math.abs(y-56-Math.abs(i-128)*.97);
      const stair=stringer<7||(stringer<19&&i%6<2);
      const led=v===9&&!band;
      const hue=stair?[40,59,70]:band?[151,97,61]:led?[227,191,137]:v<=height?col:[69,64,49];
      const glint=.35+.19*(y/240)+.035*Math.sin(i*.32);
      for(let n=0;n<3;n++){
        const reflection=[67,126,159][n];
        day.data[p+n]=Math.round(hue[n]*(1-glint)*light+reflection*glint);
        night.data[p+n]=Math.round(hue[n]*(stair?.13:led?.98:light*.69));
      }
    }
  }
}

// The long edge across the plaza steps back under the eaves. A second
// line of doors sits between the book wall and the theatre connection.
const base=[[-20.39,north(-20.39)+2.31],[32.16,north(32.16)+2.31],[30.51,19.26],
  [-34.9,20.04],[-34.22,-10.07],[-21.64,-8.43]];
prism(b,base,skirt,-1.54,grit);
wrap(base,-1.54,11.21,3,{floor:29,pitch:1.47});
viewColl.push(coll.length);
coll.push({pts:base,h:11.21});
const entrance=rect(-5.73,8.13,-22.55,-18.73);
prism(b,entrance,skirt,deck-.51,ink);
viewColl.push(coll.length);
coll.push({pts:entrance,h:deck-.51});
const back=(u,U,y,h,v)=>[[U,y,v],[u,y,v],[u,h,v],[U,h,v]];
for(const u of [-2.68,1.2,5.08]){
  for(const d of [-1,1]){
    const v=u+d*.88;
    lit(back(v-.847,v+.847,.836,4.08,-22.584),'lobby');
    glass(back(v-.758,v+.758,1.02,4.01,-22.611),1,1,52+(d+1),36);
    box(v-.809,v+.809,2.17,2.27,-22.65,-22.62,shadow);
    box(u+d*.17-.036,u+d*.17+.036,1.72,2.48,-22.73,-22.64,tin);
  }
  box(u-1.86,u-1.74,.66,4.19,-22.75,-22.56,white);
  box(u+1.74,u+1.86,.66,4.19,-22.75,-22.56,white);
  lit(back(u-1.71,u+1.71,4.21,5.49,-22.594),'frost');
}
box(-5.56,7.96,4.26,5.42,-22.83,-22.58,slate);
const title={pushQuad:(_,a,d,c,e)=>lit([a,d,c,e].map(([u,y,v])=>[1.2-u,y,-22.83-v]),'white')};
letters(title,'충남도서관',{x:0,y:4.48,z:.04,h:.768,track:.159,depth:.028,weight:.085});
box(-6.23,8.57,5.69,6.09,-25.43,-19.86,pale);
viewColl.push(coll.length);
coll.push({pts:rect(-6.23,8.57,-25.43,-19.86),low:5.69,h:6.09});
for(let i=0;i<8;i++){
  const a=-5.71+i*1.82;
  quad([[a,5.676,-24.93],[a,5.676,-22.64],[a+.092,5.676,-22.64],[a+.092,5.676,-24.93]],steel);
  lit([[a+.26,5.665,-24.91],[a+.34,5.665,-24.91],[a+.34,5.665,-22.89],[a+.26,5.665,-22.89]],'warm');
}

// A continuous soffit turns upwards at the east end. The high end
// leans back towards the roof. Use the same two folds on both faces.
const eaves=22.43,heel=6.07,knee=14.81;
const east=(t,y)=>40.85-2.02*t-2.24*Math.max(0,y-knee)/(eaves-knee);
const fold=(t,y)=>21.17-1.12*t+(east(t,knee)-21.17+1.12*t)*(y-heel)/(knee-heel);
const edge=(u,t)=>north(u)*(1-t)+south(u)*t;
const P=(u,t,y)=>[u,y,edge(u,t)],toe=(t,y)=>P(fold(t,y),t,y),lip=(t,y)=>P(east(t,y),t,y);
const highPlan=[[-22.06,-23.04],[east(0,eaves),north(east(0,eaves))],
  [east(1,eaves),south(east(1,eaves))],[-23.14,1.16]];
const shelfEdge=(t,y)=>mix(at(highPlan[3],y),at(highPlan[2],y),t);
cap(highPlan,eaves-.78,eaves,ivory);
flat(b,inset(highPlan,-.49),eaves+.031,0xd3d5d1);
parapet(b,inset(highPlan,-.083),eaves,.41,pale,{t:.234,copeHex:white});
coll.push({pts:highPlan,low:eaves-.78,h:eaves+.41});
for(let j=0;j<19;j++){
  const t=j/19,T=(j+1)/19;
  quad([toe(t,heel),toe(T,heel),toe(T,knee),toe(t,knee)],j%3?ivory:pale);
  quad([lip(t,knee),lip(T,knee),lip(T,eaves),lip(t,eaves)],ivory);
  beam(toe(t,heel),toe(t,knee),.017,shadow);
  beam(lip(t,knee),lip(t,eaves),.016,tin);
  beam(lip(t,knee),lip(T,knee),.036,pale);
  beam(lip(t,eaves),lip(T,eaves),.047,white);
  for(const y of [18.04,20.4])beam(lip(t,y),lip(T,y),.012,tin);
}
// Follow the soffit and the setback at the top with distinct collision
// bands. The area under the overhang stays open below its own ceiling.
for(let i=0;i<10;i++){
  const y=heel+(knee-heel)*i/10;
  const U=fold(0,y),V=fold(1,y);
  const a=fold(0,y+(knee-heel)/10),d=fold(1,y+(knee-heel)/10);
  coll.push({pts:[[U,north(U)],[a,north(a)],[d,south(d)],[V,south(V)]],low:y,h:i<9?eaves:18.16});
}
const eastSign={pushQuad:(_,a,d,c,e)=>{
  const bend=([u,y,v])=>{
    const p=lip(.807-u/43.4,y);
    return [p[0]+v,p[1],p[2]];
  };
  quad([a,d,c,e].map(bend),ink);
}};
letters(eastSign,'충남도서관',{x:0,y:18.34,z:.088,h:1.17,track:.22,weight:.109,depth:.047});

// North elevation. A rectangular reading room projects across the
// windows. Behind it, keep the diagonal sightline into the book wall.
const recess=1.31;
function frame(Q,c,d=recess){
  const A=Q.map(([u,y])=>[u,y,north(u)]),D=A.map(([u,y,v])=>[u,y,v+d]);
  quad(A,c);
  for(let j=0;j<4;j++){
    const k=(j+1)%4;
    quad([A[j],D[j],D[k],A[k]],j%2?pale:c);
  }
}
frame([[-22.06,eaves],[-22.06,heel],[-15.94,heel],[-15.94,eaves]],ivory,4.1);
frame([[-15.94,7.64],[-15.94,heel],[21.17,heel],[20.84,7.64]],pale,3.83);
frame([[20.84,7.64],[21.17,heel],[40.85,knee],[37.03,15.36]],ivory);
frame([[37.03,15.36],[40.85,knee],[38.61,eaves],[35.58,20.78]],ivory);
frame([[-15.94,eaves],[-15.94,20.78],[35.58,20.78],[38.61,eaves]],white);
const northWall=[[-22.06,north(-22.06)],[21.17,north(21.17)],[20.05,south(20.05)],[-23.24,1.16]];
viewColl.push(coll.length);
coll.push({pts:northWall,low:heel,h:eaves-.12});
const sill=u=>u<=20.84?7.64:7.64+(u-20.84)*(15.36-7.64)/16.19;
const upright=(u,y)=>[u,y,north(u)+recess-.13];
for(let j=0;j<32;j++){
  const a=-15.94+j*1.61,d=a+1.61;
  const A=sill(a),D=sill(d);
  glass([upright(d,D),upright(a,A),upright(a,20.84),upright(d,20.84)],1,3,j,27);
  beam(upright(a,A),upright(a,20.83),.061,ink);
  for(let k=0;k<15;k++){
    const y=7.67+k*.934;
    if(y<=D)continue;
    // Clip the two end bays to the edges of the timber book wall.
    if(a< -10.04)quad(northPane(a,Math.min(d,-10.04),y-.025,y+.025,-1.12),ink);
    if(d>20.75)quad(northPane(Math.max(20.75,a),d,y-.025,y+.025,-1.12),ink);
  }
}
glass([[37.03,15.36,north(37.03)+1.17],upright(35.57,sill(35.57)),
  upright(35.57,20.82),[35.66,20.82,north(35.66)+1.17]],1,2,31,27);
for(const [a,d] of [[-10.04,6.04],[6.07,20.75]]){
  glass(northPane(a,d,7.69,20.76,-1.12),32,20,0,0);
  for(let j=0;j<=9;j++){
    const u=a+(d-a)*j/9;
    quad(northPane(u-.061,u+.061,7.7,20.77,-1.06),ink);
  }
  for(let j=0;j<10;j++){
    const y=8.24+j*1.31;
    quad(northPane(a,d,y,y+.067,-1.042),steel);
    if(j%3===2)lit(northPane(a,d,y+.09,y+.132,-1.04),'warm');
  }
}
const room=rect(-16.76,5.86,-23.38,-20.71);
cap(room,9.77,16.96,ivory);
coll.push({pts:room,low:9.77,h:16.96});
glass(back(-15.93,-8.64,10.69,16.18,-23.405),6,1,32,33);
for(let i=0;i<19;i++)box(-15.85+i*.384,-15.78+i*.384,10.59,16.26,-23.62,-23.39,tin);
for(let i=0;i<12;i++)box(-16.04,-8.56,10.8+i*.46,10.877+i*.46,-23.67,-23.48,shadow);
for(let j=1;j<8;j++)box(-8.44+j*1.78,-8.42+j*1.78,9.83,16.92,-23.403,-23.381,tin);

// The park side is slightly concave. The fins cover both the fixed
// panes and the smaller opening lights. Each fin ends at the fold of
// the lower beam and projects a diminishing distance towards the top.
const parkStart=-35.98,parkEnd=east(1,eaves);
const parkZ=u=>south(u)-2.11*Math.sin(Math.PI*(u-parkStart)/(parkEnd-parkStart))**2;
const parkH=u=>eaves-.000924*(parkEnd-u)*(86.7+u);
const parkLow=u=>Math.max(heel+.17,heel+(u-20.05)*(knee-heel)/18.78);
const along=(u,y,d=0)=>[u,y,parkZ(u)-d];
const bays=39;
for(let i=0;i<bays;i++){
  const a=parkStart+(parkEnd-parkStart)*i/bays,d=parkStart+(parkEnd-parkStart)*(i+1)/bays;
  const A=parkH(a),D=parkH(d),y=parkLow(a),h=parkLow(d);
  const pane=(Y,H,p,q,r)=>[along(a,Y,r),along(d,H,r),along(d,q,r),along(a,p,r)];
  glass(pane(y,h,A-.88,D-.88,1.71),1,3,(i+4)%58,23);
  for(const [l,t] of [[y,h],[y+1.13,h+1.13],[A-1.17,D-1.17]])
    quad(pane(l,t,l+.081,t+.081,1.63),ink);
  for(const Y of [7.91,8.74,11.32,12.19,12.52,13.36,15.8,16.73]){
    if(Y<h+.16||Y>A-1.36)continue;
    quad(pane(Y,Y,Y+.064,Y+.064,1.63),ink);
  }
  // Bond the face clips to the corresponding shadows under the eave.
  const fin=(u,v,c)=>{
    quad([along(u,v+.39,1.71),along(u,v+.39,.03),along(u,c-1.02,.34),along(u,c-1.02,1.71)],ivory);
    quad([along(u+.11,v+.39,1.71),along(u+.11,v+.39,.03),along(u+.11,c-1.02,.34),along(u+.11,c-1.02,1.71)],pale);
    quad([along(u,v+.39,.03),along(u+.11,v+.39,.03),along(u+.11,c-1.02,.34),along(u,c-1.02,.34)],white);
    beam(along(u,v+.39,1.59),along(u,c-1.13,1.59),.061,tin);
  };
  fin(a,y,A);
  if(i===bays-1)fin(d,h,D);
  quad(pane(A-1.14,D-1.14,A,D,0),white);
  quad([along(a,A-1.14),along(d,D-1.14),along(d,D-1.14,2.02),along(a,A-1.14,2.02)],pale);
  quad(pane(y-.15,h-.15,y+.47,h+.47,0),ivory);
  quad([along(a,y+.47),along(d,h+.47),along(d,h+.47,1.79),along(a,y+.47,1.79)],pale);
  quad([along(a,y-.15),along(d,h-.15),along(d,h-.15,2.83),along(a,y-.15,2.83)],shadow);
  if(i%2===1)lit(pane(A-.98,D-.98,A-.916,D-.916,-.019),'warm');
  if(i%4===0)beam(along(a,A-1.14),along(a,A),.014,tin);
  const inner=u=>u< -23.14?-9.93:1.16+(u+23.14)/(parkEnd+23.14)*(south(parkEnd)-1.16);
  const terrace=(u,Y,v)=>[u,Y,parkZ(u)*(1-v)+inner(u)*v];
  for(const [l,r,c] of [[0,.09,pale],[.09,.18,stone],[.18,.81,0xa79a75],[.81,1,pale]]){
    quad([terrace(a,A,l),terrace(d,D,l),terrace(d,D,r),terrace(a,A,r)],c);
  }
  if(i%3===0){
    const u=i+3<bays?d+2*(d-a):parkEnd;
    const P=[[a,parkZ(a)-2.05],[a,parkZ(a)],[u,parkZ(u)],[u,parkZ(u)-2.05]];
    coll.push({pts:P,low:y-.15,h:parkH(u)});
  }
}
// Close the eastern white return and the west face of the stepped roof.
quad([toe(1,heel),lip(1,knee),along(parkEnd,parkLow(parkEnd)+.48),along(20.05,heel+.55)],ivory);
quad([lip(1,knee),lip(1,eaves),along(parkEnd,eaves-1.14),along(parkEnd,parkLow(parkEnd))],ivory);
for(const [u,y,z0,z1] of [[parkStart,parkH(parkStart),-10.08,south(parkStart)],[-22.66,eaves,-22.99,1.23]]){
  const wall=(v,V,h,H,r=0)=>[[u-r,h,v],[u-r,h,V],[u-r,H,V],[u-r,H,v]];
  // At the park corner the first projecting fin closes the last
  // 1.71 m. Butt the west glass against the back of that fin.
  const jamb=u===parkStart?parkZ(u)-1.71:z1;
  glass(wall(z0,jamb,6.13,y-.81),14,3,38,32);
  for(const H of [6.13,10.66,14.8,y-1.22])
    quad(wall(z0,z1,H,H+.24,.12),pale);
  for(let i=0;i<13;i++){
    const v=z0+(z1-z0)*i/13;
    box(u-.24,u+.12,6.24,y-.94,v,v+.11,ivory);
  }
  box(u-.31,u+.75,y-1,y,z0,z1,ivory);
  coll.push({pts:rect(u-.31,u+1.92,z0,z1),low:6.12,h:y});
}
const wing=[[-35.76,-11.69],[-23.04,-9.61],[-22.7,17.65],[-35.91,19.42]];
prism(b,wing,heel,18.16,pale,{top:false});
coll.push({pts:wing,low:heel,h:18.16});
// The clerestory closes where the park roof meets the underside
// of the white fascia. Flash the last triangular opening in metal.
const lintel=eaves-.78;
for(let i=0;i<28;i++){
  const t=i/28,T=(i+1)/28,u=shelfEdge(t,0)[0],U=shelfEdge(T,0)[0];
  const y=parkH(u),h=parkH(U);
  if(y>=lintel)break;
  const A=shelfEdge(t,y),D=shelfEdge(T,h),B=shelfEdge(t,lintel);
  if(h<lintel)glass([A,D,shelfEdge(T,lintel),B],1,1,i,31);
  else b.pushTri(0,A,mix(A,D,(lintel-y)/(h-y)),B,shadow);
  beam(A,B,.068,steel);
}

// The lower garden building sits just across the passage. The long
// north canopy covers a second walk to the drop-off loop.
const annexH=8.31;
prism(b,annex,skirt,1.38,grit);
wrap(annex,1.38,annexH-.73,1,{pitch:1.37,floor:31});
cap(inset(annex,.29),annexH-.73,annexH,pale);
parapet(b,annex,annexH,.48,ivory,{t:.23});
flat(b,inset(annex,-.53),annexH+.03,grass);
coll.push({pts:annex,h:annexH+.48});
for(const j of annex.keys()){
  const p=outward(annex),{at,L}=wallFrame(p[j],p[(j+1)%p.length]);
  const n=Math.round(L/2.38);
  for(let i=0;i<n;i++){
    const u=L*i/n,v=L*(i+1)/n;
    const part=(u,v,y,h,d)=>[at(v,y,d),at(u,y,d),at(u,h,d),at(v,h,d)];
    if(i%6<3&&!(j===2&&i<7))
      quad(part(u+.021,v-.021,1.41,annexH-.72,.09),i%2?0x94483b:0x843e36);
    else
      quad(part(u+.021,v-.021,6.82,annexH-.72,.09),0x9c5241);
    beam(at(u,1.43,.13),at(u,annexH-.73,.13),.075,0x672f28);
  }
}
// The canopy passes over the breezeway. Keep headroom under both arms.
const arms=[
  [[-20.3,-28.05],[-7.21,-29],[-1.59,-25.37],[-1.59,-20.32],[-20.32,-21.22]],
  [[-18.27,-58.71],[-10.58,-60.06],[-4.69,-27.04],[-13.42,-26.83]],
];
for(const P of arms){
  cap(P,5.82,7.78,ivory);
  flat(b,inset(P,-.144),7.8,shadow);
  parapet(b,P,7.78,.23,white,{t:.16});
  coll.push({pts:P,low:5.82,h:8.01});
}
for(const [j,v] of [-30.2,-42.8,-55.4].entries()){
  const u=-9.72-j*2.27;
  pole(u,v,skirt,5.84,.31,.28,white,12);
  for(const side of [-1,1])beam([u,3.45,v],[u+side*1.84,5.83,v],.18,ivory);
  coll.push({pts:ellipse(u,v,.32,.32,10),h:5.83},
    {pts:rect(u-1.92,u+1.92,v-.25,v+.25),low:3.51,h:5.82});
}
for(let j=0;j<12;j++){
  const v=-29.22-2.51*j,u=-6.5-.452*j;
  lit([[u,5.793,v],[u+.137,5.793,v],[u-.152,5.793,v-1.61],[u-.289,5.793,v-1.61]],'warm');
}
const annexDoor=rect(-27.38,-20.17,-28.93,-27.15);
prism(b,annexDoor,skirt,5.95,slate);
coll.push({pts:annexDoor,h:5.95});
for(const u of [-25.51,-22.04]){
  lit([[u-1.6,1.68,-27.11],[u+1.6,1.68,-27.11],[u+1.6,5.54,-27.11],[u-1.6,5.54,-27.11]],'lobby');
  for(const d of [-1,0,1])box(u+d*1.58-.06,u+d*1.58+.06,1.65,5.63,-27.1,-26.97,tin);
  for(const d of [-1,1])box(u+d*.19-.03,u+d*.19+.03,2.63,3.4,-26.99,-26.87,steel);
}
box(-28.15,-19.28,5.63,6.08,-27.81,-24.53,pale);
viewColl.push(coll.length);
coll.push({pts:rect(-28.15,-19.28,-27.81,-24.53),low:5.63,h:6.08});

// Green roof with straight gravel paths on the low annex. The roof of
// the upper hall has a single plant enclosure close to its west end.
const boxes=[
  [[-54.04,-45.51],[-42.54,-48.18],[-39.27,-34.46],[-51.57,-31.85]],
  [[-41.56,-48.36],[-31.43,-51.07],[-27.88,-35.91],[-37.51,-33.63]],
  [[-30.11,-51.39],[-21.42,-53.84],[-18.26,-34.46],[-26.11,-32.43]],
];
for(const p of boxes){
  prism(b,p,annexH+.03,annexH+.19,pale,{roofHex:stone});
  flat(b,inset(p,-.86),annexH+.24,0x84924d);
}
const plant=rect(-14.48,-4.02,-12.42,-4.17);
prism(b,plant,eaves,top-.16,shadow,{roofHex:tin});
parapet(b,plant,top-.16,.16,ivory,{t:.13});
coll.push({pts:plant,low:eaves,h:top});
for(const u of [-12.93,-10.67,-8.41,-6.15]){
  // Each fan has a recessed dark disk, a metal rim and seven bars.
  // Keep the front face of the housing below all three.
  box(u-.91,u+.91,top-.15,top-.118,-11.32,-6.78,steel);
  for(const v of [-10.33,-7.86]){
    pole(u,v,top-.118,top-.08,.84,.84,ink,12);
    const off=Math.PI/12;
    parapet(b,ellipse(u,v,.84,.84,12,off,off+2*Math.PI),top-.08,.075,steel,{t:.089,copeHex:tin});
    for(let i=0;i<7;i++){
      const h=(i-3)*.19,d=Math.sqrt(.772*.772-h*h);
      beam([u+h,top-.034,v-d],[u+h,top-.034,v+d],.032,tin);
    }
  }
}
for(let j=0;j<17;j++){
  const u=-20.07+3.42*j;
  const a=1.16+(u+23.14)/(parkEnd+23.14)*(south(parkEnd)-1.16);
  beam([u,eaves+.056,north(u)+.67],[u,eaves+.056,a-.72],.026,tin);
}

// The ground rises towards the park. Let the north paving enter the
// terrain at the far end. On the coarser tile the steps at the bottom
// are visible. All turning points are shared by the mesh and footpath.
function paving(P,h,dx,dz,c){
  const Q=outward(P),[a,d]=toWorld(dx,dz,ry);
  prism(b,Q,skirt,h,grit);
  quad([...Q].reverse().map(p=>at(p,h(...p))),c);
  plat.push({pts:projected(Q),slope:[h(0,0),d,0,a]});
}
function ribbon(P,h,c,k=.023){
  quad([...outward(P)].reverse().map(p=>at(p,h(...p)+k)),c);
}
const levels=[
  [-22.51,-5.86,8.27,.869],[-29,-5.86,11.12,.869],
  [-39,-6.52,12.7,.614],[-54,-6.14,11.31,-.676],[-64,-5.54,8.23,-1.676],
];
for(let i=1;i<levels.length;i++){
  const [v,a,d,y]=levels[i-1],[V,A,D,H]=levels[i];
  const q=(H-y)/(V-v),height=(_,t)=>y+q*(t-v);
  const P=[[a,v],[d,v],[D,V],[A,V]];
  paving(P,height,0,q,0xd1c7b8);
  for(const p of [0,.16,.58,.81,.971]){
    const w=p===0||p===.971?.029:.018;
    const band=t=>mix(P[0],P[1],t),end=t=>mix(P[3],P[2],t);
    ribbon([band(p),band(p+w),end(p+w),end(p)],height,p===.58?grit:stone);
  }
  const n=Math.ceil((v-V)/1.51);
  for(let j=0;j<n;j++){
    const p=mix(P[0],P[3],(j+.5)/n),d=mix(P[1],P[2],(j+.5)/n);
    beam(at(p,height(...p)+.014),at(d,height(...d)+.014),.016,grit);
  }
  ribbon(rect(1.01,1.39,V,v),height,0xddaa4b,.046);
  for(const u of [-2.68,1.2,5.08]){
    if(i===1){
      ribbon(rect(u-1.52,u+1.52,-23.72,-23.32),height,0xe0ad48,.053);
      for(const side of [-1,1])
        ribbon(rect(u+side*1.63-.046,u+side*1.63+.046,V,v),height,steel,.059);
    }
  }
}
for(let i=0;i<15;i++){
  const v=-64-.58*i,h=-1.676-(i+1)*.152;
  const P=rect(-5.54,8.23,v-.58,v);
  prism(b,P,skirt,h,stone,{roofHex:i%2?pale:0xcec9be});
  flat(b,rect(-5.45,8.14,v-.56,v-.49),h+.024,steel);
  plat.push({pts:projected(P),slope:[h,0,0]});
}
// Break each rail collider at changes in elevation. A constant top
// across the full stair would project through the higher terrain tile.
function guard(p,q){
  const [a,y,v]=p,[d,h,V]=q;
  const n=Math.ceil((v-V)/1.71),m=Math.ceil(Math.abs(y-h)/.23);
  for(const k of [.09,.65,1.04])beam([a,y+k,v],[d,h+k,V],.051,steel);
  for(let i=0;i<n;i++){
    const [u,Y,z]=mix(p,q,(i+.24)/n);
    beam([u,Y-.19,z],[u,Y+1.02,z],.044,tin);
  }
  for(let i=0;i<m;i++){
    const [u,Y,z]=mix(p,q,i/m),[U,H,Z]=mix(p,q,(i+1)/m);
    coll.push({pts:[[u-.06,z],[u+.06,z],[U+.06,Z],[U-.06,Z]],h:Math.max(Y,H)+1.1});
  }
}
for(const side of [1,2]){
  const walk=levels.slice(2).map(s=>[s[side]+(side===1?.23:-.22),s[3],s[0]]);
  walk.push([walk[2][0],-3.956,-72.7]);
  for(let j=1;j<walk.length;j++)guard(walk[j-1],walk[j]);
}
// The western approach turns across the open passage. Leave the
// crossing clear of the canopy legs and the edge of the reading room.
for(const [u,U,y,H] of [[-5.86,-18.67,.869,1.654],[-18.67,-29.3,1.654,1.654]]){
  const q=(H-y)/(U-u),h=x=>y+(x-u)*q;
  const P=rect(U,u,-27.37,-22.95);
  paving(P,h,q,0,stone);
  for(const v of [-27.16,-23.24])ribbon(rect(U,u,v,v+.16),h,steel);
  ribbon(rect(U,u,-25.34,-24.96),h,0xdaa348);
  for(let i=0;i<11;i++){
    const p=u+(U-u)*(i+.5)/11;
    beam([p,h(p)+.016,-27.36],[p,h(p)+.016,-22.95],.023,grit);
  }
}
ribbon(rect(-5.86,1.37,-25.34,-24.96),()=>.869,0xdaa348,.051);
ribbon(rect(-23.94,-23.58,-27.07,-24.96),()=>1.654,0xdaa348,.044);

// The letter seats stand off the main path in front of the reading
// hall. The middle counter is open, including the reveals on the rim.
const pad=[[11.12,-29],[29.08,-29],[29.08,-39],[12.7,-39]];
const patio=(_,v)=>.869+(v+29)*.0255;
paving(pad,patio,0,.0255,stone);
for(let j=0;j<12;j++){
  const u=12.97+j*1.34;
  ribbon(rect(u,u+1.273,-38.97,-29.04),patio,j%3?0xd4cdbe:0xc4baa7);
}
for(let j=0;j<8;j++){
  const v=-38.5+1.29*j;
  ribbon(rect(12.97,28.99,v,v+.022),patio,grit,.04);
}
const relief={pushQuad:(_,a,d,c,e)=>{
  const side=Math.abs(a[2]-c[2])>.17;
  quad([a,d,c,e],side?0xd5ad62:ivory);
}};
for(const [u,text] of [[26.31,'L'],[18.59,'V'],[14.96,'E']]){
  for(const depth of [.01,.67])
    letters(relief,text,{x:u,y:.775,z:-34.02,h:2.96,dir:[-1,0],weight:.109,depth});
  coll.push({pts:rect(u-1.44,u+1.44,-34.69,-34.02),h:3.74});
}
const loop=(r,a,v)=>[22.41+r*Math.cos(a),2.26+r*Math.sin(a),v];
for(let j=0;j<32;j++){
  const a=Math.PI*j/16,d=Math.PI*(j+1)/16;
  for(const v of [-34.69,-34.02])
    quad([loop(1.51,a,v),loop(1.51,d,v),loop(1.18,d,v),loop(1.18,a,v)],ivory);
  for(const r of [1.51,1.18])
    quad([loop(r,a,-34.69),loop(r,a,-34.02),loop(r,d,-34.02),loop(r,d,-34.69)],
      r>1.4?pale:0x6695a2);
}
coll.push({pts:rect(20.89,23.93,-34.69,-34.02),h:3.78});
box(12.99,28.43,.673,.799,-34.81,-33.91,pale);
for(let i=0;i<3;i++){
  const u=14.93+5.01*i;
  addParkBench(b,{x:u,z:-38.24,y:.662,length:2.78,style:'granite'});
  coll.push({pts:rect(u-1.39,u+1.39,-38.58,-37.9),h:1.41});
}
// Stone kerbs retain two terraces towards the street. Leave space for
// sunlight to reach the low planting along the outer ring.
function bed(P,h,c=grass){
  prism(b,P,skirt,h,grit,{roofHex:pale});
  flat(b,inset(P,-.234),h+.028,c);
  coll.push({pts:P,h:h+.048});
}
function gardenTree(x,z,y,scale,seed,pine){
  const tree=pine?addKoreanPine:addZelkovaTree;
  tree(b,{x,z,y,scale,detail:'low',seed});
  const r=(pine?.23:.39)*scale;
  coll.push({pts:rect(x-r,x+r,z-r,z+r),h:y+scale*3.9});
}
const beds=[
  [[[29.07,-29],[33.42,-29],[35.31,-38.97],[29.07,-39]],1.09],
  [[[33.42,-29],[37.76,-29],[43.95,-46.13],[30.04,-46.13],[29.07,-39],[35.31,-38.97]],.14],
  [[[11.12,-29],[29.08,-29],[29.8,-23.36],[9.64,-23.41]],1.16],
];
for(const [P,h] of beds)bed(P,h);
for(const [j,[u,v,y,s,pine]] of [
  [31.38,-31.51,1.12,1.19,true],[32.57,-36.61,1.12,.86,false],
  [26.88,-25.96,1.19,1.01,false],[11.87,-25.86,1.19,.84,true],
  [41.29,-44.01,.17,1.63,true],
].entries())gardenTree(u,v,y,s,j+173,pine);
for(let j=0;j<13;j++)
  addBlob(b,{x:36.58+.32*j,z:-31.02-j,y:.71,rx:1.44,ry:.95,rz:1.38,hex:0x66834e,seed:j+58,sub:0});
const island=ellipse(-16.96,-71.59,8.71,5.27,28);
bed(island,1.33);
gardenTree(-16.61,-71.98,1.36,1.65,172,true);
for(let j=0;j<11;j++){
  const a=Math.PI*.093*j;
  addBlob(b,{x:-16.96+6.49*Math.cos(a),z:-71.59+3.77*Math.sin(a),y:1.9,
    rx:1.19,ry:.84,rz:1.04,hex:j%2?0x718046:0x546942,sub:0,seed:j*31});
}

// The plaza drops towards the street. Split the wide stairs into two
// flights. A planted edge separates them from the shallower approach.
let run=-39,lawnHeight=.614;
function riser(w,y,j){
  const v=run-w,Q=rect(14.71,29.07,v,run);
  prism(b,Q,skirt,y,grit,{roofHex:j%2?0xcac3b4:0xd7cfc3});
  flat(b,rect(14.74,29.04,v+.038,v+.112),y+.017,shadow);
  plat.push({pts:projected(Q),slope:[y,0,0]});
  run=v;
}
for(let j=0;j<26;j++){
  if(j===13)riser(1.71,lawnHeight,j);
  lawnHeight-=.154;
  riser(.475,lawnHeight,j);
}
for(const u of [14.98,28.82]){
  const turns=[[-39,.614],[-45.175,-1.388],[-46.885,-1.388],[-53.06,-3.39]];
  for(let j=1;j<turns.length;j++){
    const [v,y]=turns[j-1],[V,h]=turns[j];
    for(const k of [.55,1.04])
      beam([u,y+k,v],[u,h+k,V],.044,steel);
    const n=Math.ceil((v-V)/1.41);
    for(let i=0;i<n;i++){
      const p=mix([u,y,v],[u,h,V],(i+.39)/n),[U,Y,W]=p;
      beam([U,Y-.22,W],[U,Y+1.04,W],.042,tin);
    }
    coll.push({pts:rect(u-.065,u+.065,V,v),h:y+1.09});
  }
}
for(let i=0;i<9;i++){
  const v=-39-i*1.562,V=v-1.562;
  const side=v=>12.7+(v+39)*1.39/15,h=.996-i*.134;
  bed([[side(v),v],[14.71,v],[14.71,V],[side(V),V]],h);
  addBlob(b,{x:(side(v)+14.71)*.5,z:v-.76,y:h+.43,rx:.93,ry:.86,rz:.99,
    hex:i%3?0x657d44:0x476741,seed:i+9,sub:0});
}
for(const [x,z,y,s] of [[34.44,-50,-.24,1.19],[18.1,-58,-.34,1.36],[26.58,-58,-.59,1.26]]){
  const P=ellipse(x,z,3.54,3.16,20);
  bed(P,y);
  gardenTree(x,z,y+.03,s,Math.round(x*17),true);
}

// Keep a low rail parallel to the curved fascia around the sky garden.
// The beds step up with the sloping terrace, leaving a path on both sides.
for(let j=0;j<20;j++){
  const a=-35.54+j*2.67,d=a+2.67;
  const A=parkH(a),D=parkH(d);
  const p=along(a,A,.48),q=along(d,D,.48);
  for(const h of [.52,1.13])beam([a,A+h,p[2]],[d,D+h,q[2]],.038,steel);
  beam(p,[a,A+1.14,p[2]],.056,tin);
  if(j===19)beam(q,[d,D+1.14,q[2]],.056,tin);
  const Q=[[a,p[2]-.08],[d,q[2]-.08],[d,q[2]+.08],[a,p[2]+.08]];
  coll.push({pts:Q,low:Math.min(A,D),h:Math.max(A,D)+1.14});
}
for(let j=0;j<9;j++){
  const u=-31.86+4.17*j,v=parkZ(u)-5.32,y=parkH(u);
  const P=rect(u-1.68,u+1.68,v-1.16,v+1.16);
  prism(b,P,y-.22,y+.41,stone,{roofHex:soil});
  flat(b,inset(P,-.17),y+.43,grass);
  coll.push({pts:P,low:y,h:y+.44});
  for(let k=0;k<3;k++)
    addBlob(b,{x:u+(k-1)*.94,z:v,y:y+.64,rx:.91,ry:.55,rz:.87,
      seed:727+4*j+k,hex:(j+k)%3?0x4a7548:0x829644,sub:0});
}
for(let j=0;j<14;j++){
  const u=-33.41+2.56*j,v=parkZ(u)-1.81,h=parkH(u);
  box(u-.09,u+.09,h-.13,h+.59,v-.09,v+.09,steel);
  lit([[u-.093,h+.38,v+.095],[u+.093,h+.38,v+.095],[u+.093,h+.53,v+.095],[u-.093,h+.53,v+.095]],'warm');
}
// Fill the gap between the stepped western wing and the diagonal roof.
const returnWall=[[-35.98,-10.08],[-23.13,-10.03],[-23.13,2.34],[-35.98,2.34]];
prism(b,returnWall,17.97,u=>parkH(u),pale);
for(let j=0;j<12;j++){
  const u=-35.95+1.069*j,v=u+1.069;
  quad([[u,parkH(u),-10.08],[v,parkH(v),-10.08],[v,parkH(v),2.34],[u,parkH(u),2.34]],stone);
}
for(const v of [-5.99,-3.74,-1.49]){
  box(-33.45,-26.21,18.67,19.49,v,v+1.41,tin);
  box(-33.18,-26.48,19.49,19.56,v+.23,v+1.16,glassBlue);
  for(let j=1;j<7;j++){
    const u=-33.18+.957*j;
    box(u,u+.07,19.56,19.61,v+.23,v+1.16,white);
  }
  coll.push({pts:rect(-33.45,-26.21,v,v+1.41),low:18.67,h:19.61});
}

const far=[
  farBox(-2.1,.83,63.51,38.92,skirt,11.21-skirt,'#8ba6ad',ry),
  farBox(-.57,9.03,69.63,22.87,heel,12.71,'#dae4df',ry),
  farBox(-2.03,-11.29,39.95,22.54,heel,eaves-heel,'#7499a5',ry),
  farBox(23.41,-3.35,11.81,36.7,9.51,eaves-9.51,'#9cbbc3',ry),
  farBox(32.95,-.47,10.21,41.51,13.58,eaves-13.58,'#eaeae3',ry),
  farBox(-4.25,-22.37,24.51,2.01,9.77,7.19,'#f5f3ea',ry),
  farBox(-9.25,-8.3,10.46,8.25,eaves,top-eaves,'#9aadb4',ry),
  farBox(-35.34,-40.46,41.23,26.15,skirt,annexH-skirt,'#936957',ry,.173),
  farBox(-11.81,-42.18,8.31,33.37,5.82,2.19,'#f0eee4',ry,.176),
];
const name='충남도서관';
// Keep the name board in front of the overhead glazing.
const viewWalls=[
  [-5.56,7.96,-22.9,-22.55,4.26,5.42],
  [-27.38,-20.17,-27.15,-26.87,1.65,5.95],
];
await writeOffice({id:'hongseong-library',name,title:'Chungnam Library, Hongseong',
  gu:'충남 홍성군',x,z,top,deck,dem:40.81,ry,groundOffset:[...toWorld(1.2,-22.6,ry),0],
  treeOffset:toWorld(-4,-36,ry),treeRadius:47,
  plan,coll,plat,viewColl,viewWalls,far,excludeYards:true,preserveYardRows:true,
  walls:far.map(()=>0),radius:101,...facade,glassShadow:true,shareVertices:true,
  notes:'Original model and window maps by scripts/gen-hongseong-library.mjs. OpenStreetMap contributors (ODbL), ways 890918470 and 890918471. Architectural details, heights and landscaping estimated. See audit/regional-landmarks/hongseong-library.md.'});

// The entrance circle is centred on the drive between the two wings.
// Follow the other three elevations without clearing Hongye Park.
clearLandmarkTrees({name,x,z,ry},[
  [-50,-39.9,15,'별관 서쪽'],[-25.4,10.8,16.62,'본관 서쪽'],
  [-12.45,8.82,17.38,'공원 쪽 서편'],[7.42,9.88,16.28,'공원 쪽 중앙'],
  [24.89,7.92,17.06,'공원 쪽 동편'],[32.67,16.34,9.31,'남동쪽 모서리'],
  [29.65,-11.31,15.73,'본관 동쪽']
]);
