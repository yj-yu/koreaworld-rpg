// Korea Expressway Corporation, 77 Hyeoksin 8-ro, Gimcheon.
// The OpenStreetMap parcel 547562088 encloses the playing fields and
// parking too. Keep the exclusion on the modelled buildings and paths.
// See audit/regional-landmarks/gimcheon-ex.md for the 25-storey study.
import {addBox,addStrut,addBlob,addZelkovaTree,addPolyFrustum} from './lib/heritage-park-kit.mjs';
import {farBox,flat,inset,letters,parapet,prism,rect,toWorld,wallFrame} from './lib/modern-kit.mjs';
import {civicGlass} from './lib/civic-glass.mjs';
import {writeOffice} from './lib/songdo-office.mjs';
import {registerFiles} from './watermark-assets.mjs';

const x=106831,z=159499,ry=-.221,skirt=-16.5,top=109.53,deck=13.49;
// The walking route bends round the grove on the west. The narrow
// eastern return reaches the four rows of solar panels without
// enclosing the open parking area between them and the garden.
const planLocal=[
  [-94.17,54.45],[-88.46,35.02],[-80.07,35.02],[-81.84,-66.17],[-42.98,-65.8],[-34.99,-32.69],
  [27.71,-32.7],[33.34,-70.63],[74.69,-66.55],[71.55,35.35],[72.52,35.27],[76.74,86.47],
  [75.9,86.54],[77.23,90.7],[94.1,85.3],[95.02,88.19],[111.87,82.8],[113.76,88.7],
  [129.67,83.61],[140.62,117.83],[126.99,122.19],[125.1,116.3],[109.15,121.4],[108.23,118.51],
  [91.38,123.9],[89.71,118.67],[78.88,122.13],[67.93,87.91],[74.48,85.81],[70.41,36.46],
  [36.38,36.46],[31.72,18.19],[11.61,18.19],[11.61,27.95],[8.02,38.84],[14.52,43.09],
  [18.83,48.42],[20.36,54.91],[19.97,58.23],[16.98,64.27],[14.52,66.73],[8.24,69.99],
  [1.05,70.67],[-2.5,69.99],[-14.46,65.2],[-22.07,81.26],[-27.4,98.99],[-27.07,126.59],
  [-32.93,126.59],[-32.93,113.14],[-36.75,91.78],[-56.7,97.95],[-76.79,91.15],[-89.13,76.78]
];
const projected=P=>P.map(p=>toWorld(...p,ry).map(v=>+v.toFixed(4)));
const facade=civicGlass({seed:547562088,base:[72,104,126],occupancy:.26,rough:.26,metal:.2});
const {b,lit,glass,wrap}=facade;
const coll=[],plat=[],plan=projected(planLocal);
const viewColl=[];
function sight(part){viewColl.push(coll.length);coll.push(part)}
const frame=0xcbd2d3,snow=0xf0f0e8,steel=0x778999,slate=0x405569,ink=0x263a48;
const sand=0xb8aa94,red=0x985f47,clay=0xbd8f67,paver=0xcfc8b8,granite=0x918e86,moss=0x798553;
const at=([u,v],h)=>[u,h,v];
const mix=(P,Q,t)=>P.map((n,i)=>n+(Q[i]-n)*t);
const box=(...p)=>addBox(b,...p);
const beam=(a,c,w,hex)=>addStrut(b,a,c,w,hex);
const face=(P,c)=>b.pushQuad(0,...P,c);
const cap=(P,y,h,c)=>prism(b,P,y,h,c,{bottom:true});
const front=(l,r,a,c,v)=>[[l,a,v],[r,a,v],[r,c,v],[l,c,v]];
const pier=(u,v,y,h,r,R,c,n=10)=>addPolyFrustum(b,{cx:u,cz:v,r0:r,r1:R,y0:y,y1:h,hex:c,sides:n});
const sign={pushQuad:(_,a,c,d,e)=>lit([a,c,d,e],'white')};

