// Health Insurance Review and Assessment Service, Wonju. Both buildings
// share a glazed link across the stream. The triangular tower is distinct
// from the neighbouring National Health Insurance Service headquarters.
// Building outlines from OpenStreetMap contributors (ODbL), ways
// 469930243, 1104431377, 1104431401 and 1104431402. See the site notes.
import {CatmullRomCurve3,Vector3} from 'three';
import {addBox,addStrut,addPolyFrustum,addBlob,addZelkovaTree} from './lib/heritage-park-kit.mjs';
import {ellipse,farBox,flat,inset,letters,outward,parapet,prism,rect,toWorld,wallFrame} from './lib/modern-kit.mjs';
import {civicGlass} from './lib/civic-glass.mjs';
import {clearLandmarkTrees} from './lib/landmark-tree-clear.mjs';
import {writeOffice} from './lib/songdo-office.mjs';

const x=88471,z=27078,ry=-.15572,deck=14.2,top=125,skirt=-14.5;
const site=[
  [-44.26,23.31],[-59.17,21.86],[-60.27,21.39],[-61.23,20.18],[-61.58,18.37],[-61.42,15.97],
  [-70.12,-0.41],[-71.29,-2.68],[-70.99,-3.58],[-69.88,-4.0],[-14.5,-11.45],[-15.69,-15.03],
  [-57.28,-14.98],[-57.88,-29.23],[-58.67,-39.1],[-46.91,-38.7],[-31.38,-35.38],[-31.49,-41.12],
  [-23.27,-40.16],[5.17,-29.39],[5.4,-27.13],[7.9,-27.04],[14.66,-27.56],[18.44,-28.6],
  [26.12,-35.26],[43.29,-39.95],[49.48,-39.03],[55.81,-35.04],[62.52,-28.53],[68.25,-19.79],
  [70.17,-12.71],[62.89,2.53],[60.1,4.28],[67.26,20.05],[66.08,22.38],[55.2,26.01],
  [46.54,28.89],[44.22,28.07],[44.09,27.59],[39.77,12.31],[31.18,15.15],[30.47,32.01],
  [29.81,34.7],[26.74,36.12],[1.76,35.93],[0.23,34.05],[8.7,12.89],[10.99,12.67],
  [9.1,6.99],[-15.1,24.49],[-21.36,26.87],[-44.35,25.0],
];
const tower=[
  [19.53,-28.94],[17.38,-24.97],[12.3,-6.52],[11.21,10.64],[12.14,13.48],[13.16,15.33],
  [15.76,16.54],[30.45,14.64],[51.78,7.34],[57.35,4.28],[58.45,1.54],[57.44,-1.29],
  [54.95,-5.41],[26.71,-31.71],[22.29,-31.29],
];
const south=[
  [-26.09,92.15],[-33.51,120.44],[-12.75,139.74],[-31.53,220.47],[-3.99,226.89],[8.49,173.31],
  [23.39,169.57],[40.21,164.71],[58.2,223.45],[78.4,215.38],[77.13,186.8],[66.26,154.47],
  [78.52,146.93],[80.23,144.81],[80.62,142.57],[79.89,138.98],[59.86,114.0],[60.23,106.12],
  [59.01,92.65],[31.1,95.17],[32.27,108.12],[25.01,132.06],[19.9,126.35],[16.35,126.33],
  [13.53,127.35],[18.44,103.68],[17.32,90.43],[6.17,87.51],[2.96,99.77],
];
const offices=[
  [-7.93,137.38],[11.35,140.77],[10.6,146.31],[13.63,148.41],[51.2,135.6],[34.72,120.44],
  [39.29,98.57],[41.07,96.95],[42.82,96.94],[59.86,114.0],[79.89,138.98],[80.62,142.57],
  [80.23,144.81],[78.52,146.93],[66.26,154.47],[52.15,160.09],[40.21,164.71],[23.39,169.57],
  [8.49,173.31],[-7.67,175.58],[-11.88,173.83],[-13.46,169.87],
];
const projected=P=>P.map(p=>toWorld(...p,ry).map(t=>+t.toFixed(4)));
// The two sites have separate courtyards. Follow the west stair and
// the bridge piers closely to keep the bank between the buildings open.
const plan=projected([
  [-114.62,-15.53],[-59.9,-15.15],[-60.49,-29.07],[-61.51,-41.81],[-46.59,-41.3],
  [-34.05,-38.62],[-34.16,-44.06],[-22.65,-42.71],[11.03,-29.96],[25.74,-35.97],
  [43.24,-40.75],[49.76,-39.78],[56.3,-35.66],[63.12,-29.04],[68.97,-20.11],
  [71.0,-12.64],[62.33,5.35],[69.02,20.09],[67.2,23.68],[46.52,30.57],
  [42.9,29.29],[38.89,15.06],[32.96,15.75],[32.26,32.26],[31.35,35.97],
  [27.13,37.92],[22.07,37.88],[20.33,45.1],[18.1,90.42],[19.23,103.73],
  [14.7,125.54],[20.25,125.57],[24.21,130.0],[24.86,129.86],[31.48,108.04],
  [30.25,94.46],[59.4,91.83],[59.77,92.39],[61.01,106.1],[60.65,113.74],
  [80.62,138.63],[81.41,142.56],[80.96,145.14],[78.99,147.55],[67.2,154.81],
  [77.9,186.66],[79.2,215.9],[57.7,224.49],[39.69,165.67],[23.59,170.32],
  [9.15,173.95],[-3.26,227.21],[-3.66,227.77],[-32.46,221.03],[-13.61,140.0],
  [-34.38,120.69],[-26.78,91.72],[-26.28,91.29],[2.4,98.82],[5.41,87.34],
  [11.0,45.18],[10.31,37.8],[0.9,37.72],[-1.83,34.36],[4.55,18.41],
  [1.29,15.86],[-13.85,26.81],[-20.98,29.52],[-47.09,27.4],[-47.0,25.67],
  [-59.82,24.42],[-61.9,23.53],[-63.67,21.3],[-64.21,18.53],[-64.07,16.54],
  [-75.35,-4.86],[-85.97,-3.99],[-114.62,-3.99],
]);
const facade=civicGlass({seed:469930243,base:[33,82,129],occupancy:.29,rough:.21,metal:.23});
const {b,day,glass,wrap,lit}=facade,coll=[],plat=[],viewColl=[];
const white=0xf8f7ef,fog=0xd9e2e5,tin=0xa6bcc8,iron=0x627688,steel=0x80949c,coal=0x35424b;
const ink=0x163549,sky=0x4b86a6,blue=0x1a537d,ice=0x78adbb,shadow=0x3a454f;
const sand=0xd6cab6,stone=0xb8b6ae,hard=0x8a8984,grass=0x869553,soil=0x826a55;
const box=(...a)=>addBox(b,...a),quad=(P,c)=>b.pushQuad(0,...P,c);
const beam=(a,d,r,c)=>addStrut(b,a,d,r,c);
const cap=(P,y,h,c)=>prism(b,P,y,h,c,{bottom:true});
const mix=([a,v],[d,w],t)=>[a+(d-a)*t,v+(w-v)*t];
const at=([u,v],y)=>[u,y,v];
const front=(a,d,y,h,v)=>[[a,y,v],[d,y,v],[d,h,v],[a,h,v]];
const pier=(u,v,y,h,r,R,hex,n=10)=>addPolyFrustum(b,{cx:u,cz:v,r0:r,r1:R,y0:y,y1:h,sides:n,hex});
const neon={pushQuad:(_,a,d,c,e)=>lit([a,d,c,e],'white')};

