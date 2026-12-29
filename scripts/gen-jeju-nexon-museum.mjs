// Nexon Museum, Jeju. OpenStreetMap contributors (ODbL), way 375341085
// and building parts 714784742, 714784743, 714784744. The stepped site,
// door positions and details are estimates from exterior photographs.
// See audit/regional-landmarks/jeju-nexon-museum.md.
import {addBox,addPolyFrustum,addStrut,addBlob,addKoreanPine,addZelkovaTree,mulberry32} from './lib/heritage-park-kit.mjs';
import {ellipse,flat,farBox,inset,letters,parapet,prism,rect,toWorld} from './lib/modern-kit.mjs';
import {civicGlass} from './lib/civic-glass.mjs';
import {writeOffice} from './lib/songdo-office.mjs';

const x=-43500,z=454305,ry=.1923,skirt=-6.6,top=19.78;
// Follow the upper plaza, corner ramp and basalt beds around the two entrances.
const grounds=[
  [33.16,22.54],[20.41,22.54],[19.73,23.64],[18.63,23.38],[18.63,24.02],[11.84,23.89],
  [9.01,25.52],[8.15,25.37],[7.62,24.75],[-6.71,24.83],[-8.11,25.64],[-8.99,25.48],
  [-9.52,24.86],[-14.29,24.86],[-15.89,22.95],[-15.89,20.18],[-18.71,16.82],[-18.71,15.88],
  [-14.86,11.29],[-14.86,3.55],[-21.53,-2.21],[-21.04,-4.8],[-24.13,-8.49],[-24.13,-9.57],
  [-23.43,-10.4],[-18.37,-11.3],[-18.37,-18.38],[-17.7,-19.17],[-16.68,-19.35],[-10.98,-16.06],
  [-9.04,-18.5],[-8.38,-18.21],[-5.29,-21.9],[-4.35,-22.07],[1.83,-18.69],[5.76,-19.39],
  [12.58,-15.45],[21.17,-24.05],[22.11,-24.05],[25.57,-27.27],[29.96,-22.88],[26.74,-19.42],
  [26.74,-18.48],[23.93,-15.68],[25.88,-10.31],[25.56,-9.41],[23.95,-8.48],[21.04,-0.47],
  [22.57,3.75],[20.95,8.2],[24.17,10.06],[26.13,15.44],[33.16,15.44],
];
const localFoot=P=>P.map(p=>toWorld(...p,ry).map(t=>+t.toFixed(4)));
const plan=localFoot(grounds),coll=[],plat=[],viewColl=[];
const custard=0xe4cd80,ivory=0xf0ece2,granite=0xafa99f,pale=0xd1c9bb,steel=0x80939c;
const silver=0xb4c4c8,iron=0x394149,coal=0x262930,shadow=0x161f29,earth=0x78634e;
const lava=0x4c4947,moss=0x647244,grass=0x8a9b5e;
const random=mulberry32(375341085);
const facade=civicGlass({seed:714784743,base:[36,96,137],occupancy:.28,rough:.164,metal:.29});
const {b,glass,lit,wrap}=facade;
const box=(...args)=>addBox(b,...args);
const face=(P,hex)=>b.pushQuad(0,...P,hex);
const post=(x,z,y,h,r,hex)=>addPolyFrustum(b,{cx:x,cz:z,r0:r,r1:r,y0:y,y1:h,sides:10,hex});
const beam=(a,c,r,hex)=>addStrut(b,a,c,r,hex);
const sign={pushQuad:(_,a,c,d,e)=>lit([a,c,d,e],'white')};
function solid(P,y,h,hex,roofHex=hex){
  prism(b,P,y,h,hex,{bottom:y>skirt,roofHex});
  coll.push({pts:P,h,...(y===skirt?{}:{low:y})});
}
// Coordinates on a facade read from left to right with positive
// depths towards the viewer. No photograph is used as a surface.
function wall(u,v,du,dv){
  const at=(a,y,d=0)=>[u+du*a-dv*d,y,v+dv*a+du*d];
  const panel=(a,c,y,h,d=0)=>[at(a,y,d),at(c,y,d),at(c,h,d),at(a,h,d)];
  const point=(s,d)=>at(s,0,d).filter((_,i)=>i!==1);
  const foot=(a,c,l,r)=>[point(a,l),point(c,l),point(c,r),point(a,r)];
  return {at,panel,foot};
}
const south=wall(-9.36,13.29,1,0),east=wall(14.22,13.29,0,-1);
const north=wall(14.22,-11.42,-1,0),west=wall(-9.36,-11.42,0,1);
const base=rect(-9.36,14.22,-11.42,13.29);
const cornice=17.34;
const slab=[0xc5c2b9,0xc0bdb5,0xbcbab3,0xcac6c0,0xc6c4bc,0xcdc9bf];
function ashlar({panel},a,c,y,h){
  face(panel(a,c,y,h,-.042),0x807e78);
  const n=Math.max(1,Math.round((c-a)/.873));
  for(let j=0;j<n;j++){
    const l=a+(c-a)*j/n,r=a+(c-a)*(j+1)/n;
    let k=y;
    for(let step=0;k<h;step++){
      let g=k+(step===0?.61+random()*1.23:1.23+random()*.76);
      if(g>h-.52)g=h;
      const col=slab[Math.floor(random()*slab.length)];
      face(panel(l+.011,r-.011,k+.012,g-.012,.005+random()*.008),col);
      k=g;
    }
  }
}
function ribbon({panel},a,c,y,h,n,rows=1,d=0){
  glass(panel(a,c,y,h,d),n,rows,7,10+Math.floor(random()*15));
  for(let i=0;i<=n;i++){
    const t=a+(c-a)*i/n;
    face(panel(t-.022,t+.022,y,h,d+.019),shadow);
  }
  for(let i=1;i<rows;i++){
    const k=y+(h-y)*i/rows;
    face(panel(a,c,k-.039,k+.039,d+.024),iron);
  }
}

