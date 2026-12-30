// Hanbat Library, 145-3 Munhwa-dong, Jung-gu, Daejeon.
// OpenStreetMap contributors (ODbL), ways 754192706 and 754192705.
// The 2025 renovation added glazing and solar equipment. The estimated
// heights, terrace and lighting follow the views in the site audit.
import {writeLandmarkPads} from './lib/landmark-pads.mjs';
import {addBox,addStrut,addPolyFrustum,addZelkovaTree,addBlob,BUCKET} from './lib/heritage-park-kit.mjs';
import {rect,toWorld,toLocal,wallFrame,prism,parapet,inset,flat,letters,farBox} from './lib/modern-kit.mjs';
import {civicGlass} from './lib/civic-glass.mjs';
import {writeOffice} from './lib/songdo-office.mjs';

const x=38064,z=139439,ry=-.9765,skirt=-8.73,top=24.56;
const C=-2.12,groundAt=[C,4.23],threshold=1.944,deck=20.18;
// Follow both OSM footprints, the stepped edges of the forecourt
// and the approach beside the auditorium. Keep the entrance to the
// drive clear at the southeast corner of the square.
const boundary=[
  [-37.56,-64.74],[30.99,-64.74],[30.99,10.08],[44.08,10.08],
  [44.08,16.52],[39.68,16.52],[40.14,66.97],[9.12,66.87],
  [9.12,74.69],[-14.48,74.69],[-14.48,38.31],[-16.6,38.31],
  [-16.6,18.38],[-24.07,18.38],[-24.07,16.52],[-32.99,16.52],
  [-32.99,8.71],[-37.56,8.71]
];
const projected=P=>P.map(p=>toWorld(...p,ry).map(t=>+t.toFixed(4)));
const plan=projected(boundary),coll=[],plat=[],viewColl=[];
const facade=civicGlass({seed:754192706,base:[49,100,134],occupancy:.36,rough:.33,metal:.09});
const {b,day,night,glass,wrap,lit,uv}=facade;
const bone=0xe5dfd5,pale=0xf3f1ed,marble=0xcec7ba,base=0xb8afa5,deep=0x776e68;
const zinc=0xb7c1c2,tin=0x869ca3,lead=0x56636c,ink=0x23333e,azure=0x397386;
const cut=0x516e7c,green=0x58784c,rust=0x98523b,brick=0xb0755e;
const box=(...p)=>addBox(b,...p),beam=(a,d,w,c)=>addStrut(b,a,d,w,c);
const face=(P,c)=>b.pushQuad(0,...P,c);
const front=(l,r,y,h,v)=>[[l,y,v],[r,y,v],[r,h,v],[l,h,v]];
const side=(u,a,d,y,h)=>[[u,y,a],[u,y,d],[u,h,d],[u,h,a]];
const cap=(P,y,h,c)=>prism(b,P,y,h,c,{bottom:y>skirt});
const block=(P,y,h,c,low=y)=>{
  cap(P,y,h,c);
  coll.push({pts:P,h,...(low>skirt?{low}:{})});
};
const trim=(P,y,c)=>flat(b,P,y,c);
const barrel=(u,v,y,h,r,R,c,n=12)=>addPolyFrustum(b,{cx:u,cz:v,r0:r,r1:R,y0:y,y1:h,hex:c,sides:n});
const glow={pushQuad:(_,a,d,e,f)=>lit([a,d,e,f],'white')};

