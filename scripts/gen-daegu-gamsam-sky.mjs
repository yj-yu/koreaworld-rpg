// VILLIV Sky, Waryong-ro 186, Daegu. Metres east and south of the site centre.
// The low block steps in from OpenStreetMap way 1350856670 (contributors,
// ODbL). The game already has three rotated residential footprints here.
import {ShapeUtils,Vector2} from 'three';
import {highriseAtlas} from './lib/highrise-atlas.mjs';
import {edges} from './lib/residential-shell.mjs';
import {addBox,addQuad,addStrut,addPolyFrustum,mulberry32} from './lib/heritage-park-kit.mjs';

const id='daegu-gamsam-sky',x=137643,z=190508,dem=37.53;
const plan=[[-39.7,-29.5],[-21.3,-50.4],[35,-50.4],[43,-43],
  [44.65,35],[31.1,50.9],[-26.1,46.44],[-41.1,18]];
const towers=[[10,-32.7,172.1],[-17.5,29.29,169.7],[27.1,32.1,169.7]];
const theta=-39.64*Math.PI/180,cs=Math.cos(theta),sn=Math.sin(theta);
const roofY=17.68,base=-7.55,lives=21.64;
const linen=0xf0f0e8,porcelain=0xdfdfd5,concrete=0xc6c2b9,sand=0xb8a891,
  zinc=0x9aa1a5,felt=0x464d55,coal=0x343d47,ink=0x303842,bronze=0x856d54,
  grass=0x647d43,turf=0x86a962;
