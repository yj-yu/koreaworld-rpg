// National Agricultural Museum of Korea, exhibition wing, 154 Suin-ro.
// OpenStreetMap contributors, ODbL, way 1148389683. The education
// building (way 1148389682) and the fields beyond it are separate.
// Height, facade, roof pitches and public routes are estimates.
import {writeLandmarkPads} from './lib/landmark-pads.mjs';
import {addBox,addStrut,addPolyFrustum,addBlob,addZelkovaTree,BUCKET,mulberry32} from './lib/heritage-park-kit.mjs';
import {rect,prism,flat,inset,letters,parapet,wallFrame,toWorld,farBox} from './lib/modern-kit.mjs';
import {civicGlass} from './lib/civic-glass.mjs';
import {writeOffice} from './lib/songdo-office.mjs';

const x=362,z=32248,ry=.4912,deck=9.58,skirt=-9.62,top=16.25;
// The planted roofs reach the hill beyond the mapped walls. Follow
// their lower edges and the two paths beside the paddies so that
// parking stalls and poles cannot appear on the walking surfaces.
const outline=[
  [-87.9,-24.45],[-87.9,-39.96],[-67.04,-39.96],[-67.04,-58.03],[8.78,-58.03],
  [8.78,-72.08],[32.01,-72.08],[32.01,-47.42],[48.55,-47.42],[48.55,-17.41],
  [39.01,-17.41],[39.01,6.82],[95.86,6.82],[95.86,15.95],[81.23,15.95],
  [81.23,54],[90.36,54],[90.36,77.44],[80.95,88.83],[57.2,98.92],[57.2,99.93],
  [48.62,99.93],[48.62,99.16],[32.01,99.16],[32.01,103.84],[8.78,103.84],
  [8.78,47.89],[-84.1,47.89],[-84.1,-24.45]
];
const projected=P=>P.map(p=>toWorld(...p,ry).map(n=>+n.toFixed(4)));
const plan=projected(outline),coll=[],plat=[],viewColl=[],viewWalls=[];
const facade=civicGlass({seed:1148389683,base:[49,85,96],occupancy:.43,rough:.29,metal:.15});
const {b,uv,day,night,glass,lit}=facade;
const porcelain=0xe2e3dc,steel=0xb9c4c3,pewter=0x8d9a9b,ink=0x2c383f;
const pale=0xd0cbc1,silver=0xabb3b1,slate=0x5a6263,coal=0x303838;
const soil=0x84765b,wood=0x97552c,leaf=0x63804d,gold=0xdeaa48;
const box=(...a)=>addBox(b,...a),rod=(a,d,w,c)=>addStrut(b,a,d,w,c);
const face=(P,col)=>b.pushQuad(0,...P,col);
const panel=(a,d,h,H,v)=>[[a,h,v],[d,h,v],[d,H,v],[a,H,v]];
const flank=(u,a,d,h,H)=>[[u,h,a],[u,h,d],[u,H,d],[u,H,a]];
const lamp={pushQuad:(_,a,b,c,d)=>lit([a,b,c,d],'white')};
const wall=(pts,h,low=skirt)=>coll.push({pts,h,...(low!==skirt?{low}:{})});
function block(P,y,h,c){
  prism(b,P,y,h,c,{bottom:y>skirt});
  wall(P,h,y);
}
const floor=(P,y,gx=0,gz=0)=>{
  const [a,c]=toWorld(gx,gz,ry);
  plat.push({pts:projected(P),slope:[y,c,0,a]});
};
const topFace=(P,H,t=0)=>P.toReversed().map(([u,v])=>[u,H(u,v)+t,v]);
const random=mulberry32(7321);
const tile=(P,l,a,r,d)=>{
  if(!b.pushQuad(BUCKET.WATER,...P,0xffffff))throw Error('Invalid museum tile');
  uv.push(l/512,d/512,r/512,d/512,r/512,a/512,l/512,a/512);
};

// A pair of hand-built swatches shares the glass atlas. Floor indices
// below 20 leave its first 272 rows free except for the lights.
function pixel(u,v,colour,light){
  const p=(v*512+u)*4;
  for(let c=0;c<3;c++){
    day.data[p+c]=Math.max(0,Math.min(255,Math.round(colour[c])));
    night.data[p+c]=light[c];
  }
}
const meadow=[342,48,498,204];
for(let j=-6;j<162;j++)for(let i=-6;i<162;i++){
  const x=(i+156)%156,z=(j+156)%156;
  const noise=1.6*Math.floor(random()*5)+2*Math.sin(x*.29)+Math.cos(z*.36)*2;
  const row=(Math.floor(z/13)%2)*5-3;
  const sunlight=Math.max(0,Math.sin(x*.08)*Math.cos(z*.122))*9;
  const y=noise+row;
  pixel(342+i,48+j,[137+y+sunlight,150+y,85+y-sunlight],[0,0,0]);
}
// Alternating indoor shade, curved crowns and high reflected sky
// behind the white greenhouse frame. Leave groups of lamps lit.
const panes=[11,46,318,207];
const trees=Array.from({length:27},()=>({
  x:random()*331-12,r:6+16*random(),h:11+29*random(),y:109+22*random(),v:Math.floor(random()*22)
}));
for(let j=-5;j<166;j++)for(let i=-5;i<312;i++){
  const x=Math.max(0,Math.min(306,i)),y=Math.max(0,Math.min(160,j));
  const level=y<73?176-y*.337:144-(y-73)*.64;
  const h=level+(Math.floor(x/13)%3)*3;
  let d=[h-20,h-8,h-9],n=[29,41,39];
  if(y<36&&(x+y*2)%42<2){d=[h,h+3,h+4];n=[61,68,61];}
  if(y>54){
    for(const tree of trees){
      const dx=(x-tree.x)/tree.r,dy=(y-tree.y)/tree.h;
      if(dx*dx+dy*dy<.93+random()*.17){
        const s=tree.v+Math.round(8*(1-dy))+Math.floor(random()*8);
        d=[32+s,48+s,35+s];n=[15,32,23];
      }
      if(y>tree.y&&Math.abs(x-tree.x)<1.36){
        d=[66,68,60];n=[29,26,19];
      }
    }
  }
  // A second set of roof trusses recedes behind the clear band.
  // Pale frames show in daylight and the taller crowns stay dark
  // against the lamp strip after dusk.
  const truss=Math.abs((x+4)%34-17)*.91;
  if(y<58){
    const beam=Math.abs(y-16-truss)<1.3||Math.abs(y-35)<1.5;
    const edge=Math.abs(y-18-truss)<2.1||y===38;
    const tint=beam?26:edge?-22:x%34<2?-13:0;
    d=d.map((c,i)=>c+tint+4*i);
    n=beam?[59,65,56]:edge?[25,33,34]:n;
  }
  if(x%54<2||y===71||y===104){d=[103,112,108];n=[49,55,48];}
  if(y>=44&&y<=46&&x%32<12){d=[184,184,172];n=[252,214,162];}
  pixel(11+i,46+j,d,n);
}