// The lobby and reading rooms share a central glass light well. The
// wider return on the left starts behind the first bank of windows.
const main=[[-30.71,4.02],[26.47,4.02],[25.69,-63.67],[-36.65,-63.71],[-36.11,-17.27],[-30.94,-17.27]];
prism(b,main,skirt,threshold,base);
wrap(main,threshold,deck,4,{pitch:1.54,floor:6});
viewColl.push(coll.length);
coll.push({pts:main,h:deck});
const rail=(a,d,y,h,c=bone)=>box(a,d,y,h,4.023,4.617,c);
const pier=(u,w,y,h,v,c)=>box(u-w*.5,u+w*.5,y,h,4.026,v,c);
const notch=4.28;
const screen=(s,l,r,y,h,c=bone)=>{
  const a=C+l*s,d=C+r*s;
  rail(Math.min(a,d),Math.max(a,d),y,h,c);
};
for(const s of [-1,1]){
  screen(s,6.39,28.64,threshold,5.34,marble);
  screen(s,notch,7.47,5.34,10.74,bone);
  for(const y of [2.56,3.17,3.78,4.39,5,5.61,6.22,6.83,7.44,8.05,8.66,9.27,9.88]){
    const [l,r]=y>5.25?[4.29,7.46]:[6.43,28.6];
    const a=C+l*s,d=C+r*s;
    face(front(Math.min(a,d),Math.max(a,d),y,y+.021,4.634),base);
  }
  for(const [n,h] of [[13.18,3.27],[22.61,3.78]]){
    const u=C+s*n;
    box(u-1.1,u+1.1,h-.08,h+.99,4.6,4.78,lead);
    lit(front(u-.97,u+.97,h,h+.9,4.802),'shade');
    box(u-1.17,u+1.17,h-.18,h-.029,4.61,4.871,zinc);
  }
}
// The fins turn in front of the windows. Deep horizontal brows sit
// above two long bands of reading room glazing.
const head=18.74;
for(const s of [-1,1]){
  const pitch=24.31/15;
  for(let j=0;j<15;j++){
    const at=n=>C+s*(notch+n*pitch);
    const a=at(j),d=at(j+1),l=Math.min(a,d),r=Math.max(a,d);
    const foot=j<2?10.26:5.39;
    const capColor=j%3?pale:bone;
    // Alternate pale blue insulated panels and darker glass. Stack
    // short lights in the projecting outer bays below the sunshade.
    const high=18.64;
    const rows=j<2?2:3;
    const H=(high-foot)/rows;
    for(let k=0;k<rows;k++){
      const y=foot+H*k;
      glass(front(l+.012,r-.012,y,y+H-.012,4.067),1,1,9+j+(s>0?16:0),15+k);
      const height=k===0&&j>1?.54:.83;
      const tone=(j+k+1)%3;
      const light=tone===1?0x69a6b4:tone===0?0x418e9e:0x68a8c6;
      face(front(l,r,y+.086,y+height,4.129),light);
      if(k===1&&j>=6)face(front(l,r,y+height,y+2.63,4.115),0x508896);
    }
    const panel=(y,h,c)=>face(front(l+.078,r-.078,y,h,4.178),c);
    const band=(y,h)=>box(l,r,y,h,4.116,4.95,capColor);
    band(foot-.17,foot+.075);
    band(head-.08,head+.12);
    if(j>=6){
      band(14.52,14.86);
      if(j===6||j===14)box(a-.092,a+.092,14.48,14.98,4.42,5.96,pale);
      box(l,r,14.53,14.85,4.941,6.219,pale);
    }
    for(let k=0;k<4;k++){
      const y=6.87+k*2.971;
      if(y<foot||y>head-.61)continue;
      if(j>=6&&k===2)continue;
      const h=(j+k)%2===0?.94:.097;
      panel(y,y+h,(j+k)%2===0?bone:tin);
      if(h>.2)box(l+.071,r-.071,y-.045,y+.043,4.12,4.54,tin);
    }
    const d0=5.008+.103*(j%2);
    const p=(w,y,v)=>[a+w*s,y,v];
    const lower=j===2?5.25:foot-.14;
    const q=[[-.148,4.054],[.039,d0],[.341,d0],[.151,4.054]];
    for(let k=0;k<3;k++){
      const [m,z]=q[k],[n,v]=q[k+1];
      const P=[p(m,lower,z),p(n,lower,v),p(n,head,v),p(m,head,z)];
      face(s>0?P:P.reverse(),[zinc,capColor,bone][k]);
    }
    face(q.map(([a,d])=>p(a,lower,d)),base);
    if(j===14)pier(d,.25,foot-.15,head,4.92,pale);
  }
}
glass(front(C-4.28,C+4.28,5.55,deck,4.084),6,3,4,18);
for(let i=-3;i<=3;i++){
  const u=C+i*1.407;
  pier(u,.073,5.69,deck,4.172,i===0?tin:zinc);
}
for(let j=0;j<14;j++){
  const y=5.89+j*.978;
  box(C-4.27,C+4.27,y,y+.046,4.046,4.198,j%4===0?zinc:tin);
}
rail(-30.84,26.53,18.8,19.03,lead);
for(let i=0;i<=32;i++){
  pier(-30.66+i*1.78,.079,18.94,deck,4.24,tin);
}

// Pale returns close the sides of the high glass strip. A separate
// frame holds the rails, handles and the transom of each door.
for(const s of [-1,1]){
  const u=C+5.47*s;
  pier(u,2.25,threshold,5.56,4.69,marble);
  for(let j=0;j<=4;j++){
    const v=2.42+j*.621;
    face(front(u-1.12,u+1.12,v,v+.019,4.716),base);
  }
  box(u-.291,u+.291,3.72,3.98,4.695,4.787,zinc);
  lit(front(u-.25,u+.25,3.74,3.956,4.788),'white');
}
for(let j=-2;j<=2;j++){
  const u=C+1.744*j;
  const isDoor=Math.abs(j)<=1;
  const H=threshold+2.56;
  glass(front(u-.839,u+.839,threshold,H,4.083),1,1,18+j,9);
  lit(front(u-.839,u+.839,H,5.54,4.08),'lobby');
  box(u-.885,u-.812,threshold,5.54,4.07,4.19,zinc);
  box(u-.83,u+.83,H-.045,H+.042,4.08,4.22,tin);
  box(u-.83,u+.83,threshold,threshold+.124,4.08,4.189,lead);
  if(isDoor){
    box(u-.03,u+.031,threshold,H,4.081,4.165,zinc);
    for(const s of [-1,1]){
      const x=u+s*.136;
      box(x-.027,x+.027,2.59,3.57,4.22,4.267,zinc);
      for(const y of [2.63,3.49])box(x-.019,x+.019,y,y+.044,4.078,4.24,lead);
    }
  }
  box(u-.808,u+.808,3.07,3.144,4.134,4.169,tin);
}
box(C+4.3,C+4.39,threshold,5.54,4.07,4.19,zinc);
const canopy=rect(C-9.7,C+9.7,4,7.02);
viewColl.push(coll.length);
block(canopy,5.36,5.79,bone);
box(C-9.68,C+9.68,5.59,6.74,6.81,7.04,cut);
letters(glow,'한밭도서관',{x:C,y:5.735,z:7.064,h:.85,weight:.132,depth:.039,track:.31});
for(let j=-5;j<=5;j++){
  const u=C+j*1.68;
  lit([[u-.092,5.339,4.88],[u+.092,5.339,4.88],[u+.092,5.339,6.68],[u-.092,5.339,6.68]],'warm');
}