// The 25-storey main block presents four central bays inside two pale
// corner strips. Dark photovoltaic sills sit outside the office windows.
const left=-25.04,right=25.04,south=12.65,north=-18.93;
const roof=103.69,story=(roof-deck)/22;
const P=rect(left,right,north,south);
prism(b,P,skirt,-1.28,slate);
wrap(P,-1.28,deck,3,{pitch:1.53,floor:31});
wrap(P,deck,roof,22,{pitch:1.49,floor:3});
flat(b,P,roof,frame);
parapet(b,P,roof,.52,snow,{t:.16});
coll.push({pts:P,h:roof+.52});
for(const side of [1,-1]){
  const v=side>0?south:north;
  const pane=(a,c,y,h,d)=>front(a*side,c*side,y,h,v+d*side);
  const ledge=(a,c,y,h,D,d)=>face([[a*side,y,v+D*side],[c*side,y,v+D*side],
    [c*side,h,v+d*side],[a*side,h,v+d*side]],steel);
  for(let j=0;j<22;j++){
    const y=deck+j*story;
    // The opaque spandrels run past the corner piers. Leave a fine
    // weather line between consecutive courses and a deep lip at the sill.
    for(const s of [-1,1]){
      const a=s>0?15.94:left,c=s>0?right:-15.94;
      face(pane(a,c,y-.046,y+1.61,.106),frame);
      face(pane(a,c,y+.13,y+.58,.159),snow);
      face(pane(a,c,y+.67,y+.74,.169),steel);
      face(pane(a,c,y+2.63,y+2.74,.129),steel);
    }
    face(pane(-15.94,15.94,y,y+1.57,.155),j%3?slate:0x3c5161);
    ledge(-15.94,15.94,y+1.02,y+1.78,.88,.17);
    face(pane(left,right,y+.91,y+1.16,.88),frame);
    ledge(left,right,y+1.16,y+1.19,.88,0);
    for(let i=0;i<8;i++){
      const a=-15.94+i*3.985;
      face(pane(a+.052,a+3.917,y+.08,y+.87,.187),i%3?0x1d3e58:0x294764);
    }
    face(pane(-15.94,15.94,y+3.1,y+3.214,.128),steel);
  }
  for(let i=0;i<=12;i++){
    const u=i===0?left:i===12?right:(i-6)*3.985;
    const w=i%2?.073:.216;
    const d=i%2?.26:1.07;
    const a=v+side*.03,c=v+side*d;
    box(u-w,u+w,deck-.22,roof+.42,Math.min(a,c),Math.max(a,c),i%2?steel:snow);
  }
}

// The two service walls have a much narrower vertical opening. End the
// fins below the roof grille and carry the banding around both corners.
for(const s of [-1,1]){
  const u=s*right;
  const point=(v,y,d)=>[u+s*d,y,v*s];
  const side=(v,w,y,h,d)=>[point(w,y,d),point(v,y,d),point(v,h,d),point(w,h,d)];
  for(let j=0;j<22;j++){
    const y=deck+j*story;
    const a=s>0?north:-south,c=s>0?south:-north;
    face(side(a,c,y+.12,y+1.46,.138),frame);
    face(side(a,c,y+.24,y+.52,.16),snow);
    face(side(a,c,y+1.53,y+1.71,.18),slate);
    for(const v of [-6.31,2.49])face(side(v,v+4.31,y,y+story,.22),snow);
  }
  for(let j=0;j<8;j++){
    const v=-6.17+j*1.81;
    beam(point(v,deck,.39),point(v,roof-1.6,.39),j%2?.187:.26,j%2?frame:snow);
  }
  face(side(-9.13,9.13,roof-3.83,roof+.98,1.09),ink);
  for(let i=0;i<13;i++){
    const y=roof-3.62+i*.355;
    face(side(-9.13,9.13,y,y+.117,1.18),steel);
  }
  for(const v of [-9.16,-4.56,0,4.56,9.16])beam(point(v,roof-3.92,1.23),point(v,roof+1.13,1.23),.117,frame);
  for(let j=0;j<11;j++){
    const v=-8.09+j*1.62;
    beam(point(v,roof,.33),point(v,roof+.61,1.12),.112,slate);
  }
}
// Thin vertical blades rise above the corner roofs and form an open
// crown. Plant boxes and two recessed wells remain visible from above.
const plant=rect(-16.08,16.08,-14.29,10.17);
prism(b,plant,roof,105.09,slate);
coll.push({pts:plant,low:roof,h:105.09});
for(const s of [-1,1]){
  const v=s>0?12.84:-19.12;
  const louver=(a,c,y,h,d)=>front(s*a,s*c,y,h,v+s*d);
  const screen=rect(-16.17,16.17,v-.47,v+.47);
  coll.push({pts:screen,low:roof,h:top});
  face(louver(-16.13,16.13,roof-.54,top-.33,.09),slate);
  face(louver(16.13,-16.13,roof-.54,top-.33,-.09),steel);
  for(let j=0;j<10;j++){
    const y=roof-.39+.53*j;
    face(louver(-16.13,16.13,y,y+.18,.19),j%3?steel:frame);
  }
  box(-16.2,16.2,top-.36,top,v-.49,v+.49,frame);
  for(let j=0;j<=16;j++){
    const u=(j-8)*2.012;
    box(u-.088,u+.088,roof-.21,top-.33,v-.43,v+.43,j%4?steel:snow);
  }
  // Omit the company emblem. The name is modelled as individual strokes.
  const label={x:0,y:104.56,h:3.37,track:.184,dir:[s,0],depth:.028};
  letters(b,'한국도로공사',{...label,z:v+s*.56,weight:.134,hex:ink});
  letters(sign,'한국도로공사',{...label,z:v+s*.71,weight:.086});
}
for(const u of [-11.09,-4.07,2.95,9.97]){
  for(const v of [-9.91,2.32]){
    box(u-2.46,u+2.46,105.09,106.66,v-2.48,v+2.48,snow);
    pier(u,v,106.66,106.92,2.23,2.16,steel);
    pier(u,v,106.92,107.05,1.89,1.79,ink);
    for(const k of [-1,0,1])beam([u-1.57,107.12,v+k*.75],[u+1.57,107.12,v+k*.75],.066,frame);
    coll.push({pts:rect(u-2.46,u+2.46,v-2.48,v+2.48),low:105.09,h:107.12});
  }
}
for(const u of [left+.48,right-.48])for(const v of [north+.48,south-.48]){
  pier(u,v,roof,roof+1.41,.168,.131,steel,6);
  for(const d of [-1,1])lit(front(u-d*.18,u+d*.18,roof+1.31,roof+1.73,v+.15*d),'red');
}

