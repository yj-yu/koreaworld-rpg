// Korea Hydro and Nuclear Power headquarters, Gyeongju.
// Site footprint from OpenStreetMap contributors (ODbL), way 889568763.
// The project record and photographs are listed in audit/regional-landmarks/gyeongju-khnp.md.
import {addBox,addStrut,addBlob,addPolyFrustum,mulberry32,BUCKET} from './lib/heritage-park-kit.mjs';
import {ellipse,farBox,flat,inset,letters,parapet,prism,rect,toWorld,wallFrame,outward,tube} from './lib/modern-kit.mjs';
import {civicGlass} from './lib/civic-glass.mjs';
import {writeOffice} from './lib/songdo-office.mjs';

const x=212949,z=196660,ry=.307,skirt=-8.8,deck=10.16,eaves=52.93,top=54.68;
const outline=[
  [-100.61,-126.57],[-65.45,-156.91],[-21.85,-133.02],[-16.29,-127.18],[-14.67,-120.56],[1.95,-23.33],
  [3.3,-16.81],[6.63,-15.65],[106.33,-15.82],[100.36,9.57],[105.97,20.66],[105.55,30.99],
  [103.42,34.1],[101.02,35.37],[61.82,34.88],[59.82,33.08],[55.28,15.93],[24.95,15.33],
  [20.59,29.08],[-0.88,16.75],[-1.52,13.03],[-5.31,11.85],[-22.26,23.92],[-67.43,98.75],
  [-98.53,68.06],[-58.88,5.33],[-42.75,6.67],[-31.5,-1.66],[-30.2,-5.93],[-33.11,-14.72],
  [-37.49,-31.51],[-46.84,-66.77],[-62.07,-62.5],[-63.68,-50.84],[-68.43,-40.16],[-72.6,-35.86],
  [-77.89,-34.14],[-82.02,-35.78],[-85.12,-40.63],[-118.59,-85.92],[-120.54,-89.57],[-119.9,-91.99],
  [-118.82,-94.76],[-116.36,-96.84],[-106.86,-99.32],[-98.08,-99.18],[-92.16,-98.16],[-83.04,-95.29],
  [-73.04,-90.4],[-66.7,-82.79],[-62.65,-71.77],[-43.43,-78.89],[-49.48,-101.63],[-52.17,-104.82],
  [-55.9,-106.58],
];
const project=P=>P.map(p=>toWorld(...p,ry).map(a=>+a.toFixed(4)));
// Trace the garden banks and the drive past the corners of the
// mapped building. Keep the car park rows aligned with their original
// walls, including the row across the east tile boundary.
const grounds=[
  [-103.36,-126.17],[-65.64,-158.71],[-20.93,-134.22],[-14.94,-127.92],[-13.34,-121.65],
  [3.41,-23.61],[4.59,-17.94],[8.54,-16.56],[107.48,-16.73],[106.05,-10.63],
  [106.05,18.03],[107.24,20.38],[106.79,31.4],[104.28,35.07],[101.33,36.63],
  [64.28,36.33],[62.76,50.09],[60.76,76.03],[60.76,106.91],[49.91,106.91],
  [49.91,112.91],[33.09,112.91],[33.09,106.91],[22.24,106.91],[22.24,74.9],
  [12.06,74.33],[7.03,71.1],[3.94,67.36],[1.5,62.07],[-0.16,52.07],
  [-0.11,48.87],[0.42,44.63],[2.05,39.94],[4.58,35.74],[8.2,31.64],
  [14.61,27.37],[-7.06,14.92],[-21.14,24.95],[-67.13,101.14],[-100.43,68.28],
  [-59.66,3.77],[-43.19,5.14],[-32.78,-2.56],[-31.76,-5.91],[-34.67,-14.69],
  [-68.51,-14.69],[-68.51,-35.62],[-77.94,-32.56],[-83.02,-34.57],[-86.35,-39.79],
  [-119.85,-85.12],[-122.13,-89.38],[-121.32,-92.45],[-120.07,-95.65],[-117.06,-98.2],
  [-107.04,-100.81],[-97.94,-100.67],[-91.81,-99.61],[-82.49,-96.68],[-68.51,-89.84],
  [-68.51,-110.59],
];
const coll=[],plat=[],viewColl=[],plan=project(grounds);
const facade=civicGlass({seed:889568763,base:[66,102,113],occupancy:.33,rough:.23,metal:.24});
const {b,glass,lit,wrap}=facade;
const pearl=0xe9dfce,pale=0xf6f2e5,cream=0xd2c7b8,biscuit=0xc0b5a2,ash=0x877868,slate=0x4d4c50;
const ink=0x1c2831,steel=0x858d93,silver=0xb3bdc1,bronze=0x68514a,umber=0x907063,granite=0xa4a099;
const walk=0xc6b8a3,sand=0xddd0b4,moss=0x666d42,pine=0x294f41;
const box=(...args)=>addBox(b,...args);
const beam=(a,c,r,hex)=>addStrut(b,a,c,r,hex);
const face=(pts,hex)=>b.pushQuad(0,...pts,hex);
const front=(l,r,y,h,v)=>[[l,y,v],[r,y,v],[r,h,v],[l,h,v]];
const pole=(u,v,y,h,r,R,hex,n=10)=>addPolyFrustum(b,{cx:u,cz:v,r0:r,r1:R,y0:y,y1:h,sides:n,hex});
const cap=(P,y,h,hex)=>prism(b,P,y,h,hex,{bottom:true});
const sign={pushQuad:(_,a,c,d,e)=>lit([a,c,d,e],'white')};

// The high band reflects much more sky than the shaded lobby glazing.
// Keep the frame, the floor strip and the office lights from the atlas.
for(let row=1;row<11;row++)for(let col=0;col<512;col++)for(let r=1;r<10;r++){
  const y=512-(row+1)*12+r,k=(y*512+col)*4;
  const f=col%8===0?43:77-2.51*r+((row*19+Math.floor(col/8)*11)%21);
  for(let j=0;j<3;j++)facade.day.data[k+j]=Math.min(239,facade.day.data[k+j]+f);
  if(col%8===0)continue;
  // The south elevation in the evening photographs reads as long
  // cool strips. Some bays stay dark and a few keep their blinds.
  const suite=Math.floor((col/8+row*1.7)/4.8);
  const dark=(suite*5+row*7)%13<2;
  const tint=(row*11+suite*7)%5;
  const open=facade.night.data[k]>20;
  const level=dark?.072:(open?.99:.78)*(1-tint*.057);
  const light=level*(r<3?1:r>7?.61:.91)*(col%8===1?.77:1);
  for(let j=0;j<3;j++)facade.night.data[k+j]=Math.round([218,232,229][j]*light);
}

// Two levels behind the full-height entrance glazing. The top ten rows
// sit inside a light stone frame. The end walls have different returns.
const base=[[6.63,-15.65],[105.93,-15.82],[100.36,9.57],[94.47,15.34],[55.28,15.34],
  [55.28,15.71],[24.95,15.71],[24.95,15.34],[6.63,15.34]];