// Return the bands of long, recessed windows around the reading rooms.
// End the stone casing just short of the metal edge of the upper roof.
for(let j=1;j<main.length;j++){
  const a=main[j],d=main[(j+1)%main.length];
  const {at,L}=wallFrame(d,a);
  const panel=(l,r,y,h,t,c)=>face([at(r,y,t),at(l,y,t),at(l,h,t),at(r,h,t)],c);
  const n=Math.ceil(L/13);
  for(let k=0;k<4;k++){
    const y=threshold+k*4.559,d=y+(k===0?1.24:.95),h=y+(k===3?4.02:3.23);
    panel(0,L,y,d,.35,bone);
    panel(0,L,h,y+4.559,.35,k===3?lead:marble);
    face([at(L,d,.35),at(0,d,.35),at(0,d,0),at(L,d,0)],base);
    face([at(L,h,0),at(0,h,0),at(0,h,.35),at(L,h,.35)],deep);
    for(let i=0;i<=n;i++){
      const a=L*i/n,l=Math.max(0,a-.58),r=Math.min(L,a+.58);
      panel(l,r,d,h,.35,bone);
      for(const u of [l,r]){
        face([at(u,d,.35),at(u,d,0),at(u,h,0),at(u,h,.35)],marble);
      }
    }
    for(let i=0;i<6;i++){
      const Y=y+.715*i;
      if(Y>d&&Y<h)continue;
      panel(0,L,Y,Y+.015,.37,base);
    }
  }
  for(let j=0;j<Math.ceil(L/1.56);j++){
    const a=L*j/Math.ceil(L/1.56);
    panel(a,a+.074,threshold,deck,.109,tin);
  }
}

// A deep, flat crown casts a shadow over the top reading room. Four
// panes above the light well and the raised service blocks interrupt
// the photovoltaic strips. The panel inclination is an estimate.
const eaves=rect(-36.98,30.41,-64.16,8.13);
block(eaves,deck,20.53,zinc);
block(inset(eaves,.34),20.53,22.12,pale);
parapet(b,inset(eaves,.33),22.12,.36,bone,{copeHex:zinc,t:.22});
for(let i=0;i<19;i++){
  const u=-35.72+i*3.54;
  box(u,u+.062,20.117,20.21,4.02,8.04,lead);
  if(i%2===0)lit([[u+.39,20.13,5.16],[u+.53,20.13,5.16],[u+.53,20.13,7.29],[u+.39,20.13,7.29]],'lobby');
}
for(let i=0;i<33;i++){
  const u=-36.52+i*2.06;
  face(front(u,u+.021,20.54,22.12,7.808),base);
}
const lightWell=rect(-10.04,2.83,-37.62,-24.93);
block(lightWell,22.12,22.67,lead);
for(let i=0;i<2;i++)for(let j=0;j<2;j++){
  const u=-9.86+i*6.285,v=-37.44+j*6.211;
  trim(rect(u,u+5.98,v,v+5.96),22.714,(i+j)%2?0x274552:0x344651);
}
for(let i=0;i<=2;i++){
  const u=-9.93+i*6.34,v=-37.5+i*6.22;
  box(u-.099,u+.099,22.67,22.89,-37.62,-24.93,zinc);
  box(-10.04,2.83,22.67,22.88,v-.11,v+.11,zinc);
}
const plant=rect(-26.77,-11.14,-55.45,-39.12);
block(plant,22.12,top-.26,base);
block(inset(plant,.16),top-.26,top,0x89a59d);
for(let j=0;j<4;j++){
  const u=-25.71+j*3.45;
  box(u,u+2.91,22.61,23.96,-39.13,-38.97,ink);
  for(let i=0;i<5;i++){
    const y=22.69+i*.256;
    box(u,u+2.916,y,y+.051,-38.98,-38.83,tin);
  }
}
// In the plaza view the arrays have repeated, inclined profiles
// above the eave. Lift the northwest edge of each rack and let the
// panels drain to the southeast, along the long entrance elevation.
for(const [u0,v0,v1,count]of [[-32.88,-19.72,6.96,8],[6.43,-59.31,-22.57,3],[-32.88,-34.4,-22.57,3]]){
  const bays=Math.round((v1-v0)/3.73);
  const pitch=(v1-v0)/bays,width=u0>0?5.26:5.93;
  for(let j=0;j<count;j++){
    const l=u0+j*(u0>0?6.81:7.33),r=l+width;
    const rack=(x,t)=>[x,22.506+.247*(r-x),t];
    for(let k=0;k<bays;k++){
      const v=v0+k*pitch;
      for(let i=0;i<3;i++){
        const a=l+i*width/3,c=a+width/3-.054;
        const end=v+pitch-.068;
        face([rack(a,v),rack(a,end),rack(c,end),rack(c,v)],(i+3*k+j)%5?0x27465a:0x365870);
      }
    }
    for(const x of [l,r]){
      const y=rack(x,v0)[1];
      box(x-.045,x+.045,y-.093,y+.037,v0,v1,tin);
    }
    for(let i=0;i<=bays;i++){
      const z=v0+(.16+(v1-v0-.32)*i/bays);
      const x=l+.143,y=rack(x,z)[1];
      beam(rack(l,z),rack(r,z),.075,zinc);
      if(i!==bays&&(i%3||i===bays-1))continue;
      beam([x,22.09,z],[x,y-.055,z],.081,lead);
      beam([l+1.8,22.123,z],[x,y-.16,z],.08,tin);
      beam([r-.18,22.11,z],[r-.18,22.55,z],.081,lead);
    }
    coll.push({pts:rect(l,r,v0,v1),low:22.12,h:22.54+.247*width});
  }
}

// The annex faces the square at right angles to the reading rooms.
// Leave the corner behind the round canopy open as far as the doors.
const stage=.774,archV=26.7,entryU=16.87;
const foot=[[entryU,20.13],[39.45,20.13],[39.81,66.61],[14.03,66.61],
  [13.73,34.23],[entryU,34.23]];
