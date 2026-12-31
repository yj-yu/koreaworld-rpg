// 경주 불국사 다보탑 and 경주 불국사 삼층석탑, Korean Wikipedia:
// 10.29 m and 10.75 m above the paving. Reference photos linked from the
// same two entries and 경주 불국사 대웅전. Horizontal sizes, relief,
// axis and lighting are estimates fitted to palace-kr-bulguksa.
import { weld } from '@gltf-transform/functions';
import { NodeIO } from '@gltf-transform/core';
import { KHRMeshQuantization } from '@gltf-transform/extensions';
import { addTri, addBlob, addBox, addQuad, addStrut, addPolyFrustum, createHeritageBuilder, exportHeritageGlb } from './lib/heritage-park-kit.mjs';
import { terrace } from './lib/bulguksa-terrace.mjs';
import { stoneWash } from './lib/stone-wash.mjs';
import { finishStone } from './lib/stone-grain.mjs';

const id='bulguksa-court', b=createHeritageBuilder();
const ash=0x90877b,gray=0xbeb5a3,light=0xd5cbb7,shade=0x766b5a;
const floor=1.64, half=9.25;
let x=0;
const box=(cx,cz,y,w,d,h,c=gray)=>addBox(b,x+cx-w/2,x+cx+w/2,floor+y,floor+y+h,cz-d/2,cz+d/2,c,0,{bottom:true});
const sq=(y,r,h,c)=>box(0,0,y,2*r,2*r,h,c);
const ring=(y,y1,r0,r1,hex=gray,sides=8,cx=0,cz=0)=>addPolyFrustum(b,{cx:x+cx,cz,y0:floor+y,y1:floor+y1,r0,r1,hex,sides,capBot:true,angleOff:Math.PI/sides});
const p=(u,y,z)=>[x+u,floor+y,z];
const beam=(a,d,r,c)=>addStrut(b,a,d,r,c);
const four=fn=>{
  for(let j=0;j<4;j++){
    const pt=(u,h,d)=>[p(u,h,d),p(d,h,-u),p(-u,h,-d),p(-d,h,u)][j];
    const block=(u,d,y,w,l,h,c)=>{
      const [a,,z]=pt(u,0,d);
      box(a-x,z,y,j%2?l:w,j%2?w:l,h,c);
    };
    fn(pt,block,j);
  }
};
// Successive radii share an edge. Internal discs would consume much of
// the triangle budget and leave coplanar faces inside the carved stone.
function profile(cx,cz,sides,levels){
  for(let k=1;k<levels.length;k++){
    const [y0,r0]=levels[k-1], [y1,r1,hex]=levels[k];
    addPolyFrustum(b,{cx:x+cx,cz,y0:floor+y0,y1:floor+y1,r0,r1,sides,hex,
      capBot:k===1,capTop:k===levels.length-1});
  }
}
function crown(y,h,east=false){
  // The east finial has a broad inverted bowl below the wheel stack,
  // ending in a short exposed spindle. The west lotus sits on its own bowl.
  const levels=east
    ? [[0,.4],[.07,.47,light],[.14,.4,gray],[.21,.22,gray],[.24,.18,ash]]
    : [[0,.21],[.04,.38,gray],[.09,.4,light],[.13,.17,ash]];
  const start=east?.24:.13,step=east?.115:.122;
  for(let i=0;i<4;i++){
    const t=start+step*i,r=(east?.41:.375)-.038*i;
    levels.push([t+step*.24,r,ash],[t+step*.49,r,light],[t+step*.72,r*.46,gray],[t+step,r*.45,ash]);
  }
  levels.push([.73,.115,ash],[.75,.32,gray],[.785,.32,light],[.838,.113,gray]);
  if(east)levels.push([.86,.055,ash],[1,.034,shade]);
  else levels.push([.87,.075,ash],[.907,.151,gray],[.95,.128,light],[1,.013,gray]);
  profile(0,0,12,levels.map(([t,r,c])=>[y+h*t,r,c]));
}
function enclosure(r){
  four((pt,block)=>{
    for(let i=-4;i<4;i++)block((i+.5)*r/4,r,0,r/4-.008,.22,.17,ash);
    for(let i=-2;i<2;i++)block(i*r/2,r,.17,.07,.07,.43,0x787470);
    for(const y of [.3,.59])beam(pt(-r,y,r),pt(r,y,r),.033,0x908d83);
  });
}
// West, Seokgatap. Two panelled stylobates, eight lotus seats and
// five receding soffit courses under each gently lifted stone roof.
x=-half;
enclosure(3.72);
sq(0,2.58,.26,ash);
function shaft(y,r,h,n){
  sq(y,r,h,gray);
  four((pt,block)=>{
    for(let i=0;i<=n;i++)block((2*i/n-1)*(r-.09),r,y,.18,.065,h,light);
    block(0,r,y+h-.064,2*r,.028,.064,ash);
  });
}
// AKS E0024943: sloping capstones, projecting moulding below the
// upper cap, and two separate courses carrying the first storey.
function slopingSlab(y,r,depth,rise,inset){
  sq(y,r,depth,light);
  four(pt=>addQuad(b,pt(-r,y+depth,r),pt(r,y+depth,r),
    pt(r-inset,y+depth+rise,r-inset),pt(inset-r,y+depth+rise,r-inset),gray));
}
shaft(.26,2.35,.58,3);
slopingSlab(.84,2.54,.145,.065,.5);
sq(1.05,2.04,.055,ash);sq(1.105,1.91,.065,gray);
shaft(1.17,1.78,1.06,3);
sq(2.23,1.875,.06,ash);
slopingSlab(2.29,2,.115,.065,.61);
sq(2.47,1.39,.072,ash);sq(2.542,1.235,.078,gray);
for(let i=0;i<8;i++){
  const u=Math.cos(i*Math.PI/4),v=Math.sin(i*Math.PI/4),r=3.16/Math.max(Math.abs(u),Math.abs(v));
  // Eight lotus seats with a central boss and ridges running down each petal.
  const cx=u*r,cz=v*r;
  ring(0,.09,.35,.32,gray,12,cx,cz);
  ring(.09,.14,.103,.085,light,8,cx,cz);
  const petal=(j,radius,y)=>p(cx+radius*Math.cos(j*Math.PI/4),y,cz+radius*Math.sin(j*Math.PI/4));
  for(let j=0;j<8;j++){
    for(const side of [-1,1]){
      const q=[petal(j,.07,.125),petal(j,.214,.158),petal(j,.312,.09),petal(j+side*.45,.19,.09)];
      if(side>0)q.reverse();
      addQuad(b,...q,side>0?gray:light);
    }
  }
}
for(const [y,r,h,w,top] of [[2.62,1.1,1.65,1.99,.91],[5.12,.82,.64,1.71,.73],[6.61,.65,.51,1.4,.5]]){
  shaft(y,r,h,1);
  const a=y+h;
  for(let k=0;k<5;k++)sq(a+.078*k,w-.48+.088*k,.078,k%2?ash:gray);
  sq(a+.39,w,.115,gray);
  four(pt=>{
    for(let j=-8;j<8;j++){
      const edge=i=>pt(i*w/8,a+.54+.14*(i/8)**6,w);
      const base=i=>pt(i*w/8,a+.48,w);
      const ridge=i=>pt(i*top/8,a+.85,top);
      addQuad(b,base(j),base(j+1),edge(j+1),edge(j),light);
      addQuad(b,edge(j),edge(j+1),ridge(j+1),ridge(j),gray);
    }
  });
  sq(a+.84,top,.01,gray);
}
sq(7.97,.45,.23,ash);ring(8.2,8.48,.39,.22,gray,16);crown(8.48,2.27);