// A tall blue wall faces the public walk. Three opening lights in a
// single row reflect the sky. The side cheeks close the tilted sashes.
function casement(f,a,c,y,h,d){
  const {at}=f;
  const P=[at(a,y,d+.44),at(c,y,d+.44),at(c,h,d+.038),at(a,h,d+.038)];
  face(f.panel(a,c,y,h,d+.027),shadow);
  glass(P,1,1,38,33);
  for(let i=0;i<4;i++)beam(P[i],P[(i+1)%4],.029,iron);
  for(const i of [0,1]){
    const v=i?c:a,Q=[P[i],at(v,y,d+.027),P[3-i]];
    b.pushTri(0,...(i?Q:Q.reverse()),steel);
  }
}
function vent(f,a,c,y,d){
  face(f.panel(a,c,y,y+.38,d),shadow);
  for(let i=1;i<=4;i++){
    const h=y+i*.071;
    face(f.panel(a,c,h,h+.033,d+.034),steel);
  }
}

// The forecourt meets the first public floor on the high side. The
// same slab becomes an open terrace above the lower corner entrance.
const terraceY=2.43,shelf=6.34,plazaY=.524;
const body=[[-9.36,-11.42],[3.16,-11.42],[3.16,-7.86],[10.77,-7.86],
  [10.77,-4.48],[14.22,-4.48],[14.22,13.29],[-9.36,13.29]];
prism(b,body,skirt,terraceY-.42,lava);
coll.push({pts:body,h:terraceY-.42});
// Recess the cap behind the facade so the tall vertical light has
// actual depth. The solid extent reaches the stepped reveals.
prism(b,base,terraceY-.42,terraceY,granite,{bottom:true,roofHex:pale});
// A steep view at the lower doorway can go between both arms of
// the projecting return and hit the bottom of the main slab.
viewColl.push(coll.length);
coll.push({pts:base,h:terraceY,low:terraceY-.42});
flat(b,base,cornice,steel);
parapet(b,base,cornice,.49,granite,{t:.18,copeHex:ivory});
ashlar(south,0,5.89,terraceY,cornice);
ashlar(south,16.77,23.58,terraceY,cornice);
ashlar(south,5.89,16.77,14.89,cornice);
ribbon(south,5.89,16.77,terraceY,14.89,8,7,-.121);
for(const u of [5.89,16.77]){
  const {at}=south;
  face([at(u,terraceY),at(u,terraceY,-.125),at(u,14.92,-.125),at(u,14.92)],steel);
}
for(const [j,k] of [[1,1],[4,5]]){
  const y=terraceY+j*1.78;
  for(let i=0;i<3;i++){
    const u=5.89+(k+i)*1.36;
    casement(south,u+.031,u+1.33,y+.146,y+.97,-.121);
  }
  for(const i of [1,5]){
    const a=5.89+i*1.36;
    vent(south,a+.046,a+1.304,y+1.14,-.071);
  }
}
const frontSill=rect(-2.37,7.42,13.29,13.81);
solid(frontSill,skirt,2.49,granite,pale);
// Full-height joints and staggered end joints in the granite base.
for(let i=0;i<11;i++){
  const p=7.01+i*.89;
  face(south.panel(p,p+.022,.4,2.48,.533),iron);
}
for(const [l,r] of [[0,5.89],[16.77,23.58]])ashlar(south,l,r,-1.88,terraceY);
face(south.panel(17.5,21.42,.58,3.33,.06),iron);
glass(south.panel(17.65,21.27,.68,3.23,.079),4,1,4,7);

// A single deep vertical slit returns into the eastern wall beside
// the corner glass. Stone cheeks are wider than the window itself.
const slit=[17.98,22.16,7.17,15.98],insetGlass=[19.69,20.48,7.18,15.95];
ashlar(east,0,17.98,terraceY,cornice);
ashlar(east,17.98,24.71,shelf,7.17);
ashlar(east,22.16,24.71,7.17,cornice);
ashlar(east,17.98,22.16,15.98,cornice);
const opening=east.panel(...slit,.015),recess=east.panel(...insetGlass,-1.46);
for(let i=0;i<4;i++){
  const j=(i+1)%4;
  face([opening[i],opening[j],recess[j],recess[i]],i===0?granite:i===2?steel:pale);
}
glass(recess,1,3,33,15);
for(const y of [9.43,12.56])face(east.panel(19.69,20.48,y,y+.139,-1.445),shadow);
ashlar(east,0,17.77,-2.54,terraceY);
ashlar(north,0,23.58,shelf,cornice);
ashlar(north,11.06,23.58,terraceY,shelf);
ashlar(north,11.06,23.58,-4.54,terraceY);
ribbon(east,17.98,24.71,terraceY,shelf,5,1,-.041);
ribbon(north,0,11.06,terraceY,shelf,9,1,-.041);
for(const [w,n] of [[east,17.98],[north,0]]){
  const width=w===east?6.73:11.06;
  face(w.panel(n,n+width,6.09,6.35,.019),iron);
  face(w.panel(n,n+width,2.92,3.02,.041),steel);
}
ashlar(west,0,24.71,skirt,6.17);
ashlar(west,0,3.83,6.17,cornice);
ashlar(west,20.79,24.71,6.17,cornice);
ribbon(west,3.83,20.79,6.17,15.38,13,5,-.11);
ashlar(west,3.83,20.79,15.38,cornice);
for(let i=0;i<13;i++){
  const u=3.83+1.305*i;
  const l=west.foot(u,u+.112,-.118,.268);
  prism(b,l,6.18,15.38,pale,{bottom:true});
}
coll.push({pts:rect(-9.64,-9.36,-7.59,9.37),h:15.38,low:6.18});
coll.push({pts:base,h:cornice+.49,low:terraceY});