// A curved seam separates two colours of glass on the west and south sides.
// The low reflection of the ridge falls across the two blue tones.
// The strongest light reaches the glazing just above the ridge. Leave
// the night map, the window frames and the occupied rooms untouched.
const eaves=115.48;
const boundary=t=>.055+.742*Math.max(0,1-t)**1.51;
for(let j=0;j<27*12;j++){
  const t=j/(27*12),edge=256*boundary(t);
  for(let i=0;i<512;i++){
    if(!(i%8)||j%12===11)continue;
    const k=4*((511-j)*512+i),light=j%12<2?.44:1;
    const silver=Math.min(1,Math.max(0,(edge-i)*.5+.5));
    const ridge=.172+.029*Math.sin(i*.049)+.011*Math.cos(i*.095)+.005*Math.sin(i*.46);
    const haze=Math.exp(-12*Math.abs(t-ridge));
    const glint=Math.max(0,1-Math.abs(i-55-23*t)/19);
    const sky=1.06-.65*t+.42*haze+.56*glint-(t<ridge?.62:0);
    const delta=[-11+77*silver+28*sky,-25+68*silver+52*sky,-7+33*silver+37*sky];
    for(let n=0;n<3;n++)
      day.data[k+n]=Math.max(0,Math.min(255,Math.round(day.data[k+n]+light*delta[n])));
  }
}
const curve=new CatmullRomCurve3(tower.map(p=>new Vector3(...at(p,0))),true);
function outline(t,d=0){
  const q=curve.getPoint(t),v=curve.getTangent(t);
  return [q.x-v.z*d,q.z+v.x*d];
}
const modules=[3,15,14,2,2,2,11,16,5,2,2,4,32,4,4];
const panels=[];
for(const [i,N] of modules.entries())
  for(let j=0;j<N;j++)panels.push((i+j/N)/modules.length);