// Two auditoria flank the entrance. Follow the slight change of angle
// at the north end of each wing. Both roofs rise above the rear slope.
const halls=[
  [[-81,-65],[-44,-65],[-35.91,-31.52],[-36.38,12.65],[-43.62,35.29],[-78.89,35.29]],
  [[28.72,-31.52],[34.16,-69.37],[73.49,-65.49],[70.41,35.29],[37.29,35.29],[31.51,12.65]],
];
const hallHeight=19.92;
function fins(p,q,n){
  const {at,L}=wallFrame(p,q);
  for(let k=0;k<=n;k++){
    const u=L*k/n;
    // Give the recessed gasket a flat front. Keep the projecting
    // blades and their narrow metal nosing in relief.
    if(k%4){
      face([at(u+.094,-4.13,.31),at(u-.094,-4.13,.31),
        at(u-.094,hallHeight-.46,.31),at(u+.094,hallHeight-.46,.31)],steel);
    }else beam(at(u,-4.13,.29),at(u,hallHeight-.46,.29),.259,frame);
    face([at(u,-4.16,.14),at(u,-4.16,.71),at(u,hallHeight-.46,.71),at(u,hallHeight-.46,.14)],frame);
    if(k%3===0)beam(at(u,-4.16,.68),at(u,hallHeight-.46,.68),.084,snow);
  }
  for(let k=0;k<5;k++){
    const h=-4.13+k*4.72;
    face([at(L,h,.22),at(0,h,.22),at(0,h+.79,.22),at(L,h+.79,.22)],slate);
    face([at(L,h+.71,.33),at(0,h+.71,.33),at(0,h+.97,.33),at(L,h+.97,.33)],frame);
    face([at(L,h+3.13,.16),at(0,h+3.13,.16),at(0,h+3.26,.16),at(L,h+3.26,.16)],steel);
  }
}
for(const [i,Q] of halls.entries()){
  const frontEdge=i?3:4,flank=i?2:5;
  prism(b,Q,skirt,-4.22,granite);
  wrap(Q,-4.22,hallHeight-.61,5,{pitch:1.69,floor:30});
  cap(inset(Q,.46),hallHeight-.61,hallHeight,snow);
  parapet(b,Q,hallHeight,.57,frame,{t:.19});
  coll.push({pts:Q,h:hallHeight+.57});
  fins(Q[frontEdge],Q[frontEdge+1],20);
  fins(Q[flank],Q[(flank+1)%Q.length],43);
  // Narrow openings in the plinth, exposed beside the western garden.
  const wall=wallFrame(Q[frontEdge],Q[frontEdge+1]);
  for(let j=0;j<9;j++){
    const a=.83+j*(wall.L-1.28)/9,c=a+(wall.L-1.28)/9-.3;
    for(let k=0;k<7;k++){
      const y=-7.55+k*.33;
      const edge=(u,y)=>wall.at(u,y,.088);
      face([edge(c,y),edge(a,y),edge(a,y+.179),edge(c,y+.179)],k%3?slate:ink);
    }
  }
  // Recessed garden at the front, blue barrel over the northern plant.
  const u=i?53.84:-60.5;
  const lawn=rect(u-14.19,u+14.19,-13.37,32.69);
  flat(b,lawn,hallHeight+.051,moss);
  for(let k=0;k<7;k++){
    const z=-10.61+k*6.14;
    flat(b,rect(u-12.81,u+12.81,z,z+.38),hallHeight+.088,sand);
  }
  const bd=(j,t)=>{
    const a=j*Math.PI/12;
    return [u-16.06*Math.cos(a),hallHeight+.55+6.16*Math.sin(a),t];
  };
  const start=i?-61.75:-60.13,finish=-16.21;
  for(let j=0;j<12;j++){
    const a=bd(j,start),c=bd(j,finish),d=bd(j+1,finish),e=bd(j+1,start);
    face([a,c,d,e],j%4===0?0x92aebb:0x6c96ad);
    beam(c,d,.138,snow);
    beam(a,c,.077,frame);
    for(let k=1;k<6;k++){
      const v=start+(finish-start)*k/6;
      beam(bd(j,v),bd(j+1,v),.094,snow);
    }
    const P=[a,c,d,e].map(([x,,z])=>[x,z]);
    const reverse=a[1]<e[1];
    coll.push({pts:reverse?P.reverse():P,low:hallHeight,h:Math.max(a[1],e[1]),fall:[Math.abs(a[1]-e[1]),e[0]-a[0]]});
  }
  for(const v of [start,finish])for(let j=0;j<12;j++){
    const p=bd(j,v),q=bd(j+1,v),s=[p[0],hallHeight,v],r=[q[0],hallHeight,v];
    face(v===start?[r,s,p,q]:[s,r,q,p],slate);
  }
}
// Stop the stone at the two glass corners. The return tapers back
// inside the tower, keeping the joint closed without covering a pane.
const link=[[-37,-31.52],[29.14,-31.52],[32.26,south],[right,south],[24.83,-18.68],
  [-24.83,-18.68],[left,south],[-36.79,south]];