// The first facade meets the sloping land at its outside corner. A
// stone return projects past both walls, shading the recessed doors.
const basement=-.768,rt=Math.SQRT1_2;
const corner=wall(13.22,-10.53,-rt,-rt);
const doorFoot=[[10.77,-7.86],[10.77,-11.88],[11.87,-11.88],[14.57,-9.18],[14.57,-7.86]];
const returnFoot=[[2.93,-13.74],[16.36,-13.74],[16.36,-4.48],[14.22,-4.48],
  [14.22,-11.42],[2.93,-11.42]];
// Include the lights below the terrace when tilting up from the ramp.
const pilotY=1.696;
prism(b,returnFoot,terraceY-.72,terraceY,granite,{bottom:true,roofHex:pale});
viewColl.push(coll.length);
// Leave 10 cm below the pilot lights for the raised camera.
coll.push({pts:returnFoot,low:pilotY-.1,h:terraceY});
const parapetLine=[[2.98,-11.57],[2.98,-13.62],[16.21,-13.62],[16.21,-4.61],[14.34,-4.61]];
function balustrade(P,y){
  for(let i=1;i<P.length;i++){
    const [l,a]=P[i-1],[r,d]=P[i],n=Math.ceil(Math.hypot(l-r,a-d)/.173);
    beam([l,y+1.09,a],[r,y+1.09,d],.043,silver);
    beam([l,y+.083,a],[r,y+.083,d],.03,steel);
    for(let k=0;k<n;k++){
      const x=l+(r-l)*k/n,z=a+(d-a)*k/n,t=k%6===0?.027:.014;
      beam([x,y,z],[x,y+1.09,z],t,k%6===0?steel:silver);
    }
    const u=l===r?.057:0,v=a===d?.057:0;
    coll.push({pts:rect(Math.min(l,r)-u,Math.max(l,r)+u,Math.min(a,d)-v,Math.max(a,d)+v),low:y,h:y+1.13});
  }
}
balustrade(parapetLine,terraceY);
for(const [u,v]of [[15.73,-5.02],[9.13,-12.96],[3.73,-13.06]]){
  post(u,v,skirt,terraceY-.62,.212,pale);
  coll.push({pts:ellipse(u,v,.215,.215,10),h:terraceY-.62});
}
const sideA=wall(10.77,-7.86,-1,0),sideB=wall(10.77,-4.48,0,-1);
for(const [f,n] of [[sideA,7],[sideB,3]]){
  const l=f===sideA?7.61:3.38;
  ribbon(f,0,l,-2.11,terraceY-.43,n,1,.055);
}
prism(b,doorFoot,skirt,basement,iron);
wrap(doorFoot,basement,terraceY-.43,1,{pitch:1.09,floor:19});
viewColl.push(coll.length);
coll.push({pts:doorFoot,h:terraceY-.43});
function automatic(f,floor,ceiling,width){
  const k=width/2;
  solid(f.foot(-k,k,-.029,.098),floor,ceiling,coal);
  for(const s of [-1,1]){
    const l=s<0?-k+.117:.039,r=s<0?-.039:k-.117;
    lit(f.panel(l,r,floor+.086,ceiling-.46,.112),'lobby');
    face(f.panel(l,r,floor+1.07,floor+1.103,.137),silver);
    for(let j=0;j<6;j++){
      const u=l+(j+.45)*(r-l)/6;
      face(f.panel(u-.022,u+.022,floor+1.148,floor+1.193,.134),ivory);
    }
  }
  lit(f.panel(-k+.12,k-.12,ceiling-.37,ceiling-.11,.121),'shade');
  lit(f.panel(-.105,.105,ceiling-.308,ceiling-.243,.141),'warm');
  const strip=f.foot(-k+.039,k-.039,.47,1.02);
  flat(b,strip,floor+.02,0xe7af38);
  for(let j=0;j<3;j++)for(let i=0;i<14;i++){
    const u=-k+.126+i*(width-.252)/13,d=.49+j*.172;
    flat(b,f.foot(u-.036,u+.036,d,d+.068),floor+.032,custard);
  }
}
viewColl.push(coll.length);
automatic(corner,basement,1.644,2.64);
for(const s of [-1,1]){
  const a=s*1.42;
  viewColl.push(coll.length);
  solid(corner.foot(a-.084,a+.084,-.07,.77),skirt,1.534,coal);
}
viewColl.push(coll.length);
solid(corner.foot(-1.504,1.504,-.04,.77),1.534,1.792,iron);
letters(sign,'박물관',{x:13.22+.78*rt,y:1.576,z:-10.53-.78*rt,h:.158,dir:[-rt,-rt],depth:.018,track:.24});

// The triangular shadow cast by the terrace ends in the glass entry.
// The small round pilot lights mark the return to the pavement.
for(const [u,v]of [[4.83,-12.44],[7.02,-12.44],[10.11,-12.44],[13.13,-12.68],[15.18,-11.37],[15.17,-8.19],[15.17,-6.26]]){
  const lamp=ellipse(u,v,.121,.121,10);
  flat(b,lamp,terraceY-.728,iron,{up:false});
  lit([[u-.058,pilotY,v-.051],[u+.058,pilotY,v-.051],[u+.058,pilotY,v+.051],[u-.058,pilotY,v+.051]],'white');
}

// The gate opens through to the garden. The double doors turn ninety
// degrees into a recess, leaving the route under the canopy unobstructed.
const entry=wall(-6.19,15.74,1,0),gateTop=4.56,lintel=4.06;
const gateSide=[[-9.36,13.29],[-2.37,13.29],[-2.37,17.36],[-4.1,17.36],
  [-4.1,15.74],[-8.28,15.74],[-8.28,17.36],[-9.36,17.36]];