// Three planted roofs fall away from the central hall. The two
// light courts are open to the sky. Narrow crossovers split them
// into the four separate slots visible in the museum plan.
const join=9.5,ridge=-42.34,drop=.084,toe=.219;
const plane=x=>deck+drop*(x-join);
const grass=x=>x>=ridge?plane(x):plane(ridge)+toe*(x-ridge);
function planted(a,d,l,r,g,col){
  const P=rect(a,d,l,r),y=grass(a)-g*a;
  prism(b,P,skirt,grass,col);
  floor(P,y,g);
  const H=(u,v)=>[u,grass(u)+.012,v];
  const n=Math.max(1,Math.ceil((d-a)/19)),m=Math.ceil((r-l)/15);
  for(let i=0;i<n;i++)for(let j=0;j<m;j++){
    const p=a+(d-a)*i/n,q=a+(d-a)*(i+1)/n;
    const f=l+(r-l)*j/m,k=l+(r-l)*(j+1)/m;
    tile([H(p,k),H(q,k),H(q,f),H(p,f)],...meadow);
  }
  // Let the inclined plane carry the walker. Short solids beneath
  // it close the wall from below, without blocking the climb.
  const pieces=Math.max(1,Math.ceil((grass(d)-grass(a))/.366));
  for(let i=0;i<pieces;i++){
    const u=a+(d-a)*i/pieces;
    wall(rect(u,a+(d-a)*(i+1)/pieces,l,r),grass(u)-.046);
  }
}
// Each opening has an aluminium coping above a recessed strip of glass.
function fascia(a,d,v,sign){
  const wedge=(x,y,t)=>[x,grass(x)+y,v+sign*t];
  function band(y,h,t,col){
    const P=[wedge(a,y,t),wedge(d,y,t),wedge(d,h,t),wedge(a,h,t)];
    face(sign>0?P:P.reverse(),col);
  }
  band(-1.12,-.01,.032,pewter);
  band(-.31,.059,.14,steel);
  const n=Math.ceil((d-a)/2.16);
  for(let i=0;i<n;i++){
    const l=a+(d-a)*i/n,r=a+(d-a)*(i+1)/n;
    const low=t=>[t,Math.min(1.215,grass(t)-1.36),v+sign*.027];
    const P=[low(l),low(r),wedge(r,-1.2,.027),wedge(l,-1.2,.027)];
    const j=Math.min(18,Math.floor(i/3)+3);
    glass(sign>0?P:P.reverse(),1,1,i%42,j);
    rod(low(l),wedge(l,-1.196,.027),.085,slate);
  }
  rod(wedge(a,.027,.042),wedge(d,.027,.042),.064,pale);
}
for(const [i,[a,l,r]]of [[-87.16,-39.24,-25.17],[-83.38,-18.33,16.92],[-82.68,24.76,47.16]].entries()){
  planted(a,ridge,l,r,toe,soil);
  planted(ridge,join,l,r,drop,pale);
  for(const [v,s]of [[l,-1],[r,1]]){
    if(i===0&&s<0)continue;
    const south=i===2&&s>0;
    if(!south){
      const limit=i===2&&s<0?.16:join;
      fascia(-55.44,ridge,v,s);
      fascia(ridge,-37.6,v,s);
      fascia(i===0||s<0&&i===1?-32.55:-33.86,limit,v,s);
    }
    for(const u of [a,ridge]){
      const d=u===a?ridge:join;
      const p=(x,w)=>[x,grass(x)+.042,v-s*w];
      face([p(u,0),p(u,.342),p(d,.342),p(d,0)],silver);
    }
  }
}
for(const [a,d,l,r]of [[-37.6,-32.55,-25.17,-18.33],[-37.6,-33.86,16.92,24.76],[.16,join,16.92,24.76]]){
  planted(a,d,l,r,drop,slate);
  for(const v of [l+.18,r-.18]){
    const h=(x,t)=>[x,grass(x)+.05,t];
    face([h(a,v),h(a,v+.21),h(d,v+.21),h(d,v)],pale);
  }
}
// Slender screens in the garden cuttings, aligned with the fall of
// the roof. Set them back from the parapet above the entry level.
for(const [l,r]of [[-25.17,-18.33],[16.92,24.76]]){
  const d=r<0?join:.16;
  const w=r<0?-32.55:-33.86;
  const u=w+.32;
  const P=rect(u,d-.13,l+.109,r-.109);
  block(P,skirt,1.222,leaf);
  for(let j=0;j<6;j++){
    const v=l+.63+(r-l-1.26)*j/5;
    box(u+.08,d-.19,1.221,1.25,v-.036,v+.036,soil);
  }
  for(let i=0;i<6;i++){
    const x=u+(d-u)*(i+.5)/6,v=l+(r-l)*(i%2?.37:.62);
    addBlob(b,{x,y:1.635,z:v,rx:1.61,ry:.917,rz:1.42,seed:805+i*19,hex:i%2?0x415f48:leaf,sub:0});
  }
}
// Railings follow the two pitches with openings at both crossovers.
// Limit the height variation of each solid on the steeper sections.
const posts=new Set();
function rail(a,v,d,w){
  const n=Math.ceil(Math.hypot(d-a,w-v)/3.12);
  const at=(i,t)=>{
    const x=a+(d-a)*i/n;
    return [x,grass(x)+t,v+(w-v)*i/n];
  };
  for(let i=0;i<=n;i++){
    // Adjoining rails share the post at each landing and corner.
    const [u,,t]=at(i,0),key=u.toFixed(3)+','+t.toFixed(3);
    if(!posts.has(key))rod(at(i,.012),at(i,1.024),.041,slate);
    posts.add(key);
    if(!i)continue;
    const [x,h,z]=at(i-1,0),[X,H,Z]=at(i,0);
    wall(rect(x-.058,X+.058,z-.058,Z+.058),Math.max(h,H)+1.06,Math.min(h,H)-.141);
  }
  for(const t of [.372,.684,1.041])rod(at(0,t),at(n,t),t>1?.058:.022,silver);
}
for(const [l,r,d,w]of [[-25.17,-18.33,join,-32.55],[16.92,24.76,.16,-33.86]]){
  for(const v of [l-.136,r+.136]){
    rail(-55.44,v,ridge,v);
    rail(ridge,v,-37.723,v);
    rail(w+.127,v,d-.106,v);
  }
  for(const x of [-37.723,w+.127,d-.106])rail(x,l-.136,x,r+.136);
}
rail(-55.44,47.01,ridge,47.01);
rail(ridge,47.01,9.29,47.01);