prism(b,link,skirt,22.37,sand);
coll.push({pts:link,h:22.37});
for(const side of [-1,1]){
  for(let j=0;j<5;j++)for(let k=0;k<2;k++){
    const u=side*(27.07+2.78*k),h=1.77+4.25*j;
    glass(front(u-.69,u+.69,h,h+2.67,12.79),1,1,51+k,31+j);
    box(u-.78,u+.78,h-.11,h+.08,12.75,13.04,frame);
  }
}

// Rear service corridor, a raised strip of narrow windows above the
// loading side. Its sill remains outside the hill on the eastern return.
const {at:backPoint,L:width}=wallFrame(link[0],link[1]);
for(let i=0;i<16;i++){
  const u=(i+.16)*width/16,w=(i+.86)*width/16;
  for(let j=0;j<4;j++){
    const y=6.16+j*4.12,h=y+2.71;
    glass([backPoint(w,y,.09),backPoint(u,y,.09),backPoint(u,h,.09),backPoint(w,h,.09)],2,1,2*i,j+34);
    beam(backPoint(u,y,.17),backPoint(w,y,.17),.109,frame);
  }
}
for(let k=0;k<4;k++){
  const v=-30.75+2.83*k;
  for(let i=0;i<9;i++){
    const u=-32.18+i*6.38;
    box(u,u+5.62,22.37,22.8,v,v+2.12,steel);
    flat(b,rect(u+.11,u+5.51,v+.11,v+2.01),22.88,0x345a7b);
  }
}

// The glazed lobby projects from a tall recess. Keep the underside of the
// portico and its centre line open. The two sides are warm limestone.
const vestibule=[[-11.38,12.54],[11.38,12.54],[9.82,21.22],[-9.82,21.22]];
wrap(vestibule,.06,10.47,2,{pitch:1.31,floor:33});
sight({pts:vestibule,h:10.47});
for(const s of [-1,1]){
  const u=s*15.41;
  const stone=rect(u-3.22,u+3.22,12.39,17.02);
  prism(b,stone,skirt,deck+.45,sand);
  coll.push({pts:stone,h:deck+.45});
  for(let j=0;j<8;j++){
    const h=1.13+j*1.62;
    face(front(u-3.22,u+3.22,h,h+.063,17.08),granite);
  }
}
for(let j=0;j<=12;j++){
  const u=-9.83+j*19.66/12;
  beam([u,.38,21.31],[u,10.58,21.31],.083,frame);
}
for(const y of [3.95,5.38,8.54])beam([-9.85,y,21.34],[9.85,y,21.34],.109,frame);
const hood=rect(-10.23,10.23,12.47,25.78);
cap(hood,6.03,6.79,frame);
flat(b,inset(hood,-.45),6.81,slate);
sight({pts:hood,low:6.03,h:6.81});
for(const u of [-4.92,0,4.92]){
  box(u-2.28,u+2.28,.32,4.62,21.26,21.43,ink);
  for(let k=0;k<4;k++){
    const a=u-2.14+k*1.07;
    glass(front(a,a+1.01,.55,4.4,21.44),1,1,41+k,36);
    face(front(a,a+1,2.55,2.62,21.51),frame);
    if(k===1||k===2){
      // Keep the pull 11 cm out from the pane and the lens clear at the sill.
      const p=u+(k===1?-.217:.153),grip=21.55;
      beam([p,2.4,grip],[p,3.38,grip],.043,sand);
      for(const y of [2.47,3.31])beam([p,y,21.428],[p,y,grip],.036,frame);
    }
  }
  lit(front(u-2.09,u+2.09,4.41,4.51,21.5),'warm');
  for(const off of [-2.23,2.15])lit(front(u+off,u+off+.074,1.66,4.43,21.497),'warm');
}
for(const u of [-8.42,8.42]){
  pier(u,24.07,skirt,6.09,.29,.28,frame);
  sight({pts:rect(u-.29,u+.29,23.78,24.36),h:6.13});
}
for(let i=0;i<10;i++){
  const u=-9.63+1.96*i;
  lit([[u,6.01,22],[u+1.63,6.01,22],[u+1.63,6.01,24.9],[u,6.01,24.9]],i%2?'lobby':'frost');
}
box(-9.07,9.07,4.69,5.97,21.26,21.54,slate);
letters(sign,'한국도로공사',{x:0,y:4.88,z:21.57,h:.74,weight:.095,track:.16,depth:.019});