viewColl.push(coll.length);
solid(gateSide,skirt,lintel,coal);
viewColl.push(coll.length);
solid(rect(-9.36,-2.37,20.46,20.84),skirt,lintel,coal);
viewColl.push(coll.length);
solid(rect(-9.36,-2.37,13.29,20.84),lintel,gateTop,coal,iron);
viewColl.push(coll.length);
automatic(entry,plazaY,3.82,2.68);
for(const s of [-1,1]){
  const l=s<0?-2.066:1.38;
  lit(entry.panel(l,l+.677,plazaY+.014,3.996,.036),'frost');
  const jamb=wall(-6.19+s*2.09,16.55,0,s);
  lit(jamb.panel(-.784,.784,plazaY+.132,3.986,.021),'frost');
  for(const e of [-.742,0,.742])
    face(jamb.panel(e-.021,e+.021,plazaY+.074,4.02,.038),coal);
  face(jamb.panel(-.764,.764,3.96,4.038,.053),steel);
  for(const v of [16.04,16.68,17.26]){
    const x=-6.19+s*1.913;
    lit([[x-.041,plazaY+.014,v-.041],[x-.041,plazaY+.014,v+.041],
      [x+.041,plazaY+.014,v+.041],[x+.041,plazaY+.014,v-.041]],'white');
  }
}
// Brushed threshold grille and recessed downlights.
for(let k=0;k<21;k++){
  const v=16.84+k*.039;
  flat(b,rect(-7.442,-4.938,v,v+.024),plazaY+.018,k%2?steel:silver);
}
for(const z of [18.01,19.88])for(let i=0;i<3;i++){
  const u=-8.11+2.16*i;
  lit([[u,lintel-.014,z],[u+.157,lintel-.014,z],
    [u+.157,lintel-.014,z+.163],[u,lintel-.014,z+.163]],'warm');
}
// A white reveal above the sliding doors carries the ceiling vent
// and four pin lights visible on the last turn in from the portal.
flat(b,rect(-8.236,-4.14,15.754,17.39),4.03,ivory,{up:false});
flat(b,rect(-6.71,-5.67,15.949,16.914),4.011,iron,{up:false});
for(let i=0;i<13;i++){
  const v=16.009+.068*i;
  flat(b,rect(-6.69,-5.691,v,v+.023),4.003,steel,{up:false});
}
for(const x of [-7.71,-4.62])for(const v of [16.07,17.13]){
  lit([[x-.076,4.009,v-.064],[x+.076,4.009,v-.064],[x+.076,4.009,v+.064],[x-.076,4.009,v+.064]],'warm');
}
letters(sign,'넥슨뮤지엄',{x:-2.35,y:3.49,z:15.93,dir:[0,-1],h:.417,track:.21,depth:.018});
const gardenSign=rect(1.84,6.99,13.81,13.99);
solid(gardenSign,1.81,2.49,iron);
letters(sign,'넥슨뮤지엄',{x:4.415,y:1.975,z:14,h:.35,track:.21,depth:.018});
// The vertical stone piers outside have off-white caps, matching the
// return where the roof passes the outline of the slit window.
for(const u of [8.02,9.25,10.48,11.71,12.94]){
  face(south.panel(9.36+u,9.36+u+.026,.5,4.7,.028),granite);
}

const apron=[[-2.37,13.81],[7.42,13.81],[7.42,13.29],[15.42,13.29],
  [15.42,21.57],[-2.37,21.57],[-2.37,20.46],[-9.36,20.46],[-9.36,17.36],
  [-8.28,17.36],[-8.28,15.84],[-4.1,15.84],[-4.1,17.36],[-2.37,17.36]];
function surface(P,y,tint=pale){
  prism(b,P,skirt,y,granite,{roofHex:tint});
  plat.push({pts:localFoot(P),slope:[y,0,0]});
}
function slope(P,start,y,m,n,hex=pale){
  const [dx,dz]=toWorld(m,n,ry),value=(a,c)=>y+m*(a-start[0])+n*(c-start[1]);
  prism(b,P,skirt,value,granite);
  face([...P].reverse().map(([x,z])=>[x,value(x,z),z]),hex);
  plat.push({pts:localFoot(P),slope:[value(0,0),dz,0,dx]});
}
surface(apron,plazaY);
surface(rect(15.42,25.24,16.41,21.57),plazaY);
slope(rect(25.24,32.19,16.41,21.57),[25.24,0],plazaY,-.148,0);
// A low retaining wall forms the garden edge on the falling side.
// The return walk meets the paving on the other side of the gate.
surface(rect(-12.3,-9.36,17.36,23.11),plazaY);
surface(rect(-9.36,-2.37,20.84,23.11),plazaY);
surface(rect(-2.37,.57,21.57,23.11),plazaY);
function seam(u,r,a,c,t=.008){ flat(b,rect(u,r,a,c),plazaY+t,granite); }
for(let k=0;k<32;k++){
  const u=-11.15+1.151*k;
  if(u< -2.37){
    seam(u,u+.022,17.38,u< -9.36?23.09:20.45);
    if(u>=-9.36)seam(u,u+.022,20.86,23.09);
  }else seam(u,u+.022,u<7.42?13.84:u<15.42?13.31:16.42,u<.57?23.09:21.56);
}
for(const v of [14.319,15.364,16.41,17.433,18.484,19.507,20.427,21.48,22.5]){
  const l=v<17.36?-2.37:-12.29;
  seam(l,v<16.4?15.392:v>22?.56:25.195,v,v+.021,.012);
}
const gradeY=x=>plazaY-.148*(x-25.24);
function hatching(P,y){
  face([...P].reverse().map(([x,z])=>[x,y(x,z)+.012,z]),granite);
}
for(let i=1;i<=6;i++){
  const x=25.24+i*.988;
  hatching(rect(x,x+.022,16.416,21.562),gradeY);
}
for(const v of [17.433,18.484,19.507,20.427,21.48])
  hatching(rect(25.24,32.184,v,v+.021),gradeY);