const random=mulberry32(x+z);
const floors=Array.from({length:42},()=>{
  const active=new Set(),goal=3+Math.floor(random()*5);
  while(active.size<goal)active.add(Math.floor(random()*16));
  return Array.from({length:16},(_,unit)=>({
    on:active.has(unit),warm:random()>.31,sky:random()*17,
    blind:Math.floor(random()*4),intensity:.71+.28*random(),
  }));
});
// The 336 px residential strip has 23 floors above the refuge and 19
// below. The final three strips serve the podium, its café and solar glass.
function paint(a,d){
  // The roof panels use only the first 48 columns of the last atlas row.
  // Use the rest for one landing and six tall panes, stored sideways.
  if(d>=368&&a>=64){
    const bay=(a-64)>>5,x=15-(d-368),y=(a-64)%32;
    const entrance=bay===2||bay===3;
    if(y<2||y===8||y>29||!x||x===15)return [[55,61,65],[4,6,8]];
    if(y===2||x===1)return [[155,148,131],[22,18,14]];
    // Recessed lobby lights, the far jambs and a strip of reflected sky.
    const u=x+bay*16,reveal=y===6&&(x===4||x===11);
    const frame=y>=9&&y<26&&(u%14<2||y===11);
    const sky=Math.max(0,1-Math.abs(y-16+u*.11)/4);
    const glass=Math.round(61+sky*39+9*Math.sin(u*.21)-.83*y+(entrance?19:0));
    const k=frame?.24:y<8?.72:y>=26?.49:.37;
    const strength=k*(entrance?1:.62)*(1+.15*Math.cos(u*.63));
    return [[glass-11,glass+8,glass+19],reveal?[242,198,138]:
      (entrance?[215,154,87]:[133,141,139]).map(c=>Math.round(c*strength))];
  }
  if(d>=368&&a>=48){
    // Bake the five small soffit lights on the sloped stone. The sides
    // stay in shade and the outer edge meets the unlit pavement.
    const x=Math.abs(a-55.5)*.64,z=(383-d)*.34;
    const stone=Math.round(192-22*Math.max(0,1-z/3)-15*Math.max(0,x-3.4));
    const q=(x-2.06*Math.round(x/2.06))**2+(z-2.17)**2;
    const glow=1/(1+1.4*q*q);
    return [[stone,stone-4,stone-13],[53,34,16].map(c=>Math.round(c*glow))];
  }
  if(d>=368){
    const u=a%16,v=d%16;
    const border=!u||!v||u===15||v===15;
    return [border?[134,150,159]:u%4===0||v%4===0?[64,83,104]:[33+v,54+v,79+v],[1,3,5]];
  }
  if(d>=336){
    const u=a%16,v=d%16;
    const edge=!u||!v||u===8||v===15||v===4;
    if(edge)return [[78,90,95],[5,8,11]];
    const hot=(a>>4)%3!==0;
    const s=(d>=352?21:6)+Math.round(8*Math.cos(a*.25)+22*(u<8)+1.3*v);
    const w=(v<4?.83:v===5?.28:.53-.014*v)*(d>=352?1:.75);
    return [[38+s,67+s,83+s],(hot?[249,199,149]:[183,204,219]).map(k=>k*w)];
  }
  const u=a%8,v=d%8,row=d>>3,unit=floors[row][a>>4];
  if(v===0||v===7)return [[209,212,208],[9,12,15]];
  if(u===0||v===5)return [[125,133,146],[8,9,12]];
  const shade=v<=unit.blind;
  const light=unit.sky+11*Math.cos(a*.164+d*.032)+.45*(42-row)+(shade?32:0);
  const rgb=[51+light,73+light,94+light];
  const hue=unit.warm?[251,196,133]:[181,211,243];
  const intensity=unit.intensity*(shade?.58:1)*(u===1?.78:1)*(v===6?.5:1);
  return [rgb,unit.on?hue.map(k=>k*intensity):[10,17,26]];
}
const kit=highriseAtlas(x,{paint,trim:[255,217,157]});
const {b,face,litQuad}=kit,coll=[],far=[],walls=[],plat=[],viewColl=[];
const quad=(...args)=>addQuad(b,...args);
const box=(...args)=>addBox(b,...args);
const beam=(...args)=>addStrut(b,...args);
const rect=(l,r,f,t)=>[[l,f],[r,f],[r,t],[l,t]];
const span=(p,l,r,y,h,d)=>[p(l,y,d),p(l,h,d),p(r,h,d),p(r,y,d)];
const wall=(p,l,r,y,h,d,c)=>quad(...span(p,l,r,y,h,d),c);
const light=(p,l,r,y,h,d,k='trim')=>litQuad(...span(p,l,r,y,h,d),k);
function strip(p,l,r,y,h,d,u,v,w,t){
  face(span(p,l,r,y,h,d),u,v,w,t);
}
function ledge(p,l,r,y,h,f,t,c){
  wall(p,l,r,y,h,t,c);
  for(const a of [l,r])quad(p(a,y,f),p(a,h,f),p(a,h,t),p(a,y,t),c);
  for(const v of [y,h])quad(p(l,v,f),p(r,v,f),p(r,v,t),p(l,v,t),v===y?felt:c);
}
function flat(path,y,c){
  const tris=ShapeUtils.triangulateShape(path.map(p=>new Vector2(...p)),[]);
  for(const [i,j,k] of tris){
    const q=t=>[path[t][0],y,path[t][1]];
    b.pushTri(0,q(k),q(j),q(i),c);
  }
}
function distant(a,d,y,w,h,t,angle,c,walled=0){
  far.push(['b',a,y,d,w,h,t,-angle,c]);
  walls.push(walled);
}
const azimuth=(a,d)=>(u,h,v)=>[a+cs*u-sn*v,h,d+sn*u+cs*v];
const footprint=(p,w,t)=>rect(-w,w,-t,t).map(([u,v])=>{
  const [a,,d]=p(u,0,v);
  return [a,d];
});