prism(b,base,skirt,-.35,slate);
wrap(base,-.35,deck,2,{pitch:1.57,floor:28});
viewColl.push(coll.length);
coll.push({pts:base,h:deck});
const L=6.63,R=105.14,z0=-15.65,z1=15.93,left=L+5.72,right=R-4.6;
const tower=rect(L,R,z0,z1);
coll.push({pts:tower,h:eaves,low:deck});
// The lower stone lip projects beyond the west curtain wall.
cap(rect(L-.035,R,z0,z1),deck-.32,deck+.61,cream);
for(const [u,v] of [[L,left],[right,R]]){
  box(u,v,deck+.61,eaves-.42,z0,z1,pearl);
  for(let j=1;j<31;j++){
    const y=deck+1.37*j;
    face(front(u,v,y,y+.028,z1+.013),biscuit);
    face(front(u,v,y,y+.028,z0-.013).reverse(),biscuit);
  }
}
// On each course two deep horizontal lips shade the glass. Alternate
// offsets break up the rhythm of both the panes and the triangular fins.
const pitch=3.92;
for(const dir of [1,-1]){
  const v=dir===1?z1:z0;
  const q=(l,r,y,h,d)=>{
    const points=front(l,r,y,h,v-dir*d);
    return dir>0?points:[points[1],points[0],points[3],points[2]];
  };
  const step=(right-left)/5.66;
  for(let j=0;j<10;j++){
    const y=deck+.61+j*pitch;
    face(q(left,right,y,y+pitch,2.13),ink);
    const outer=v-dir*1.88,tip=v+dir*.32;
    const beamPlan=rect(left-.01,right+.01,Math.min(outer,tip),Math.max(outer,tip));
    cap(beamPlan,y,y+.25,ink);
    cap(beamPlan,y+.25,y+.82,slate);
    face(q(left,right,y+.78,y+.885,-.34),steel);
    if(!j){
      // The last strip above the foyer is continuous, with stone below it.
      glass(q(left,right,y+.82,y+pitch-.11,.56),54,1,7,dir>0?1:19);
      face(q(left,right,y,y+.94,-.35),biscuit);
      for(let k=0;k<33;k++){
        const a=left+(right-left)*k/33;
        face(q(a,a+.032,y,y+.93,-.37),ash);
      }
      continue;
    }
    const joints=[left];
    for(let i=0;i<6;i++){
      const offset=[.24,.82,.45,.94,.33,.73,.18,.65,.26][j-1];
      const u=left+step*(i+(dir>0?offset:1-offset));
      if(u<right-1.3)joints.push(u);
    }
    joints.push(right);
    for(let k=0;k+1<joints.length;k++){
      const a=joints[k],d=joints[k+1],n=Math.max(2,Math.round((d-a)/1.64));
      glass(q(a+.18,d-.18,y+.84,y+pitch-.06,1.92),n,1,(k*11+3*j)%43,(j+(dir>0?1:13)));
      face(q(a+.18,d-.18,y+.87,y+1.06,1.89),ink);
      if(dir>0){
        // One inclined sill per window run, with inset blue panels.
        // The base of the blade is further forward than its upper edge.
        const p=(u,t,off=0)=>[u,y+.84+t*.98,v+.31-t*1.06+off];
        const strip=(l,r,s,t,off,c)=>face([p(l,s,off),p(r,s,off),p(r,t,off),p(l,t,off)],c);
        const bays=Math.max(1,Math.round((d-a-.6)/1.99));
        strip(a+.21,d-.19,0,1,0,steel);
        for(let l=0;l<bays;l++){
          const x=a+.33+(d-a-.62)*l/bays;
          strip(x,x+(d-a-.62)/bays-.056,.12,.93,.025,(k+l+j)%5===1?0x425364:0x2d3b50);
        }
        face(q(a+.18,d-.18,y+2.59,y+2.65,1.84),silver);
        face(q(a+.22,d-.23,y+1.84,y+1.94,.73),cream);
        for(let l=1;l<n;l++){
          const u=a+.18+l*(d-a-.36)/n;
          face(q(u-.019,u+.019,y+1.64,y+pitch-.05,1.86),silver);
        }
      }
      if(k>0){
        const fin=[[a-.38,v-dir*2.05],[a+.57,v-dir*2.05],[a+.24,v+dir*.32],[a-.24,v+dir*.32]];
        prism(b,fin,y+.81,y+pitch,ink);
        face(q(a-.24,a+.24,y+.84,y+pitch,-.37),ink);
      }
    }
  }
  // Stone closing strip above the top floor.
  const upper=deck+.61+10*pitch;
  const back=v-1.91*dir;
  cap(rect(left,right,Math.min(v,back),Math.max(v,back)),upper-.03,upper+.21,ink);
  face(q(left,right,upper+.21,eaves-.9,0),pearl);
  for(let u=left;u<=right;u+=2.19)face(q(u,u+.032,upper+.25,eaves,-.015),cream);
}
const roof=rect(L,R,z0,z1);
cap(rect(left,right,z0,z1),eaves-.9,eaves-.42,pearl);
parapet(b,roof,eaves-.42,.42,pearl,{t:.37,copeHex:pale});
for(const [side,dir] of [[L,-1],[R,1]]){
  const normal=(a,d,y,h,offset)=>{
    const u=side+dir*offset;
    const p=[[u,y,d],[u,y,a],[u,h,a],[u,h,d]];
    return dir>0?p:[p[1],p[0],p[3],p[2]];
  };
  for(let j=0;j<10;j++){
    const y=deck+.61+j*pitch;
    if(dir===1){
      glass(normal(-13.16,13.96,y+.36,y+pitch-.47,.044),16,1,10+j*2,j+16);
      box(side,side+.46,y+.09,y+.34,-13.26,14.07,slate);
    }else{
      for(const v of [-11.61,-8.16,7.42])
        glass(normal(v,v+1.69,y+.84,y+3.03,.044),2,1,25,j+21);
    }
  }
}
for(let i=0;i<5;i++){
  const v=-13.21+i*6.8;
  box(R+.055,R+.61,deck+.5,eaves-2.28,v-.16,v+.16,cream);
}
letters(b,'한국수력원자력',{x:90.95,y:50.57,z:z1+.059,h:2.04,weight:.099,depth:.13,hex:ash,track:.23});
letters(sign,'한국수력원자력',{x:90.91,y:50.62,z:z1+.21,h:2.04,weight:.084,depth:.01,hex:pale,track:.23});