// Broad steel conservatory overlooking the terraced fields. The thin
// louvres mark the openable course beneath each large upper window.
const house=rect(39.95,80.39,15.22,47.2),glassTop=14.175,base=.674;
block(house,skirt,glassTop,ink);
const rim=15.065;
house.forEach((p,j)=>{
  const {L,at}=wallFrame(p,house[(j+1)%4]);
  const Q=(a,d,h,H,t)=>[at(d,h,t),at(a,h,t),at(a,H,t),at(d,H,t)];
  // Continuous upper glass masks the valleys between the roof bays.
  tile(Q(0,L,base,rim,.045),...panes);
  face(Q(0,L,glassTop,rim,0),slate);
  const cap=[at(0,0,-.086),at(L,0,-.086),at(L,0,.231),at(0,0,.231)];
  prism(b,cap.map(([x,,z])=>[x,z]),rim-.063,rim+.057,steel,{bottom:true});
  face(Q(0,L,-5.3,base,.052),pale);
  const count=j%2?20:24;
  for(let i=0;i<=count;i++){
    const x=i*L/count,d=i%4===0?.084:.041;
    face(Q(x-d,x+d,base,rim,.185),porcelain);
    if(i%4===0){
      rod(at(x,base,.119),at(x,rim,.119),.095,steel);
      face(Q(x-.032,x+.032,-4.9,base,.068),slate);
    }
  }
  for(const h of [base,2.21,3.66,4.353,5.24,7.8,10.74,12.5,13.54,14.022]){
    const w=h===base||h>14?.132:.069;
    face(Q(0,L,h,h+w,.149),porcelain);
    if(w>.12||h===5.24)rod(at(0,h,.109),at(L,h,.109),.069,steel);
  }
  for(let i=0;i<count;i++){
    const a=i*L/count,d=(i+1)*L/count;
    if(i%3===0)face([at(d,4.353,.61),at(a,4.353,.61),at(a,5.264,.142),at(d,5.264,.142)],0x809693);
    if(i%3===0)rod(at(d,4.336,.632),at(a,4.336,.632),.04,porcelain);
    if(i%4===2)lit(Q(a+.11,d-.11,10.71,10.805,.24),'warm');
  }
});
// The ridges run parallel to the long face over the rice fields.
// Each of the five bays has two slopes, a raised seam and a gutter.
// The straight rim conceals the peaks when viewed from the path.
const pitch=31.98/5;
for(let i=0;i<5;i++){
  const v=15.22+i*pitch,m=v+pitch/2;
  const at=(x,z,off=0)=>[x,glassTop+.081+.236*(pitch/2-Math.abs(z-m))+off,z];
  for(const [a,d]of [[v,m],[m,v+pitch]]){
    for(let j=0;j<6;j++){
      const x=39.95+j*6.74,X=x+6.74;
      face([at(x,a),at(x,d),at(X,d),at(X,a)],(i+j)%3?0x779798:0x839f9c);
    }
    // Use flat glazing bars between the heavier seams. Their ends
    // meet at the fold without slots looking into the building.
    for(let j=1;j<24;j++){
      const x=39.95+j*1.685,t=j%4?.028:.061;
      face([at(x-t,a,.023),at(x-t,d,.023),at(x+t,d,.023),at(x+t,a,.023)],steel);
    }
  }
  for(const z of [v,m])rod(at(39.95,z),at(80.39,z),z===m?.073:.091,porcelain);
}
wall(house,15.13,glassTop);
// Long passage from the collection galleries to the conservatory.
block(rect(31.29,39.95,15.22,47.2),skirt,deck,pewter);
glass(panel(31.29,39.95,.113,deck-.54,47.26),5,2,4,12);
block(rect(31.29,95.14,7.54,15.22),skirt,9.24,pale);
for(let j=0;j<2;j++){
  const v=j?15.263:7.495,l=j?80.39:38.29;
  const bays=Math.ceil((94.96-l)/1.694);
  const P=panel(j?l:94.96,j?94.96:l,2.465,8.76,v);
  glass(P,bays,2,5,9);
  for(let i=0;i<=bays;i++){
    const u=l+(94.96-l)*i/bays;
    box(u-.062,u+.062,1.57,9.04,v-.131,v+.143,steel);
  }
}
for(let k=0;k<5;k++){
  const u=44.18+k*10.257;
  box(u,u+7.1,9.24,9.47,9.56,12.67,slate);
  flat(b,rect(u+.12,u+6.98,9.67,12.56),9.5,0x89a09c);
}

// The high windows on the north bar break up the long roofline.
const farm=rect(-66.29,5.77,-57.26,-39.24),roofY=13.48;
block(farm,skirt,roofY,ink);
const farmFrame=(v,s)=>{
  const P=(a,d,y,h,t)=>{
    const p=panel(a,d,y,h,v+t*s);
    return s>0?p:p.reverse();
  };
  face(P(-66.29,5.77,-3.1,4.13,.023),pale);
  glass(P(-66.29,5.77,4.13,13.24,.076),42,3,1,11);
  for(let i=0;i<=36;i++){
    const u=-66.29+72.06*i/36;
    // Seat the fins in the wall. Their backs formerly coincided
    // with the end face of the planted roof on the south side.
    const base=v-.046*s,away=v+.427*s;
    box(u-.107,u+.107,3.42,13.41,Math.min(base,away),Math.max(base,away),i%6?porcelain:steel);
  }
  face(P(-66.33,5.77,13.18,13.53,.514),pale);
  for(const y of [4.23,7.08,10.14])face(P(-66.29,5.77,y,y+.135,.145),steel);
};
farmFrame(-57.26,-1);farmFrame(-39.24,1);
for(const u of [-66.29,5.77]){
  const s=Math.sign(u);
  glass(flank(u+s*.054,-57.26,-39.24,5.669,13.18),10,2,19,13);
  for(let i=0;i<=9;i++){
    const v=-57.26+i*2.002;
    box(u-.185,u+.185,3.21,13.48,v-.1,v+.1,porcelain);
  }
}
flat(b,farm,13.5,pewter);
parapet(b,farm,13.52,.361,porcelain,{t:.218,copeHex:silver});
block(rect(-31.82,-17.3,-53.48,-41.41),13.48,top-.17,silver);
block(rect(-31.92,-17.21,-53.59,-41.31),top-.17,top,porcelain);
for(let i=0;i<13;i++){
  const u=-30.42+i*.932;
  box(u,u+.46,14.26,15.62,-53.65,-53.429,slate);
}
for(let j=0;j<3;j++){
  const v=-56.24+j*5.02;
  for(let k=0;k<18;k++){
    const a=-64.89+k*1.717;
    const p=(u,d)=>[u,14.62-.211*d,v+d];
    face([p(a,0),p(a,3.72),p(a+1.64,3.72),p(a+1.64,0)],k%4?0x364d5b:0x426471);
    if(k%3===0)rod([a,13.47,v+.33],p(a,.33),.093,steel);
  }
  for(const d of [0,3.72]){
    const h=14.62-.211*d;
    box(-64.94,-33.97,h-.094,h+.046,v+d-.04,v+d+.04,steel);
  }
}
// Insect gallery, next to the greenhouse.
block(rect(31.29,38.29,-39.24,7.54),skirt,deck,pewter);
block(rect(38.29,47.82,-39.24,-18.14),skirt,deck,pewter);
for(const [u,l,r]of [[38.38,-18.14,7.54],[47.91,-39.24,-18.14]]){
  glass(flank(u,l,r,1.24,8.68),15,2,26,10);
  for(let i=0;i<=15;i++){
    const v=l+(r-l)*i/15;
    box(u-.15,u+.27,1.2,9.51,v-.079,v+.079,porcelain);
  }
}
glass(panel(47.82,31.29,1.078,8.73,-39.296),10,2,37,9);
for(let i=0;i<5;i++){
  const u=32.08+i*3.28;
  box(u,u+2.418,deck,deck+.319,-35.16,-22.04,slate);
  flat(b,rect(u+.134,u+2.293,-35.05,-22.19),deck+.34,0x87a5ab);
}