// Front and rear glazing is divided into three pairs of living rooms.
// The side walls have narrow vertical lights between two broad white fins.
function upper(plan,index,peak){
  const deck=peak-5.31;
  const lowStep=(169.7-5.31-lives-3.74)/42;
  const first=index===0?lowStep+.3:lowStep;
  const lower=lives+8*first;
  const refuge=lower+11*lowStep,refugeTop=refuge+3.74;
  edges(b,plan,(j,len,P)=>{
    const p=(u,y,d=0)=>P(.5+u/len,y,d);
    const w=len/2,side=j%2===1;
    wall(p,-w,w,roofY,deck,0,porcelain);
    // Fifth floor opens to the shared garden above the shops.
    strip(p,-w+.11,w-.11,roofY,lives,.033,0,352,144,16);
    ledge(p,-w,w,lives-.34,lives,.01,.53,linen);
    light(p,-w+.32,w-.32,lives-.39,lives-.32,.55,'shop');
    for(let a=-8;a<=8;a+=4)ledge(p,a-.25,a+.25,roofY,lives,.07,.45,porcelain);
    const groups=side?[[-w+.43,-5.93],[-2.93,2.93],[5.93,w-.43]]:
      [[-w+.4,-4.25],[-3.83,3.83],[4.25,w-.4]];
    for(const [k,[a,f]] of groups.entries()){
      // A stride of seven repeats the first tower after two steps.
      const r=(j*13+[0,7,3][index]+k*5)%14;
      const u=(side?r:r%13)*16;
      const width=side?32:64;
      // The first eight occupied floors in 101 are taller officetels.
      strip(p,a,f,lives,lower,.086,u,272,width,64);
      strip(p,a,f,lower,refuge,.086,u,184,width,88);
      strip(p,a,f,refugeTop,deck,.086,u,0,width,184);
      const m=(a+f)*.5;
      const fins=side?[a,f]:[a,m,f];
      for(const t of fins){
        const v=side?.141:.087;
        ledge(p,t-v,t+v,lives,deck,.047,.376,linen);
        wall(p,t-v,t-v+.033,lives,deck,.392,zinc);
      }
      if(index===0){
        for(const s of [-1,1]){
          const x=m+s*(f-a)*.25;
          wall(p,x-.054,x+.054,lives,lower,.169,porcelain);
        }
      }
      if(!side&&k!==1){
        // Projecting balcony sills and smoked glass on the outer stacks.
        const left=k===0?a:f-2.84;
        for(let row=0;row<42;row++){
          const y=row<8?lives+row*first:row<19?lower+(row-8)*lowStep:refugeTop+(row-19)*lowStep;
          wall(p,left,left+2.84,y+.08,y+.7,.456,0x8e9da5);
          wall(p,left,left+2.84,y+.72,y+.815,.477,porcelain);
          wall(p,left,left+2.84,y+.013,y+.141,.461,linen);
        }
      }
    }
    if(side){
      for(const s of [-1,1]){
        const a=s*4.43;
        ledge(p,a-1.32,a+1.32,lives,deck,.01,.273,linen);
        wall(p,a-.112,a+.112,lives,deck,.294,porcelain);
        for(const k of [-1,1])wall(p,a+k*.95-.041,a+k*.95+.041,lives,deck,.301,concrete);
      }
    }
    for(let row=1;row<42;row++){
      const y=row<=8?lives+row*first:row<=19?lower+(row-8)*lowStep:refugeTop+(row-19)*lowStep;
      wall(p,-w,w,y-.12,y+.105,.202,linen);
    }
    // Refuge floor 25 has a continuous dark louvre behind pale uprights.
    ledge(p,-w,w,refuge,refugeTop,.043,.51,porcelain);
    wall(p,-w+.61,w-.61,refuge+.52,refugeTop-.45,.54,ink);
    for(let i=0;i<8;i++){
      const y=refuge+.64+i*.302;
      wall(p,-w+.65,w-.65,y,y+.081,.58,zinc);
    }
    for(let i=-4;i<=4;i++){
      const a=(w-.64)*i/4;
      ledge(p,a-.13,a+.13,refuge+.25,refugeTop-.24,.505,.66,linen);
    }
    ledge(p,-w,w,deck-.36,deck+.31,-.17,.522,linen);
    wall(p,-w,w,deck-.36,deck-.22,.543,concrete);
    for(const a of [-w+.44,w-.44]){
      ledge(p,a-.28,a+.28,lives-.22,deck+.22,.212,.56,linen);
    }
    if(!side)light(p,-w+.76,w-.76,deck-.21,deck-.105,.556,'steel');
  });
  flat(plan,deck,0xb7b3a8);
  coll.push({pts:plan,low:roofY,h:deck});
}