const perimeter=panels.map(t=>outline(t));
const envelope=t=>outline(t,.078);
const ridge=([u,v])=>eaves+2.35+Math.max(0,(v+32)*.135+(22-u)*.091);
const high=Math.max(...perimeter.map(ridge));
const height=P=>eaves+(ridge(P)-eaves)*(top-.11-eaves)/(high-eaves);
prism(b,perimeter,skirt,-1.85,iron);
flat(b,perimeter,eaves,tin);
coll.push({pts:perimeter,h:eaves});
for(let i=0;i<panels.length;i++){
  const a=panels[i],d=panels[(i+1)%panels.length],p=perimeter[i],q=perimeter[(i+1)%perimeter.length];
  const band=(y,h,P=p,Q=q)=>[at(P,y),at(Q,y),at(Q,h),at(P,h)];
  const col=i<32?i:i>=38&&i<70?i-38:32+(i-32)%32;
  glass(band(-1.85,deck),1,3,col,0);
  glass(band(deck,eaves),1,24,col,3);
  const r=envelope(a),s=envelope(d);
  for(const y of [deck-.12,deck+.24,eaves-.37])quad(band(y,y+.18,r,s),ink);
  const A=height(p),D=height(q);
  glass([at(p,eaves),at(q,eaves),at(q,D),at(p,A)],1,1,32+i%32,28);
  beam(at(p,A),at(q,D),.11,iron);
  beam(at(r,eaves-.45),at(r,A),.093,i%4?iron:tin);
  if(i%3===0)beam(at(r,-3),at(r,deck+.16),.072,steel);
  if(i%2===0){
    const end=perimeter[(i+2)%panels.length];
    coll.push({pts:[p,q,end,[30,-4]],low:eaves,h:Math.max(A,D,height(end))});
  }
}
// Follow the coloured boundary on the rounded side. Use the same
// distribution of bays as the window texture, including the corner.
function skin(start,f,y,depth){
  const i=Math.floor(f),j=start+i;
  return at(outline(panels[j]+(panels[j+1]-panels[j])*(f-i),depth),y);
}
for(const start of [0,38]){
  const seam=n=>skin(start,boundary(n/27)*32,n<3?-1.85+n*5.35:deck+(n-3)*4.22,.159);
  for(let i=0;i<27;i++)beam(seam(i),seam(i+1),.136,fog);
}
// The letters follow the glass across the arc, facing the second building.
const southSign={pushQuad:(_,a,d,c,e)=>{
  const bent=([u,y,v])=>skin(38,13+u/1.35,y,v);
  lit([a,d,c,e].map(bent),'white');
}};
letters(southSign,'건강보험심사평가원',{x:0,y:111.89,z:.22,h:1.51,weight:.103,track:.267,depth:.026});
const core=rect(22.7,32.46,-13.96,-.89);
prism(b,core,eaves,eaves+2.31,steel,{roofHex:fog});
for(let i=0;i<5;i++)box(23.21,31.95,eaves+2.31,eaves+2.37,-13.47+i*2.72,-13.34+i*2.72,iron);
coll.push({pts:core,low:eaves,h:eaves+2.37});

// The two petals to the west face a narrowing court. The retaining
// storey comes out of the ground as the site falls away to the east.
const gardenHall=[...site.slice(0,11),[-4.57,-11.2],[5.7,-7.56],site[48],...site.slice(49)];
const meetingHall=[...site.slice(11,23),[12.38,-15.88],[-9.43,-14.73]];
const lobby=[[5.65,-26.94],[25.73,-35.08],...site.slice(25,33),[39.49,12.34],
  [30.49,15.44],[14.91,16.94],[9.32,12.76],[5.02,3.72]];
const east=[site[32],...site.slice(33,40)];
function petal(P,y,h,tint){
  const Q=outward(P);
  prism(b,Q,skirt,y,hard);
  wrap(Q,y,h,3,{pitch:1.63,floor:32});
  cap(inset(Q,.45),h,h+.67,white);
  // The two roof edges turn towards each other at the neck. Taper
  // the projecting lip and its brackets together on the inside corners.
  const reach=Q.map(([x,z])=>x>-32&&z>-19&&z< -7?1.235:1.83);
  const lip=inset(Q,1.83).map((p,i)=>p.map((v,j)=>
    Q[i][j]+(v-Q[i][j])*reach[i]/1.83));
  cap(lip,h+.62,h+1.01,steel);
  flat(b,inset(Q,.37),h+1.04,tin);
  parapet(b,lip,h+1.01,.34,fog,{t:.37,copeHex:white});
  coll.push({pts:Q,h},{pts:lip,low:h,h:h+1.35});
  for(let j=0;j<Q.length;j++){
    const {at,L}=wallFrame(Q[j],Q[(j+1)%Q.length]),n=Math.max(1,Math.round(L/1.69));
    const skin=(u,v,a,c,d)=>[at(v,a,d),at(u,a,d),at(u,c,d),at(v,c,d)];
    const height=(h-y)/3;
    for(let k=0;k<n;k++){
      const u=k*L/n,v=(k+1)*L/n;
      quad(skin(u,u+.135,y,h,.136),tin);
      for(let row=0;row<3;row++){
        const code=(j*7+k*3+row*5)%11;
        if(row===0&&(k%7===0||code<5))continue;
        if(code===4||code===8||code===6)continue;
        const p=y+height*row;
        quad(skin(u+.076,v-.056,p+.02,p+height-.093,.094),[fog,white,steel,tint,ice][code%5]);
      }
      if(k%4===0&&L>8){
        const overhang=reach[j]+(reach[(j+1)%Q.length]-reach[j])*u/L;
        beam(at(u,h-.26,.04),at(u,h+.65,overhang-.16),.076,iron);
        beam(at(u,y,.22),at(u,h-.23,.22),.085,fog);
      }
    }
    for(const level of [y+height,y+height*2])
      quad(skin(0,L,level-.062,level+.062,.164),iron);
    if(L>4)lit(skin(.22,L-.22,h+.11,h+.19,.472),'warm');
  }
}
petal(gardenHall,7.72,22.43,sky);
petal(meetingHall,7.84,22.69,tin);
prism(b,lobby,skirt,-3.6,stone);
wrap(lobby,-3.6,deck-.57,4,{pitch:1.46,floor:29});
cap(lobby,deck-.57,deck,steel);
viewColl.push(coll.length);
coll.push({pts:lobby,h:deck});
prism(b,east,skirt,-3.54,hard);
wrap(east,-3.54,12.93,4,{pitch:1.51,floor:30});
cap(inset(east,.81),12.93,13.61,fog);
coll.push({pts:east,h:12.93},{pts:inset(east,.81),low:12.93,h:13.61});