const a0=-39.24,d0=47.2,left=9.5,right=31.29,mid=20.395;
const hallY=v=>1.228-.0116*v;
// Sawtooth vents beside the skylight admit light above the displays.
// Leave the strip along the west edge clear for the roof crossing.
block(rect(13.54,27.24,a0,d0),8.38,deck,silver);
for(const [l,r,x,X]of [[left,13.54,11.84,13.32],[27.24,right,27.49,30.59]]){
  for(const [u,d]of [[l,x],[X,r]])block(rect(u,d,a0,d0),8.38,deck,silver);
  let edge=a0;
  for(const j of [1,2,3,7,8,9]){
    const a=-38+j*6.921+.554,d=a+5.818;
    block(rect(x,X,edge,a),8.38,deck,silver);
    edge=d;
    for(const u of [x,X]){
      box(u-.083,u+.083,deck-.063,deck+.235,a-.129,d+.129,porcelain);
    }
    for(let i=0;i<8;i++){
      const v=a+(d-a)*i/8;
      const low=deck+.014,high=deck+.228;
      face([[x,low,v+.233],[X,low,v+.233],[X,high,v],[x,high,v]],i%2?0x87a4ac:0x79959c);
      face(panel(x,X,high-.083,high,v-.011),steel);
    }
    floor(rect(x,X,a,d),deck+.228);
  }
  block(rect(x,X,edge,d0),8.38,deck,silver);
}
// Frame the long glass slot above the central hall.
const sky=rect(13.54,27.24,-35.79,43.77);
block(sky,deck,9.983,ink);
for(let i=0;i<13;i++){
  const v=-35.58+i*6.094;
  for(let k=0;k<4;k++){
    const u=13.69+k*3.378;
    flat(b,rect(u,u+3.241,v,v+5.92),10.009,(i+k)%4?0x7c929c:0x79959c);
  }
}
for(let k=0;k<=4;k++){
  const u=13.64+k*3.37;
  box(u-.074,u+.074,9.946,10.13,-35.84,43.82,steel);
}
for(let i=0;i<14;i++){
  const v=-35.72+i*6.093;
  box(13.51,27.25,9.967,10.145,v-.079,v+.079,porcelain);
}
floor(rect(left,right,a0,d0),deck);
floor(sky,10.017);
// Protect both ends of the high central passage. Shallow aprons
// take the roof path from the green deck up to the glass crown.
for(const [a,d,s] of [[a0,-35.79,-1],[d0,43.77,1]]){
  const v=a-.241*s;
  const l=left+.03,r=right-.03;
  for(let i=0;i<=9;i++){
    const x=l+(r-l)*i/9;
    rod([x,deck,v],[x,deck+1.026,v],.067,slate);
  }
  for(const t of [.354,.693,1.018]){
    rod([l,deck+t,v],[r,deck+t,v],t>1?.066:.025,steel);
  }
  wall(rect(l,r,v-.069,v+.069),deck+1.06,deck-.03);
  const edge=d+s*2.334,g=-s*.437/2.334;
  const P=rect(18.233,22.557,Math.min(edge,d),Math.max(edge,d)),H=(_,w)=>deck+g*(w-edge);
  prism(b,P,deck-.026,H,pewter);
  face(topFace(P,H,.011),steel);
  floor(P,deck-g*edge,0,g);
  for(const u of [18.41,22.19]){
    face(topFace(rect(u,u+.19,Math.min(edge,d),Math.max(edge,d)),H,.021),porcelain);
  }
}