block(foot,skirt,14.09,marble);
block(rect(14.16,37.62,19.83,38.8),9.85,15.26,bone);
block(rect(15.12,38.48,39.77,65.86),14.09,15.36,bone);
block(rect(19.61,35.36,48.81,57.92),15.36,18.57,marble);
for(const [P,y]of [[rect(14.16,37.62,19.83,38.8),15.26],[rect(15.12,38.48,39.77,65.86),15.36],
 [rect(19.61,35.36,48.81,57.92),18.57]]){
  trim(inset(P,.24),y+.03,zinc);
  parapet(b,P,y,.34,marble,{t:.21,copeHex:lead});
}
const strip=(u,a,d,h,H,k,f)=>{
  box(u-.164,u+.02,h-.13,H+.14,a-.17,d+.17,deep);
  glass(side(u-.185,a,d,h,H),k,1,16,f);
  box(u-.29,u+.03,h-.181,h-.057,a-.219,d+.219,zinc);
  for(let j=0;j<=k;j++){
    const v=a+j*(d-a)/k;
    box(u-.251,u-.15,h,H,v-.033,v+.033,lead);
  }
  box(u-.241,u-.139,(H+h)/2-.049,(H+h)/2+.049,a,d,lead);
};
strip(entryU,20.81,33.79,5.91,9.52,8,12);
strip(14.158,21.11,32.58,11.28,13.67,7,8);
strip(13.68,37.24,42.86,10.55,12.27,4,16);
strip(13.77,49.51,54.93,10.55,12.27,4,11);
strip(13.68,36.09,42.71,1.68,3.79,5,9);
strip(13.82,49.49,55.18,1.68,3.79,4,14);
const stair=rect(12.5,14.14,57.87,62.84);
block(stair,skirt,13.42,lead);
glass(side(12.48,58.07,62.64,.14,13.27),3,4,3,13);
for(let i=0;i<=9;i++){
  const y=.16+i*1.46;
  box(12.31,12.51,y,y+.076,57.87,62.84,tin);
}
// Thin stone courses run past the fly tower. On the street side two
// slits interrupt the blind wall, followed by a tall glazed return.
for(const j of [1,2,3]){
  const {at,L}=wallFrame(foot[j],foot[j+1]);
  const pane=(l,r,y,h,d,c)=>face([at(r,y,d),at(l,y,d),at(l,h,d),at(r,h,d)],c);
  for(let i=0;i<=22;i++){
    const y=-3.42+i*.761;
    pane(0,L,y,y+.023,.024,i%5===0?deep:base);
  }
  for(let k=0;k<Math.floor(L/2.5);k++){
    pane(k*2.5,k*2.5+.019,-3.42,13.31,.028,base);
  }
  if(j!==3)for(const [y,h]of [[1.47,3.42],[9.43,11.47]]){
    for(const [l,r]of [[2.24,10.11],[L-10.79,L-3.09]]){
      pane(l-.07,r+.07,y-.093,h+.091,.056,lead);
      glass([at(r,y,.072),at(l,y,.072),at(l,h,.072),at(r,h,.072)],5,1,j*8,12+Math.floor(y));
      beam(at(l-.27,y,.186),at(r+.27,y,.186),.113,tin);
    }
  }
}
for(const [u,L,R,y,h]of [[13.785,20.68,21.73,stage,11.22],[10.94,33.36,34.54,stage,12.94]]){
  block(rect(u,u+.764,L,R),skirt,h,bone);
  for(let i=1;i<=15;i++){
    const t=y+.73*i;
    if(t<h)face(side(u-.014,L,R,t,t+.016),base);
  }
}
block(rect(10.94,17.32,33.36,34.54),11.98,12.94,bone);
// Return this stone band at the two sides of the barrel.
block(rect(14,17.61,20.33,archV-3.18),5.54,5.98,base);
block(rect(14,17.61,archV+3.18,35.34),5.54,5.98,base);
for(const [i,c]of [...'문화사랑방'].entries()){
  letters(b,c,{x:10.895,z:33.95,y:10.68-i*1.26,h:.756,dir:[0,1],weight:.147,depth:.106,hex:lead});
}
for(let j=-1;j<=1;j++){
  const v=archV+j*1.876;
  lit(side(entryU-.046,v-.9,v+.9,stage,4.78),'lobby');
  for(const s of [-1,1]){
    const a=v+s*.44;
    glass(side(entryU-.103,a-.41,a+.41,stage+.096,3.68),1,1,31+j,11);
    box(16.48,16.808,1.78,1.849,a-.408,a+.408,zinc);
    const H=v+s*.114;
    box(16.439,16.494,1.59,2.41,H-.032,H+.032,tin);
  }
  for(const h of [stage,3.68,4.61])box(16.67,16.811,h,h+.094,v-.921,v+.921,zinc);
  box(16.64,16.823,stage,4.64,v-.959,v-.889,tin);
}
box(16.64,16.823,stage,4.64,29.46,29.57,tin);