// Glazed return over the door at the narrow end of the court.
const neck=[[-16.12,-15.16],[-2,-15.43],[-1.02,-10.83],[-16.12,-11.25]];
prism(b,neck,skirt,7.29,steel);
wrap(neck,7.29,21.88,3,{pitch:1.43,floor:33});
cap(neck,21.88,22.53,tin);
coll.push({pts:neck,h:22.53});
const sidePanes=facade.entrance({left:139,top:32,leaves:3,slot:0,glow:.74});
const door=(u,v,y,h,w)=>[at([u,v+w],y),at([u,v+w],h),at([u,v],h),at([u,v],y)];
for(let j=0;j<3;j++){
  const v=-14.75+j*1.124;
  const [a,b,c,d]=door(-16.19,v,7.42,10.86,1.069);
  sidePanes([d,a,b,c],j);
  for(let i=0;i<5;i++){
    const z=v+.109+i*.19;
    quad(door(-16.215,z,9.47,9.57,.095),fog);
  }
  lit(door(-16.19,v,10.92,11.82,1.069),'frost');
  box(-16.3,-16.18,7.4,11.88,v-.073,v,steel);
}
box(-21.66,-15.88,12.12,12.52,-15.32,-10.58,white);
coll.push({pts:rect(-21.66,-15.88,-15.32,-10.58),low:12.12,h:12.52});
for(const h of [12.58,16.33,20.21])
  box(-16.36,-16.12,h,h+.23,-15.23,-10.42,fog);

// Roof glazing runs across the short axis of the southern petal.
for(let j=0;j<14;j++){
  const u=-52.13+j*2.76,v=-3.54-j*.298;
  const panel=[[u,v],[u+2.59,v-.29],[u+4.91,v+16.73],[u+2.32,v+17.03]];
  prism(b,panel,23.44,23.73,iron,{roofHex:blue});
  for(let k=1;k<=6;k++){
    const a=mix(panel[0],panel[3],k/7),d=mix(panel[1],panel[2],k/7);
    beam(at(a,23.77),at(d,23.77),.042,tin);
  }
  coll.push({pts:panel,low:23.44,h:23.78});
}

// On the other bank the built nine-storey addition turns around a
// sunken court. Two levels sit in the slope. The office wall above them
// turns back on itself and ends in a rounded corner facing the tower.
const base2=12.84,roof2=22.06,edge2=51.81;
prism(b,south,skirt,base2-.79,hard);
wrap(south,base2-.79,roof2-.65,2,{pitch:1.57,floor:34});
cap(south,roof2-.65,roof2,stone);
prism(b,inset(south,-.51),roof2,roof2+.04,soil,{roofHex:grass});
parapet(b,south,roof2,.56,fog,{t:.28});
coll.push({pts:south,h:roof2+.56});
const plate2=outward(offices);
// Project the drip edge past the shared outline of both storeys. A
// flush curb left two different finishes on the same sloping wall.
const sill=inset(plate2,.16);
cap(sill,roof2-.46,roof2+.19,fog);
wrap(plate2,roof2+.19,edge2,7,{pitch:1.48,floor:27});
coll.push({pts:sill,low:roof2-.46,h:roof2+.19},{pts:plate2,low:roof2+.19,h:edge2+.74});
for(let j=0;j<plate2.length;j++){
  const {at,L}=wallFrame(plate2[j],plate2[(j+1)%plate2.length]);
  const screen=(u,v,y,h,d,hex)=>quad([at(v,y,d),at(u,y,d),at(u,h,d),at(v,h,d)],hex);
  for(let row=0;row<7;row++){
    const y=roof2+4.25*row;
    screen(0,L,y,y+(row===0?1.19:.74),.075,row%2?fog:white);
    if(row===1||row===4)screen(0,L,y-.12,y-.04,.081,steel);
  }
  const n=Math.max(1,Math.round(L/1.41));
  for(let k=0;k<n;k++){
    const u=k*L/n;
    const w=Math.min(L-u,k%3===0?.42:.113);
    screen(u,u+w,roof2+.13,edge2,.12,k%3===0?white:fog);
    if(k%3===0&&L>2)
      quad([at(u,roof2,.02),at(u,roof2,.121),at(u,edge2,.121),at(u,edge2,.02)],tin);
  }
}
cap(inset(plate2,.24),edge2-.26,edge2+.17,white);
prism(b,inset(plate2,-.23),edge2+.17,edge2+.21,soil,{roofHex:grass});
parapet(b,plate2,edge2+.17,.57,white,{t:.2});
const service=[[5.84,149.14],[29.41,144.43],[31.91,156.94],[8.34,161.65]];
prism(b,service,edge2,54.33,steel,{roofHex:tin});
coll.push({pts:service,low:edge2,h:54.33});
for(let i=0;i<10;i++){
  const a=mix(service[0],service[1],(i+.5)/10),d=mix(service[3],service[2],(i+.5)/10);
  beam(at(a,54.4),at(d,54.4),.107,fog);
}
for(const P of [
  [[-21.75,102.02],[-7.21,105.64],[-10.57,118.27],[-25.23,114.59]],
  [[-5.61,106.12],[10.34,110.01],[7.18,122.48],[-8.84,118.62]],
]){
  // The metal rims sit above a pair of skylights in the meeting rooms.
  prism(b,P,roof2,roof2+.91,iron,{roofHex:sky});
  parapet(b,P,roof2+.91,.33,sand,{t:.69,copeHex:white});
  coll.push({pts:P,low:roof2,h:roof2+1.24});
  for(let j=1;j<8;j++)
    beam(at(mix(P[0],P[1],j/8),roof2+1.04),at(mix(P[3],P[2],j/8),roof2+1.04),.081,steel);
}
for(let j=0;j<3;j++){
  const P=[[-12.08-j*3.87,180.67],[-8.96-j*3.87,181.42],[-16.67-j*3.87,215.56],[-19.8-j*3.87,214.81]];
  prism(b,P,roof2,roof2+.64,iron,{roofHex:blue});
  coll.push({pts:P,low:roof2,h:roof2+.64});
  for(let k=1;k<16;k++)
    beam(at(mix(P[0],P[3],k/16),roof2+.68),at(mix(P[1],P[2],k/16),roof2+.68),.058,steel);
}