// Two unequal service enclosures, open grilles and south-facing collectors.
for(const [a,d,v] of [[23.1,39.35,-11.8],[69.91,85.22,-11.57]]){
  const block=rect(a,d,v,v+8.97);
  prism(b,block,eaves-.42,top-.22,cream,{roofHex:steel});
  parapet(b,block,top-.22,.22,pearl,{t:.19});
  coll.push({pts:block,h:top,low:eaves-.43});
  for(let j=0;j<6;j++){
    const y=eaves-.07+j*.22;
    face(front(a+.66,d-.7,y,y+.12,v+8.99),slate);
  }
}
for(const v of [1.92,7.8]){
  for(let j=0;j<4;j++){
    const u=14.41+j*21.69;
    const P=[[u,eaves+.02,v+4.5],[u+18.9,eaves+.02,v+4.5],[u+18.9,eaves+1.34,v],[u,eaves+1.34,v]];
    face(P,0x29465d);
    face([...P].reverse(),steel);
    for(let i=0;i<=11;i++){
      const a=u+18.9*i/11;
      face([[a-.026,eaves+.043,v+4.5],[a+.026,eaves+.043,v+4.5],
        [a+.026,eaves+1.363,v],[a-.026,eaves+1.363,v]],silver);
    }
    for(const a of [u+.92,u+9.45,u+18.1]){
      box(a-.07,a+.07,eaves-.43,eaves+1.31,v,v+.14,steel);
      box(a-.07,a+.07,eaves-.43,eaves+.02,v+4.31,v+4.49,steel);
    }
    coll.push({pts:rect(u,u+18.9,v,v+4.5),low:eaves-.45,h:eaves+1.36});
  }
}

// The western arms occupy successively higher terraces. A band of windows
// at the head of each retaining wall keeps its sill above the rising ground.
function wing(P,sill,h,rows,pitch,course=cream){
  prism(b,P,skirt,sill,biscuit);
  wrap(P,sill,h-.62,rows,{pitch,floor:34});
  const edge=inset(P,.58);
  cap(edge,h-.62,h,course);
  flat(b,inset(P,-.12),h+.026,0x8c9190);
  parapet(b,edge,h,.49,pearl,{t:.23});
  coll.push({pts:P,h:h-.62},{pts:edge,low:h-.62,h:h+.49});
  for(let i=1;i<rows;i++){
    const y=sill+i*(h-.62-sill)/rows;
    cap(inset(P,.21),y-.48,y+.12,course);
  }
}
const north=[...outline.slice(0,5),[-17.41,-105.3],[-46.85,-98.98],...outline.slice(52)];
const spine=[outline[4],...outline.slice(5,8),[7.55,12.62],...outline.slice(21,23),
  ...outline.slice(27,32),...outline.slice(51,53)];
const west=[...outline.slice(22,28)];
wing(north,4.29,17.83,3,1.61);
wing(spine,2.06,13.76,2,1.52,pearl);
wing(west,12.37,19.69,2,1.82);
const highRoof=inset(west,-3.1);
prism(b,highRoof,19.72,20.24,steel,{roofHex:slate});
coll.push({pts:highRoof,h:20.24,low:19.67});
// Seams run with the oblique end wall. Leave the link to the central
// spine free of columns at the lower level.
for(const j of [0,1,2,3]){
  const {at,L}=wallFrame(west[j],west[j+1]);
  const n=Math.ceil(L/5.6);
  for(let k=1;k<n;k++){
    const d=L*k/n;
    beam(at(d,.11,.19),at(d,18.91,.19),.19,pearl);
    face([at(d+.09,1,.22),at(d-.09,1,.22),at(d-.09,12.4,.22),at(d+.09,12.4,.22)],ash);
  }
}
for(const [a,c] of [[1,2],[2,3]]){
  const {at,L}=wallFrame(west[a],west[c]);
  for(const y of [5.24,8.1,10.96])
    face([at(L,y,.025),at(0,y,.025),at(0,y+.071,.025),at(L,y+.071,.025)],ash);
}
// A sheltered upper walkway joins the rounded hall. The opening under
// the walkway is left clear on the slope.
const court=outline.slice(32,51);
const bridge=[[-63.86,-71.33],[-39.45,-79.17],[-36.55,-68.26],[-62.41,-61.49]];
cap(bridge,10.01,10.54,cream);
wrap(bridge,10.54,14.92,1,{floor:31,pitch:1.57});
cap(inset(bridge,.27),14.92,15.64,pearl);
coll.push({pts:bridge,low:10.01,h:15.64});
wing(court,10.04,17.52,1,1.44,cream);
const crown=inset(court,-1.9),inner=inset(court,-6.2);
function ribbon(P,Q,y,h,c){
  for(let i=0;i<P.length;i++){
    const j=(i+1)%P.length;
    face([[P[j][0],y,P[j][1]],[P[i][0],y,P[i][1]],[Q[i][0],h,Q[i][1]],[Q[j][0],h,Q[j][1]]],c);
  }
}
ribbon(crown,inner,17.56,19.19,silver);
flat(b,inner,19.19,0x677481);
coll.push({pts:crown,h:19.19,low:17.5});
for(const [u,v] of [[-80,-62],[-88.5,-73.29],[-96.45,-84.27]]){
  pole(u,v,19.17,19.57,2.47,2.18,pearl,14);
  pole(u,v,19.57,19.64,1.83,1.83,0x405664,14);
  coll.push({pts:ellipse(u,v,2.46,2.46,12),low:19.13,h:19.64});
}

// The east return has staggered slots in a darker, panelled finish.
// Cut each course at the rising glass line and each opening. A seam
// drawn across the entire elevation would also run across the windows.
const metal=[0x716962,0x766e68,0x6c665f,0x6e6661,0x756c63,0x706963];
const eastWing=[...outline.slice(9,14),[67.19,35.09],[63.24,34.98],[61.82,34.88],[60.4,34.19],
  [59.82,33.08],[59.29,31.04],[55.28,15.93],[55.28,15.11],[95.14,14.94]];