// Blue barrel roof with a rolled front rim, dark lining and four ribs.
const outer=10.14,inner=entryU,arc=(i,u,r)=>{
  const a=Math.PI*i/20;
  return [u,4.24+Math.sin(a)*r,archV-Math.cos(a)*r];
};
for(let i=0;i<20;i++){
  const q=(l,r,a,d,c)=>face([arc(i,l,a),arc(i+1,l,a),arc(i+1,r,d),arc(i,r,d)],c);
  q(inner,outer,3.048,3.048,0x293f4a);
  q(outer,inner,3.35,3.35,azure);
  q(outer,outer,3.048,3.35,0x71b7c5);
  for(let j=0;j<=3;j++){
    const u=outer+.084+j*2.02;
    // The sides of each standing seam meet the blue barrel.
    q(u,u,3.35,3.379,tin);
    q(u,u+.084,3.379,3.379,zinc);
    q(u+.084,u+.084,3.379,3.35,tin);
  }
  if(i===7||i===12)lit([arc(i,outer+.29,3.02),arc(i,inner-.417,3.02),
    arc(i+.22,inner-.417,3.02),arc(i+.22,outer+.29,3.02)],'warm');
}
// The lining is visible from the steps and the auditorium doors.
// A dark fanlight fills the end of the barrel above the transom.
{
  const end=16.56;
  box(end-.046,entryU,4.24,4.487,archV-3.02,archV+3.02,lead);
  for(let i=1;i<19;i++){
    const a=arc(i,end,3.034),d=arc(i+1,end,3.034);
    lit([[end,4.48,a[2]],[end,4.48,d[2]],d,a],'shade');
    beam(arc(i,end-.035,3.021),arc(i+1,end-.035,3.021),.043,ink);
    if(i%4===2){
      beam([end-.032,4.474,a[2]],arc(i,end-.032,3.021),.026,ink);
    }
  }
  coll.push({pts:rect(end,entryU,archV-3.02,archV+3.02),low:4.24,h:7.288});
}

// Preserve the open space below the crown. Each strip spans the
// lowest point of its lining and the highest point of its raised rib.
const section=[0,1.36,2.17,2.74,3.041,3.379];
const height=(r,d)=>4.24+Math.sqrt(Math.max(0,r*r-d*d));
for(const s of [-1,1])for(let j=1;j<section.length;j++){
  const a=section[j-1],d=section[j];
  const l=archV+s*a,r=archV+s*d;
  viewColl.push(coll.length);
  coll.push({pts:rect(outer,inner,Math.min(l,r),Math.max(l,r)),
    low:height(3.005,d),h:height(3.379,a)});
}
for(const s of [-1,1]){
  const v=archV+s*3.19;
  block(rect(outer-.062,entryU,Math.min(v,v+s*1.16),Math.max(v,v+s*1.16)),4.15,4.52,lead);
  barrel(10.85,v,skirt,4.29,.129,.129,zinc);
  coll.push({pts:rect(10.705,10.995,v-.142,v+.142),h:4.29});
}
const ventV=21.98;
barrel(11.41,ventV,skirt,5.92,.766,.766,azure,16);
for(let i=0;i<=7;i++){
  const y=4.09+i*.196;
  barrel(11.41,ventV,y,y+.056,.84,.838,tin,16);
}
coll.push({pts:rect(10.64,12.18,21.21,22.75),h:5.92});

// Red brick frames around diagonal paving, drawn into an unused strip
// of the daylight map. Keep its counterpart unlit at night. All the
// glass is sampled below the strip, from the first 24 texture rows.
const stoneMap={x:9,y:42,n:158};
{
  const {x,y,n}=stoneMap;
  for(let i=-4;i<n+4;i++)for(let j=-4;j<n+4;j++){
    const a=(i+n)%n,d=(j+n)%n,r=Math.min(a,d,n-1-a,n-1-d);
    const angle=r>12;
    const l=angle?a+d:a,m=angle?d-a+2*n:d;
    const light=m%6<1||(l+6*(Math.floor(m/6)%2))%12<1;
    const c=r===11||r===12?[214,178,142]:
      r<11?(light?[152,94,73]:[134,69,48]):(light?[217,174,137]:[208,155,117]);
    const k=4*((y+j)*512+x+i);
    const tone=((Math.floor(l/12)*11+Math.floor(m/6)*7)%13)-7;
    for(let s=0;s<3;s++){day.data[k+s]=c[s]+tone;night.data[k+s]=0;}
  }
}
function gridTile(P){
  const {x,y,n}=stoneMap;
  if(!b.pushQuad(BUCKET.WATER,...P,0xffffff))throw Error('Paving shape');
  uv.push(x/512,y/512,x/512,(y+n)/512,(x+n)/512,(y+n)/512,(x+n)/512,y/512);
}
function pavement(P,y,gx=0,gz=0,colour=marble){
  const [a,d]=toWorld(gx,gz,ry);
  const H=(u,v)=>y+gx*u+gz*v;
  plat.push({pts:projected(P),slope:[y,d,0,a]});
  prism(b,P,skirt,H,deep);
  const at=(u,v,e=.017)=>[u,H(u,v)+e,v];
  face(P.toReversed().map(([u,v])=>at(u,v,.008)),colour);
  return at;
}
function bricks(l,r,v,w,y,gx,gz,n,m){
  const point=pavement(rect(l,r,v,w),y,gx,gz,brick);
  for(let i=0;i<n;i++)for(let j=0;j<m;j++){
    const at=(a,d)=>point(l+(r-l)*(i+a)/n,v+(w-v)*(j+d)/m,.026);
    gridTile([at(0,0),at(0,1),at(1,1),at(1,0)]);
  }
}
const headY=.344,start=7.23,stepZ=i=>start+.421*i,stepY=i=>threshold-i*.16;
const west=-13.12,east=8.88;
const mat=pavement(rect(west,east,4.014,start),threshold);
for(let i=0;i<16;i++){
  const u=west+1.375*i;
  face([mat(u+.021,4.057),mat(u+.021,7.2),mat(u+1.355,7.2),mat(u+1.355,4.057)],i%3?marble:bone);
}
for(let i=1;i<=10;i++){
  const v=stepZ(i-1),d=stepZ(i);
  const step=pavement(rect(west,east,v,d),stepY(i),0,0,i%3?marble:bone);
  face([step(west,d-.092),step(west,d-.026),step(east,d-.026),step(east,d-.092)],deep);
}
const hand=(P,height=.946)=>{
  for(const [j,a]of P.entries()){
    const [u,y,v]=a;
    box(u-.047,u+.047,y-.128,y+height,v-.047,v+.047,lead);
    coll.push({pts:rect(u-.063,u+.063,v-.063,v+.063),h:y+height});
    if(!j)continue;
    const [x,h,z]=P[j-1];
    for(const d of [.494,height])beam([x,h+d,z],[u,y+d,v],.047,tin);
  }
};
for(const u of [west+.17,east-.17]){
  hand([0,5,10].map(i=>[u,stepY(i),stepZ(i)]),.937);
}
for(const u of [C-7.84,C+7.84]){
  barrel(u,6.44,threshold,2.63,.33,.718,base);
  barrel(u,6.44,2.63,2.72,.747,.74,bone);
  barrel(u,6.44,2.72,2.765,.67,.65,green);
  addBlob(b,{x:u,z:6.44,y:2.81,rx:.55,ry:.27,rz:.54,seed:Math.round(22+u),hex:green,sub:1});
  coll.push({pts:rect(u-.684,u+.684,5.78,7.11),h:3.1});
}