// Rooftop service decks face the same way as the three buildings.
// The landing pad stays clear of the sloped banks of photovoltaic glass.
function crown(p,x,z,peak){
  const deck=peak-5.31;
  const hub=footprint(p,6.92,6.92);
  flat(hub,peak-.038,0xc0baae);
  coll.push({pts:hub,low:deck,h:peak});
  distant(x,z,deck,13.84,5.31,13.84,theta,zinc);
  edges(b,hub,(j,len,P)=>{
    const q=(a,h,d=0)=>P(a/len,h,d);
    wall(q,0,len,deck,peak-.13,-.1,concrete);
    wall(q,.36,len-.36,deck+.29,peak-.83,-.071,felt);
    for(let i=0;i<9;i++){
      const y=deck+.52+.428*i;
      wall(q,.35,len-.35,y,y+.14,-.035,zinc);
    }
    for(let j=0;j<5;j++){
      const a=.38+j*(len-.76)/4;
      ledge(q,a-.094,a+.094,deck,peak-.27,-.14,.1,porcelain);
    }
    ledge(q,-.08,len+.08,peak-.32,peak,-.22,.137,linen);
    light(q,.23,.68,peak-.29,peak-.058,.161,'red');
    litQuad(q(.22,peak,-.29),q(.65,peak,-.29),q(.65,peak,-.07),q(.22,peak,-.07),'red');
  });
  const R=(j,r)=>p(Math.cos(j*Math.PI/24)*r,peak,Math.sin(j*Math.PI/24)*r);
  for(let j=0;j<48;j++){
    for(const [l,r,k] of [[5.45,5.87,linen],[4.97,5.22,0xc89449]]){
      quad(R(j,l),R(j+1,l),R(j+1,r),R(j,r),k);
    }
  }
  for(const [l,r,f,t] of [[-2.24,-1.24,-3,3],[1.24,2.24,-3,3],[-1.24,1.24,-.46,.46]]){
    quad(p(l,peak,f),p(l,peak,t),p(r,peak,t),p(r,peak,f),linen);
  }
  // Short rack banks leave two end paths to reach the parapet.
  for(const side of [-1,1]){
    const a=side*9.55,l=a-1.68,r=a+1.68;
    for(let j=0;j<4;j++){
      const f=-8.47+j*4.32,t=f+3.86;
      const y=deck+.81,h=y+.87;
      face([p(l,y,t),p(l,h,f),p(r,h,f),p(r,y,t)],0,368,48,16);
      for(const u of [l,r]){
        beam(p(u-.01,y,t),p(u-.01,h,f),.053,zinc);
        for(const [v,e] of [[f,h],[t,y]])beam(p(u,deck,v),p(u,e,v),.073,concrete);
      }
    }
    coll.push({pts:rect(l,r,-8.47,8.35).map(([u,v])=>{
      const [x,,z]=p(u,0,v);
      return [x,z];
    }),low:deck,h:deck+1.68});
  }
  // The rear stair tower and grille sit beyond the pad.
  const q=(u,y,d)=>p(u,y,d-9.95);
  ledge(q,-4.23,4.23,deck,deck+2.82,0,2.17,porcelain);
  wall(q,-4.23,4.23,deck,deck+2.82,0,concrete);
  for(let j=0;j<7;j++){
    wall(q,-3.53,1.23,deck+.32+j*.316,deck+.46+j*.316,2.211,felt);
  }
  wall(q,2.11,3.43,deck,deck+2.21,2.22,zinc);
  light(q,2.37,3.13,deck+2.36,deck+2.47,2.225,'shop');
  coll.push({pts:rect(-4.23,4.23,-9.95,-7.78).map(([u,v])=>{
    const [a,,d]=p(u,0,v);
    return [a,d];
  }),low:deck,h:deck+2.82});
}