prism(b,eastWing,skirt,-.94,ink);
wrap(eastWing,-.94,deck-.53,2,{pitch:1.66,floor:25});
const edgeEast=inset(eastWing,.35);
cap(edgeEast,deck-.53,deck+.12,metal[2]);
flat(b,inset(eastWing,-.22),deck+.164,slate);
coll.push({pts:eastWing,h:deck-.52},{pts:edgeEast,low:deck-.53,h:deck+.17});
function bronzeWall(p,q,lo,hi,holes){
  const {at,L}=wallFrame(p,q);
  const A=(d,y,depth=.18)=>at(d,y,depth);
  const cut=(d,y)=>A(d,y,.41);
  const floor=d=>lo+(hi-lo)*d/L;
  const base=Math.min(lo,hi);
  const m=Math.max(1,Math.round(L/1.92)),pitch=L/m;
  function band(u,v,y,h){
    // Clip the base of each panel against the diagonal. Share the cut
    // between adjacent courses so no glass shows through the joints.
    for(let k=0;k<m;k++){
      const a=Math.max(u,k*pitch),d=Math.min(v,(k+1)*pitch);
      if(d-a<.0001)continue;
      const n=Math.max(1,Math.round((h-y)/.87));
      for(let j=0;j<n;j++){
        const low=y+(h-y)*j/n,high=y+(h-y)*(j+1)/n;
        const tone=metal[(k*7+Math.round(low*11)+j*4)%metal.length];
        const corners=[[d,low],[a,low],[a,high],[d,high]],pts=[];
        for(let i=0;i<4;i++){
          const [x,bottom]=corners[i],[z,top]=corners[(i+1)%4];
          const r=bottom-floor(x),s=top-floor(z);
          if(r>=0)pts.push(cut(x,bottom));
          if(r*s<0){
            const t=r/(r-s);
            pts.push(cut(x+(z-x)*t,bottom+(top-bottom)*t));
          }
        }
        for(let i=2;i<pts.length;i++)b.pushTri(0,pts[0],pts[i-1],pts[i],tone);
      }
    }
  }
  face([A(0,lo),A(L,hi),cut(L,hi),cut(0,lo)],ink);
  face([cut(0,deck),cut(L,deck),A(L,deck),A(0,deck)],umber);
  let y=base;
  const scale=Math.min(1.5,L/8.2);
  for(const [row,list] of holes){
    const h=4.01+row*.86,H=h+.43;
    band(0,L,y,h);
    let left=0;
    for(const [start,w] of list){
      const a=start*scale,d=a+scale*w;
      band(left,a,h,H);
      // Four reveal surfaces around each dark or softly lit aperture.
      face([cut(d,h),cut(a,h),A(a,h),A(d,h)],umber);
      face([cut(a,H),cut(d,H),A(d,H),A(a,H)],slate);
      face([cut(a,h),cut(a,H),A(a,H),A(a,h)],ash);
      face([cut(d,H),cut(d,h),A(d,h),A(d,H)],ink);
      lit([A(d,h),A(a,h),A(a,H),A(d,H)],Math.round(start+row)%3?'shade':'lobby');
      left=d;
    }
    band(left,L,h,H);
    y=H;
  }
  band(0,L,y,deck);
}
for(let i=0;i<4;i++)bronzeWall(eastWing[i],eastWing[i+1],4.87,4.87,[]);
bronzeWall(eastWing[4],eastWing[5],9.25,.47,[]);
bronzeWall(eastWing[5],eastWing[6],.47,.47,[
  [1,[[1,.94],[3,.55],[4.07,.66]]],[2,[[1.81,.76],[4.25,1.15],[6.07,.81]]],
  [3,[[1.12,.45],[2.01,.96],[3.86,.63],[5.71,1.01]]],[4,[[2.31,.89],[4.77,.76],[6.01,.58]]],
]);
for(let i=6;i<10;i++)bronzeWall(eastWing[i],eastWing[i+1],.47,.47,[]);
bronzeWall(eastWing[10],eastWing[11],.47,.47,[
  [0,[[1.22,.73],[2.54,.9]]],[1,[[.72,.65],[2.14,.97],[3.23,.46],[5.2,.98]]],
  [2,[[1.19,.87],[2.41,.69],[4.18,1.36],[6.07,1.12]]],[3,[[.65,.9],[3.18,1.51],[5.61,.63]]],
  [4,[[1.47,.72],[3.5,.83],[5.41,.78],[6.69,.76]]],
]);
for(const p of eastWing.slice(1,11))pole(...p,.38,deck,.42,.42,metal[3],9);

// The western awning wraps the end of a low glazed projection.
const porch=[[-1.12,-4.15],[24.95,-4.15],...outline.slice(17,21)];
wing(porch,-.52,8.08,2,1.59,bronze);
for(let i=0;i<=13;i++){
  const u=25.31+i*2.28;
  // Over each pair, stop the two intermediate posts at the
  // lintel. A full-height mullion here would cross a moving leaf.
  const overDoor=i>=4&&i<=9,base=overDoor?4.42:-.2;
  box(u-.067,u+.067,base,deck-.54,15.76,16.11,silver);
  coll.push({pts:rect(u-.067,u+.067,15.69,16.11),h:deck-.54,...(overDoor?{low:base}:{})});
}
// The four jambs carry a single lintel above the transoms.
box(33.129,47.131,4.42,4.58,15.76,16.152,slate);
viewColl.push(coll.length);
coll.push({pts:rect(33.129,47.131,15.76,16.152),low:4.42,h:4.58});
for(let i=0;i<=3;i++){
  const u=33.29+i*4.56;
  box(u-.113,u+.113,.242,4.42,15.685,16.119,steel);
  face(front(u-.059,u+.059,.5,4.37,16.132),silver);
  coll.push({pts:rect(u-.113,u+.113,15.685,16.119),h:4.58});
}
// The last three rows of the glass atlas are free. Carry a single
// reflection across the six door leaves and split the transoms.
const entry=facade.entrance({left:128,top:33,leaves:6,slot:1.6,glow:.85});
for(const [bay,u] of [35.57,40.13,44.69].entries()){
  box(u-2.09,u+2.09,.17,4.42,15.75,15.94,ink);
  viewColl.push(coll.length);
  coll.push({pts:rect(u-2.09,u+2.09,15.69,16.064),h:4.42});
  box(u-1.94,u+1.94,3.21,3.35,15.943,16.052,steel);
  box(u-.033,u+.033,.421,3.21,15.945,16.038,slate);
  for(const k of [-1,1]){
    const a=k<0?u-1.94:u+.034,d=k<0?u-.034:u+1.94;
    const x=u+k*.173;
    entry(front(a,d,.451,3.192,15.979),bay*2+(k>0?1:0));
    // The transom is higher and brighter than the moving leaves.
    glass(front(a,d,3.373,4.22,15.972),2,1,7+bay*4+(k>0?2:0),1);
    face(front(a,d,.462,.553,16.009),slate);
    face(front(a,d,3.13,3.19,16.009),silver);
    for(let j=0;j<7;j++){
      const m=a+(d-a)*(j+.5)/7;
      face(front(m-.042,m+.042,1.647,1.729,16.006),pale);
      face(front(m-.03,m+.03,1.527,1.585,16.006),steel);
    }
    for(const y of [1.27,2.18])
      box(x-.04,x+.04,y-.039,y+.039,15.97,16.111,steel);
    beam([x,1.19,16.11],[x,2.26,16.11],.032,pale);
  }
}
const awning=rect(30.94,49.29,15.81,22.91);
cap(awning,4.58,4.94,slate);
viewColl.push(coll.length);
// Include the recessed lights along the underside when pitching the camera.
const lightY=4.498;
coll.push({pts:awning,low:lightY,h:4.94});
for(const u of [31.27,48.94]){
  pole(u,22.42,skirt,4.63,.168,.152,steel);
  viewColl.push(coll.length);
  coll.push({pts:ellipse(u,22.42,.18,.18,8),h:4.64});
}
// Recessed lights sit in three channels in the bronze soffit. Their
// short lengths keep the ceiling legible in the shadows of the drive.
const soffit=(u,v,w,h,y)=>[[u-w,y,v-h],[u+w,y,v-h],[u+w,y,v+h],[u-w,y,v+h]];
for(let i=0;i<12;i++){
  const u=31.707+1.53*i;
  face(soffit(u,19.462,.721,3.281,4.554),i%3?0x685448:0x755e50);
}
for(const v of [17.41,20.21,22.47]){
  face(soffit(40.11,v,8.56,.154,4.532),ink);
  for(let i=0;i<11;i++){
    const x=32.46+i*1.53;
    face(soffit(x,v,.378,.109,4.516),steel);
    lit(soffit(x,v,.282,.083,lightY),'warm');
  }
}
for(let i=0;i<11;i++){
  const u=32.472+i*1.53;
  face(front(u-.018,u+.018,4.598,4.911,22.923),bronze);
}
// Leave the glazing above the awning open. The name on the stone
// frame and the low marker are legible from opposite ends of the drive.
for(let i=0;i<3;i++){
  const u=35.57+i*4.56;
  face(front(u-2.221,u+2.221,7.126,7.184,15.757),steel);
}