// A pair of switchbacks leads from the square to the same landing.
const turn=-27.48,ax=.8/(west-turn);
pavement(rect(-29.92,turn,4.07,11.44),1.144);
pavement(rect(turn,west,4.07,7.23),threshold-ax*west,ax);
pavement(rect(turn,west,7.23,11.44),headY+ax*west,-ax);
hand(Array.from({length:6},(_,i)=>[turn+(west-turn)*i/5,1.144+.16*i,7.23]));
hand(Array.from({length:5},(_,i)=>[turn+(west-turn)*i/5,1.144-.16*i,11.26]));
hand([[-29.66,1.144,4.32],[-29.66,1.144,7.29],[-29.66,1.144,11.24],[turn,1.144,11.24]]);
// A short landing unites the library stair and both paths to the street.
const L=-14.24,R=8.88,courtZ=16.28,fall=-.046;
const courtY=v=>headY+Math.max(0,v-courtZ)*fall;
bricks(L,R,11.44,courtZ,headY,0,0,5,1);
bricks(L,R,courtZ,40.64,headY-courtZ*fall,0,fall,5,5);
bricks(-23.86,L,11.44,courtZ,headY,0,0,2,1);
const aisle=.022;
bricks(R,41.64,10.32,16.28,headY-R*aisle,aisle,0,7,1);
const aisleY=u=>headY+(u-R)*aisle;
for(let i=1;i<=7;i++){
  const u=41.64+(i-1)*.314;
  pavement(rect(u,u+.314,10.32,16.28),aisleY(41.64)-i*.16);
}

// The side hall has its own landing and six treads. Ease the crossfall
// of the lower path to zero where it meets the level landing.
const annexY=stage-courtY(archV);
for(let i=1;i<=6;i++){
  const u=R+.366*(i-1),g=fall*(1-i/6),y=courtY(archV)+annexY*i/6-archV*g;
  const point=pavement(rect(u,u+.366,23.29,30.11),y,0,g);
  face([point(u+.038,23.31),point(u+.038,30.1),point(u+.114,30.1),point(u+.114,23.31)],deep);
}
const hallStart=R+6*.366;
pavement(rect(hallStart,entryU,22.91,34.23),stage);
for(const v of [23.42,29.96]){
  const profile=[0,3,6].map(i=>[R+.366*i,courtY(v)+(stage-courtY(v))*i/6,v]);
  hand(profile);
}
for(const u of [C-1.48,C+1.48]){
  for(let i=0;i<6;i++){
    const v=11.48+4.82*i;
    trim(rect(u-.051,u+.051,v,v+.09),courtY(v)+.043,base);
  }
}
// The long court continues down the hill past the annex. Keep
// the grid of red bands across the change in slope. The last section
// meets the lowest profile before the end of the parking entrance.
const endV=40.64;
const spurY=v=>courtY(endV)-.14*(Math.min(v,59.96)-endV)-.19*Math.max(0,v-59.96);
bricks(L,R,endV,59.96,courtY(endV)+.14*endV,0,-.14,5,4);
bricks(L,R,59.96,74.45,spurY(59.96)+.19*59.96,0,-.19,5,3);

// The slope beside the auditorium doubles back around a low rail.
// The opening onto the square is just below the lower corner of
// the last tread. Match the height of the brick path across its width.
const rampEdge=13.72,bend=42.98,link=32.68,lowEnd=30.11;
const drop=(stage-courtY(link))/(bend-34.23+bend-link);
const halfway=stage-drop*(bend-34.23);
const upperY=v=>stage-drop*(v-34.23),lowerY=v=>halfway-drop*(bend-v);
pavement(rect(R,hallStart,lowEnd,link),headY-courtZ*fall,0,fall);
pavement(rect(R,hallStart,link,bend),halfway-drop*bend,0,drop);
pavement(rect(hallStart,rampEdge,34.23,bend),stage+34.23*drop,0,-drop);
pavement(rect(R,rampEdge,bend,bend+2.28),halfway);
const slopeRail=(u,start,end,H,n=4)=>hand(Array.from({length:n+1},(_,i)=>{
  const v=start+(end-start)*i/n;
  return [u,H(v),v];
}));
slopeRail(R+.132,link,bend+2.14,v=>lowerY(Math.min(bend,v)),6);
slopeRail(hallStart,30.22,bend-.13,v=>upperY(Math.max(34.23,v)),6);
hand([[R+.132,halfway,bend+2.14],[11.45,halfway,bend+2.14],[13.59,halfway,bend+2.14]]);
for(let j=0;j<6;j++){
  const v=34.42+j*1.581;
  box(13.49,13.69,upperY(v)-.16,upperY(v)+.12,v,v+1.57,base);
}
for(const [u,v,y]of [[14.14,33.08,stage],[15.94,23.48,stage]]){
  barrel(u,v,y,y+.68,.29,.68,base);
  barrel(u,v,y+.68,y+.774,.71,.71,bone);
  addBlob(b,{x:u,z:v,y:y+.79,rx:.621,ry:.318,rz:.618,hex:green,seed:Math.round(u),sub:0});
  coll.push({pts:rect(u-.62,u+.62,v-.62,v+.62),h:y+1.07});
}