// The hillside falls from the north-east towards the western service
// road. Step the terrace with the terrain, and approach the lobby around
// the west edge of the planted oval. Use the same heights for the
// collision query, the retaining wall, the paving and the brass inlays.
const drive=[
  [21.14,-10.44,10.44,1.64],
  [27.76,-10.81,10.44,1.01],
  [33.16,-16.36,8.66,0.41],
  [39.28,-22.65,-4.67,-0.25],
  [46.62,-26.83,-13.48,-1.07],
  [56.44,-28.52,-17.13,-2.06],
  [65.64,-27.25,-17.31,-2.48],
  [73.36,-28.91,-19.62,-2.99],
  [80.81,-31.65,-23.15,-3.78],
  [88.17,-33.69,-25.83,-4.6],
  [98.82,-34.5,-28.56,-5.82],
  [107.12,-33.24,-28.88,-6.81],
  [113,-31.76,-28.24,-7.57],
];
for(let j=0;j+1<drive.length;j++){
  const [v,l,r,y]=drive[j],[w,L,R,h]=drive[j+1];
  const polygon=[[l,v],[r,v],[R,w],[L,w]],s=(h-y)/(w-v);
  const level=(_,t)=>y+(t-v)*s;
  const [dx,dz]=toWorld(0,s,ry);
  plat.push({pts:projected(polygon),slope:[y-v*s,dz,0,dx]});
  prism(b,polygon,skirt,level,granite);
  face([[l,y,v],[L,h,w],[R,h,w],[r,y,v]],paver);
  function stripe(p,q,t,k,c,d=.024){
    const at=(i,f)=>mix(mix([l,y+d,v],[r,y+d,v],i),mix([L,h+d,w],[R,h+d,w],i),f);
    face([at(p,t),at(p,k),at(q,k),at(q,t)],c);
  }
  const count=Math.ceil((w-v)/2.18);
  for(let k=0;k<count;k++){
    for(let i=0;i<5;i++){
      const p=.112+i*.155;
      stripe(p,p+.149,k/count,(k+.948)/count,(j+i+k)%3?0xb5b0a9:0xc5c2bc);
    }
    stripe(.038,.962,k/count,(k+.03)/count,steel,.035);
  }
  for(const p of [.067,.91]){
    stripe(p,p+.024,0,1,slate,.047);
    stripe(p+.006,p+.011,0,1,clay,.056);
  }
  if(j>1&&j<8&&j!==5){
    const a=[l+.18,y,v],c=[L+.18,h,w];
    for(const f of [0,.5]){
      const [u,H,z]=mix(a,c,f);
      box(u-.099,u+.099,H-.09,H+.97,z-.099,z+.099,slate);
      coll.push({pts:rect(u-.115,u+.115,z-.11,z+.11),h:H+.97});
    }
    for(const d of [.33,.92])beam([l+.18,y+d,v],[L+.18,h+d,w],.066,d>.5?clay:frame);
  }
}
const light=(u,v,y)=>{
  pier(u,v,skirt,y+.18,.34,.33,steel,8);
  pier(u,v,y,y+1.26,.173,.19,ink,8);
  for(const j of [-1,1])lit(front(u-j*.174,u+j*.174,y+.89,y+1.21,v+.19*j),'warm');
  coll.push({pts:rect(u-.26,u+.26,v-.26,v+.26),h:y+1.26});
};
for(const [v,l,r,h] of drive.slice(1,7))light(l+1.61,v,h);
for(const u of [-9.83,9.83])light(u,23.04,1.46);

// Stacked oval island in front of the tower. The height increases to the
// east, where the ground rises above the entry level.
const circle=(u,v,r,a,n=22)=>Array.from({length:n},(_,i)=>[u+r*Math.cos(2*Math.PI*i/n),v+a*Math.sin(2*Math.PI*i/n)]);
const oval=circle(2.87,54.91,16.31,14.67,30);
const slope=(u,v)=>1.24+.167*u+.058*(v-48);
prism(b,oval,skirt,slope,granite);
for(let i=0;i<oval.length;i++){
  const p=oval[i],q=oval[(i+1)%oval.length],h=slope(...p),k=slope(...q);
  b.pushTri(0,at(p,h),at([2.87,54.91],slope(2.87,54.91)),at(q,k),i%3?moss:0x70875a);
  beam(at(p,h),at(q,k),.146,sand);
  if(i%2===0){
    const [x,z]=mix(p,[2.87,54.91],.164);
    addBlob(b,{x,z,y:slope(x,z)+.43,rx:1.56,ry:.91,rz:1.48,hex:i%4?0x516c3b:0x486648,seed:220+i,sub:0});
  }
}
coll.push({pts:oval,h:4.94});
for(const [i,[x,z]] of [[-8.37,53],[-4.69,48.46],[-3.78,59.93],[1.21,53.75],[4.96,62.21],
  [6,45.93],[9.49,56.78],[13.78,51.15]].entries()){
  const y=slope(x,z);
  addZelkovaTree(b,{x,z,y,detail:'low',scale:i%3?1.26:1.64,seed:13+i});
  coll.push({pts:rect(x-.35,x+.35,z-.35,z+.35),h:y+4.65});
}