// On detailed terrain the drive falls away from the glass. The offline
// slope is flatter. Three straight grades let the paving run into either.
const grade=v=>v<23?.43:v<50?.43-(v-23)*.008:v<76?.214-(v-50)*.047:-1.008-(v-76)*.099;
function apron(P,colour,offset=0){
  const vs=P.map(p=>p[1]),lo=Math.min(...vs),hi=Math.max(...vs);
  const dy=grade(hi)-grade(lo),dv=dy/(hi-lo);
  const y0=grade(lo)-dv*lo+offset;
  const point=([u,v])=>[u,y0+dv*v,v];
  if(!offset){
    prism(b,P,skirt,(_,v)=>grade(v),granite);
    const [dx,dz]=toWorld(0,dv,ry);
    plat.push({pts:project(P),slope:[y0,dz,0,dx]});
  }
  const [a,c,d,e]=P.map(point);
  face([e,d,c,a],colour);
}
// Turf runs down from each edge to meet the hillside. The widening
// path changes direction on each landing. Its cross fall has to
// include that turn when we convert the slope to world axes.
function shoulder(a,d,l,k,side){
  const width=10.85,fall=.213,lip=.028;
  const along=(k-l)/(d-a),du=-side*fall,dv=(grade(d)-grade(a))/(d-a)-along*du;
  const y0=grade(a)-du*l-dv*a-lip;
  const height=(u,v)=>y0+du*u+dv*v;
  const lawn=outward([[l,a],[k,d],[k+side*width,d],[l+side*width,a]]);
  prism(b,lawn,skirt,height,ash);
  const [dx,dz]=toWorld(du,dv,ry);
  plat.push({pts:project(lawn),slope:[y0,dz,0,dx]});
  function lane(p,q,z,w,col,offset=0){
    const P=(t,v)=>{
      const u=l+along*(v-a)+t*side;
      return [u,height(u,v)+offset,v];
    };
    const strip=[P(p,w),P(q,w),P(q,z),P(p,z)];
    face(side<0?strip.reverse():strip,col);
  }
  // Granite curb, a dark slot for drainage and the grass beyond.
  lane(0,.28,a,d,cream);
  lane(.28,.46,a,d,slate);
  lane(.46,.58,a,d,ash);
  const n=Math.max(1,Math.ceil((d-a)/3.17));
  for(let i=0;i<n;i++){
    const z=a+(d-a)*i/n,w=a+(d-a)*(i+1)/n;
    lane(.58,width,z,w,i%2?0x89854e:0x918e55);
    lane(0,.28,z,z+.038,ash,.014);
  }
  for(let v=a+.41;v<d-.1;v+=.78)lane(.27,.47,v,v+.092,steel,.014);
}
for(const [a,d,l,r,k,w] of [[15.71,23,26,54,26,54],[23,50,26,54,31,51],
  [50,76,31,51,34,49],[76,112,34,49,34,49]]){
  apron([[l,a],[r,a],[w,d],[k,d]],walk);
  // At v=106 the entire edge has entered the ground, even on the
  // steeper height field. Stop the grass before the buried end cap.
  const toe=Math.min(d,106);
  shoulder(a,toe,l,k,-1);
  shoulder(a,toe,r,w,1);
  for(const u of [34.8,45.36])apron(rect(u,u+.18,a,d),ash,.019);
  for(const u of [39.77,40.12,40.47])apron(rect(u,u+.15,a,d),0xbe934e,.03);
  for(let v=a+.76;v<d-.08;v+=2.08){
    const f=(v-a)/(d-a);
    apron(rect(l+(k-l)*f+.08,r+(w-r)*f-.08,v,v+.052),granite,.016);
  }
}
for(let i=0;i<4;i++){
  const v=25.29+i*6.2;
  for(const u of [33.48,47.25]){
    const h=grade(v);
    pole(u,v,-2,h+.82,.137,.137,slate,8);
    for(let j=0;j<8;j++){
      const point=(n,y)=>[u+.14*Math.cos(Math.PI*n/4),h+y,v+.14*Math.sin(Math.PI*n/4)];
      lit([point(j+1,.58),point(j,.58),point(j,.72),point(j+1,.72)],'warm');
    }
    coll.push({pts:ellipse(u,v,.15,.15,8),h:h+.82});
  }
}

// A small original metal sculpture in the west garden. The three ribs
// run around an open centre and meet a stone plinth.
const island=ellipse(18.7,48.93,11.66,15.38,28);
prism(b,island,skirt,.68,ash,{roofHex:moss});
parapet(b,island,.68,.11,cream,{t:.22});
coll.push({pts:island,h:.79});
const plinth=ellipse(19.58,47.92,4.8,3.4,18);
prism(b,plinth,.68,1.18,bronze,{roofHex:granite});
coll.push({pts:plinth,h:1.18});
for(let i=0;i<3;i++){
  const angle=i*2*Math.PI/3,arc=[];
  for(let j=0;j<=24;j++){
    const t=Math.PI*2*j/24;
    const r=2.67*Math.cos(t),w=1.35*Math.sin(t);
    arc.push([19.58+r*Math.cos(angle)-w*Math.sin(angle),4.45+3.31*Math.sin(t),47.92+r*Math.sin(angle)+w*Math.cos(angle)]);
  }
  tube(b,arc,.34,i===1?steel:silver,{sides:8});
}
coll.push({pts:ellipse(19.58,47.92,3.06,3.04,14),low:1.16,h:8.12});
for(let i=0;i<12;i++){
  if(i===2||i===3)continue;
  const a=i*Math.PI/6;
  addBlob(b,{x:18.7+9.98*Math.cos(a),y:1.1,z:48.93+13.36*Math.sin(a),
    rx:1.52,ry:.86,rz:1.43,seed:489+i,sub:0,hex:i%2?pine:0x475f39});
}

