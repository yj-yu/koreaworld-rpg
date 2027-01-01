// Cheonan Pentaport. Survey outlines from OpenStreetMap contributors (ODbL).
// The two sites face one another across Gongwon-ro. See the audit for heights.
import {addBox,addQuad,addStrut} from './lib/heritage-park-kit.mjs';
import {edges,roof,shadow,silver} from './lib/residential-shell.mjs';
import {highriseAtlas} from './lib/highrise-atlas.mjs';

const sites=[
  {id:'cheonan-pentaport-101',name:'천안 펜타포트 101동과 102동',title:'Cheonan Pentaport 101 and 102',
    x:10860,z:85059,dem:50.91,deck:9.6,levels:2,
    // Podium, way 481828607
    plan:[[-64.3,-30.9],[61.3,-55.1],[77.0,23.4],[-21.2,42.5],[-19.6,50.2],[-48.0,55.8]],
    towers:[
      // 101, way 481828605
      {cx:-27,cz:1,top:151.6,floors:45,front:20,steps:2,
        pts:[[-8.8,23.2],[-9.7,17.9],[-10.6,12.7],[-10.9,6.8],[-9.9,1.4],[-16.8,-3.1],[-15.9,-4.9],[-20.8,-7.2],[-18.1,-12.5],[-21.0,-13.8],[-16.2,-22.5],[-9.6,-18.5],[-3.1,-14.4],[7.4,-14.4],[13.0,-17.6],[11.6,-19.6],[17.0,-22.3],[25.3,-7.3],[20.9,-4.9],[21.9,-1.9],[15.5,1.6],[15.5,14.0],[14.0,23.1],[12.5,29.1],[3.1,26.3],[-6.8,29.0]]},
      // 102, way 481828606
      {cx:39,cz:-14,top:139.6,floors:41,front:23,steps:2,
        pts:[[-2.2,28.1],[-5.3,23.2],[-7.9,18.2],[-9.6,13.3],[-10.3,9.7],[-19.6,9.0],[-19.4,5.7],[-26.2,4.3],[-25.1,-13.1],[-18.6,-12.8],[-18.6,-9.3],[-11.3,-9.4],[-9.8,-8.1],[0.2,-12.4],[-0.6,-14.8],[4.2,-19.4],[2.8,-21.3],[6.8,-25.8],[13.5,-20.6],[11.6,-18.0],[15.9,-14.5],[13.4,-11.7],[16.3,-9.1],[11.6,-1.8],[15.2,6.4],[17.7,12.1],[19.1,19.1],[19.7,25.1],[9.9,26.5],[2.8,32.3]]},
    ]},
  {id:'cheonan-pentaport-103',name:'천안 펜타포트 103동과 펜타포트몰',title:'Cheonan Pentaport 103 and Pentaport Mall',
    x:10896,z:85215,dem:49.4,deck:33,levels:6,
    // Podium, way 481828604
    plan:[[-67.6,-56.5],[45.8,-78.0],[65.6,17.6],[62.5,18.1],[67.9,45.2],[58.2,46.6],[57.0,52.6],[53.7,58.6],[48.2,61.7],[40.1,61.4],[37.4,69.1],[29.6,67.5],[24.6,67.3],[15.5,68.2],[6.5,71.0],[-1.3,75.5],[-7.8,81.7],[-14.0,88.5],[-16.2,92.6],[-16.5,108.3],[-33.2,105.8],[-36.1,106.1]],
    towers:[
      // 103, way 481828603
      {cx:30,cz:-40,top:239.7,floors:66,front:21,steps:4,
        pts:[[-17.8,16.1],[-17.1,13.2],[-16.0,8.1],[-14.5,3.6],[-12.9,0.1],[-19.5,-7.2],[-12.7,-14.4],[-15.6,-17.8],[-12.2,-20.9],[-10.2,-18.2],[-7.0,-20.8],[-2.6,-15.8],[6.3,-12.2],[10.8,-12.4],[11.7,-9.6],[18.1,-10.5],[18.7,-6.3],[21.7,-6.8],[22.5,-1.8],[19.3,-1.3],[20.6,6.7],[10.0,8.0],[8.1,15.9],[5.2,22.3],[0.5,29.6],[-8.1,24.4],[-18.2,23.8]]},
    ]},
];
const ivory=0xe0e6e7,slate=0x536882,teal=0x547c80,steel=0x93a9b8;
// The twin arcs sit proud of the green curtain wall. No tenant signs.
function mallFront(kit,len,p,band,center,deck){
  const {b,lamp}=kit;
  const at=t=>center+t/len;
  const X=(t,y,d)=>p(at(t),deck+y,d);
  const arc=(t,sign)=>sign*3.46*(1-(t/10)**2);
  band(at(-24),at(24),deck-12,deck-.15,.35,teal);
  for(let k=-24;k<24;k++){
    const u=at(k),v=at(k+1);
    if(k%3===0)lamp(band,u,v,deck-11,deck-2.2,.38,'steel');
    band(u,at(k+.15),deck-12,deck-.2,.44,steel);
  }
  for(const j of [-11.8,-6.1,-.75])band(at(-24),at(24),deck+j,deck+j+.3,.49,silver);
  for(let k=-10;k<10;k++){
    const l=k,r=k+1,h=t=>arc(t,1)-.9;
    const bot=t=>arc(t,-1)-.9;
    addQuad(b,X(l,bot(l),.57),X(l,h(l),.57),X(r,h(r),.57),X(r,bot(r),.57),shadow);
    for(const sign of [-1,1]){
      const a=arc(l,sign)-.9,c=arc(r,sign)-.9;
      addQuad(b,X(l,a-.39,.94),X(l,a+.39,.94),X(r,c+.39,.94),X(r,c-.39,.94),ivory);
      addQuad(b,X(l,a+.39,.94),X(l,a+.39,.34),X(r,c+.39,.34),X(r,c+.39,.94),silver);
      kit.litQuad(X(l,a-.12,.96),X(l,a+.12,.96),X(r,c+.12,.96),X(r,c-.12,.96),'glass');
    }
    if(k%2===1)addStrut(b,X(l,bot(l),.62),X(l,h(l),.62),.09,steel);
  }
  for(const sign of [-1,1]){
    const [l,r]=sign>0?[10,24]:[-24,-10];
    band(at(l),at(r),deck-1.28,deck-.52,.93,ivory);
    lamp(band,at(l),at(r),deck-1,deck-.78,.96,'steel');
  }
}