// Raise the southern meeting rooms on piers. The public walk passes
// under the link. The glazed upper corridor belongs to the offices.
const canopy=site.slice(40,48);
cap(canopy,6.46,7.03,white);
wrap(canopy,7.03,18.48,3,{pitch:1.41,floor:34});
cap(inset(canopy,1.02),18.48,19.17,tin);
parapet(b,inset(canopy,1.02),19.17,.46,white,{t:.27});
viewColl.push(coll.length);
coll.push({pts:canopy,low:6.46,h:18.48},{pts:inset(canopy,1.02),low:18.48,h:19.63});
for(const [u,v] of [[7.65,21.21],[3.62,31.53],[25.3,32.66],[28.46,20.59],[19.8,24.59]]){
  pier(u,v,skirt,6.48,.52,.37,fog,12);
  viewColl.push(coll.length);
  coll.push({pts:ellipse(u,v,.52,.52,10),h:6.46});
}
// Recess the rows of lights between the slats of the soffit. End
// them before the exposed edge, with room for the south glass link.
const lining=rect(8.91,26.15,16.73,35.76);
cap(lining,6.392,6.478,0x4d4139);
viewColl.push(coll.length);
coll.push({pts:lining,low:6.255,h:6.46});
for(let i=-1;i<=33;i++){
  const u=9.69+.49*i;
  if(i%4){
    box(u-.056,u+.056,6.255,6.411,16.95,35.55,i%2?0x886042:0x795138,0,{bottom:true,top:false});
    continue;
  }
  box(u-.159,u+.159,6.314,6.418,16.95,35.55,coal,0,{bottom:true,top:false});
  for(let j=0;j<9;j++){
    const v=18.84+1.795*j;
    const light=rect(u-.106,u+.106,v-.205,v+.205).map(p=>at(p,6.292));
    lit(light,j%3?'lobby':'warm');
  }
}
// The gate on the court side has three leaves, the main entrance
// three pairs. The two rows of dots sit above the door pulls.
const panes=facade.entrance({left:8,top:32,leaves:6,slot:1,glow:.874});
for(const [i,u] of [10.44,12.81,15.18].entries()){
  box(u-1.16,u+1.16,.1,5.98,15.26,17.03,ink);
  for(let k=0;k<2;k++){
    const x=u-1.1+k*1.1;
    panes(front(x,x+1.1,.63,4.02,17.047),i*2+k);
    for(const y of [2.56,2.714]){
      for(let j=0;j<5;j++){
        const a=x+.141+.191*j;
        quad(front(a,a+.073,y,y+.074,17.074),fog);
      }
    }
  }
  lit(front(u-1.1,u+1.1,4.13,5.88,17.048),'frost');
  box(u-.061,u+.061,.65,4.08,17.05,17.12,steel);
  for(const side of [-1,1]){
    const x=u+.29*side;
    beam([x,1.67,17.14],[x,2.46,17.14],.036,fog);
    for(const y of [1.76,2.37]){
      box(x-.022,x+.022,y-.021,y+.021,17.025,17.14,steel);
      box(x-.045,x+.045,y-.045,y+.045,17.019,17.064,fog);
    }
    viewColl.push(coll.length);
    coll.push({pts:rect(x-.036,x+.036,17.03,17.176),h:2.46});
  }
}
viewColl.push(coll.length);
coll.push({pts:rect(9.26,16.36,15.27,17.03),h:5.98});
box(8.25,17.46,4.13,5.76,17.07,17.31,coal);
letters(neon,'건강보험심사평가원',{x:12.84,y:4.46,z:17.35,h:.767,weight:.105,track:.156,depth:.02});