// A small group of pines shades the stone west of the sculpture.
// Their broad, flattened crowns leave the three silver hoops visible.
for(const [i,[u,v,s]] of [[11.42,45.6,1.07],[13.94,40.2,1.28],[17.16,39.41,.81],[11.81,51.08,.78]].entries()){
  const P=(x,y,z)=>[u+x*s,.67+y*s,v+z*s];
  const p=P(-.35,3.29,.42),q=P(.38,6.3,-.05),r=P(.24,8.87,.31);
  const bark=0x60433a;
  const stem=(a,c,w)=>beam(a,c,s*w,bark);
  stem(P(0,-.11,0),p,.19);
  stem(p,q,.149);
  stem(q,r,.118);
  for(let j=0;j<7;j++){
    const a=j*2.39+i*1.92,span=j===6?0:2.51-.094*j;
    const x=.24+Math.cos(a)*span,z=.16+Math.sin(a)*span,y=5.57+.576*j;
    const end=P(x,y,z);
    if(j<6){
      const elbow=P(x*.64,y-.89,z*.72);
      stem(j<3?p:q,elbow,.079);
      stem(elbow,end,.061);
    }
    addBlob(b,{x:end[0],y:end[1],z:end[2],rx:s*(j===6?2.1:1.83),ry:.79*s,rz:1.57*s,
      shadeHex:0x213b2d,midHex:j%2?pine:0x33583d,sunHex:0x657943,seed:1458+i*8+j,sub:0});
  }
  coll.push({pts:ellipse(u,v,.63*s,.61*s,10),low:.61,h:.67+9.61*s});
  for(let j=0;j<3;j++){
    const a=2*Math.PI*j/3+i;
    stem(P(1.52*Math.cos(a),.01,1.52*Math.sin(a)),P(-.27,2.49,.31),.054);
  }
}
// Low rings of stone set into the slope, with a recessed light
// between them. Keep the curb and planting outside the entrance lane.
for(const [r,h,col] of [[5.08,.918,biscuit],[5.52,.81,cream],[6.06,.741,granite]]){
  const edge=ellipse(19.58,47.92,r,r*.76,26);
  parapet(b,edge,.68,h-.68,col,{t:.24});
}
for(let i=0;i<10;i++){
  const a=i*Math.PI/5,u=19.58+5.13*Math.cos(a),v=47.92+3.81*Math.sin(a);
  lit([[u-.14,.845,v+.066],[u+.14,.845,v+.066],[u+.14,.845,v-.066],[u-.14,.845,v-.066]],'warm');
}

// The lower two courses show above the bank beside the path.
for(let i=0;i<island.length;i++){
  const {at,L}=wallFrame(island[i],island[(i+1)%island.length]);
  for(let j=0;j<2;j++){
    const h=.61-.459*j;
    function panel(a,d,c){
      face([at(d,h-.426,.019),at(a,h-.426,.019),at(a,h,.019),at(d,h,.019)],c);
    }
    const colour=[0xb9aea3,0xbeb2a3,0xb3a89d][(i*5+j)%3];
    if(j%2){
      panel(.01,L/2-.012,colour);
      panel(L/2+.012,L-.01,biscuit);
    }else panel(.012,L-.012,colour);
  }
}

// An apron of turf hides the garden foundation. The measured hill and
// the low resolution surface differ by almost 3 m below the name stone.
// The east edge meets the fall of the existing entrance shoulder.
const toe=[
  [30.76,48.91,-.08],[30.86,53.11,-.24],[30.98,57.05,-.53],
  [30.98,61.04,-.94],[30.44,65.31,-1.49],[28.53,68.47,-2.49],
  [25.12,70.44,-3.03],[18.7,73.79,-3.84],[12.35,73.43,-3.64],
  [7.64,70.41,-3.55],[4.72,66.87,-3.34],[2.37,61.79,-3.18],
  [1.38,56.69,-2.86],[.75,52.02,-2.29],[.8,48.93,-2.15],
  [1.31,44.84,-1.65],[2.88,40.33,-1.61],[5.32,36.28,-1.54],
  [8.8,32.33,-1.32],[13.05,29.5,-1.2],[16.38,29.11,-1.15],
  [18.7,30,-1.13],[21.77,30.12,-1.19],[24.58,31.25,-1.06],
  [26.8,33.92,-.87],[27.66,36.56,-.28],[28.63,40.36,-.17],
  [29.92,44.49,-.036],
];
function sod(pts,hex){
  const [[u,v,y],[a,d,h],[p,q,t]]=pts;
  const det=(a-u)*(q-v)-(d-v)*(p-u);
  if(Math.abs(det)<.01)throw Error('Thin garden edge');
  const du=((h-y)*(q-v)-(d-v)*(t-y))/det;
  const dv=((a-u)*(t-y)-(h-y)*(p-u))/det;
  const [dx,dz]=toWorld(du,dv,ry);
  const point=([a,d,h])=>[a,h,d];
  b.pushTri(0,...(det>0?pts.toReversed():pts).map(point),hex);
  plat.push({pts:project(pts.map(([a,d])=>[a,d])),slope:[y-u*du-v*dv,dz,0,dx]});
}
for(let i=0;i<island.length;i++){
  const j=(i+1)%island.length;
  const a=[...island[i],.482],d=[...island[j],.482];
  const lawn=[0x84864c,0x85884e,0x88884e,0x85884f][i%4];
  sod([a,d,toe[j]],lawn);
  sod([a,toe[i],toe[j]],lawn);
}

// Sheltered court. The highest grade is at the south end, near
// the rounded wall. An intermediate landing passes under the skybridge.
// The south end eases down into all three height fields.
const courtGrades=[[-109.1,2.37],[-88.5,2.17],[-77,1.69],[-59,1.69],[-39,2.98],[-35.7,2.98],[-15.6,-.66-3.64/19.1]];
for(let i=1;i<courtGrades.length;i++){
  const [a,y]=courtGrades[i-1],[d,h]=courtGrades[i];
  const l=-57.14,r=-48.85,run=(h-y)/(d-a);
  function strip(x,t,fall,col,base=0){
    const P=rect(x,t,a,d),y0=y-run*a-base*fall;
    const level=(u,v)=>y0+u*fall+v*run;
    const corner=(u,v)=>[u,level(u,v),v];
    prism(b,P,skirt,level,ash);
    const [dx,dz]=toWorld(fall,run,ry);
    plat.push({pts:project(P),slope:[y0,dz,0,dx]});
    face(P.map(p=>corner(...p)).reverse(),col);
  }
  strip(l,r,0,walk);
  strip(l-10.46,l,.234,moss,l);
  strip(r,r+10.46,-.234,0x948554,r);
  const stone=(x,v,q,z,c,bias=.013)=>{
    const p=(u,w)=>[u,y+run*(w-a)+bias,w];
    face([p(x,z),p(q,z),p(q,v),p(x,v)],c);
  };
  stone(-55.84,a,-50.14,d,sand);
  for(const u of [-56.36,-55.89,-50.14,-49.74]){
    stone(u,a,u+.074,d,bronze,.026);
  }
  // Panels stop on the landing edges. Keep the diagonal bands within the pavers.
  const n=Math.ceil((d-a)/2.35);
  for(let j=0;j<n;j++){
    const v=a+(d-a)*j/n,z=a+(d-a)*(j+1)/n;
    stone(l,v,r,v+.036,ash,.04);
    const p=(u,w)=>[u,y+run*(w-a)+.023,w];
    const row=[p(-55.71,z),p(-50.26,v+.51),p(-50.26,v+.28),p(-55.71,z-.23)];
    face(row,j%2?granite:biscuit);
  }
}