// Plinth, heat exchanger grilles, ventilation hoods and top coping.
function plant(b,x,z,y,width,depth,h){
  const l=x-width/2,r=x+width/2,a=z-depth/2,c=z+depth/2;
  addBox(b,l,r,y,y+h,a,c,slate);
  addBox(b,l-.18,r+.18,y+h-.17,y+h+.08,a-.18,c+.18,silver);
  addBox(b,l+.67,r-.67,y+h+.08,y+h+.47,a+.8,c-.8,steel);
  for(const d of [a-.06,c+.06]){
    for(let j=.5;j<h-.6;j+=.34)addQuad(b,[l+.6,y+j,d],[l+.6,y+j+.15,d],[r-.6,y+j+.15,d],[r-.6,y+j,d],shadow);
  }
}

function podium(kit,site){
  const {b,lamp}=kit,{plan,deck,levels}=site;
  const shop=levels===6;
  edges(b,plan,(i,len,p,band)=>{
    band(0,1,-7,deck,0,shadow);
    const bays=Math.ceil(len/4.5),step=deck/levels;
    for(let j=0;j<bays;j++){
      const l=j/bays,r=(j+1)/bays;
      for(let k=0;k<levels;k++){
        const y=k*step;
        if(k===0&&(i+2*j)%5<3)lamp(band,l,r,-1.5,y+step-.68,.1,j%3?'shop':'lobby');
        else if(shop&&k===1&&(j+3*i)%7<3)lamp(band,l,r,y,y+step-.68,.1,'steel');
        else band(l,r,k?y:-1.5,y+step-.68,.1,shop?teal:slate);
      }
      band(l,l+.22/len,-1.5,deck,.17,steel);
      band((l+r)/2,(l+r)/2+.095/len,-1.5,step-.65,.16,slate);
      band(l,r,2.87,3.1,.18,steel);
    }
    if(shop&&len>8)lamp(band,0,1,2*step-.31,2*step-.14,.23,'steel');
    for(let k=1;k<=levels;k++){
      const y=k*step;
      band(0,1,y-.67,y,.18,k===levels?ivory:silver);
    }
    if(shop){
      band(0,1,deck-4.6,deck-1,.21,teal);
      for(let k=0;k<bays*2;k++){
        const u=k/(2*bays);
        band(u,u+.25/len,deck-4.65,deck-.7,.28,silver);
      }
    }
    band(0,1,deck,deck+.59,0,steel);
    band(0,1,deck+.53,deck+.72,.09,ivory);
    if(shop&&(i===1||i===21))mallFront(kit,len,p,band,i===1?.63:.51,deck);
    const grade=(shop?{0:.81,1:.62,19:-1.45}:{2:-.17,4:-.77})[i];
    if(grade==null)return;
    // Grade at each canopy comes from the shared terrain mesh.
    const w=Math.min(8,len*.43),at=t=>.5+t/len;
    const left=at(-w),right=at(w),v=t=>grade+t;
    band(left,right,v(-1),v(6.32),.31,shadow);
    for(let j=-3;j<3;j++){
      const l=at(j*1.95),r=at((j+1)*1.95);
      lamp(band,l,r,v(-.56),v(3.4),.37,j===-1||j===0?'lobby':'shop');
      lamp(band,l,r,v(3.57),v(5.4),.38,'glass');
      addStrut(b,p(l,v(-1),.44),p(l,v(5.63),.44),.11,steel);
      band(l,r,v(.2),v(.4),.49,silver);
      band(l,r,v(3.32),v(3.56),.49,silver);
      band(l,r,v(1.38),v(1.46),.5,ivory);
      addStrut(b,p(l,v(5.56),.36),p(l,v(5.56),3.68),.115,steel);
    }
    addStrut(b,p(at(5.85),v(-1),.44),p(at(5.85),v(5.63),.44),.11,steel);
    for(const sign of [-1,1]){
      const u=at(sign*.34);
      addStrut(b,p(u,v(.81),.72),p(u,v(2.1),.72),.05,shadow);
      for(const k of [.93,1.95])addStrut(b,p(u,v(k),.39),p(u,v(k),.72),.04,shadow);
      const [l,r]=sign>0?[at(6),right]:[left,at(-6)];
      band(l,r,v(-1),v(5.64),.82,slate);
      for(const edge of [l,r])addQuad(b,p(edge,v(-1),.31),p(edge,v(5.61),.31),p(edge,v(5.61),.82),p(edge,v(-1),.82),steel);
      lamp(band,l,r,v(3.57),v(3.78),.85,'lobby');
    }
    addQuad(b,p(left,v(5.75)),p(right,v(5.75)),p(right,v(5.75),3.7),p(left,v(5.75),3.7),silver);
    addQuad(b,p(left,v(5.52)),p(left,v(5.52),3.7),p(right,v(5.52),3.7),p(right,v(5.52)),shadow);
    band(left,right,v(5.52),v(5.78),3.7,ivory);
    lamp(band,left,right,v(5.55),v(5.72),3.74);
    for(const u of [left,right])addStrut(b,p(u,v(7.58),.34),p(u,v(5.73),3.41),.095,steel);
  });
  roof(b,plan,deck);
  if(shop){
    for(let j=0;j<3;j++)plant(b,-30,26*j-36,deck,12,19,3.1);
    for(let j=0;j<4;j++)plant(b,5+12*j,26,deck,8,17,2.2);
    for(const z of [-12,-8,-4,0,4,8])addBox(b,-35,12,deck,deck+.29,z,z+.38,steel);
  }else plant(b,6,-12,deck,6,14,2.2);
}