// Three public thresholds on the northwest chamfer, south side and west wall.
// Each is fitted to the ground at that door, not the grade at the tower.
const doors=new Map([[0,[-.325,.00993,.00977]],[5,[.167,.00067,.0013]],[7,[-.323,.0058,.00102]]]);
function entry(p,grade){
  const [x,,z]=p(0,0),[y,dx,dz]=grade;
  const point=(u,v,h=0)=>{
    const [a,,d]=p(u,0,v);
    return [a,y+.069+dx*(a-x)+dz*(d-z)+h,d];
  };
  const width=4.81,depth=5.09;
  const pts=rect(-width,width,0,depth).map(([u,v])=>{
    const [a,,d]=point(u,v);
    return [a,d];
  });
  plat.push({pts,slope:[y+.069,dz,-z,dx,-x]});
  // Match the projecting glass and the underside of the awning. Keep the
  // pavement underneath open while the camera turns back towards the door.
  const panel=(w,depth,low,h)=>{
    const pts=rect(-w,w,0,depth).map(([u,v])=>{
      const [a,,d]=p(u,0,v);
      return [a,d];
    });
    viewColl.push(coll.length);
    coll.push({pts,low,h});
  };
  panel(4.78,.45,y-.35,4.05);
  panel(4.73,3.88,4.02,4.42);
  const pave=(l,r,f,t,h,k)=>quad(point(l,f,h),point(l,t,h),point(r,t,h),point(r,f,h),k);
  face([point(-width,0),point(-width,depth),point(width,depth),point(width,0)],48,368,16,16);
  for(const a of [-width,width]){
    quad(point(a,0),point(a,depth),point(a,depth,-.19),point(a,0,-.19),sand);
  }
  quad(point(-width,depth),point(width,depth),point(width,depth,-.19),point(-width,depth,-.19),sand);
  for(let i=-4;i<=4;i++)pave(i-.026,i+.026,0,depth,.016,sand);
  for(const a of [-.195,0,.195])pave(a-.068,a+.068,.46,depth,.034,0xdeac61);
  for(const a of [1.31,4.75])pave(-.41,.41,a,a+.16,.049,0xe1b263);
  wall(p,-4.82,4.82,y-.49,8.77,.076,ink);
  for(const s of [-1,1]){
    const a=4.46*s;
    ledge(p,a-.41,a+.41,y-.74,8.37,.054,.65,sand);
    light(p,a-.08,a+.08,y+.51,8.09,.691,'shop');
    for(let k=0;k<3;k++){
      const m=s*(.64+k*1.32);
      const panel=s<0?2-k:3+k;
      const [bl,tl,tr,br]=span(p,m-.61,m+.61,y-.16,3.68,.34);
      face([tl,tr,br,bl],64+32*panel,368,32,16);
      wall(p,m-.65,m-.59,y-.44,3.77,.463,bronze);
      if(k===0){
        const u=m-s*.443;
        wall(p,u-.046,u+.046,y+.73,y+1.83,.53,linen);
        wall(p,m-.6,m+.6,y+1.46,y+1.554,.483,porcelain);
      }
    }
  }
  strip(p,-3.94,3.94,3.87,8.51,.31,32,352,80,16);
  for(let i=-3;i<=3;i++)wall(p,i*1.313-.046,i*1.313+.046,3.87,8.54,.4,zinc);
  ledge(p,-4.73,4.73,4.05,4.42,.11,3.85,bronze);
  light(p,-4.61,4.61,4.14,4.22,3.881);
  for(const a of [-4.12,-2.06,0,2.06,4.12]){
    beam(p(a,6.86,.51),p(a,4.41,3.59),.043,zinc);
    litQuad(p(a-.35,4.023,2.07),p(a+.35,4.023,2.07),p(a+.35,4.023,2.26),p(a-.35,4.023,2.26),'trim');
  }
}
function block(){
  const levels=[-.83,4.48,8.74,12.88,roofY];
  edges(b,plan,(j,len,P)=>{
    const p=(a,h,d=0)=>P(.5+a/len,h,d);
    const w=.5*len;
    wall(p,-w,w,base,roofY,0,concrete);
    const door=doors.get(j);
    for(let level=0;level<4;level++){
      const y=levels[level],h=levels[level+1];
      const spans=door&&level<2?[[-w,-4.86],[4.86,w]]:[[-w,w]];
      for(const [l,r] of spans){
        const n=Math.max(1,Math.round((r-l)/4.16));
        const width=(r-l)/n;
        for(let i=0;i<n;i++){
          const a=l+i*width,m=a+width*.5;
          const closed=level>0&&(j===3||j===4||((j===5||j===1)&&i%5<2));
          if(closed){
            wall(p,a+.075,a+width-.075,y,h,.071,(i+level)%2?sand:concrete);
            for(let f=0;f<4;f++){
              const y0=y+.51+f*.176;
              wall(p,m-.94,m+.94,y0,y0+.073,.114,bronze);
            }
          }else{
            strip(p,a+.09,a+width-.09,y+.18,h-.38,.089,32*((j*3+i+level)%8),level<2?352:336,32,16);
            wall(p,a+.05,a+.17,y+.09,h-.18,.187,bronze);
            if(level===0){
              ledge(p,m-1.43,m+1.43,h-.87,h-.31,.18,.47,ink);
              light(p,m-1.15,m+1.15,h-.76,h-.661,.488,i%3?'shop':'glass');
            }
          }
          if(i%3===0)ledge(p,a-.031,a+.29,y-.05,h-.09,.041,.41,porcelain);
        }
        ledge(p,l,r,h-.37,h,.02,.67,linen);
        wall(p,l,r,h-.29,h-.145,.702,sand);
        if(level===3||level===1)light(p,l+.22,r-.22,h-.145,h-.074,.721,'shop');
      }
    }
    if(door)entry(p,door);
    ledge(p,-w,w,roofY,roofY+.81,-.41,.32,porcelain);
    wall(p,-w,w,roofY+.56,roofY+.73,.351,bronze);
  });
  flat(plan,roofY,concrete);
  viewColl.push(coll.length);
  coll.push({pts:plan,low:base,h:roofY});
  distant(1,0,base,82,roofY-base,52,0,sand,1);
  distant(5,-37,base,66,roofY-base,23,0,porcelain,1);
  distant(2,35,base,67,roofY-base,21,-.047,concrete,1);
}