// At the road the coarse terrain drops more than three metres below the
// surveyed walk. Let the lower flight run into the hillside. Only the
// upper treads show where the ground reaches the path sooner.
const [toe,L,R,high]=drive.at(-1),rise=.164,run=.37,landing=1.32;
const stepY=i=>high-i*rise,stepZ=i=>toe+i*run+(i>=15?landing:0);
for(let i=1;i<=30;i++){
  const v=stepZ(i-1),w=stepZ(i),y=stepY(i),P=rect(L,R,v,w);
  prism(b,P,skirt,y,granite,{roofHex:i===15?sand:paver});
  face([[L+.19,y+.013,w-.063],[L+.19,y+.013,w-.014],
    [R-.19,y+.013,w-.014],[R-.19,y+.013,w-.063]],slate);
  if(i%5===1)for(const u of [L+.31,R-.64])lit(front(u,u+.33,y+.048,y+.116,v+.023),'warm');
  plat.push({pts:projected(P),slope:[y,0,0]});
}
for(const u of [L+.103,R-.103]){
  for(const [a,c,v,w] of [[0,15,toe,toe+15*run],[15,15,toe+15*run,stepZ(15)],[15,30,stepZ(15),stepZ(30)]]){
    const y=stepY(a),h=stepY(c);
    const H=z=>y+(h-y)*(z-v)/(w-v);
    // A continuous stone coping, with joints only at the two ends.
    // At each riser the sloping sides extend into the tread below.
    const A=v-(a===0?.045:0),B=w+(c===30?.045:0);
    const section=z=>[u-.089,u+.089].map(x=>[x,H(z)+.13,z]);
    const [p,q]=section(A),[r,s]=section(B);
    const down=([x,y,z])=>[x,y-.37,z];
    face([p,r,s,q],sand);
    face([p,down(p),down(r),r],sand);
    face([q,s,down(s),down(q)],sand);
    if(a===0)face([p,q,down(q),down(p)],sand);
    if(c===30)face([r,down(r),down(s),s],sand);
    const n=Math.max(1,(c-a)/3);
    for(let j=0;j<n;j++){
      const start=v+(w-v)*j/n,end=v+(w-v)*(j+1)/n,k=H(start);
      box(u-.048,u+.048,k+.084,k+.98,start-.048,start+.048,steel);
      coll.push({pts:rect(u-.09,u+.09,start,end),h:k+.99});
    }
    for(const d of [.48,.96])beam([u,y+d,v],[u,h+d,w],.081,d>.5?clay:frame);
  }
  const w=stepZ(30),y=stepY(30);
  box(u-.048,u+.048,y+.083,y+.99,w-.048,w+.048,steel);
}

// The west garden shares the exact cross section of the middle landing.
// The pergola is open on the garden side. A low stone bench wraps its
// western half, under an upper course of beams and nine timber slats.
const [,l0,,h0]=drive[5],[,l1,,h1]=drive[6],v0=drive[5][0],v1=drive[6][0];
const pitch=(h1-h0)/(v1-v0),level=v=>h0+(v-v0)*pitch;
const garden=[[-67.28,v0],[l0,v0],[l1,v1],[-41.12,v1],[-46.3,69.17],[-61.29,69.17],[-67.28,65]];
const [gx,gz]=toWorld(0,pitch,ry);
plat.push({pts:projected(garden),slope:[level(0),gz,0,gx]});
prism(b,garden,skirt,(_,v)=>level(v),granite);
const pave=([u,v],d=.013)=>[u,level(v)+d,v];
for(let i=1;i+1<garden.length;i++){
  b.pushTri(0,pave(garden[0]),pave(garden[i+1]),pave(garden[i]),paver);
}
for(let j=0;j<16;j++){
  const a=-66.48+2.35*j;
  for(let i=0;i<4;i++){
    const v=v0+.11+i*2.27;
    face(rect(a,a+2.26,v,v+2.19).reverse().map(p=>pave(p,.043)),(i+j)%4===0?0xbb9280:0xcabeb0);
  }
}
for(const v of [v0+.36,v1-.36])beam(pave([-66.89,v],.062),pave([l0-.16,v],.062),.071,red);
const U=-54.49,V=63.61,Y=level(V),timber=0x614239;
pier(U,V,Y-.26,Y+.16,3.47,3.47,frame,24);
plat.push({pts:projected(circle(U,V,3.47,3.47,24)),slope:[Y+.16,0,0]});
for(const i of [-1,1]){
  for(const j of [-1,1]){
    const u=U+1.62*i,v=V+1.62*j;
    box(u-.155,u+.155,Y+.14,Y+3.39,v-.155,v+.155,timber);
    box(u-.21,u+.21,Y+.14,Y+.5,v-.21,v+.21,slate);
    for(const k of [-1,1]){
      lit(front(u-.096*k,u+.096*k,Y+2.29,Y+2.61,v+.167*k),'warm');
      const a=u+.167*k;
      lit([[a,Y+2.29,v+.096*k],[a,Y+2.29,v-.096*k],[a,Y+2.61,v-.096*k],[a,Y+2.61,v+.096*k]],'warm');
    }
    sight({pts:rect(u-.19,u+.19,v-.19,v+.19),h:Y+3.39});
  }
  box(U-3.2,U+3.2,Y+3.14,Y+3.49,V+i*1.62-.115,V+i*1.62+.115,timber);
  box(U+i*1.62-.11,U+i*1.62+.11,Y+3.01,Y+3.28,V-2.94,V+2.94,timber);
}
for(let i=-4;i<=4;i++){
  const u=U+.664*i,w=3.05-.042*i*i;
  box(u-.093,u+.093,Y+3.48,Y+3.68,V-w,V+w,red);
  lit([[u-.063,Y+3.466,V-1.42],[u+.063,Y+3.466,V-1.42],[u+.063,Y+3.466,V+1.42],[u-.063,Y+3.466,V+1.42]],'warm');
}
sight({pts:rect(U-3.2,U+3.2,V-3.05,V+3.05),low:Y+3.01,h:Y+3.68});
const bench=(k,r)=>[U-r*Math.sin(k*Math.PI/12),V+r*Math.cos(k*Math.PI/12)];
for(let k=0;k<12;k++){
  const Q=[bench(k,2.43),bench(k,3.01),bench(k+1,3.01),bench(k+1,2.43)];
  prism(b,Q,Y+.15,Y+.57,sand);
  for(const r of [2.61,2.84])beam(at(bench(k,r),Y+.61),at(bench(k+1,r),Y+.61),.138,timber);
  const a=bench(k,2.413),c=bench(k+1,2.413);
  lit([at(a,Y+.413),at(c,Y+.413),at(c,Y+.484),at(a,Y+.484)],'warm');
  coll.push({pts:Q,h:Y+.68});
}