// The secondary west route leaves the upper square for the garden
// below the turn of the library ramp. Treads end inside the hill.
for(let i=1;i<=25;i++){
  const u=-23.86-.353*i;
  const step=pavement(rect(u,u+.353,11.44,courtZ),headY-.126*i);
  face([step(u+.025,11.46),step(u+.025,16.25),step(u+.11,16.25),step(u+.11,11.46)],base);
}
for(const v of [11.627,16.11]){
  hand([0,5,10,15,20,25].map(i=>[-23.86-.353*i,headY-.126*i,v]));
}

// West planting bed, a row of shade trees and individual tree pits
// set into the red grid. Keep the ramp clear on the library side.
const foliage=(u,v,y,rx,h,rz,seed,c=green)=>addBlob(b,{
  x:u,y,z:v,rx,ry:h,rz,seed,hex:c,sub:0,jit:.166,flattenBottom:.8});
function hedge(l,r,v,w,y,n){
  const P=rect(l,r,v,w);
  block(P,skirt,y,base);
  trim(inset(P,.109),y+.025,0x493f32);
  for(let j=0;j<n;j++){
    const f=(j+.5)/n;
    const id=Math.floor((l+86)*11+w+j*4.3);
    const vertical=w-v>r-l;
    const u=l+(r-l)*(vertical?.5:f),t=v+(w-v)*(vertical?f:.5);
    const size=Math.min((r-l)*(vertical?1:1/n),(w-v)*(vertical?1/n:1));
    foliage(u,t,y+.18,size*.63,.46+(j%3)*.127,size*.711,id,j%2?0x517249:0x709556);
  }
}
hedge(-23.83,L,16.28,18.14,.653,6);
hedge(-16.36,L,18.14,23.84,.254,3);
hedge(-16.36,L,23.84,30.96,.021,4);
hedge(-16.36,L,30.96,38.07,-.23,4);
hedge(R,11.45,4.54,10.32,1.81,3);
hedge(R,10.86,courtZ,23.29,.72,4);
hedge(11,16.77,courtZ,18.52,.852,3);
hedge(11.06,16.82,19.02,20.43,.758,4);
for(const [u,v,scale]of [[-19.51,17.19,1.21],[-15.31,21.11,.947],[-15.25,34.19,1.04]]){
  const y=v<18?.677:v<23?.275:-.218;
  addZelkovaTree(b,{x:u,z:v,y,scale,seed:Math.floor(522+v*9),detail:'low'});
}
for(const [i,v]of [21.3,29.92,38.25].entries()){
  const y=courtY(v),u=-10.49,a=.979;
  box(u-a,u+a,y-.116,y+.095,v-a,v+a,marble);
  trim(rect(u-.884,u+.884,v-.884,v+.884),y+.114,0x6b7051);
  addZelkovaTree(b,{x:u,z:v,y:y+.087,scale:[.967,1.039,.896][i],seed:864+i*119,detail:'low'});
  coll.push({pts:rect(u-.312,u+.312,v-.312,v+.312),h:y+3.09});
}