// Each support and the glazing above use the same longitudinal profile.
const axis=v=>16.32-(v-36)*.073,deckY=v=>9.04+(v-36)*.0875;
function track(z,du,height){return [axis(z)+du,deckY(z)+height,z]}
for(let i=0;i<4;i++){
  const a=35.82+i*13.78,d=a+13.78;
  const span=[[axis(a)-2.72,a],[axis(a)+2.72,a],[axis(d)+2.72,d],[axis(d)-2.72,d]];
  for(const j of [-1,1]){
    const band=(u,y,h)=>{
      const p=[track(a,j*u,y),track(d,j*u,y),track(d,j*u,h),track(a,j*u,h)];
      return j<0?p:[p[1],p[0],p[3],p[2]];
    };
    glass(band(2.46,.76,4.14),9,1,i*10,36);
    quad(band(2.72,0,.81),fog);
    quad(band(2.72,4.08,4.64),white);
    for(const y of [.87,4.13])beam(track(a,j*2.54,y),track(d,j*2.54,y),.075,iron);
    for(let k=0;k<9;k++){
      const z=a+(d-a)*k/9;
      beam(track(z,j*2.51,.78),track(z,j*2.51,4.14),.055,k%3?steel:fog);
    }
  }
  for(const y of [0,4.64]){
    const P=span.map(([u,v])=>[u,deckY(v)+y,v]);
    quad(y?P.reverse():P,y?tin:iron);
  }
  // The soffit rises with the link. Run the two channels past the
  // expansion joints but stop the lamps short of the cross beams.
  const underside=(l,r,v,V,t)=>[track(v,l,t),track(v,r,t),track(V,r,t),track(V,l,t)];
  for(const u of [-1.97,1.97]){
    quad(underside(u-.177,u+.177,a,d,-.123),coal);
    for(const x of [u-.177,u+.177]){
      quad([track(a,x,0),track(a,x,-.123),track(d,x,-.123),track(d,x,0)],steel);
    }
    for(let j=1;j<=3;j++){
      const v=a+(d-a)*j/4;
      lit(underside(u-.115,u+.115,v-.725,v+.725,-.145),'warm');
    }
  }
  for(let j=0;j<6;j++){
    const z=a+(d-a)*(j+.5)/6;
    quad(underside(-1.77,1.77,z-.044,z+.044,-.018),tin);
  }
  coll.push({pts:span,low:deckY(a),h:deckY(d)+4.64});
  if(i===0)continue;
  for(const sign of [-1,1]){
    const u=axis(a)+sign*3.74;
    pier(u,a,skirt,deckY(a),.409,.312,white,10);
    coll.push({pts:ellipse(u,a,.409,.409,10),h:deckY(a)});
  }
  beam(track(a,-4.02,-.1),track(a,4.02,-.1),.285,fog);
}

// Walk out of the northern lobby, turn beneath the bridge and follow its
// piers. The last stretch descends into the rising bank. The higher
// pavement in the west court has the opposite bearing.
const stations=[
  [17.14,12.81,4.19,.76],[24.6,12.81,4.19,.76],[35.82,axis(35.82),5.43,.84],
  [52,axis(52),2.72,.78],[74,axis(74),2.72,2.166],[83,axis(83),2.72,1.239],
];
function path(P,h,dim,c,base=skirt){
  prism(b,P,base,h,stone);
  const Q=outward(P),[dx,dz]=toWorld(...dim,ry);
  quad([...Q].reverse().map(p=>at(p,h(...p))),c);
  plat.push({pts:projected(Q),slope:[h(0,0),dz,0,dx]});
}
for(let i=1;i<stations.length;i++){
  const [v,u,w,y]=stations[i-1],[V,U,W,H]=stations[i];
  const q=(H-y)/(V-v),slope=(_,z)=>y+(z-v)*q;
  const P=[[u-w,v],[u+w,v],[U+W,V],[U-W,V]];
  path(P,slope,[0,q],sand);
  const band=(a,d,A,D,c,height)=>{
    const p=[[a,v],[d,v],[D,V],[A,V]];
    quad(p.reverse().map(a=>at(a,slope(...a)+height)),c);
  };
  band(u-.25,u+.25,U-.25,U+.25,0xd09d44,.026);
  band(u-w+.16,u-w+.34,U-W+.16,U-W+.34,iron,.02);
  band(u+w-.34,u+w-.16,U+W-.34,U+W-.16,iron,.02);
  const n=Math.ceil((V-v)/1.56);
  for(let k=0;k<n;k++){
    const p=mix(P[0],P[3],(k+.5)/n),d=mix(P[1],P[2],(k+.5)/n);
    beam(at(p,slope(...p)+.013),at(d,slope(...d)+.013),.016,stone);
    // Place a small guide halfway between joints, on the walk side
    // of the glass. Keep clear of the tactile strip and the piers.
    if(k%3===1){
      for(const side of [-1,1]){
        const point=(t,a)=>{
          const [x,z]=mix(P[0],P[3],t),[r]=mix(P[1],P[2],t);
          return [side<0?x+a:r-a,slope(x,z)+.024,z];
        };
        const l=(k+.82)/n,r=(k+1.18)/n;
        lit([point(l,.405),point(l,.515),point(r,.515),point(r,.405)],'lobby');
      }
    }
  }
}
const court=[[-16.32,-13.18,1.57,7.67],[-29,-12.54,2.26,8.34],[-56,-10.72,3.59,9.28],
  [-72,-10.23,4.31,9.69],[-86,-9.76,4.99,8.15]];
for(let i=1;i<court.length;i++){
  const [u,v,w,y]=court[i-1],[U,V,W,H]=court[i];
  const q=(H-y)/(U-u),grade=x=>y+(x-u)*q;
  const P=[[u,v-w],[u,v+w],[U,V+W],[U,V-W]];
  path(P,grade,[q,0],fog);
  const ribbon=(a,d,r,c)=>{
    const p=[[u,v+a*w],[u,v+d*w],[U,V+d*W],[U,V+a*W]];
    quad(p.reverse().map(t=>at(t,grade(t[0])+r)),c);
  };
  ribbon(-.7,.7,.017,stone);
  ribbon(-.3,.3,.027,sand);
  for(let j=0;j<10;j++){
    const p=mix(P[0],P[3],(j+.5)/10),d=mix(P[1],P[2],(j+.5)/10);
    beam(at(p,grade(p[0])+.02),at(d,grade(p[0])+.02),.021,hard);
  }
}