function tower(kit,t,site,coll,far,walls){
  const {b,lamp,panes}=kit,{deck,levels}=site;
  const {cx,cz,pts,front,floors,steps,top}=t;
  const shape=pts.map(([x,z])=>[x+cx,z+cz]);
  const wing=[...shape.slice(front),...shape.slice(0,5)];
  const peak=top-7,rows=floors-levels,rise=(peak-deck)/rows,shoulder=peak-steps*rise;
  edges(b,shape,(i,len,p,band)=>{
    const south=i>=front||i<4;
    const high=south?peak:shoulder;
    const n=south?rows:rows-steps;
    const bays=panes(band,len,deck,high,n,1.75);
    if(len<3.3){
      band(0,1,deck,high,.14,slate);
      return;
    }
    band(0,.38/len,deck,high,.21,ivory);
    for(let j=1;j<bays;j+=2)band(j/bays,j/bays+.12/len,deck,high,.12,steel);
    for(let k=0;k<n;k++){
      const y=deck+rise*k;
      if(south||k%2===0)band(0,1,y,y+(south ? .54 : .41),.18,south?ivory:silver);
      if(south&&(k===n-3||k===Math.round(n*.42))){
        band(0,1,y+.54,y+rise-.15,.19,teal);
        for(let j=0;j<bays;j++)band(j/bays,j/bays+.1/len,y+.51,y+rise,.28,steel);
      }
    }
    band(0,1,high-.74,high,.32,ivory);
    if(len>7&&!south){
      band(.78,.88,deck,high,.25,slate);
      band(.88,.91,deck,high,.31,ivory);
    }
    if(south&&(i===front||i===3))addStrut(b,p(.1,deck,.24),p(.1,high,.24),.32,ivory);
  });
  // The outer arc continues above the rear wings.
  edges(b,wing,(i,len,p,band)=>{
    if(i===wing.length-1){
      panes(band,len,shoulder,peak,steps);
      band(0,1,peak-.74,peak,.16,ivory);
    }
    band(0,1,peak,peak+1,0,steel);
    if(len>5)lamp(band,0,1,peak+.58,peak+.96,.13);
    for(let k=0;k<4;k++){
      const y=peak+1.26+k*1.82;
      if(k===3)lamp(band,0,1,y,y+.18,0,'steel');
      else band(0,1,y,y+.18,0,silver);
    }
    const count=Math.ceil(len/4);
    for(let k=0;k<count;k++){
      const u=k/count;
      addStrut(b,p(u,peak+.86),p(u,top-.14),.15,silver);
      if(k===0||k===count-1)addStrut(b,p(u,peak+.91,-1.87),p(u,peak+3.21),.11,slate);
    }
    if(i===0||i===wing.length-1)lamp(band,0,.04,top-.47,top,.06,'red');
  });
  roof(b,shape,shoulder);
  roof(b,wing,peak+.95);
  coll.push({pts:shape,h:shoulder,low:deck},{pts:wing,h:peak+.95,low:shoulder});
  const ax=wing.reduce((s,v)=>s+v[0],0)/wing.length;
  const az=wing.reduce((s,v)=>s+v[1],0)/wing.length;
  plant(b,ax,az,peak+.95,8.5,7,3.5);
  plant(b,cx,cz-6,shoulder,7,5,2.2);
  far.push(['f',cx,deck,cz,22,24,22,24,shoulder-deck,9,.18,0x74899b],
    ['f',ax,shoulder,az,14,15,14,15,peak-shoulder,8,.4,0x90a8b8],
    ['f',ax,peak,az,14,15,14,15,7,8,.4,silver]);
  walls.push(2,2,10);
}

for(const site of sites){
  const {x,deck,plan,towers,levels}=site;
  const kit=highriseAtlas(x),shop=levels===6;
  const coll=[{pts:plan,h:deck}];
  const far=[shop?['b',-2,-7,-3,110,deck+7,142,.19,teal]:
    ['b',5,-7,-3,128,deck+7,80,.19,slate]];
  const walls=[2];
  podium(kit,site);
  for(const t of towers)tower(kit,t,site,coll,far,walls);
  const radius=Math.ceil(Math.max(...plan.map(v=>Math.hypot(...v))))+5;
  await kit.write({...site,top:towers[0].top,coll,far,walls,gu:'충남 천안시 서북구',radius,treeRadius:29,
    notes:'Original geometry by scripts/gen-cheonan-pentaport.mjs. Footprints from OpenStreetMap contributors (ODbL). Estimated exterior and lighting. See audit/regional-landmarks/cheonan-pentaport.md.'});
}