// The auditorium has a tall narrow conifer, flower bowls and
// lamp standards with a swept pair of arms along the promenade.
const evergreen=(u,v,y,s)=>{
  barrel(u,v,y-.32,y+9.8*s,.219,.068,deep,7);
  for(let i=0;i<8;i++){
    const a=i*2.395,r=(1-i*.089)*s;
    foliage(u+Math.cos(a)*.53*r,v+Math.sin(a)*.53*r,y+(2.53+i*1.08)*s,
      1.482*r,2.47*s,1.505*r,955+i,i%2?0x1c4832:0x204830);
  }
  for(let i=0;i<11;i++){
    const a=i*2.38,r=(1-i*.068)*s;
    foliage(u+Math.cos(a)*.959*r,v+Math.sin(a)*.959*r,y+(1.818+i*.798)*s,
      .844*r,1.494*s,.912*r,635+i,i%2?0x275239:0x315b38);
  }
  coll.push({pts:rect(u-.769,u+.769,v-.77,v+.77),h:y+10*s});
};
evergreen(7.24,34.08,courtY(34.08),1.017);
evergreen(9.91,18.75,.725,.754);
hedge(8.91,12.35,45.26,49.37,.226,2);
hedge(8.91,12.35,49.37,55.64,-.106,3);
evergreen(10.97,47.61,.235,.738);
for(const [i,v]of [36.45,38.45,40.45].entries()){
  const u=6.98,y=courtY(v);
  barrel(u,v,y-.083,y+.19,.323,.39,lead);
  barrel(u,v,y+.19,y+.84,.42,.86,marble);
  barrel(u,v,y+.84,y+.93,.9,.902,bone);
  foliage(u,v,y+.966,.858,.379,.858,817+i);
  for(let j=0;j<6;j++){
    const a=j*Math.PI/3;
    foliage(u+.495*Math.cos(a),v+.496*Math.sin(a),y+1.17,
      .323,.215,.328,263+i*8+j,[0xc54956,0xdba834,0xe4a3b6][i]);
  }
  coll.push({pts:rect(u-.801,u+.801,v-.795,v+.795),h:y+1.274});
}
function lamp(u,v,y){
  barrel(u,v,y-.14,y+.42,.211,.15,lead,8);
  barrel(u,v,y+.4,y+5.28,.098,.067,tin,8);
  for(const s of [-1,1]){
    const L=u+s*1.476;
    beam([u,y+4.66,v],[u+s*.642,y+5.217,v],.069,tin);
    beam([u+s*.642,y+5.217,v],[L,y+5.359,v],.066,tin);
    const a=L-.379,r=L+.379;
    box(a,r,y+5.18,y+5.35,v-.226,v+.226,zinc);
    lit([[a,y+5.166,v-.211],[r,y+5.166,v-.211],[r,y+5.166,v+.211],[a,y+5.166,v+.211]],'white');
  }
  coll.push({pts:rect(u-.166,u+.166,v-.166,v+.166),h:y+5.28});
}
for(const u of [-12.49,7.14]){
  for(const v of [17.43,u>0?35.32:36.19])lamp(u,v,courtY(v));
}
for(const v of [24.63,34.14]){
  const u=-12.67,y=courtY(v);
  for(const s of [-1,1]){
    const p=v+.84*s;
    box(u-.27,u+.27,y-.092,y+.418,p-.084,p+.084,lead);
    box(u-.322,u-.258,y+.319,y+.975,p-.094,p+.094,tin);
  }
  for(let i=0;i<4;i++){
    const x=u-.264+i*.164;
    box(x,x+.142,y+.419,y+.509,v-1.216,v+1.216,rust);
    if(i<2)box(u-.316,u-.226,y+.646+i*.171,y+.79+i*.171,v-1.216,v+1.216,rust);
  }
  coll.push({pts:rect(u-.33,u+.368,v-1.218,v+1.218),h:y+.951});
}
// Keep the paved strip between the two entries away from the shared
// edge of the terrain tile. The elevation tiles fall towards the parking
// area. The overview slopes back towards the lobby. First grade the
// overview, then use the second row when a detailed tile is available.
function grounds(){
  const east=5154,inside=4733,overview=[],detailed=[];
  const clamp=t=>Math.max(0,Math.min(1,t));
  for(let i=5;i<14;i++)for(let j=42;j<54;j++){
    const a=38000+(i-2)*10,d=139000+(j-2)*10;
    const [u,v]=toLocal(a-x,d-z,ry),k=j*105+i;
    if(k===east||k===inside||u< -24||u>28||v< -10||v>48)continue;
    const t=clamp(Math.min((a-38019)/19,(v+10)/14,(51-v)/21,(u+25)/15,(28-u)/10));
    const rise=k===4838?0:.019*(u+1.41)-.046*Math.max(0,v-6);
    const coarse=.034*u+.019*(v-4);
    const slope=.032*u-.064*Math.max(0,v-3);
    // The offline approach rises towards Bomunsan-ro. Tie it to the
    // edge of the court so the threshold follows the same rise.
    overview.push([k-east,Math.round((coarse-1.2+t*(1.1+rise-coarse))*10)]);
    detailed.push([k-inside,Math.round((slope+t*(rise-slope)+.3)*10)]);
  }
  writeLandmarkPads([[38,139,east,overview],[38,139,inside,detailed,1]]);
}
grounds();

const far=[
  farBox(-2.57,-29.91,57.72,67.71,skirt,deck-skirt,'#7a999f',ry),
  farBox(-33.28,-40.25,5.73,46.59,skirt,deck-skirt,'#bfbcb0',ry),
  farBox(-3.285,-28.015,67.39,72.29,deck,2.29,'#dddcd9',ry),
  farBox(-18.955,-47.285,15.63,16.33,22.47,top-22.47,'#849d97',ry),
  farBox(26.79,43.22,25.79,46.91,skirt,15.32-skirt,'#c6c1b8',ry),
  farBox(27.48,53.36,15.75,9.11,15.32,3.56,'#c5bebb',ry),
];
// The metal frames and the sign over the stairs project different distances.
const viewWalls=[
  [C-4.38,C+4.39,4,4.225,threshold,5.55],
  [C-9.68,C+9.68,6.81,7.108,5.59,6.74],
  // The auditorium handles project beyond the fanlight at the end of the arch.
  [16.439,entryU,archV-3.02,archV+3.02,stage,7.288],
];
await writeOffice({id:'daejeon-hanbat-library',name:'대전 한밭도서관',title:'Hanbat Library, Daejeon',
  gu:'대전 중구',x,z,top,deck,ry,dem:93.27,groundOffset:[...toWorld(...groundAt,ry),0],
  treeOffset:toWorld(1.21,19.81,ry),treeRadius:59.24,plan,coll,plat,viewColl,viewWalls,far,walls:[2,0,0,0,0,0],radius:82,
  ...facade,glassShadow:true,shareVertices:true,excludeYards:true,preserveYardRows:true,
  notes:'Original library, auditorium, solar arrays and patterned square generated by scripts/gen-daejeon-hanbat-library.mjs. Plans from OpenStreetMap contributors (ODbL), ways 754192706 and 754192705. Estimated dimensions and facade details. See audit/regional-landmarks/daejeon-hanbat-library.md.'});