// The western bank meets the court on the detailed terrain. On the
// flatter offline tile a long drop remains. Continue the steps into the
// bank, so the terrain itself decides how many flights are visible.
function bankStairs(point,top,width,count,run,rest,rise){
  const span=(a,d,l,r)=>outward([point(a,l),point(d,l),point(d,r),point(a,r)]);
  function step(a,d,y){
    const P=span(a,d,-width,width);
    prism(b,P,skirt,y,stone,{roofHex:sand});
    flat(b,span(d-.052,d-.013,-width,width),y+.012,iron);
    plat.push({pts:projected(P),slope:[y,0,0]});
  }
  function rails(a,d,y,h,n){
    for(const side of [-1,1]){
      const v=side*(width-.19);
      for(const k of [.52,1.03])
        beam(at(point(a,v),y+k),at(point(d,v),h+k),.046,steel);
      for(let i=0;i<n;i++){
        const u=(i+.12)/n,loc=point(a+u*(d-a),v),H=y+u*(h-y);
        beam(at(loc,H-.26),at(loc,H+1.04),.044,iron);
      }
      coll.push({pts:span(a,d,v-.06,v+.06),h:y+1.07});
    }
  }
  let s=0,y=top;
  for(const [i,n] of count.entries()){
    if(i){
      step(s,s+rest,y);
      rails(s,s+rest,y,y,1);
      s+=rest;
    }
    rails(s,s+n*run,y,y-rise*n,Math.ceil(n/4));
    for(let k=0;k<n;k++){
      y-=rise;
      step(s,s+run,y);
      // A walker below the landing cannot see its tread marks.
      // The narrow amber faces look downhill and stop at each rest.
      for(const side of [-1,1]){
        const v=side*(width-.71),end=!k||k===n-1;
        const lens=(offset,r,h)=>{
          const p=point(s+offset,v-r),q=point(s+offset,v+r),H=y+rise-.071;
          return [at(p,H-h),at(q,H-h),at(q,H+h),at(p,H+h)];
        };
        if(end){
          quad(lens(.012,.213,.049),iron);
          const ends=span(s+run-.152,s+run-.086,v-.19,v+.19);
          lit(ends.reverse().map(p=>at(p,y+.017)),'warm');
        }
        lit(lens(.027,end?.177:.081,.026),end?'warm':'amber');
      }
      s+=run;
    }
  }
}
bankStairs((s,v)=>[-86-s,-9.76+v],8.15,4.99,[14,14,14,14,14],.32,1.36,.147);
// A short apron bridges the last step to the lower terrain tile.
path(rect(-114.38,-113.84,-14.75,-4.77),u=>-2.14+(u+113.84)*.18,[.18,0],stone);
bankStairs((s,u)=>[axis(83+s)+u,83+s],1.239,2.72,[9],.38,0,.151);

// A low grass island breaks the paving near the mouth of the western
// court. Both its rim and the tactile strip follow the crossfall.
const courtGrade=u=>9.28-(u+56)*.41/16;
const oval=(du,dv,y,c)=>{
  const Q=ellipse(-64,-7.77,du,dv,32).map(([u,v])=>[u,v-(u+64)*.088]);
  for(const [i,p] of Q.entries()){
    const q=Q[(i+1)%Q.length];
    b.pushTri(0,at(p,courtGrade(p[0])+y),at([-64,-7.77],courtGrade(-64)+y),
      at(q,courtGrade(q[0])+y),c);
  }
};
oval(7.31,1.76,.055,fog);
oval(7.08,1.59,.066,0x988052);
oval(6.78,1.43,.078,0x9d985a);
for(let j=0;j<18;j++){
  const u=-71.68+.84*j,v=-12.91-(u+71.68)*.028;
  const P=rect(u,u+.81,v,v+.36).reverse();
  quad(P.map(p=>at(p,courtGrade(p[0])+.036)),0xc89c47);
}
for(let j=0;j<3;j++){
  const v=-14.22+j*1.124;
  for(const d of [-.124,.124]){
    beam([-16.28,8.57,v+d],[-16.28,9.33,v+d],.033,tin);
    for(const y of [8.64,9.26])
      box(-16.28,-16.173,y-.021,y+.021,v+d-.021,v+d+.021,steel);
  }
}
for(let j=0;j<9;j++){
  const u=-18.02-4.25*j;
  const h=8.12-(u+18.02)*.027;
  const near=-11.45-(u+14.5)*.134525;
  box(u-.29,u+.29,h+.07,h+.37,-14.98,-14.72,iron);
  lit(front(u-.2,u+.2,h+.15,h+.29,-14.702),'warm');
  box(u-.29,u+.29,h+.07,h+.37,near-.28,near+.05,iron);
  lit(front(u-.2,u+.2,h+.15,h+.29,near-.29).reverse(),'warm');
}

// The glass balustrade tracks the edge of the approach under the bridge.
// Leave the last stretch open where the path runs into the bank.
for(let i=2;i<=4;i++){
  const [v,u,w,y]=stations[i-1],[V,U,W,H]=stations[i];
  for(const d of [-1,1]){
    const a=[u+d*(w-.14),v],p=[U+d*(W-.14),V];
    const R=[at(a,y+.17),at(p,H+.17),at(p,H+.99),at(a,y+.99)];
    glass(d<0?R:R.reverse(),Math.round((V-v)/1.65),1,48,38);
    for(const k of [.14,1.04])beam(at(a,y+k),at(p,H+k),.063,steel);
    const n=Math.ceil((V-v)/2.41);
    for(let j=0;j<n;j++){
      const q=mix(a,p,j/n),height=y+(H-y)*j/n;
      beam(at(q,height),at(q,height+1.04),.053,iron);
    }
    coll.push({pts:[a,p,[p[0]+d*.1,V],[a[0]+d*.1,v]],h:Math.max(y,H)+1.11});
  }
}