// East, Dabotap. Cross stair, four carved corner columns and square core.
x=half;
enclosure(3.78);
sq(0,1.89,.18,ash);sq(.18,1.64,1.85,gray);sq(2.03,1.91,.26,light);
four((pt,block)=>{
  // NRICH 3D assembly record and its reference photograph:
  // https://portal.nrich.go.kr/kor/threedDabotab.do?menuIdx=748
  // Four flights have solid sloping stone cheeks and tall free posts
  // at the foot. There is no thin diagonal handrail suspended in air.
  const near=1.91,far=3.41,run=(far-near)/9,rise=2.29/9;
  for(let j=0;j<9;j++){
    const front=far-j*run,y=rise*j,c=j%2?gray:0xb3aa97;
    addQuad(b,pt(-.675,y,front),pt(.675,y,front),pt(.675,y+rise,front),pt(-.675,y+rise,front),c);
    addQuad(b,pt(-.675,y+rise,front),pt(.675,y+rise,front),pt(.675,y+rise,front-run),pt(-.675,y+rise,front-run),light);
  }
  block(0,2.57,0,1.92,1.86,.14,ash);
  for(const side of [-1,1]){
    const u=side*.803;
    const l=u-.14,r=u+.14;
    for(const [a,d] of [[l,1],[r,-1]]){
      const q=[pt(a,.14,far),pt(a,.14,1.64),pt(a,2.29,near),pt(a,.36,far)];
      if(d===1)q.reverse();
      addQuad(b,...q,gray);
    }
    addQuad(b,pt(l,.36,far),pt(r,.36,far),pt(r,2.29,near),pt(l,2.29,near),light);
    block(u,3.403,.14,.31,.312,1.59,gray);
    block(u,3.403,1.73,.301,.305,.042,light);
  }
  for(const u of [-1.35,1.35])block(u,1.645,.18,.22,.115,1.85,light);
  block(1.06,1.06,2.29,.68,.68,.19,ash);
  block(1.06,1.06,2.48,.55,.55,1.48,gray);
  block(1.06,1.06,3.96,.7,.7,.21,light);
  for(const u of [-.36,.36]){
    block(1.06+u,1.06,4.14,.45,.49,.19,ash);
    block(1.06,1.06+u,4.14,.49,.45,.19,ash);
  }
  block(1.06,1.06,4.32,1.23,1.23,.2,gray);
});
sq(2.29,.46,2.23,ash);sq(4.52,1.96,.21,light);sq(4.73,1.76,.13,gray);
four((pt,block)=>{
  for(let k=-2;k<2;k++)block(k*.791,1.582,4.86,.104,.104,.62,light);
  for(const y of [5,5.43])beam(pt(-1.582,y,1.582),pt(1.582,y,1.582),.062,gray);
});
ring(4.86,5.52,1.2,1.2,ash);ring(5.52,5.68,1.45,1.45,light);
ring(5.68,6.42,.78,.78,gray);ring(6.42,6.6,1.26,1.32,light);
ring(6.6,7.42,.53,.53,ash);
for(let i=0;i<8;i++){
  // Align railing posts and bamboo joints with the corners of the octagon.
  const radial=(j,r,h)=>p(r*Math.cos((j+.5)*Math.PI/4),h,r*Math.sin((j+.5)*Math.PI/4));
  beam(radial(i,1.26,5.68),radial(i,1.26,6.31),.084,light);
  for(const y of [5.77,6.25])beam(radial(i,1.26,y),radial(i+1,1.26,y),.066,gray);
  const [cx,,cz]=radial(i,.895,0);
  profile(cx-x,cz,8,[[6.6,.15],[6.68,.118,gray],[6.89,.105,light],[6.93,.144,ash],
    [6.975,.113,gray],[7.182,.112,light],[7.26,.156,gray]]);
  // A rib down the centre and a recessed seam between adjacent lobes.
  for(const side of [-1,1]){
    const rib=[[.79,7.205],[1.078,7.34],[1.213,7.615],[1.11,7.71]];
    const seam=[[.6,7.205],[.821,7.34],[.946,7.615],[1.03,7.71]];
    for(let k=1;k<rib.length;k++){
      const edge=i+side*.5;
      const q=[radial(i,...rib[k-1]),radial(edge,...seam[k-1]),radial(edge,...seam[k]),radial(i,...rib[k])];
      if(side>0)q.reverse();
      addQuad(b,...q,side>0?gray:light);
    }
  }
}
ring(7.18,7.27,1.045,.99,ash);
profile(0,0,8,[[7.71,1.14],[7.774,1.31,ash],[7.825,1.55,gray],[7.94,1.55,light],
  [8.13,.92,gray],[8.27,.44,gray],[8.45,.44,ash]]);