// Thickets of fountain grass stand in the dark grey boxes outside the
// side window. Each seed head bends away from the centre of its tuft.
function plume(x,z,y,seed){
  const rand=mulberry32(seed);
  for(let i=0;i<27;i++){
    const angle=i*2.395,a=Math.cos(angle),c=Math.sin(angle);
    const h=.53+.72*rand(),r=.87-h*.36+.16*rand();
    const p=(d,k,t)=>[x+a*r*d+c*t,y+h*k,z+c*r*d-a*t];
    const tip=0xdaba75,stem=i%3?0xa4974a:0xc5a04e;
    face([p(.21,-.013,-.017),p(.21,-.013,.017),p(.68,.706,.012),p(.68,.706,-.012)],stem);
    face([p(.68,.706,-.012),p(.68,.706,.012),p(.84,.923,.04),p(.84,.923,-.04)],tip);
    b.pushTri(0,p(.84,.923,-.04),p(.84,.923,.04),p(1,1,0),0xf0d891);
  }
}
for(const [i,x]of [9.04,11.18,13.32].entries()){
  solid(rect(x-.712,x+.712,14.07,15.49),plazaY,1.71,iron,earth);
  clump(x,14.78,1.672,1.04,154+i);
  plume(x,14.86,1.69,46+37*i);
  for(const v of [14.09,15.47])box(x-.72,x+.72,1.68,1.76,v-.041,v+.041,steel);
  for(const u of [x-.68,x+.68])box(u-.04,u+.04,1.69,1.752,14.13,15.43,steel);
}
const shrub=[11.18,1.69,14.42];
beam(shrub,[11.27,3.13,14.53],.049,earth);
for(let j=0;j<6;j++){
  const a=j*2.278,h=2.87+j*.168;
  const x=11.187+Math.cos(a)*(.56-.044*j),z=14.618+Math.sin(a)*.344;
  beam([11.249,2.52+j*.113,14.513],[x,h,z],.029,earth);
  addBlob(b,{x,y:h,z,rx:.41,ry:.49,rz:.417,sub:0,seed:157+j,
    shadeHex:0x526a46,midHex:0x789542,sunHex:0x99b864});
}

// The lower path runs diagonally to the recessed entrance. A second
// change in grade brings it back into the falling land near the drive.
const fore=corner.foot(-2.14,2.14,-.16,4);
surface(fore,basement);
const cornerPoint=d=>corner.at(0,0,d).filter((_,i)=>i!==1);
slope(corner.foot(-2.14,2.14,4,13),cornerPoint(4),basement,-.072*rt,.072*rt);
slope(corner.foot(-2.14,2.14,13,19.6),cornerPoint(13),basement-.648,-.232*rt,.232*rt);
const lowerY=t=>basement-.072*Math.max(0,t-4)-.16*Math.max(0,t-13);
for(let i=1;i<13;i++){
  const v=i*1.31,strip=corner.foot(-2.14,2.14,v,v+.023);
  hatching(strip,(x,z)=>lowerY((x-13.22-z-10.53)*rt));
}
// The middle lamps sit on the basalt wall. Only the two end posts
// reach the ground. Keep the lenses clear of the uneven top course.
for(const s of [-1,1]){
  for(const [i,k]of [1.56,5.28,9,12.72].entries()){
    const y=lowerY(k),u=s*2.71,[x,,z]=corner.at(u,0,k);
    const base=i===1||i===2?y+.742:skirt;
    post(x,z,base,y+1.313,.091,coal);
    coll.push({pts:ellipse(x,z,.096,.096,8),h:y+1.313,...(base>skirt?{low:base}:{})});
    lit(corner.panel(u-.062,u+.062,y+1.048,y+1.249,k+.096),'warm');
    lit(corner.panel(u-.062,u+.062,y+1.048,y+1.249,k-.096).reverse(),'warm');
  }
}

// The sloping joints turn with the entrance. Break them at both grade
// changes so the seams lie on the actual plane of each slab.
for(const u of [-1.07,0,1.07]){
  for(const [l,r]of [[1.08,4],[4,13],[13,19.6]])
    hatching(corner.foot(u-.012,u+.012,l,r),(x,z)=>lowerY((x-13.22-z-10.53)*rt));
}
for(const s of [-1,1]){
  const a=2.216*s;
  const at=(d,h)=>corner.at(a,lowerY(d)+h,d);
  const course=[2.54,4,6.2,8.5,10.8,13,14.58];
  for(let i=0;i<course.length;i++){
    const d=course[i],y=lowerY(d);
    const [x,,z]=at(d,0);
    post(x,z,y+.092,y+.151,.078,steel);
    beam(at(d,.117),at(d,1.01),.037,iron);
    if(!i)continue;
    const start=course[i-1];
    for(const h of [.67,1.01])beam(at(start,h),at(d,h),.032,h<.9?iron:silver);
    // Follow the exact change of pitch at each joint. The stone kerb
    // carries the posts above a recess between the paving and the wall.
    const lo=s<0?-2.304:2.14,hi=s<0?-2.14:2.304;
    const t0=i===1?start-.127:start,t1=i===course.length-1?d+.109:d;
    const kerb=corner.foot(lo,hi,t0,t1);
    const rim=(x,z)=>lowerY((x-13.22-z-10.53)*rt)+.106;
    prism(b,kerb,skirt,rim,lava);
    face([...kerb].reverse().map(([u,v])=>[u,rim(u,v),v]),granite);
    coll.push({pts:kerb,h:lowerY(start)+1.045});
  }
}