// A planted border surrounds the long green roof at the south-east
// corner. Keep both the gravel band and the lawn parallel to the walls.
const field=[[46.38,166.03],[62.98,161.01],[74.7,211.3],[60.18,216.26]];
const rim=inset(field,-.93),lawn=inset(field,-1.26);
prism(b,field,roof2+.04,roof2+.081,sand);
prism(b,rim,roof2+.081,roof2+.12,0x687446);
prism(b,lawn,roof2+.12,roof2+.17,0x859455);
for(let i=0;i<13;i+=2){
  const Q=[mix(lawn[0],lawn[3],i/13),mix(lawn[1],lawn[2],i/13),
    mix(lawn[1],lawn[2],(i+1)/13),mix(lawn[0],lawn[3],(i+1)/13)];
  flat(b,Q,roof2+.19,0x8c9a59);
}
for(const side of [0,1]){
  for(let i=0;i<14;i++){
    const [x,z]=mix(rim[side],rim[3-side],(i+.5)/14);
    addBlob(b,{x,z,y:roof2+.41,rx:.74,ry:.61,rz:1.44,midHex:i%3?0x637641:0x6d8845,
      sub:0,seed:341+i*3+side});
  }
}
// The lower roof in front of the conference rooms is visible from the
// tower. The paving folds around the two bands of glazing.
const walk2=[[-26.01,117.98],[6.79,126.2],[11.12,127.91],[10.23,132.64],
  [-10.62,128.03],[-24.37,124.42]];
prism(b,walk2,roof2+.04,roof2+.098,stone);
for(let i=0;i<13;i++){
  const u=-22.46+i*2.51,v=121.47+.246*(u+22.46);
  const P=rect(u-.88,u+.88,v-.87,v+.88);
  prism(b,P,roof2+.09,roof2+.43,sand,{roofHex:soil});
  coll.push({pts:P,low:roof2,h:roof2+.43});
  if(i%4===1){
    addZelkovaTree(b,{x:u,z:v,y:roof2+.44,detail:'low',scale:.78,seed:135+i});
    coll.push({pts:rect(u-.29,u+.29,v-.29,v+.29),low:roof2,h:roof2+3.44});
  }else{
    addBlob(b,{x:u,z:v,y:roof2+.79,rx:1.11,ry:.86,rz:1.02,seed:224+i,sub:0,hex:0x466542});
  }
}

const far=[
  farBox(-31.64,6.51,61.7,24.32,skirt,23.54-skirt,'#7d9bb7',ry,.133),
  farBox(-27.35,-25.5,58.49,20.37,skirt,23.72-skirt,'#bec5bf',ry),
  farBox(37.21,-14.03,49.65,38.75,skirt,14.2-skirt,'#728da4',ry),
  farBox(15.89,24.23,27.42,20.6,6.46,13.17,'#729baf',ry),
  farBox(14.35,62.87,5.44,54.37,11,5.21,'#c0cacc',ry,-.072),
  farBox(30.32,147.63,82.6,27.66,skirt,52.51-skirt,'#a8bac7',ry,.275),
  farBox(55.79,123.01,46.51,24.55,skirt,52.51-skirt,'#b2c2cd',ry,-.864),
  farBox(-5.61,160.57,27.76,130.02,skirt,22.06-skirt,'#788288',ry,-.23),
  farBox(54.02,184.28,23.24,77.06,skirt,22.06-skirt,'#8b9c9d',ry,.32),
  farBox(29.69,-5.4,35.42,31.56,skirt,eaves-skirt,'#325f8c',ry,.22),
  farBox(20.88,-8.95,14.83,35.41,skirt,eaves-skirt,'#416e91',ry,-.194),
  farBox(31.62,-6.18,15.62,23.78,eaves,top-eaves,'#697c8d',ry),
];
const name='건강보험심사평가원 본원';
// The sign and door mullions project into the court at different heights.
const viewWalls=[[8.25,17.46,17.07,17.37,4.13,5.76],[9.26,16.36,17.03,17.12,.66,4.13]];
await writeOffice({id:'wonju-hira',name,title:'Health Insurance Review and Assessment Service, Wonju',
  gu:'강원 원주시',x,z,top,deck,dem:180.12,ry,groundOffset:[...toWorld(10.4,17.45,ry),0],
  // This footprint includes the low bridge and the sloping southern
  // garden. Only the northern wing is a high-rise.
  shareVertices:true,packColors:true,excludeYards:true,preserveYardRows:true,preserveRelief:true,
  treeOffset:toWorld(12.81,19.2,ry),treeRadius:7.15,plan,coll,plat,viewColl,viewWalls,far,walls:far.map(()=>0),radius:249,...facade,glassShadow:true,
  notes:'Original geometry and windows by scripts/gen-wonju-hira.mjs. OpenStreetMap contributors (ODbL), ways 469930243, 1104431377, 1104431401 and 1104431402. Height, architectural details and planting estimated. See audit/regional-landmarks/wonju-hira.md.'});
// A single circle across the two sites would also erase the trees
// on the far side of the bank. Follow the long wing to its southern tip.
clearLandmarkTrees({name,x,z,ry},[
  [67.2,192.3,11.5,'남동쪽 옥상 안쪽'],[68.08,203,10.14,'남동쪽 옥상 중앙'],
  [65.1,212.53,10.05,'남동쪽 옥상 서쪽'],[73.46,212.67,8.14,'남동쪽 옥상 동쪽'],
  [60.26,219.33,5.44,'남동쪽 옥상 바깥쪽']
]);