// Keep the two central doors open along one through route. The
// lit transoms and the side panes remain above the sloping floor.
for(const s of [-1,1]){
  const v=s<0?a0:d0,y=hallY(v);
  const strip=(a,d,h,H,t)=>s>0?panel(a,d,h,H,v+t):panel(d,a,h,H,v-t);
  const lintel=5.13;
  for(const dir of [-1,1]){
    const l=dir<0?left:mid+3.14,r=dir<0?mid-3.14:right;
    viewColl.push(coll.length);
    block(rect(l,r,v-.127,v+.127),skirt,lintel,slate);
    // Follow the projecting frame and pulls on both sides of each
    // glazed panel. Keep the central through route clear.
    viewWalls.push([l,r,v-.227,v+.227,y,lintel],
      [mid+3.51*dir-.34,mid+3.51*dir+.34,v-.267,v+.267,y+.87,y+1.712]);
    for(const a of [-.173,.173]){
      glass(strip(l,r,y+.03,lintel,a),4,1,s<0?7:34,9);
    }
    box(l,r,y+.954,y+1.049,v-.227,v+.227,pewter);
    for(let i=0;i<=4;i++){
      const u=l+(r-l)*i/4;
      box(u-.078,u+.078,y,lintel,v-.21,v+.21,porcelain);
    }
    const u=mid+3.202*dir;
    for(let i=0;i<2;i++){
      const p=u+i*dir*.616;
      box(p-.028,p+.028,y+.87,y+1.712,v-.267,v+.267,steel);
    }
  }
  viewColl.push(coll.length);
  block(rect(left,right,v-.155,v+.155),lintel,8.38,ink);
  viewWalls.push([left,right,v-.221,v+.221,lintel,8.41]);
  for(const a of [-.17,.17]){
    glass(strip(left,right,5.195,8.31,a),12,1,s>0?11:23,12);
  }
  for(let j=0;j<=12;j++){
    const u=left+(right-left)*j/12;
    box(u-.046,u+.046,lintel,8.39,v-.201,v+.201,steel);
  }
  for(const h of [lintel,6.81,8.34]){
    box(left,right,h,h+.073,v-.221,v+.221,silver);
  }
  const over=s<0?3.44:2.48;
  block(rect(left,right,Math.min(v,v+s*over),Math.max(v,v+s*over)),7.74,8.196,steel);
  const V=v+s*over;
  face(strip(left,right,8.07,9.48,over+.025),slate);
  const title='국립농업박물관';
  // On the darker backing use a narrow rim behind each lit
  // face. It keeps the strokes separate when the lettering glows.
  const sign={x:mid,y:8.2,h:1.132,dir:[s,0],track:.285,depth:.022};
  letters(b,title,{...sign,z:V+s*.032,weight:.15,hex:ink});
  letters(lamp,title,{...sign,z:V+s*.059,weight:.114});
  for(let j=-4;j<=4;j++){
    const l=mid+j*2.03;
    const q=(u,t)=>[u,7.726,v+s*t];
    lit([q(l-.46,1.266),q(l+.46,1.266),q(l+.46,1.43),q(l-.46,1.43)],'warm');
  }
}
// The south elevation under the green roof continues the glazed
// hall past the cafe. The projecting silver cornice turns down at
// the western end, where the solid panels meet the hillside.
function southWall(a,d,count){
  const r=47.16;
  const at=(u,t,s)=>[u,grass(u)+t,r+s];
  for(let i=0;i<count;i++){
    const u=a+(d-a)*i/count,w=a+(d-a)*(i+1)/count;
    const bay=[[u,-1.76,r+.05],[w,-1.76,r+.05],at(w,-1.196,.05),at(u,-1.196,.05)];
    if(u < -34||(u>=-25&&u < -17))face(bay,i%3?0x827165:0x716255);
    else glass(bay,2,2,(i*3+12)%54,9+i%5);
    face([[u,-1.76,r+.097],[u+.067,-1.76,r+.097],at(u+.067,-1.22,.097),at(u,-1.22,.097)],slate);
    face([at(u,-.922,.664),at(w,-.922,.664),at(w,.012,.664),at(u,.012,.664)],i%3?0xa9bfcb:0xbbccd3);
  }
  face([at(a,-1.22,.028),at(d,-1.22,.028),at(d,-.922,.664),at(a,-.922,.664)],ink);
  face([at(a,.012,.664),at(d,.012,.664),at(d,.012,0),at(a,.012,0)],steel);
  for(const u of [a,d])if(u!==ridge){
    face([at(u,-1.22,.03),at(u,-.922,.664),at(u,.012,.664),at(u,.012,.03)],pewter);
  }
}
southWall(-55.44,ridge,6);
southWall(ridge,join,25);
// The two small side entrances are shut. Extend the glazing down
// to the lowest of the three terrain profiles.
function doors(x,bottom,top){
  const width=1.064;
  wall(rect(x-2.19,x+2.19,47.16,47.465),top+.092);
  for(let i=-2;i<=2;i++){
    const u=x+i*width;
    box(u-.041,u+.041,bottom,top,47.241,47.431,steel);
    if(i===2)break;
    glass(panel(u+.042,u+width-.042,bottom,top-.118,47.36),1,1,16+i,14);
    face(panel(u+.042,u+width-.042,top-1.674,top-1.583,47.379),porcelain);
  }
  for(const s of [-1,1]){
    const u=x+s*.149;
    box(u-.029,u+.029,top-2.673,top-1.801,47.35,47.501,pewter);
  }
  box(x-2.19,x+2.19,top-.119,top+.092,47.18,47.465,steel);
}
doors(-28.01,-3.111,2.133);
doors(4.305,-1.852,2.727);
box(2.08,6.53,3.448,4.758,47.191,47.467,ink);
letters(lamp,'CAFE',{x:4.28,y:3.702,z:47.468,h:.774,weight:.107,track:.178,depth:.019});

// Lower canopy in front of the south entrance. Its metal fins
// radiate from the transom towards a longer edge above the steps.
const canopyFront=53.35,back=47.29;
for(const u of [13.43,27.36]){
  viewColl.push(coll.length);
  block(rect(u-.286,u+.286,52.213,52.707),hallY(52.707)-.035,5.803,steel);
  face(panel(u-.147,u+.147,hallY(52.46),5.781,52.718),porcelain);
}
const sunshade=[[12.18,back],[28.61,back],[29.81,canopyFront],[10.98,canopyFront]];
viewColl.push(coll.length);
wall(sunshade,6.16,5.724);
box(12.05,28.74,5.723,6.025,52.275,52.662,pewter);
box(11.98,28.81,5.766,5.938,47.271,47.595,steel);
box(11.04,29.75,5.933,6.154,53.289,53.38,steel);
for(let i=0;i<=14;i++){
  const x=12.18+16.43*i/14,X=10.98+18.83*i/14;
  rod([x,5.856,back],[X,6.045,canopyFront],.088,porcelain);
  if(i===14)break;
  const plane=[[x,5.922,back],[x+16.43/14,5.922,back],
    [X+18.83/14,6.111,canopyFront],[X,6.111,canopyFront]];
  face(plane,i%3?0x8babbc:0xadc5ce);
}
for(let i=-3;i<=3;i++){
  const x=mid+i*2;
  lit(panel(x-.351,x+.351,5.82,5.89,52.678),'warm');
}

// A row of shallow coffers and trusses follows the main hall. Door
// bays turn towards the two pairs of planted courts under the roofs.
for(const s of [-1,1]){
  const u=s<0?left:right;
  wall(rect(u-(s<0?.22:0),u+(s>0?.22:0),a0,d0),8.38);
  for(let j=0;j<12;j++){
    const z=a0+(d0-a0)*j/12,Z=a0+(d0-a0)*(j+1)/12;
    const t=u-.089*s;
    const open=s===-1&&j===2;
    const edge=hallY(z)-.08;
    if(open){
      // The north court borrows daylight through a line of uprights.
      box(t-.146,t+.146,edge,edge+1.174,z,Z,silver);
      for(let i=1;i<=8;i++){
        const k=z+(Z-z)*i/9;
        box(t-.112,t+.112,edge+1.174,6.994,k-.047,k+.047,steel);
      }
      box(t-.129,t+.129,5.55,5.68,z,Z,porcelain);
    }else{
      glass(flank(t,z,Z,edge,6.92),4,2,j*4,s<0?12:9);
      if(j%3===2)lit(flank(t-.033*s,z+.18,Z-.18,edge+3.87,6.86),'frost');
    }
    face(flank(t,z,Z,6.96,8.43),j%2?wood:soil);
    if(j!==0){
      box(t-.241,t+.241,hallY(z)-.09,8.38,z-.234,z+.234,pale);
      wall(rect(t-.241,t+.241,z-.234,z+.234),8.38);
    }
    if(j%3===0){
      const p=t-s*.423;
      const l=p-.414,r=p+.414;
      const h=hallY(z+4.27);
      box(l,r,h-.036,h+.435,z+2.82,z+5.72,wood);
      wall(rect(l,r,z+2.82,z+5.72),h+.625);
    }
  }
}
for(let j=0;j<13;j++){
  const v=-38+j*6.921;
  box(left,right,8.027,8.35,v-.177,v+.177,porcelain);
  for(const d of [-1,1]){
    const u=mid+d*5.816;
    lit([[u-2.36,8.004,v-.093],[u+2.36,8.004,v-.093],[u+2.36,8.004,v+.093],[u-2.36,8.004,v+.093]],'white');
  }
  if(j<12){
    lit([[15.19,8.356,v+.21],[25.69,8.356,v+.21],[25.69,8.356,v+6.697],[15.19,8.356,v+6.697]],'frost');
  }
}