// Three staggered planters and bench boards face the open aisle.
for(const [u,v,s] of [[-57.24,-74.73,-1],[-48.76,-70.96,1],[-57.24,-64.9,-1]]){
  const edge=u+s*1.89,l=Math.min(edge,u),r=Math.max(edge,u);
  const bed=rect(l,r,v,v+4.82);
  prism(b,bed,skirt,2.05,ash,{roofHex:0x594637});
  parapet(b,bed,2.05,.12,biscuit,{t:.18});
  coll.push({pts:bed,h:2.28});
  for(let k=0;k<4;k++){
    const p=u+.29*s;
    box(p-.285,p+.285,2.16,2.27,v+.21+k*1.11,v+1.26+k*1.11,umber);
    addBlob(b,{x:u+s*1.21,y:2.37,z:v+.73+k*1.13,rx:.67,ry:k%2?.48:.64,rz:.74,
      hex:k%2?0x5c703b:pine,seed:2132+k,sub:0});
  }
}
// The glass bridge is raised on the two buildings. Deep edge beams
// frame the ceiling, with linear fixtures underneath and slim rails.
for(const i of [0,2]){
  const {at,L}=wallFrame(bridge[i],bridge[i+1]);
  for(const [y,t,c] of [[10.18,.09,ash],[10.44,.19,silver],[11.42,.07,slate],[14.72,.18,steel]]){
    face([at(L,y,.034),at(0,y,.034),at(0,y+t,.034),at(L,y+t,.034)],c);
  }
  for(let j=0;j<=13;j++){
    const x=(L-.22)*j/13+.11;
    face([at(x+.064,10.36,.049),at(x-.064,10.36,.049),at(x-.064,14.74,.049),at(x+.064,14.74,.049)],steel);
  }
  const point=(u,v)=>at(u,9.974,-v);
  for(let j=0;j<5;j++){
    const a=1.17+(L-2.34)*j/5,d=a+(L-2.34)/5-.46;
    lit([point(a,1.06),point(d,1.06),point(d,1.28),point(a,1.28)],'warm');
  }
}

// Door in the oblique back wall. Model the glazed face under the
// canopy and the pull handles separately so the depth reads up close.
{
  const {at,L}=wallFrame(outline[53],outline[54]);
  const P=(u,v)=>{
    const [x,,z]=at(u,0,v);
    return [x,z];
  };
  const canopy=[P(-.29,.01),P(L+.29,.01),P(L+.29,2.83),P(-.29,2.83)];
  cap(canopy,5.61,5.87,bronze);
  viewColl.push(coll.length);
  // Allow 10 cm under the soffit for the raised camera near the glass.
  coll.push({pts:canopy,h:5.87,low:5.61-.1});
  // The handles project from the oblique wall of the north wing.
  const backGlass=[P(0,0),P(L,0),P(L,.23),P(0,.23)];
  viewColl.push(coll.length);
  coll.push({pts:backGlass,h:5.61});
  for(const u of [.14,L/2,L-.14])beam(at(u,2.11,.131),at(u,5.68,.131),.086,steel);
  for(const s of [-1,1]){
    const u=L/2+s*.14;
    const x=s<0?.17:L/2+.073,z=s<0?L/2-.073:L-.17;
    lit([at(z,2.21,.137),at(x,2.21,.137),at(x,5.53,.137),at(z,5.53,.137)],'lobby');
    beam(at(u,3.28,.19),at(u,4.3,.19),.036,silver);
  }
}