// The angled outline in the lower western building part remains distinct.
// Use a planted edge along the single-storey wing and a service roof on
// the taller block. The height and roof equipment are estimates.
const wing=[[-9.36,7.02],[-20.47,-2.58],[-8.74,-17.31],[-1.93,-11.42],[-9.36,-11.42]];
prism(b,wing,skirt,-.32,lava);
wrap(wing,-.32,3.78,1,{pitch:1.32,floor:28});
prism(b,inset(wing,.23),3.78,4.21,pale,{bottom:true,roofHex:grass});
parapet(b,wing,4.21,.33,granite,{t:.15,copeHex:pale});
coll.push({pts:wing,h:4.54});
for(const [i,n]of [[0,8],[1,10],[2,6]]){
  const [u,v]=wing[i],[r,d]=wing[i+1];
  for(let j=1;j<=n;j++)post(u+(r-u)*j/n,v+(d-v)*j/n,skirt,3.8,.075,steel);
}
const step=rect(-4.85,6.86,-9.96,-4.02);
wrap(step,cornice,top-.26,1,{pitch:1.6,floor:34});
prism(b,inset(step,.117),top-.26,top-.033,silver,{bottom:true,roofHex:iron});
coll.push({pts:inset(step,.117),low:cornice,h:top});
for(let i=0;i<3;i++){
  const x=7.85+i*1.68;
  solid(rect(x,x+1.42,-9.18,-6.12),cornice,cornice+.92,steel,granite);
  for(let j=0;j<2;j++){
    const z=-8.48+1.53*j;
    flat(b,ellipse(x+.71,z,.57,.57,12),cornice+.955,iron);
    for(let k=0;k<7;k++){
      const t=(k-3)*.134,w=Math.sqrt(.287-t*t);
      flat(b,rect(x+.71-w,x+.71+w,z+t,z+t+.039),cornice+.976,silver);
    }
  }
}

// Keep the hatch and service route out of the glass parapet. The small
// expansion joints on the main roof line up with the wall of the plant room.
for(let i=0;i<14;i++){
  const u=-8.12+i*1.602;
  flat(b,rect(u,u+.022,-3.78,13.05),cornice+.005,iron);
}
for(let i=0;i<9;i++){
  const v=-2.16+i*1.74;
  flat(b,rect(-9.12,13.97,v,v+.021),cornice+.009,silver);
}
for(const u of [7.48,13.224])for(const v of [-9.42,-6.44]){
  flat(b,rect(u-.169,u+.169,v-.169,v+.169),cornice+.018,iron);
  for(const delta of [-.078,0,.078])
    flat(b,rect(u+delta-.009,u+delta+.009,v-.165,v+.165),cornice+.027,silver);
}
solid(rect(4.63,5.97,-4.02,-3.864),cornice,cornice+1.964,iron);
face(wall(4.63,-3.864,1,0).panel(.08,1.26,cornice+.083,cornice+1.889,.004),steel);
beam([5.79,cornice+.96,-3.82],[5.65,cornice+.96,-3.82],.022,iron);
for(let j=0;j<6;j++){
  const u=4.09+j*.864;
  flat(b,rect(u,u+.843,-3.74,-2.45),cornice+.036,granite);
}
for(let k=0;k<2;k++){
  const v=-8.58+k*1.65;
  for(let j=0;j<4;j++){
    const a=-4.14+j*2.611;
    box(a,a+2.567,top-.033,top,v,v+1.45,steel);
  }
}
// The low wing has a separate cap. Keep its planted centre below the
// main window sill. A gravel strip follows all three acute angles.
const bed=[[-10.18,5.22],[-19.18,-2.7],[-8.62,-16.03],[-4.18,-12.28],[-10.18,-12.28]];
flat(b,wing,4.222,granite);
flat(b,bed,4.246,grass);
for(const [k,l]of [[0,9],[1,13],[2,4]]){
  const [x,z]=bed[k],[x1,z1]=bed[k+1];
  for(let j=0;j<l;j++){
    const t=(j+.5)/l;
    const u=x+(x1-x)*t,v=z+(z1-z)*t;
    addBlob(b,{x:u,y:4.28+random()*.12,z:v,rx:.67,ry:.274+random()*.16,rz:.611,
      sub:0,seed:k*170+j+123,shadeHex:0x535234,midHex:j%7?0x768346:0xa26642,
      sunHex:j%7?0x92a94f:0xc4954f});
  }
}

// Use simple place lettering. The two fabric panels are original
// abstract island scenes. Their blocks follow the two folds of the
// cloth and carry no exhibition image or character art.
letters(b,'넥슨뮤지엄',{x:9.7,y:14.8,z:-11.46,h:.984,track:.23,depth:.137,hex:coal,dir:[-1,0]});
for(let k=0;k<2;k++){
  const a=11.12+k*3.84,w=3.62,bottom=6.68,high=15.36;
  const {at}=north;
  const pos=(u,v)=>at(a+u*w,bottom+(high-bottom)*v,.19+.051*Math.sin(u*Math.PI*3));
  const cloth=(u,l,r,hex,v=1/16)=>face([pos(u,l),pos(u+v,l),pos(u+v,r),pos(u,r)],hex);
  for(let i=0;i<16;i++){
    const t=i/16;
    const ridge=i+k*16,y=.17+Math.floor(4+4*Math.sin(.211*ridge-.77))/32;
    cloth(t,.004,.105,0x253e57);
    cloth(t,.105,y,k?0xe7a259:0x4e8093);
    cloth(t,y,y+.026,ivory);
    cloth(t,y+.026,.564,k?0xefcc71:0x7dafac);
    const sun=.49-(i-7.5)*(i-7.5)/40;
    const ink=k?0x445d89:0xf6c452;
    if(sun>0){
      const e=.19*Math.sqrt(sun);
      cloth(t,.564,.734-e,ink);
      cloth(t,.734-e,.734+e,k?0xffd66c:ivory);
      cloth(t,.734+e,1,ink);
    }else cloth(t,.564,1,ink);
  }
  for(const y of [bottom,high]){
    beam(at(a-.095,y,.195),at(a+w+.095,y,.195),.048,steel);
    for(const t of [a,a+w])beam(at(t,y),at(t,y,.196),.042,iron);
  }
}
// Slim spotlights below the parapet, facing the dark strip of glass.
for(const i of [1.12,4.02,6.92,9.82]){
  const {at}=north;
  beam(at(i,17.09,.018),at(i,17.31,.79),.032,iron);
  const l=i-.235,r=i+.235;
  lit([at(l,17.083,.768),at(r,17.083,.768),at(r,17.23,.894),at(l,17.23,.894)],'warm');
  beam(at(l,17.26,.812),at(r,17.26,.812),.118,coal);
}