// Approaches on opposite sides of the ridge meet different street
// levels. The east portion of the south plaza fronts the greenhouse.
function terrace(l,r,a,d,y,g,colour){
  const P=rect(l,r,a,d),h=(u,v)=>y+g*v;
  prism(b,P,skirt,h,slate);
  face(topFace(P,h,.009),colour);
  floor(P,y,0,g);
  return (u,v,e=.023)=>[u,h(u,v)+e,v];
}
const north=-46.7,south=54.72;
const line=(l,r,a,d,H,c)=>face([H(l,a),H(l,d),H(r,d),H(r,a)],c);
// Run the long inlays through the floor. Each shorter cross joint
// ends at a strip and resumes on the other side in the same plane.
function paving(l,r,a,d,at,starts,width,finish){
  for(const u of starts)line(u,u+width,a,d,at,finish(u));
  return (v,w,colour)=>{
    let edge=l;
    for(const u of starts){
      line(edge,u,v,v+w,at,colour);
      edge=u+width;
    }
    line(edge,r,v,v+w,at,colour);
  };
}
for(const [l,r,a,d,g,y,col]of [
  [left,right,a0,d0,-.0116,1.228,pale],
  [6.12,47.84,north,a0,-.0116,1.228,porcelain],
  [left,right,-71.36,north,.116,hallY(north)-.116*north,pale],
  [left,80.51,d0,south,-.0116,1.228,porcelain]]){
  const at=terrace(l,r,a,d,y,g,col);
  const cross=paving(l,r,a,d,at,[13.14,17.54,19.431,21.327,23.25,27.62],.139,
    u=>u===19.431||u===21.327?gold:slate);
  const count=Math.ceil((d-a)/2.61);
  for(let i=0;i<count;i++)cross(a+(d-a)*i/count,i%4?.063:.138,silver);
}
const toeV=south+.484*13,toeH=hallY(south)-.126*13;
// The rails separate three runs. From below the amber marks are on
// the risers. From above the first and last nosings show the drop.
const rails=[10.2,14.818,25.972,30.59];
const markers=rails.slice(1).flatMap((u,i)=>[rails[i]+.31,u-.31]);
for(let i=1;i<=13;i++){
  const v=south+(i-1)*.484,h=hallY(south)-i*.126;
  const step=terrace(left,right,v,v+.484,h,0,i%3?pale:porcelain);
  const end=i===1||i===13,r=end?.168:.073;
  let edge=left;
  for(const u of markers){
    lit(panel(u-r,u+r,h+.045,h+.093,v+.017),'amber');
    if(!end)continue;
    line(edge,u-r,v+.362,v+.451,step,pewter);
    lit([step(u-r,v+.362),step(u-r,v+.451),step(u+r,v+.451),step(u+r,v+.362)],'amber');
    edge=u+r;
  }
  line(edge,right,v+.362,v+.451,step,pewter);
}
const descent=terrace(left,right,toeV,103.12,toeH+.183*toeV,-.183,pale);
for(let i=0;i<23;i++){
  const v=toeV+i*1.863;
  line(left,right,v,v+.104,descent,silver);
}
for(const u of rails){
  let last;
  for(const i of [0,4,8,13]){
    const y=hallY(south)-i*.126,v=south+i*.484;
    box(u-.049,u+.049,y-.19,y+.94,v-.049,v+.049,pewter);
    // A descending walker cannot see the risers. Shield a small
    // downward marker on the uphill face of each post.
    box(u-.046,u+.046,y+.321,y+.504,v-.067,v-.038,ink);
    lit(panel(u-.033,u+.033,y+.343,y+.48,v-.074).reverse(),'lobby');
    wall(rect(u-.066,u+.066,v-.066,v+.066),y+.94);
    const p=[u,y+.922,v];
    if(last)rod(last,p,.048,steel);
    last=p;
  }
}