crown(8.45,1.84,true);
// Level the sandy courtyard over the sloping DEM, then connect the
// western exit and south gateway with descending stone courses.
x=0;
box(0,0,-6,38,22,6,0xd1c2a6);
for(let k=-8;k<=8;k++)box(0,k*.87,-.012,2.5,.854,.027,0xc2b9a9);
for(let k=0;k<19;k++)box(0,11.2+k*.4,-6,3.44,.4,6-.17*k,gray);
for(let k=0;k<19;k++)box(-19.2-k*.4,4,-6,.4,3,6-.221*k,gray);
// The east cloister sits on rising terrain. Keep the stepped stone
// strip outside the Dabotap fence and the full-height joint under the wall.
for(let k=0;k<8;k++)box(13.45+k*.74,-3,-.18,.74,16,.36+k*.171,k%2?gray:ash);
for(let k=0;k<6;k++)box(0,-7.6-.34*k,0,5.2,.34,.19*(k+1),gray);
// Front colonnade, lotus coloured brackets and transoms at Daeungjeon.
for(const u of [-7.86,-5.16,-2.51,2.51,5.16,7.86]){
  ring(1.02,1.35,.38,.32,ash,12,u,-10.16);
  ring(1.35,5.52,.26,.22,0x843523,16,u,-10.16);
  for(let j=0;j<4;j++){
    box(u,-10.08+j*.13,5.49+j*.27,.6+j*.24,.68+j*.29,.27,j%2?0x306555:0x993e2b);
    for(const d of [-1,1])box(u+d*(.25+j*.11),-9.71+j*.23,5.52+j*.27,.13,.26,.17,0xdb9a61);
  }
}
for(let k=0;k<4;k++)box(0,-10.2,5.11+k*.11,15.3,.24,.11,[0x245649,0xd19551,0x963e2c,0x357869][k]);
// One surviving west-facing lion at the top of the western flight.
x=half;
const carved=(u,v,y,rx,ry,rz,hex=gray)=>addBlob(b,{x:x+u,y:y+floor,z:v,rx,ry,rz,hex,jit:.035,flattenBottom:.94,sub:1});
// Commons Dabotap 04.jpg. Worn flat crown, long forelegs, incised
// mouth and broad chest. The lion looks west toward Seokgatap.
ring(2.29,2.39,.28,.355,ash,10,-1.49);
ring(2.39,2.48,.355,.355,gray,10,-1.49);
carved(-1.39,0,2.695,.212,.208,.173,ash);
carved(-1.54,0,2.825,.177,.196,.205,gray);
ring(2.85,2.982,.176,.137,gray,10,-1.57);
ring(2.982,3.155,.145,.111,gray,10,-1.595);
ring(3.155,3.178,.111,.074,light,10,-1.595);
carved(-1.713,0,3.048,.063,.034,.096,gray);
carved(-1.719,0,3.019,.055,.011,.098,0x453d34);
carved(-1.709,0,2.995,.066,.025,.108,light);
carved(-1.746,0,3.078,.036,.026,.042,ash);
for(const s of [-1,1]){
  carved(-1.35,s*.153,2.615,.129,.144,.073,ash);
  carved(-1.52,s*.134,2.805,.103,.128,.091);
  ring(2.503,2.82,.049,.081,gray,9,-1.566,s*.135);
  carved(-1.586,s*.135,2.517,.069,.039,.064,gray);
  carved(-1.428,s*.195,2.505,.087,.034,.048,ash);
  for(let j=-1;j<=1;j++)carved(-1.638,s*.135+j*.032,2.502,.029,.024,.016,gray);
  carved(-1.69,s*.069,3.11,.019,.013,.021,shade);
  beam(p(-1.712,3.116,s*.024),p(-1.674,3.143,s*.091),.018,light);
  for(let j=0;j<3;j++)beam(p(-1.69,2.946-j*.033,s*.013),p(-1.636,2.908-j*.036,s*.127),.015,ash);
}
x=0;
// Octagonal stone lantern on the approach axis.
const lamp=(a,h,r,t,c)=>ring(a,a+h,r,t,c,8,0,-4.3);
box(0,-4.3,.015,1.26,1.26,.16,ash);
lamp(.175,.2,.62,.36,gray);lamp(.375,.94,.17,.17,ash);
lamp(1.315,.18,.25,.49,light);lamp(1.495,.09,.49,.49,gray);
lamp(1.585,.53,.31,.31,gray);
for(let j=0;j<4;j++){
  const u=Math.cos(j*Math.PI/2),v=Math.sin(j*Math.PI/2);
  box(u*.291,-4.3+v*.291,1.67,u?.015:.184,v?.015:.184,.34,0x231c14);
}
lamp(2.115,.08,.59,.59,ash);lamp(2.195,.25,.59,.12,gray);
lamp(2.445,.12,.087,.136,ash);lamp(2.565,.16,.136,.02,light);