// A dressed fieldstone beside the west sculpture. Only its front is
// honed flat. The two shoulders and the rough crown are unequal.
{
  const u=22.46,v=58.88,theta=.36,c=Math.cos(theta),s=Math.sin(theta);
  const point=(a,y,d)=>[u+c*a+s*d,y,v-s*a+c*d];
  const outline=[[-2.31,1.39],[-2.03,1.07],[-1.46,.99],[1.37,1.03],[2.02,1.2],[2.28,1.62],
    [2.38,2.96],[2.2,3.35],[1.75,3.68],[1.26,3.63],[.32,3.44],[-.49,3.79],
    [-1.13,3.94],[-1.68,3.8],[-2.01,3.47],[-2.15,2.71],[-2.38,1.92]];
  const layers=[
    outline.map(([x,h])=>point(x*.93,2.31+(h-2.31)*.91,.586)),
    outline.map(([x,h],i)=>point(x,h,.31+.08*Math.cos(i*1.71))),
    outline.map(([x,h],i)=>point(x*(.98+.06*Math.sin(i*1.29)),h-.032,-.33+.11*Math.sin(i))),
    outline.map(([x,h],i)=>point(x*.87,2.33+(h-2.33)*.82,-.648)),
  ];
  // The front has its own patch next to the doors in the unused top
  // three rows of the window atlas. The two ground lights wash the
  // stone, leaving the raised lettering dark. The outer facets stay dry.
  const grain=mulberry32(18245);
  for(let y=32;y<68;y++)for(let x=280;x<344;x++){
    const a=(x-311.5)/12,h=2.48-(y-49.5)/10;
    const fleck=(grain()+grain()-1)*26-(grain()<.073?24:0);
    const tint=fleck+5*Math.cos(a*3.13+h*7+Math.sin(h*6.17));
    const level=h-.82;
    const off=Math.abs(a)-1.62+.47*level;
    const light=(.34+Math.exp(-Math.pow(off/(.4+.42*level),2)))/(1+.365*level*level);
    for(let j=0;j<3;j++){
      const k=(y*512+x)*4+j;
      facade.day.data[k]=Math.round([178,175,166][j]+tint);
      facade.night.data[k]=Math.round([120,104,79][j]*light*(1+tint/220)+9);
    }
  }
  function honed(p,q,r){
    if(!b.pushTri(BUCKET.WATER,p,q,r,0xffffff))throw Error('Invalid stone facet');
    for(const [x,h,z] of [p,q,r]){
      const a=(x-u)*c-(z-v)*s;
      facade.uv.push((312+12*a)/512,(50-10*(h-2.48))/512);
    }
  }
  const colour=[0x9d9c91,0xb6b3a8,0xaea99e,0x938e87,0xaaa99d];
  for(let i=0;i<outline.length;i++){
    const j=(i+1)%outline.length;
    honed(point(0,2.26,.586),layers[0][i],layers[0][j]);
    b.pushTri(0,point(0,2.26,-.648),layers[3][j],layers[3][i],granite);
    for(let k=0;k<3;k++){
      const [a,d]=[layers[k],layers[k+1]];
      b.pushTri(0,a[j],a[i],d[i],colour[(2*i+k)%5]);
      b.pushTri(0,a[j],d[i],d[j],colour[(i+3*k)%5]);
    }
  }
  const foot=rect(-1.73,1.73,-.75,.76).map(([a,d])=>{
    const [x,,z]=point(a,0,d);
    return [x,z];
  });
  prism(b,foot,.67,1.21,granite,{roofHex:cream});
  // Turn both courses with the front edge. An axis-aligned ellipse
  // catches the walker before reaching the middle of the inscription.
  const stonePlan=ring=>ring.map(([a,d])=>{
    const [x,,z]=point(a,0,d);
    return [x,z];
  });
  coll.push({pts:foot,low:.67,h:1.21});
  coll.push({pts:stonePlan([[-2.42,-.49],[-2.11,-.65],[2.11,-.65],[2.42,-.49],
    [2.42,.42],[2.18,.59],[-2.18,.59],[-2.42,.42]]),low:.99,h:3.95});
  function inscription(text,a,y,h,hex){
    const [x,,z]=point(a,0,.603);
    letters(b,text,{x,y,z,h,track:.156,weight:.091,depth:.016,dir:[c,-s],hex});
  }
  inscription('한국수력원자력',-.031,2.505,.379,ink);
  inscription('경주 본사',.4,1.846,.301,0x21465f);
  // Tilt the two lenses toward the lettering. The visitor sees the
  // top of the hood, never a bare lamp pointing out across the garden.
  for(const a of [-1.63,1.63]){
    const [x,,z]=point(a,0,1.37);
    pole(x,z,.652,.813,.165,.092,ink,8);
    const at=(w,t,l)=>point(a+w,.844+.47*t+.882*l,1.37+.882*t-.47*l);
    const hood=(l,r)=>[at(-r,r,l),at(r,r,l),at(r,-r,l),at(-r,-r,l)];
    const back=hood(-.071,.126),rim=hood(.081,.151),lens=hood(.081,.108);
    face([...back].reverse(),ink);
    for(let i=0;i<4;i++){
      const j=(i+1)%4;
      face([back[i],back[j],rim[j],rim[i]],slate);
      face([rim[i],rim[j],lens[j],lens[i]],ink);
    }
    lit(lens,'warm');
  }
}

// The low wing and the tower share a line of tapered drive lights.
// Set each plinth into the sloping turf, clear of the granite drain.
for(const [edge,v,base] of [[54-3.73/9,26.73,.06],[54-20.17/9,43.17,.19],[51-9.38/13,59.38,.79]]){
  const u=edge+1.64,y=grade(v)-.028-1.64*.213+base;
  pole(u,v,y-base-.28,y+.052,.391,.356,granite,12);
  pole(u,v,y+.045,y+.42,.257,.143,silver);
  pole(u,v,y+.413,y+7.98,.103,.078,steel);
  pole(u,v,y+7.98,y+8.13,.124,.282,ink);
  pole(u,v,y+8.558,y+8.702,.382,.29,slate,12);
  pole(u,v,y+8.7,y+8.801,.29,.078,silver,12);
  for(let j=0;j<12;j++){
    const lamp=(k,h,r)=>[u+r*Math.cos(k*Math.PI/6),y+h,v+r*Math.sin(k*Math.PI/6)];
    lit([lamp(j+1,8.13,.28),lamp(j,8.13,.28),lamp(j,8.56,.365),lamp(j+1,8.56,.365)],'white');
    if(j%3===0)beam(lamp(j,8.09,.25),lamp(j,8.593,.38),.022,steel);
  }
  coll.push({pts:ellipse(u,v,.216,.216,8),h:y+8.8});
}

// Staggered clumps break up the long embankment, leaving the cuts to
// the wing, the foot of the ramp and the path to the statue clear.
for(const [a,d] of [[39.81,44.72],[47.57,53.61]]){
  const steps=Math.ceil((d-a)/.8);
  for(let i=0;i<steps;i++){
    const v=a+i*(d-a)/steps;
    const span=2.69+.56*Math.sin(i*1.71);
    const u=(v<50?54-(v-23)/9:51-(v-50)/13)+span;
    const y=grade(v)-.028-span*.213;
    addBlob(b,{x:u,y:y+.327,z:v,rx:.718,ry:.684+.14*Math.sin(i),rz:.79,
      seed:2017+Math.round(v*5),sub:0,hex:[0x52653a,0x667332,0x415834,0x52633c][i%4]});
    coll.push({pts:ellipse(u,v,.54,.54,8),h:y+1.01});
  }
}

const far=[
  farBox(55.87,.14,98.51,31.58,skirt,eaves-skirt,'#758890',ry),
  farBox(31.22,-7.315,16.25,8.97,eaves,top-eaves,'#c6beb3',ry),
  farBox(77.56,-7.085,15.31,8.97,eaves,top-eaves,'#c6beb3',ry),
  farBox(9.6,10.2,24.6,25,skirt,8.57-skirt,'#a8adac',ry,.1),
  farBox(81.86,23.11,43.04,23.23,skirt,10.26-skirt,'#735c51',ry),
  farBox(-55.65,-126.2,64.31,37.88,skirt,18.31-skirt,'#c5bbae',ry,-.43),
  farBox(-23.8,-48.87,32.1,121.6,skirt,14.25-skirt,'#949e9d',ry,.2),
  farBox(-60.71,47.17,39.15,80.19,skirt,20.24-skirt,'#a9a99e',ry,-.56),
  farBox(-88.23,-68.61,38.07,59.37,skirt,19.64-skirt,'#b1b6b2',ry,.54),
];
await writeOffice({id:'gyeongju-khnp',name:'한국수력원자력 본사',title:'Korea Hydro and Nuclear Power Headquarters, Gyeongju',
  gu:'경북 경주시',x,z,top,deck,dem:88.23,ry,groundOffset:[...toWorld(44,15.71,ry),0],
  treeOffset:toWorld(40,54,ry),treeRadius:44,excludeYards:true,preserveYardRows:true,
  plan,coll,plat,viewColl,far,walls:[2,0,0,2,0,2,2,0,2],radius:179,...facade,glassShadow:true,shareVertices:true,
  notes:'Original model and window maps by scripts/gen-gyeongju-khnp.mjs. Footprint informed by OpenStreetMap contributors (ODbL), way 889568763. Heights, exterior details and landscape estimated. See audit/regional-landmarks/gyeongju-khnp.md.'});