// Dry-stacked basalt beside the lower approach. Faces stay above the
// changing grade, with small shifts in the width of successive courses.
// The collision line is shared across the stones in each section.
const rock=[0x544f49,0x484442,0x383a38,0x565652,0x6a645b,0x444745,0x655b52];
function basalt(f,a,c,y,h,d,w){
  const span=c-a,side=.051+random()*.073;
  const lo=d-w*.5+.055*random(),hi=d+w*.5-.051*random();
  const Q=[[a,lo+side],[a+side,lo],[c-side,lo],[c,lo+side],
    [c,hi-side],[c-side,hi],[a+side,hi],[a,hi-side]];
  const p=(t,u)=>f.at(t,0,u).filter((_,i)=>i!==1);
  const P=Q.map(([t,u])=>p(t,u));
  const cap=Q.map(([t,u])=>p(t+((a+c)/2-t)*.14,u+(d-u)*.25));
  const colour=rock[Math.floor(random()*rock.length)];
  const k=h-(.047+Math.min(span*.11,.061)*random());
  prism(b,P,y,k,colour,{top:false});
  const point=([x,z],y)=>[x,y,z];
  for(let i=0;i<Q.length;i++){
    const j=(i+1)%Q.length;
    face([point(P[j],k),point(P[i],k),point(cap[i],h),point(cap[j],h)],colour);
  }
  flat(b,cap,h,colour);
}
for(const s of [-1,1]){
  // Use the direction of travel as the coordinate along the wall.
  const [u,,v]=corner.at(2.71*s,0,2.31);
  const f=wall(u,v,rt,-rt);
  for(let i=0;i<6;i++){
    const a=i*1.512,y=lowerY(2.31+a);
    const P=f.foot(a,a+1.512,-.256,.256);
    prism(b,P,skirt,y+.651,lava);
    coll.push({pts:P,h:y+.764});
  }
  for(let k=0;k<3;k++){
    const n=[11,13,10][k];
    for(let i=0;i<n;i++){
      const a=i*9.07/n,c=(i+1)*9.07/n,y=lowerY(2.31+a)+k*.262;
      basalt(f,a+.009,c-.009,y-.124,y+.267+random()*.055,0,.762);
    }
  }
}
// Tall pines flank the path. The low, crooked trunks and shade trees
// stay behind the basalt so the slanting opening is visible on approach.
const grove=[
  [-13.5,9.21,-2.04,1.77],[-17.43,16.35,-2.31,1.42],[-14.56,22.47,-1.84,1.64],
  [-8.34,24.35,-1.06,1.18],[8.79,24.26,.016,1.07],[19.37,22.64,.24,1.46],
  [-22.64,-9.03,-4.17,1.46],[-16.94,-17.86,-3.97,2.07],[-4.59,-20.69,-3.09,1.57],
  [.04,-18.31,-2.67,1.17],[5.51,-17.95,-2.51,1.12],[24.48,-10.31,-2.65,1.59],
  [21.62,-5.83,-2.14,1.43],[20.92,3.75,-1.55,1.63],[23.16,10.91,-1.01,1.25],
];
for(const [i,[x,z,y,scale]]of grove.entries()){
  // The east zelkova stands behind the paving. Turn its widest
  // fork into the garden to keep the full crown off the road.
  const options={x,y,z,scale,detail:'low',seed:i===5?1348:729+i*101};
  const broad=i===5||i===6||i===10||i===13;
  if(broad)addZelkovaTree(b,options);else addKoreanPine(b,options);
  const r=(broad?.38:.234)*scale;
  coll.push({pts:ellipse(x,z,r,r,9),h:y+3.31*scale});
}