// Deep green lattice doors with the centre bay wider than its neighbours.
const bays=[-7.86,-5.16,-2.51,2.51,5.16,7.86];
const lattice=(u,y,w,h,color,z=-9.817)=>{
  // Flush strips, hidden backs in the opaque recessed panels.
  addQuad(b,p(u-w/2,y,z),p(u+w/2,y,z),p(u+w/2,y+h,z),p(u-w/2,y+h,z),color);
};
for(let i=0;i<5;i++){
  const u=(bays[i]+bays[i+1])/2,w=bays[i+1]-bays[i]-.26;
  box(u,-10.02,1.15,w,.14,3.9,0x562819);
  box(u,-9.92,1.95,w-.19,.07,2.91,0x19312a);
  for(let k=1;k<18;k++){
    const t=u+(k/18-.5)*(w-.19);
    lattice(t,1.95,k===9?.091:.025,2.91,k===9?0x902f1f:0x438172);
  }
  for(let k=0;k<=18;k++)lattice(u,1.95+k*.16,w-.15,.024,0x528775,-9.808);
  for(let k=0;k<4;k++)box(u+w*(k-1.5)/4,-9.91,1.26,w*.21,.08,.56,0x793a2b);
}
// Short hip ridges connecting the original roof ornaments to the tile slopes.
for(const s of [-1,1]){
  beam(p(10.68*s,7.8,-8.53),p(7.34*s,9.29,-11.27),.23,0x414246);
  beam(p(10.68*s,7.53,-8.53),p(7.34*s,8.6,-11.27),.34,0x37393c);
}
for(let k=-42;k<=42;k++){
  const u=k*.246;
  beam(p(u,6.84+.64*(u/10.5)**4,-8.76),p(u*.68,8.51+.3*(u/10.5)**4,-11.33),.074,0x515459);
  beam(p(u,6.77+.64*(u/10.5)**4,-8.705),p(u,6.77+.64*(u/10.5)**4,-8.84),.081,0xa67049);
}
// Original strokes of the right-to-left 大雄殿 plaque.
box(0,-8.96,5.03,3.85,.18,1.48,0x773628);
box(0,-8.85,5.11,3.67,.09,1.32,0x241d19);
function glyph(u,paths){
  const point=(a,h)=>p(u+(a-5)*.101,6.29-h*.103,-8.781);
  for(const path of paths){
    for(let i=2;i<path.length;i+=2)
      beam(point(path[i-2],path[i-1]),point(path[i],path[i+1]),.045,0xffebc4);
  }
}
glyph(1.16,[[.3,4,9.7,3],[5,.3,4.5,5,3,8,.4,9.7],[5,4,7,8,9.6,9.7]]);
glyph(0,[[0,3,4,2],[2,.2,1.6,5,0,8],[3,4,1.6,9,4,8],[3.4,7,4.3,9],[6,.4,4,4],[7,.3,8,1.6],[5,2,5,10],[7.4,2,7.4,9],[5,2.5,10,2],[5,4.7,9.4,4.4],[5,6.8,9.4,6.5],[5,9.3,10,9]]);
glyph(-1.16,[[1,1,5,.6,5,2.6,1,3],[1,.6,1,7,0,10],[1,5,5,4.6],[2.6,3.4,2.6,7],[4,3.4,4,7],[1,7.2,5.4,6.9],[3,8,1.6,9.8],[4,8,5.3,9.5],[5.4,4,6.6,2.7,6.6,.7,8.7,.7,8.7,3,10,3],[5.7,5,9.4,4.6,8,7.5,5.8,9.9],[6,5.4,8.3,8.6,10,9.6]]);