// The stone plaque faces the pond side of the path. Split each planted
// bed from the walk so that the walls also guard the change in level.
const plaque=[[-46.15,52.87],[-39.47,52.87],[-39.2,54.36],[-45.63,54.36]];
prism(b,plaque,-1.56,.72,0x887e75);
cap(inset(plaque,-.14),.71,.82,0x9c8f83);
letters(b,'한국도로공사',{x:-42.53,y:-.91,z:54.38,h:.733,hex:ink,weight:.09,depth:.026});
coll.push({pts:plaque,h:.82});
function bed(P,y,tall=false){
  prism(b,P,skirt,y,granite,{roofHex:moss});
  coll.push({pts:P,h:y});
  const [u,v]=P.reduce(([x,z],[a,c])=>[x+a/P.length,z+c/P.length],[0,0]);
  for(let i=0;i<P.length;i++){
    const a=P[i],c=P[(i+1)%P.length];
    beam(at(a,y+.03),at(c,y+.03),.219,sand);
    const n=Math.ceil(Math.hypot(c[0]-a[0],c[1]-a[1])/4.41);
    for(let k=0;k<n;k++){
      const [x,z]=mix(mix(a,c,(k+.5)/n),[u,v],.28);
      addBlob(b,{x,z,y:y+.4,rx:1.93,ry:.86,rz:1.42,hex:(i+k)%4?0x526f41:0x8d553e,seed:125+i+k*33,sub:0});
    }
  }
  if(tall)for(const i of [0,2]){
    const [x,z]=mix(P[i],[u,v],.6);
    addZelkovaTree(b,{x,z,y,scale:1.34,detail:'low',seed:165+i+Math.round(u)});
    coll.push({pts:rect(x-.4,x+.4,z-.4,z+.4),h:y+6.19});
  }
}
bed([[-68.49,36.19],[-52.72,36.19],[-48.25,50.93],[-51.63,56.44],[-67.28,56.44]],-.85,true);
bed([[-51.63,56.44],[-48.25,50.93],[-43.52,43.96],[-30.74,48.83],[-28.52,56.44]],-1.53);
bed([[-67.28,56.44],[-67.28,65],[-61.29,69.17],[-64.51,74.24],[-73.14,68.54],[-73.63,54.74]],-2.05,true);
bed([[-61.29,69.17],[-46.3,69.17],[-41.12,65.64],[-27.25,65.64],[-32.32,72.97],[-52.44,78.73],[-64.51,74.24]],-2.13);
for(const [x,z] of [[-35.46,55.69],[-35.79,66.49],[-65.77,58.45]])light(x,z,level(z));

// Fan the edge of the garden down towards the road. The stair to the
// east and the auditorium to the north keep their own clear approach.
// Successive walls end under the hillside as the terrain gets higher.
const inner=[[-68.49,36.19],[-73.63,54.74],[-73.14,68.54],[-64.51,74.24],
  [-52.44,78.73],[-32.32,72.97],[-27.25,65.64]];
const toeLine=[[-87.58,36.19],[-92.96,54.49],[-88.05,76.24],[-76.11,90.14],
  [-56.68,96.72],[-36.82,90.58],[-32.3,80.73]];