// Three narrower pairs of paddies descend from the conservatory.
// A path between them begins at the southern esplanade.
const fieldRise=hallY(south),dyke=(v)=>fieldRise-.228*(v-south);
const dykeAt=terrace(53.08,56.48,south,99.21,fieldRise+.228*south,-.228,pale);
const dykeJoint=paving(53.09,56.47,south,99.21,dykeAt,[53.149,56.265],.148,()=>slate);
for(let j=0;j<30;j++)dykeJoint(south+j*1.493,.102,j%5?pewter:coal);
const corn=mulberry32(49182);
// The path sits slightly above two grass banks. Past the last row
// the banks and the path both run into the lower ground of the park.
const bankY=fieldRise+.228*south-.106;
function bank(P,gx=0){
  const y=bankY-gx*80.51;
  const h=(u,v)=>y+gx*u-.228*v;
  prism(b,P,skirt,h,soil);
  tile(topFace(P,h),...meadow);
  floor(P,y,gx,-.228);
}
bank(rect(31.29,53.08,south,98.44));
bank([[56.48,south],[80.51,south],[80.51,88.24],[56.48,98.44]]);
bank([[80.51,south],[89.64,south],[89.64,77.18],[80.51,88.24]],-.46);
// A continuous sloping trough on either side of the path. The path's
// own edge forms the back. The other three faces meet the grass bank
// below the waterline, including the ends seen from the plaza.
for(const l of [52.74,56.48]){
  const a=55.18,d=87.3,r=l+.34,t=.056;
  const outer=rect(l,r,a,d),inner=rect(l+t,r-t,a+t,d-t);
  const at=([u,v],h=.009)=>[u,dyke(v)+h,v];
  face(topFace(inner,(_,v)=>dyke(v),-.039),0x628c90);
  for(let i=0;i<4;i++){
    const j=(i+1)%4;
    const p=outer[i],q=outer[j],s=inner[i],e=inner[j];
    face([at(p),at(s),at(e),at(q)],pale);
    face([at(s,-.106),at(e,-.106),at(e),at(s)],slate);
    if(i!==(l<53?1:3))face([at(q,-.106),at(p,-.106),at(p),at(q)],pewter);
  }
}
// The horizontal grain and four bunches share the unused strip of
// the window map. Curve the stems to either side of the sunlit tips.
const grain=[12,218,264,241],straw=mulberry32(4701);
for(let j=-4;j<26;j++)for(let i=-4;i<256;i++){
  const p=6*Math.sin(i*.186)+4*Math.sin(j/4)+(i%15===0?-47:0);
  const w=6*Math.floor(straw()*6);
  pixel(12+i,218+j,[142+p+w,132+p+.77*w,42+p+.34*w],[0,0,0]);
}
for(let k=0;k<4;k++){
  const x=274+k*58;
  for(let j=-4;j<46;j++)for(let i=-4;i<54;i++){
    const t=Math.max(0,Math.min(1,1-j/42));
    const u=i+6*t*t*Math.sin(.195*i+k)+t*(k-2);
    const blade=Math.sin(2.31*u)+.75*Math.sin(1.48*u-.11*j);
    const ear=t>.49&&Math.sin(.48*u+.13*j)>-.26&&Math.cos(u*2.7+.52*j)>-.6;
    const p=26*blade+straw()*21+(ear?26:0);
    pixel(x+i,218+j,[47+143*t+20*k+p,86+83*t+7*k+.8*p,25+34*t+.48*p],[0,0,0]);
  }
}
// Fit a staggered course of retaining stones in the same strip.
for(let j=-3;j<16;j++)for(let i=-4;i<260;i++){
  const edge=(i+260)%13,light=edge===0?-26:edge===1?6:0;
  const p=light+9*Math.sin(41*Math.floor(i/13))+straw()*19;
  pixel(8+i,248+j,[121+p,107+p,79+p],[0,0,0]);
}
function course(P,y,h,line){
  P.forEach(([x,z],i)=>{
    const [u,v]=P[(i+1)%P.length];
    const l=9+(line%2)*6;
    const w=Math.min(245,Math.round(Math.hypot(u-x,v-z)*11));
    tile([[u,y,v],[x,y,z],[x,h,z],[u,h,v]],l,248,l+w,260);
  });
}
function rice(u,v,y,size,width){
  // A low row holds the stalks together under the splayed leaves.
  const wind=.08+corn()*.17;
  const l=274+58*Math.floor(corn()*4);
  const root=(w,h,z)=>[u+w+wind*h,y+size*h,v+z];
  tile([root(-width,0,.08),root(width,0,-.12),
    root(width,.43+corn()*.31,-.11),root(-width,.49+corn()*.19,.11)],l,234,l+50,260);
  for(let i=0;i<5;i++){
    const a=i*2.4+corn()*.71,x=Math.cos(a),z=Math.sin(a);
    const p=(d,w,h)=>[u+d*x-w*z+wind*h,y+h*size,v+d*z+w*x-.07*h];
    const s=274+58*Math.floor(corn()*4),h=.725+corn()*.28,w=.134+corn()*.161;
    const run=.33+corn()*.29,tip=p(run,0,h);
    b.pushTri(BUCKET.WATER,p(.13,-w,0),p(.13,w,0),tip,0xffffff);
    uv.push(s/512,260/512,(s+50)/512,260/512,(s+25)/512,222/512);
    if(i===0){
      // The ear starts on the edge of its blade and bends under its weight.
      const end=p(run+.097,.027,h-.019);
      const stem=p(run*.925+.13*.075,w*.075,h*.925);
      b.pushTri(0,tip,stem,end,0xcb9829);
      b.pushTri(0,stem,end,p(run+.164,.066,h-.263),0xe6b549);
    }
  }
}
function bed(a,d,l,r,h,n){
  const P=[[a,l+1.09],[a+1.728,l],[d-.885,l],[d,l+.871],[d,r-1.15],[d-1.216,r],
    [a+2.703,r],[a+.22,r-1.82]];
  wall(P,h);
  floor(P,h);
  // The stone courses wrap around each clipped corner. Lay the turf
  // on top of the retaining wall, entirely inside the paddy outline.
  let base=skirt,rowIndex=0;
  for(const t of [-1.243,-.81,-.377]){
    course(P,base,h+t,rowIndex++);
    prism(b,P,h+t,h+t+.04,0x716958,{top:false});
    base=h+t+.04;
  }
  course(P,base,h,rowIndex);
  const crest=inset(P,-.045),lip=inset(P,-.136),foot=inset(P,-.207);
  const at=([x,z],y)=>[x,h+y,z];
  for(let i=0;i<P.length;i++){
    const j=(i+1)%P.length;
    for(const [outer,lower,inner,upper,c] of [
      [P,0,crest,.1,leaf],[crest,.1,lip,.1,0x829858],[lip,.1,foot,.011,leaf]]){
      face([at(outer[i],lower),at(inner[i],upper),at(inner[j],upper),at(outer[j],lower)],c);
    }
  }
  flat(b,foot,h+.011,n===0?0xadb250:n===1?0xc3a034:0xb09e41);
  const row=rect(a+1.686,d-.996,l+.48,r-1.014);
  tile(topFace(row,()=>h+.028),...grain);
  for(let j=0;j<4;j++)for(let i=0;i<14;i++){
    const u=a+1.987+(d-a-3.264)*(i+.28+corn()*.4)/14;
    const v=l+1.506+(r-l-2.66)*(j+corn()*.531)/4;
    rice(u,v,h+.008,.806+corn()*.307,(d-a-3.264)/26);
  }
}
for(let i=0;i<3;i++){
  const v=55.41+8.148*i,h=dyke(v+.586);
  bed(32.7+1.683*i,52.72,v,v+7.507,h,i);
  bed(56.84,80.21-1.796*i,v,v+7.507,h,i);
}