// The public path wraps around the darker portal. A low basalt bed at
// its exposed end protects the drop on the west side of the building.
// Curved leaves and the stone seats use the same two batches as the wall.
function clump(x,z,y,scale,seed=19){
  const rand=mulberry32(seed);
  for(let i=0;i<23;i++){
    const ang=i*2.4,a=Math.cos(ang),d=Math.sin(ang),r=scale*(.28+.31*rand());
    const w=.026+.038*rand(),h=scale*(.44+rand()*.41);
    const leaf=(t,g,k)=>[x+r*t*a+k*w*d,y+g*h,z+r*t*d-k*w*a];
    const tint=[grass,moss,0x758148,0x788639,0x6f803d,0xb9b76c][i%6];
    face([leaf(.116,-.065,-1),leaf(.116,-.065,1),leaf(.556,.86,.74),leaf(.556,.86,-.74)],tint);
    b.pushTri(0,leaf(.556,.86,-.74),leaf(.556,.86,.74),leaf(1,1-.36*rand(),0),tint);
  }
}
for(const [i,a]of [17.14,19.39,21.64].entries()){
  const z=a+2.25;
  solid(rect(-13.24,-12.3,a,z),skirt,1.29,lava,earth);
  for(let j=0;j<3;j++){
    const v=a+.38+j*.739;
    clump(-12.784,v,1.29,.93,735+5*i+j);
    for(const u of [-13.18,-12.38])box(u-.09,u+.09,1.24,1.4,v-.363,v+.362,steel);
  }
}
solid(rect(-12.3,-.08,23.11,23.82),skirt,1.13,lava,earth);
solid(rect(-12.3,-9.36,16.64,17.36),skirt,1.13,lava,earth);
for(const [z,start,n]of [[23.46,-12,19],[17.019,-11.98,4]]){
  for(let i=0;i<n;i++){
    const u=start+i*.643;
    addBlob(b,{x:u,y:1.24+random()*.15,z,rx:.473,ry:.351,rz:.424,sub:0,seed:145+i,
      shadeHex:0x43512b,midHex:0x607740,sunHex:0x819051});
  }
}
const turf=.597;
surface(rect(.57,17.66,21.57,22.92),turf,grass);
function bench(u){
  const v=22.35;
  for(const k of [-1,1]){
    const a=u+k*1.131;
    box(a-.138,a+.138,turf,1.026,v-.331,v+.331,pale);
  }
  box(u-1.311,u+1.311,.943,1.09,v-.34,v+.34,ivory);
  coll.push({pts:rect(u-1.311,u+1.311,v-.34,v+.34),low:turf,h:1.09});
}
bench(5.12);
bench(14.73);
// Twin flags flank each light, each with a different arrangement of
// basalt, sea and sunset colours. Folds are sampled on both faces.
for(const [k,u]of [2.06,11.43].entries()){
  const v=22.38;
  solid(rect(u-.102,u+.102,v-.108,v+.108),turf,4.69,steel);
  box(u-.103,u+.103,4.567,4.717,v-1.02,v+.108,steel);
  lit([[u-.073,4.56,v-.94],[u+.073,4.56,v-.94],[u+.073,4.56,v-.234],[u-.073,4.56,v-.234]],'warm');
  beam([u,4.236,v-.88],[u,4.236,v+.88],.026,silver);
  for(const s of [-1,1]){
    const pos=(i,y)=>[u+.067*Math.sin(i*.824-y*.47),y,v+s*(.112+i*.09)];
    const cloth=(i,j,r,hex)=>{
      const P=[pos(i,j),pos(i+1,j),pos(i+1,r),pos(i,r)];
      face(P,hex);
      face(P.reverse(),hex);
    };
    for(let i=0;i<8;i++){
      const high=3.53+.15*Math.sin(i*.73+k);
      cloth(i,2.44,2.73,s<0?steel:iron);
      cloth(i,2.73,high,s<0?0x286e8b:0xe9a342);
      cloth(i,high,high+.04,ivory);
      cloth(i,high+.04,4.214,s<0?0x80bcbc:0xfcdb70);
    }
  }
}

// Stagger the retaining wall on the garden side, where the slope
// reveals nearly three metres of its western face.
function stonework(f,len,y,h){
  const rows=Math.ceil((h-y)/.294);
  for(let i=0;i<rows;i++){
    const l=y+i*(h-y)/rows,r=y+(i+1)*(h-y)/rows;
    for(let t=0;t<len;){
      const w=t===0&&i%2?.393:.54+random()*.45;
      const end=t+w+.221>len?len:t+w;
      const inset=.018+.023*random(),col=rock[Math.floor(random()*rock.length)];
      const {at}=f;
      face([at(t+.012,l+.01,inset),at(end-.013,l+.01,inset),at(end-.033,r-.011,inset),at(t+.027,r-.011,inset)],col);
      face([at(t+.027,r-.011,inset),at(end-.033,r-.011,inset),at(end-.041,r),at(t+.034,r)],steel);
      t=end;
    }
  }
}
stonework(wall(-13.24,17.14,0,1),6.75,-1.961,1.29);
stonework(wall(-13.24,23.89,1,0),.94,-1.804,1.29);
stonework(wall(-12.3,23.82,1,0),12.22,-1.46,1.13);
stonework(wall(-9.36,16.64,-1,0),2.94,-1.774,1.13);

// A slim information stand faces the turn into the upper doors. Stay
// clear of both the tactile panel and the sight line under the lintel.
solid(rect(-8.21,-7.91,16.47,16.922),plazaY,.58,iron);
for(const x of [-8.18,-7.94])box(x-.017,x+.017,.58,1.979,16.717,16.75,coal);
solid(rect(-8.227,-7.891,16.706,16.77),1.378,2.047,iron);
const notice=wall(-8.227,16.77,1,0);
face(notice.panel(.016,.316,1.674,2.022,.005),pale);
for(const y of [1.95,1.902,1.871,1.84,1.791])
  face(notice.panel(.038,y>1.9?.183:.274,y,y+.011,.014),steel);
lit(notice.panel(.034,.094,1.441,1.533,.016),'white');
coll.push({pts:rect(-8.205,-7.914,16.717,16.75),low:.58,h:1.378});

const far=[
  farBox(2.43,.935,23.58,24.71,skirt,cornice+.49-skirt,'#c9c5bc',ry),
  farBox(-11.47,-5.23,10.32,18.39,skirt,4.54-skirt,'#8b8c78',ry,-.676),
  farBox(1,-6.99,11.71,5.94,cornice,top-cornice,'#61717e',ry),
  farBox(-5.87,17.06,6.99,7.55,skirt,gateTop-skirt,'#333439',ry),
];
await writeOffice({id:'jeju-nexon-museum',name:'넥슨뮤지엄',title:'Nexon Museum, Jeju',
  gu:'제주 제주시',x,z,top,deck:terraceY,dem:149.58,ry,groundOffset:[...toWorld(4,17,ry),0],
  treeOffset:toWorld(9.2,-.12,ry),treeRadius:35.2,plan,coll,plat,viewColl,far,excludeYards:true,preserveYardRows:true,
  walls:[0,2,2,0],radius:47,...facade,glassShadow:true,
  notes:'Original architecture and glazing by scripts/gen-jeju-nexon-museum.mjs. Geometry estimated using OpenStreetMap contributors (ODbL), way 375341085 and parts 714784742, 714784743 and 714784744. Heights and exterior details estimated. See audit/regional-landmarks/jeju-nexon-museum.md.'});