const fill=(P,y,c)=>{
  prism(b,P,skirt,y,granite,{roofHex:c});
  coll.push({pts:P,h:y});
};
fill([inner[0],[-67.28,56.44],inner[1]],-2.05,moss);
const bedding=[-2.05,-3.72,-5.46,-7.21,-9,-10.91,-12.68,-14.49];
for(let i=1;i<bedding.length;i++){
  const y=bedding[i];
  const line=s=>inner.map((a,k)=>mix(a,toeLine[k],s));
  const A=line((i-1)/7),D=line(i/7);
  for(let k=0;k+1<A.length;k++){
    const P=[A[k],A[k+1],D[k+1],D[k]];
    fill(P,y,(i+k)%3?0x657c44:0x738858);
    // A narrow cap and a course of darker facing at the base of the riser.
    const a=mix(A[k],D[k],.027),d=mix(A[k+1],D[k+1],.027);
    const u=mix(A[k],D[k],.944),v=mix(A[k+1],D[k+1],.944);
    face([at(a,y+.18),at(d,y+.18),at(d,y+.38),at(a,y+.38)],0x746958);
    face([at(D[k],y+.027),at(D[k+1],y+.027),at(v,y+.027),at(u,y+.027)],sand);
    if(i<5&&k<5){
      const f=.27+.16*((i+2*k)%4);
      const [x,z]=mix(mix(a,d,f),mix(u,v,f),.52);
      addBlob(b,{x,z,y:y+.5,rx:k<2?1.29:2.04,ry:.91,rz:k<2?1.96:1.24,
        hex:(i+k)%5?0x476234:0x8e5341,seed:177+i+k*5,sub:0});
    }
  }
}

// Photovoltaic carports east of the approach. The parking rows follow
// the ground across the slope and turn away from the office grid.
// Crossbeams leave an open lane on both sides of the central supports.
const rows=[
  [72.1,87.8,2.7,4.34,.139],[87.62,88.6,5.72,2.95,.113],
  [105.39,86.1,5.72,1.26,.081],[123.21,86.9,5.7,.66,.062],
];
for(const [x,z,d,H,s] of rows){
  const ground=(t,u)=>[x+.32*t+u,z+t-.32*u];
  const height=(t,u)=>H-s*t-.046*u;
  const pt=(t,u,k=0)=>at(ground(t,u),height(t,u)+k);
  const panel=(a,c,p,q,k)=>[pt(a,p,k),pt(c,p,k),pt(c,q,k),pt(a,q,k)];
  face(panel(0,32,-d,d,0),frame);
  face(panel(0,32,-d,d,-.17).reverse(),slate);
  const shell=panel(0,32,-d,d,0),lower=panel(0,32,-d,d,-.17);
  for(let i=0;i<4;i++){
    const j=(i+1)%4;
    face([shell[i],lower[i],lower[j],shell[j]],frame);
  }
  const count=d>4?5:3,width=2*d/count;
  for(let i=0;i<16;i++){
    for(let j=0;j<count;j++){
      const u=-d+j*width;
      face(panel(i*2+.063,i*2+1.945,u+.055,u+width-.055,.033),(i+j)%3?0x244563:0x2d5070);
    }
  }
  for(let i=0;i<4;i++){
    const t=i*8+4,[u,v]=ground(t,0),h=height(t,0);
    box(u-.16,u+.16,skirt,h-.18,v-.16,v+.16,steel);
    beam(pt(t,-d,-.27),pt(t,d,-.27),.15,frame);
    for(const j of [-1,1])beam(pt(t,0,-1.26),pt(t,j*d*.68,-.26),.096,frame);
    coll.push({pts:rect(u-.18,u+.18,v-.18,v+.18),h});
    const P=[ground(t-4,-d),ground(t+4,-d),ground(t+4,d),ground(t-4,d)];
    coll.push({pts:P,low:height(t+4,d)-.39,h:height(t-4,-d)+.04});
    lit(panel(t+.19,t+.35,-d*.77,d*.77,-.213).reverse(),'lobby');
  }
}
const far=[
  farBox(0,-3.14,50.08,31.58,skirt,roof-skirt,'#8199af',ry),
  farBox(0,-3.14,32.36,31.58,roof,top-roof,'#b2c0cc',ry),
  farBox(-60.76,-14.87,36.18,99.13,skirt,hallHeight-skirt,'#6a929c',ry),
  farBox(52.78,-14.95,37.79,98.11,skirt,hallHeight-skirt,'#698d9c',ry),
  farBox(-2.5,-16.17,79.4,32,skirt,22.37-skirt,'#c5bba8',ry),
];
// Stop the centre of a walker with a 35 cm radius outside the protruding grips,
// including when the player turns back towards the garden.
coll.push({pts:rect(-7.2,7.2,21.22,21.36),h:4.62});
const viewWalls=[
  [-9.86,9.86,21.22,21.54,.32,10.47],
  ...[-4.92,0,4.92].map(u=>[u-.26,u+.2,21.54,21.70,2.36,3.42]),
];
await writeOffice({id:'gimcheon-ex',name:'한국도로공사 본사',title:'Korea Expressway Corporation Headquarters, Gimcheon',
  gu:'경북 김천시',x,z,top,deck,dem:92.73,ry,groundOffset:[...toWorld(0,21.22,ry),0],
  treeOffset:toWorld(-20,72,ry),treeRadius:57.2,plan,excludeYards:true,coll,plat,viewColl,viewWalls,far,walls:[2,0,2,2,0],radius:188,...facade,glassShadow:true,
  notes:'Original model and window maps by scripts/gen-gimcheon-ex.mjs. Site context from OpenStreetMap contributors (ODbL), way 547562088. Building footprint, heights, rear, material finishes and grading estimated. See audit/regional-landmarks/gimcheon-ex.md.'});
registerFiles(['public/models/heroes/gimcheon-ex.glb']);