// The green deck continues between the two southern towers to the parapet.
// Keep the paving below the door sills and leave the middle passage unobstructed.
function garden(){
  const Y=roofY;
  const lawns=[
    [[-15.4,9],[-8,-10],[25,-12],[32,0],[26,11],[7,30],[8.6,38],[14.2,45.5],[-9.4,43.6],[-2.4,37],[3.43,31]],
    [[-38,-19],[-28,-33],[-13,-33],[-15,-25],[-27,5],[-33,12],[-38,1]],
  ];
  for(const lawn of lawns){
    flat(lawn,Y+.024,grass);
    edges(b,lawn,(i,len,p)=>{
      quad(p(0,Y+.034),p(1,Y+.034),p(1,Y+.034,.23),p(0,Y+.034,.23),sand);
    });
  }
  // Two open shelters with parallel timber blades, bench slats and strip lights.
  for(const [a,d] of [[-22,-16],[33,-7]]){
    for(const u of [-3.66,3.66])for(const v of [-2.37,2.37]){
      box(a+u-.13,a+u+.13,Y,Y+3.27,d+v-.13,d+v+.13,coal);
      coll.push({pts:rect(a+u-.13,a+u+.13,d+v-.13,d+v+.13),low:Y-.08,h:Y+3.27});
    }
    for(const v of [-2.37,2.37]){
      box(a-4.26,a+4.26,Y+3.13,Y+3.36,d+v-.126,d+v+.126,coal);
      litQuad([a-3,Y+3.106,d+v-.08],[a+3,Y+3.106,d+v-.08],
        [a+3,Y+3.106,d+v+.08],[a-3,Y+3.106,d+v+.08],'trim');
      for(const u of [-2.32,0,2.32]){
        box(a+u-.087,a+u+.087,Y,Y+.41,d+v-.24,d+v+.24,zinc);
      }
      for(let j=-1;j<=1;j++){
        box(a-2.92,a+2.92,Y+.41,Y+.49,d+v+.19*j-.081,d+v+.19*j+.081,bronze);
      }
      coll.push({pts:rect(a-2.92,a+2.92,d+v-.27,d+v+.27),low:Y-.08,h:Y+.49});
    }
    for(let i=-7;i<=7;i++){
      const u=a+i*.536;
      box(u-.174,u+.174,Y+3.36,Y+3.51,d-2.91,d+2.91,bronze);
    }
    coll.push({pts:rect(a-4.26,a+4.26,d-2.91,d+2.91),low:Y+3.13,h:Y+3.51});
  }
  for(const [a,d] of [[-30,-14],[-27,3],[31,-25],[31,6],[-13,-1],[-2,-14],[17,13],[18,-14]]){
    const pot=(lo,hi,r0,r1,c,altHex=null)=>addPolyFrustum(b,{
      cx:a,cz:d,y0:Y+lo,y1:Y+hi,r0,r1,sides:9,hex:c,altHex,
    });
    pot(.01,.54,1.36,1.46,concrete);
    pot(.54,.62,1.29,1.27,grass);
    pot(.61,2.98,.166,.099,bronze);
    pot(1.65,2.63,.73,1.65,0x536734,grass);
    pot(2.63,3.86,1.65,1.23,grass,turf);
    pot(3.86,4.59,1.23,.42,turf,grass);
    coll.push({pts:rect(a-1.29,a+1.29,d-1.29,d+1.29),low:Y-.06,h:Y+.62});
    coll.push({pts:rect(a-.38,a+.38,d-.38,d+.38),low:Y+.62,h:Y+4.59});
  }
  for(const [a,d] of [[-15,-21],[-16,-6],[-12,7],[9,18],[19,6],[20,-4],[23,-12],[33,-17]]){
    box(a-.14,a+.14,Y,Y+.88,d-.14,d+.14,felt);
    for(const s of [-.152,.152]){
      light((u,h,v)=>[a+u,h,d+v],-.11,.11,Y+.64,Y+.84,s);
    }
    coll.push({pts:rect(a-.14,a+.14,d-.14,d+.14),low:Y-.06,h:Y+.88});
  }
}

block();
garden();
for(const [i,[a,d,peak]] of towers.entries()){
  const p=azimuth(a,d);
  const shape=footprint(p,12.26,10.87);
  upper(shape,i,peak);
  distant(a,d,roofY,24.52,peak-5.31-roofY,21.74,theta,linen,1);
  crown(p,a,d,peak);
}
await kit.write({id,x,z,top:172.1,plat,coll,viewColl,far,walls,plan,radius:86,gu:'대구 달서구',dem,treeRadius:38,
  name:'빌리브 스카이',title:'VILLIV Sky',
  notes:'Original exterior by scripts/gen-daegu-gamsam-sky.mjs. Site boundary from OpenStreetMap contributors (ODbL). Details and night lighting estimated. See audit/regional-landmarks/daegu-gamsam-sky.md.'});