// Interpretive displays on the sides of the central hall. Keep the
// sightline and a full-width path between the two doorway openings.
const oak=0xb48048,ebony=0x453223,clay=0x764937;
function vitrine(u,v,width,length,height){
  const h=hallY(v),a=u-width/2,d=u+width/2,l=v-length/2,r=v+length/2;
  block(rect(a,d,l,r),h-.061,h+.413,slate);
  box(a-.05,d+.05,h+.414,h+.501,l-.05,r+.05,pale);
  wall(rect(a,d,l,r),h+.501+height,h+.412);
  const s=u>mid?-1:1;
  const light=(j,t)=>[u+s*(width/2+.019),h+t,v+j*length];
  lit([light(-.46,.257),light(.46,.257),light(.46,.382),light(-.46,.382)],'warm');
  for(const j of [-1,1]){
    const p=v+j*.48*length;
    box(a-.09,d+.09,7.61,7.688,p-.086,p+.086,coal);
    for(const k of [-1,1]){
      rod([u+k*.64,7.61,p],[u+k*.64,8.392,p],.031,steel);
      const x=u+k*.64;
      lit([[x-.228,7.595,p-.076],[x+.228,7.595,p-.076],
        [x+.228,7.595,p+.076],[x-.228,7.595,p+.076]],'warm');
    }
  }
  return h+.501;
}
// A low plinth with earthenware jars and lids in several glazes.
function jar(u,v,h,size,col){
  const rings=[[0,.327],[.15,.418],[.62,.53],[.914,.485],[1.156,.332],
    [1.257,.348],[1.317,.419],[1.374,.366],[1.439,.122],[1.488,.101]];
  for(let j=1;j<rings.length;j++){
    const [y,r]=rings[j-1],[Y,R]=rings[j];
    addPolyFrustum(b,{cx:u,cz:v,y0:h+y*size,y1:h+Y*size,r0:r*size,r1:R*size,sides:10,
      hex:j===4||j===6?ebony:col,altHex:j===3?clay:null,capTop:j===rings.length-1});
  }
}
{
  const h=vitrine(13.21,-16.17,3.15,6.7,2.54);
  jar(12.82,-18.25,h,1.31,0x6e4331);
  jar(12.94,-16.28,h,1.685,0x734636);
  jar(12.76,-14.24,h,1.15,0x585341);
  jar(14.127,-15.241,h,.892,0x825440);
  jar(14.142,-17.272,h,.756,0x555440);
}
// The beam, mouldboard and joined handles of a tilling plough.
{
  const h=vitrine(27.36,-22.7,3.13,6.76,2.59);
  const P=(x,y,v)=>[27.36+x,h+y,v-22.7];
  rod(P(0,.33,1.421),P(0,1.18,.83),.194,wood);
  rod(P(0,1.18,.83),P(0,1.639,-2.86),.145,oak);
  rod(P(0,1.188,-.881),P(0,.158,-1.115),.078,ink);
  for(const s of [-1,1]){
    rod(P(0,.29,1.25),P(s*.583,2.116,2.36),.115,clay);
    rod(P(s*.583,2.116,2.36),P(s*.65,2.167,2.79),.109,oak);
    rod(P(s*.031,1.19,.75),P(s*.399,1.435,1.962),.069,wood);
    const ear=[P(0,.046,-.38),P(0,.482,.851),P(s*.672,.661,1.417),P(s*.391,.086,.72)];
    face(s>0?ear:ear.reverse(),s>0?steel:pewter);
  }
  rod(P(-.472,1.739,2.114),P(.472,1.739,2.114),.082,oak);
  rod(P(-.768,1.682,-2.65),P(.768,1.682,-2.65),.098,wood);
  for(const x of [-.141,.141]){
    rod(P(x,0,1.048),P(x,.259,1.048),.039,slate);
    rod(P(x,0,-2.261),P(x,1.596,-2.261),.039,slate);
  }
}
// An irrigation wheel on two trestles. The small open scoops
// between its rims turn inwards as they pass the trough.
{
  const u=27.217,v=16.812,h=vitrine(u,v,3.746,6.912,4.951);
  const P=(d,y,z)=>[u+d,h+y,v+z];
  const ring=(i,x,r)=>P(x,2.477+Math.sin(i*Math.PI/8)*r,Math.cos(i*Math.PI/8)*r);
  for(const s of [-1,1]){
    for(const t of [-1,1]){
      rod(P(s*1.07,0,t*1.567),P(s*1.07,2.617,0),.122,clay);
      box(u+s*1.07-.26,u+s*1.07+.26,h,h+.23,v+t*1.567-.26,v+t*1.567+.26,pale);
    }
    rod(P(s*1.07,.305,-1.47),P(s*1.07,.305,1.47),.086,oak);
    for(let i=0;i<16;i++){
      if(i%2===0)rod(P(s*.477,2.477,0),ring(i,s*.477,2.146),.069,oak);
      rod(ring(i,s*.477,2.146),ring(i+1,s*.477,2.146),.108,wood);
      rod(ring(i,s*.477,1.908),ring(i+1,s*.477,1.908),.064,oak);
    }
  }
  for(let i=0;i<16;i++){
    rod(ring(i,-.52,1.91),ring(i,.52,1.91),.087,clay);
    face([ring(i,-.46,1.902),ring(i,.46,1.902),ring(i+.13,.46,2.284),ring(i+.13,-.46,2.284)],oak);
    face([ring(i,-.46,1.902),ring(i+.89,-.46,1.902),ring(i+.89,.46,1.902),ring(i,.46,1.902)],wood);
  }
  rod(P(-1.482,2.477,0),P(1.482,2.477,0),.211,coal);
  rod(P(-.699,2.477,0),P(.699,2.477,0),.321,wood);
}

// The overview flattens the lower park into the paddies. Grade a
// shallow swale under the central path and let its edges fall away
// from all six beds. Use the existing 10 m surface, inside one tile.
// Each sample gives the vertex index and two rises in decimetres.
// The first uses the entrance as datum. The second preserves the
// detailed hillside relative to a point downhill of the last bed.
// The fast terrain uses that same downhill reference.
function fieldGrade(){
  const samples=[
    [2988,-15,56],[2989,-14,52],
    [3091,-15,56],[3092,-24,49],[3093,-33,44],[3094,-29,42],[3095,-13,39],
    [3194,-14,60],[3195,-23,47],[3196,-32,37],[3197,-40,35],[3198,-44,35],[3199,-38,34],[3200,-20,33],
    [3298,-15,58],[3299,-30,44],[3300,-39,31],[3301,-44,21],[3302,-56,19],[3303,-53,26],[3304,-46,26],[3305,-33,26],
    [3403,-16,51],[3404,-33,37],[3405,-44,24],[3406,-54,14],[3407,-76,12],[3408,-76,16],[3409,-56,18],[3410,-36,19],
    [3509,-23,35],[3510,-36,22],[3511,-61,11],[3512,-69,7],[3513,-60,7],[3514,-48,12],[3515,-31,14],
    [3615,-33,22],[3616,-46,10],[3617,-49,3],[3618,-42,1],[3619,-33,4],[3620,-20,8],
    [3721,-27,10],[3722,-30,3],[3723,-25,0],
  ];
  const entrance=2348,lower=3724;
  const rows=[
    [0,32,entrance,samples.map(([q,y])=>[q-entrance,y])],
    [0,32,lower,samples.map(([q,,y])=>[q-lower,y]),1],
  ];
  writeLandmarkPads(rows);
}
fieldGrade();

const far=[
  farBox(-30.26,-48.25,72.06,18.02,skirt,roofY-skirt,'#a1ada2',ry),
  farBox(-24.56,-47.46,14.52,12.07,roofY,top-roofY,'#c2c4bb',ry),
  farBox(-51.31,-1.46,30.6,75.76,skirt,3.83-skirt,'#7b8950',ry),
  farBox(-13.35,3.93,45.7,86.4,skirt,7.95-skirt,'#8c9656',ry),
  farBox(20.395,3.98,21.79,86.44,skirt,deck-skirt,'#aebcb8',ry),
  farBox(39.55,-17.65,16.49,43.18,skirt,deck-skirt,'#a4b2ad',ry),
  farBox(63.2,11.38,63.78,7.68,skirt,9.24-skirt,'#c1c2be',ry),
  farBox(60.17,31.21,40.44,31.98,skirt,glassTop-skirt,'#89a4a2',ry),
];
await writeOffice({id:'suwon-agriculture',name:'국립농업박물관',title:'National Agricultural Museum of Korea',
  gu:'수원 권선구',x,z,top,deck,ry,dem:51.84,groundOffset:[...toWorld(18,-42,ry),0],
  treeOffset:toWorld(5.94,8.43,ry),treeRadius:106.86,plan,excludeYards:true,preserveYardRows:true,coll,plat,viewColl,viewWalls,far,walls:[1,0,0,0,0,1,1,0],radius:121,
  ...facade,glassShadow:true,shareVertices:true,packColors:true,repeatedPixels:true,
  notes:'Original exhibition galleries, sloped roofs, hall and conservatory by scripts/gen-suwon-agriculture.mjs. Plan from OpenStreetMap contributors (ODbL), way 1148389683. Estimated facade and routes. See audit/regional-landmarks/suwon-agriculture.md.'});