// The front terrace is a model of its own, so that each file stays inside the landmark budget.
const front=createHeritageBuilder();
terrace(front,{addQuad,addBox,addStrut,addTri});

async function save(b,id){
  const outPath='public/models/heroes/'+id+'.glb';
  const stats=await exportHeritageGlb(b,{prefix:id,outPath});
  const io=new NodeIO(),doc=await io.read(outPath);
  stoneWash(doc,floor+10.76,14,[.5,.42,.31]);
  const prim=doc.getRoot().listMeshes()[0].listPrimitives()[0];
  const pos=prim.getAttribute('POSITION'),uv=prim.getAttribute('TEXCOORD_0');
  for(let i=0;i<pos.getCount();i++){
    const [u,y,z]=pos.getElement(i,[]);
    const wash=z>9?.34:y<=floor+.03?.055:Math.hypot(Math.abs(u)-half,z)<5.6?.84:z< -8.6?.56:.28;
    uv.setElement(i,[Math.max(.007,Math.min(.99,uv.getElement(i,[])[0]*wash)),.5]);
  }
  finishStone(doc);
  // Pack linear colours, lighting UVs and normals. Weld only fully identical vertices.
  const rgb=prim.getAttribute('COLOR_0'),nor=prim.getAttribute('NORMAL');
  rgb.setArray(Uint8Array.from(rgb.getArray(),v=>Math.round(v*255))).setNormalized(true);
  uv.setArray(Uint16Array.from(uv.getArray(),v=>Math.round(v*65535))).setNormalized(true);
  nor.setArray(Int8Array.from(nor.getArray(),v=>Math.round(v*127))).setNormalized(true);
  doc.createExtension(KHRMeshQuantization).setRequired(true);
  await doc.transform(weld());
  await io.registerExtensions([KHRMeshQuantization]).write(outPath,doc);
  console.log(id,stats);
}
await save(b,id);
await save(front,'bulguksa-terrace');
