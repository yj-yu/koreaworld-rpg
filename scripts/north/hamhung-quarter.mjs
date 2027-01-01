// Hamhung. Dimensions in metres. The street sides follow local +Z.
// Normalised frontage/back pairs follow the OSM bends rather than a
// circular approximation across the foot of the curved building.
import { PI, TAU, sin, cos, hypot, tint } from './model-kit.mjs';
import { white, steel, brass, rim, dark, pair, edge, panel, patch, stairs, shrub, door, roundel } from './sport-kit.mjs';

const plaster=0xeae1b0,lip=0xf8f0d3,sill=0xfbf4dc,olive=0xb2ad82;
const base=0x81806b,shade=0x695e53,floor=0xb7ae99,pearl=0xe1dfd3;
const moss=0x436638,pine=0x2e4b34,brick=0x9a5743,cyan=0x638e91;

function ground(m,x,z,w,d,y,c,k=0){
  const a=x-w/2,b=x+w/2,u=z+d/2,v=z-d/2;
  if(k&&m.near)m.wall([a,y,u],[b,y,u],[a,y,v],[b,y,v],c,k,w/1.63,d/1.63);
  else m.face([a,y,u],[b,y,u],[b,y,v],[a,y,v],c);
}
function step(m,x,z,w,d,y,c){
  m.box(x,z,w,d,-.36,y,c,5,5,5);
  m.tread(x,z,w,d,y);
}
function plant(m,x,z,y,r,i){
  const pot=[brick,0xc9c9ac,0x628386,0xb56f51][i%4];
  m.ring(x,z,r*.69,r*.67,y,r,r,y+r*1.8,pot,6,0x493626);
  m.foliage(()=>{
    m.ring(x,z,r*.62,r*.48,y+r*1.56,r*1.22,r*1.03,y+r*3.71,moss,6,tint(moss,1.21));
    if(i%3!==0)m.ring(x+r*.18,z,r*.66,r*.69,y+r*3.56,r*.51,r*.57,y+r*4.42,
      i%2?0xe5909e:0xc64234,5,i%2?0xf5aba8:0xef6152);
  });
}
function drain(m,x,z,h,c=steel){
  m.box(x,z,.119,.172,.53,h,c);
  m.beam([x,.62,z],[x,.29,z+.28],.128,c,6);
  for(let y=1;y<h;y+=4.2)m.box(x,z,.157,.193,y,y+.11,tint(c,.57));
}
function lamp(m,x,z,a=0){
  m.frame(x,z,a,()=>{
    m.box(0,0,.38,.38,-.23,1.25,base);
    m.disc(0,0,.101,1.24,8.14,steel,8);
    m.rect(0,0,.4,.4,8.14);
    if(!m.near)return;
    for(const s of pair){
      const h=s<0?10.15:9.17;
      m.beam([0,6.6,0],[s*.37,8.11,0],.11,pearl,5);
      m.beam([s*.37,8.11,0],[s*2.96,h,0],.114,pearl,5);
      m.box(s*3.18,0,.96,.39,h-.1,h+.1,pearl);
      m.box(s*3.18,0,.86,.33,h-.19,h-.07,white);
      panel(m,s*3.18,.17,.79,h-.17,h-.024,white,13);
    }
    m.box(0,0,.27,.246,2.57,3.33,shade);
  });
}
function dish(m,x,z,y,a){
  m.frame(x,z,a,()=>{
    m.box(0,0,.75,.68,y,y+.172,base);
    m.rect(0,.34,1.02,1.28,y+1.6,y);
    m.beam([0,y+.16,0],[0,y+1.04,.08],.07,steel);
    const v=t=>[.51*cos(t),y+1.22+.423*sin(t),.21-.25*sin(t)];
    for(let i=0;i<10;i++)m.tri([0,y+1.14,.084],v(i*TAU/10),v((i+1)*TAU/10),0xbec5bc);
    m.beam([0,y+.84,.43],[0,y+1.54,.87],.054,steel);
    m.box(0,.87,.131,.144,y+1.49,y+1.6,dark);
  });
}

// Each station runs from the street to the court. Pairing the walls
// leaves the inner elbow and both end passages open to the sky.
const curve=[
  [[-45.79,-37.54],[-23.16,-39.71]],
  [[-44.58,-27.97],[-30.98,-28.37]],
  [[-43.65,-21.12],[-30.19,-22.42]],
  [[-43.34,-14.74],[-28.91,-15.22]],
  [[-40.63,-6.45],[-27.83,-9.52]],
  [[-36,.82],[-26.21,-7.07]],
  [[-31,5.95],[-24.59,-5.12]],
  [[-23.43,9.88],[-20.65,-2.93]],
  [[-13.6,11.67],[-16.46,-2.7]],
  [[-6.6,11.6],[-6.6,-2.74]],
  [[.76,11.51],[.76,-2.76]],
  [[8.16,11.44],[8.16,-2.77]],
  [[16.54,11.34],[16.54,-2.8]],
  [[24.92,11.25],[24.92,-2.82]],
  [[33.5,11.16],[33.68,-2.83]]
];
function solidWing(m,i,left,right,h){
  const [a,b]=left,[c,d]=right,low=-.44;
  const point=([u,v],y)=>[u,y,v];
  const front=[point(a,low),point(c,low),point(c,h),point(a,h)];
  if(m.near)(m.lofts??=[]).push(m.obstacles.length);
  m.block([a,c,d,b],h,low);
  m.face(...front,olive);
  m.face(point(a,h),point(c,h),point(d,h),point(b,h),0xc7b79a);
  const back=m.near?3:0;
  m.wall(point(d,low),point(b,low),point(d,h),point(b,h),i>10?0xc1be9a:plaster,back,hypot(d[0]-b[0],d[1]-b[1])/3.2,h/3.2);
  if(i===0||i===3||i===11){
    m.face(point(b,low),point(a,low),point(a,h),point(b,h),plaster);
  }
  if(i===10||i===13)m.face(point(c,low),point(d,low),point(d,h),point(c,h),plaster);
}

// Continuous strips with solid parapets and staggered patches of wear.
// Small objects are placed against the outer sill, not in the shop below.
function bay(m,w,i){
  const count=i<3?7:i<11?8:6;
  const baseY=i>=11?6.14:4.8,rise=2.9,roof=baseY+count*rise;
  const shop=i===7,ext=1.44;
  panel(m,0,.041,w,-.23,baseY,olive,0);
  if(!m.near){
    panel(m,0,.08,w,baseY,roof,0x796f59);
    for(let j=0;j<count;j++)panel(m,0,ext,w+.18,baseY+j*rise,baseY+j*rise+1.21,lip);
    panel(m,0,.52,w+.12,roof,roof+1.6,plaster);
    return;
  }
  m.box(0,.064,w,.24,-.39,.41,base,5,3,2);
  if(shop){
    stairs(m,0,.28,3.88,1.11,2,.352,.158);
    door(m,0,.19,2.44,.316,2.87);
    panel(m,0,.24,4.37,3.42,4.27,white,8);
    for(const s of pair){
      panel(m,s*3.21,.145,1.43,1.32,3.19,white,10);
      m.box(s*3.21,.24,1.61,.38,1.18,1.32,sill);
    }
  }else{
    const n=i>=11?3:2;
    for(let k=0;k<n;k++){
      const x=((k+.5)/n-.5)*w,u=i>=11?1.34:1.87;
      const h=i>=11?2.69:1.36;
      panel(m,x,.15,u,h,h+2.04,white,(i*3+k)%5===0?10:11);
      m.box(x,.22,u+.29,.37,h-.104,h+.034,sill);
      m.box(x,.16,u+.28,.35,h+2,h+2.12,plaster);
    }
  }
  for(let j=0;j<count;j++){
    const y=baseY+j*rise,k=i+j*11;
    const wall=tint(plaster,1.02-.047*(k%4));
    m.box(0,.687,w+.12,1.62,y-.16,y+.109,0xb1a481,0,1,1,floor);
    panel(m,0,.14,w,y+.1,y+rise-.14,sill);
    patch(m,0,.18,w*.89,y+.26,y+2.58,white,k%4?1:2,Math.round(w/3.56),1);
    m.box(0,ext,w+.15,.177,y-.16,y+1.029,wall);
    m.box(w*.174,ext+.09,.106,.074,y+.04,y+.12,0x605d58);
    m.box(0,ext,w+.18,.25,y+1.01,y+1.109,sill);
    m.box(w*.5,.776,.12,1.34,y-.008,y+rise,plaster);
    // Planting, folding clothes racks and hanging linen vary by flat.
    const r=((k*47+11)%71)/71,side=k%2?1:-1;
    if(k%3!==1){
      const x=(r-.5)*(w-2.72);
      for(let n=0;n<(k%4?2:3);n++)plant(m,x+.334*n,ext,y+1.107,.103+.023*(n%2),k+n);
    }
    if(k%6===1){
      const x=side*w*.22;
      for(const s of pair)m.beam([x+1.12*s,y+2.15,.94],[x+1.12*s,y+2.78,.94],.04,steel);
      m.beam([x-1.12,y+2.15,.94],[x+1.12,y+2.15,.94],.032,steel);
      for(let n=0;n<3;n++){
        const t=x+(n-1)*.68;
        panel(m,t,.94,.625,y+1.39-(n%2)*.419,y+2.17,[0xcdcdbb,0x678295,0x976166][n]);
      }
    }
  }
  m.box(0,.71,w+.11,1.61,roof-.17,roof+.1,plaster);
  m.box(0,1.42,w+.22,.26,roof-.08,roof+1.43,lip);
  m.box(0,1.41,w+.25,.43,roof+1.38,roof+1.56,sill);
  m.rect(0,1.41,w+.25,.43,roof+1.56,roof-.08);
  if(i%3===0)drain(m,-w*.47,ext+.15,roof+.3,0xb0aa8b);
}

function spine(m,x,z,turn){
  m.frame(x,z,turn,()=>{
    m.box(0,.52,3.5,2.94,-.28,29.92,plaster);
    m.loft(0,.544,3.52,2.93,29.92,-.28);
    for(const s of pair)m.box(s*1.61,2.02,.32,.68,-.18,30.53,lip);
    m.box(0,1.99,2.62,.24,.09,28.43,olive);
    if(!m.near)return;
    m.box(0,2.08,2.63,.16,3.19,28.36,lip);
    for(let k=0;k<8;k++){
      const y=4.79+k*2.9;
      for(const u of [-.56,0,.56]){
        panel(m,u,2.205,.368,y+.44,y+2.1,0x415158);
        panel(m,u,2.226,.369,y+1.54,y+1.61,sill);
      }
    }
    m.box(0,2.19,2.66,.48,2.87,3.01,sill);
    door(m,0,2.16,1.93,.12,2.72);
    step(m,0,2.86,2.51,1.59,.122,base);
  });
}

// Wind folds break up the two hanging banners, leaving the bay edges clear.
function banner(m,x,z,y,width,h,cell){
  m.beam([x-width*.61,y+.04,z],[x+width*.61,y+.04,z],.051,steel);
  const n=12,p=(j,t)=>[x+width*(j/n-.5)+.139*t,y-h*t+.105*t*cos(j*.8),z+.106*sin(1.45*j+t)+.189*t];
  for(let j=0;j<n;j++)for(let k=0;k<3;k++){
    const a=(k+1)/3,b=k/3;
    m.face(p(j,a),p(j+1,a),p(j+1,b),p(j,b),white,cell,
      [[j/n,1-a],[(j+1)/n,1-a],[(j+1)/n,1-b],[j/n,1-b]]);
  }
}

function winterRose(m,x,y,z,r,color,n=6){
  roundel(m,x,z,y,r*.57,.19,0xa33232,0,12);
  for(let i=0;i<n;i++){
    const t=TAU*i/n,u=x+r*.63*cos(t),h=y+r*.63*sin(t);
    roundel(m,u,z+.062,h,r*.414,.126,i%2?tint(color,.88):color,0,8);
  }
  roundel(m,x,z+.151,y,r*.409,.131,0xe4b255,0,10);
  roundel(m,x,z+.235,y,r*.189,.054,color,0,8);
}
function flowerFrame(m){
  // Steel outline behind the rose panel above the high corner.
  m.frame(-29.22,1.92,.638,()=>{
    const y=29.56;
    m.box(0,0,18.04,.138,y+.42,y+.592,steel);
    m.box(0,0,18.04,.146,y+3.54,y+3.7,steel);
    for(let i=-3;i<=3;i++){
      m.box(i*2.98,0,.11,.136,28.14,y+3.7,dark);
      m.beam([i*2.98,28.21,-2.26],[i*2.98,y+3.66,0],.105,steel);
    }
    if(!m.near){
      panel(m,0,.19,10.4,y+.83,y+3,0xc65b63);
      return;
    }
    m.rect(0,0,18,.28,y+3.67,28.11);
    for(let i=-23;i<=23;i++){
      m.box(i*.39,-.08,.036,.056,y+.53,y+3.53,0x535d55);
    }
    for(let i=-3;i<=3;i++){
      const x=i*1.33,h=y+2.57-.17*Math.abs(i);
      m.beam([x,y+.49,.08],[x,h,.24],.087,moss);
      for(const s of pair){
        const a=x+s*.68,b=y+1.16+(i%2)*.129;
        m.face([x,y+.79,.18],[a,b,.16],[a+s*.3,b+.55,.17],[x,b+.18,.19],s>0?moss:pine);
      }
      winterRose(m,x,h,.3,i===0?1.03:.769,i===0?0xb62924:0xe79295);
    }
    for(const s of pair){
      const a=[s*5.92,y+.54,.1],b=[s*5.31,y+3.55,.1],c=[s*4.64,y+4.02,.1];
      m.beam(a,b,.098,shade);m.beam(b,c,.1,shade);m.beam(c,[0,c[1],.1],.1,shade);
    }
  });
}

function elbow(m){
  for(let i=0;i<curve.length-1;i++){
    const h=i<3?25.1:i<11?28:23.54;
    solidWing(m,i,curve[i],curve[i+1],h);
    edge(m,curve[i][0],curve[i+1][0],w=>{
      bay(m,w,i);
      if(i===5||i===6){
        if(m.near)banner(m,i===5?1.29:-1.28,1.906,26.22,1.987,19.17,i===5?6:7);
        else panel(m,i===5?1.29:-1.28,1.89,1.98,7,26,i===5?0xab2433:0xad2f3b);
      }
    });
    // Close the wedge at angled joints so the concrete balustrade reads
    // as one continuous strip even when looking up from the pavement.
    if(i<=3 || i>=9)continue;
    const [x,z]=curve[i][0];
    const corner=(a,b,y,r)=>{
      const [u,v]=curve[a][0],[p,q]=curve[b][0],l=hypot(p-u,q-v);
      return [x-(q-v)*r/l,y,z+(p-u)*r/l];
    };
    for(let j=0;j<=8;j++){
      const h=4.8+2.9*j-.17,t=h+(j<8?1.28:1.69);
      const p=(y,r)=>corner(i-1,i,y,r),q=(y,r)=>corner(i,i+1,y,r);
      m.face(p(h,1.56),q(h,1.56),q(t,1.56),p(t,1.56),plaster);
      if(m.near){
        m.tri([x,h,z],p(h,1.56),q(h,1.56),shade);
        m.face(p(t,1.21),q(t,1.21),q(t,1.56),p(t,1.56),sill);
      }
    }
  }
  spine(m,-43.34,-14.74,1.376);
  spine(m,-6.6,11.6,-.01);
  flowerFrame(m);
  m.box(39.13,-1.25,10.82,21.29,-.51,24.98,plaster,m.near?3:0,3.15,3.1,floor);
  m.loft(39.13,-1.25,10.82,21.29,24.98,-.51);
  m.box(-26.36,-33.77,9.26,11.17,-.33,25.05,plaster,m.near?3:0,3.34,3.17,floor);
  m.loft(-26.36,-33.77,9.26,11.17,25.05,-.33);
  if(!m.near)return;
  m.box(-8.29,5.34,4.62,3.51,28,30.39,plaster,0,1,1,base);
  m.loft(-8.29,5.34,4.62,3.51,30.39,28);
  m.box(26.18,1.58,3.11,3.34,23.54,26.32,plaster);
  m.loft(26.18,1.58,3.11,3.34,26.32,23.54);
  for(let i=0;i<5;i++)dish(m,11.92+i*5.42,4.99+i%2*1.92,23.54,i*2.58);
  m.box(-40.3,-33.94,2.18,1.62,25.09,26.22,base);
  m.rect(-40.3,-33.94,2.18,1.62,26.86,25.09);
  m.box(-39.84,-34.29,1.63,.93,26.19,26.86,brick);
}

// The broad pavement follows the street. An open route leads down
// the right-hand side of the shop steps to the planted corner.
function plaza(m){
  // Follow the kerb back to the shop walls. Small repeating slabs
  // share a grid across the forecourt, beneath both flights of steps.
  ground(m,-.47,22.92,96.7,48.9,.055,0xaaa69c,5);
  ground(m,-49.23,1.73,4.82,50.86,.055,0xaaa69c,5);
  ground(m,-43.93,-12.97,5.82,23,.055,0xaaa69c,5);
  if(!m.near)return;
  ground(m,-15.31,21.52,25.08,2.01,.068,0x928675,5);
  ground(m,-15.31,21.52,16.52,1.72,.082,0xa69d86,5);
  for(const s of pair){
    const x=18.71+s*11.89;
    m.box(x,25.43,17.11,6.43,-.44,.314,base,5,1.72,.33);
    m.turf(()=>ground(m,x,25.43,16.65,6,.353,0x688345));
    m.rect(x,25.43,17.11,6.43,.348);
    for(let j=0;j<4;j++)shrub(m,x-5.72+3.54*j,25.47,.34,1.24+.274*sin(j+3),x+j);
    const u=x+6.66;
    m.disc(u,25.36,.128,.28,3.74,0x655040,6);
    m.foliage(()=>{
      for(let j=0;j<4;j++)m.ring(u+.39*cos(j),25.36+.45*sin(j),1.38,1.42,3.2+j*.57,
        1.63,1.32,4.39+j*.63,tint(pine,.88+j*.082),8,tint(moss,1.2));
    });
  }
  // Banded flower pots in front of the shop, and low verge rails.
  for(const s of pair){
    const u=-15.16+s*10.72;
    for(let i=0;i<2;i++){
      const x=u+i*.75,z=21.11+i*.64;
      m.ring(x,z,.426,.43,.01,.324,.331,1.27,0x517b61,12);
      m.disc(x,z,.392,.49,.89,rim,12);
      m.ring(x,z,.344,.356,1.19,.636,.636,1.69,pearl,12,shade);
      m.rect(x,z,1.06,1.12,1.69);
      for(let k=0;k<4;k++){
        const a=x+.29*cos(k*PI/2),b=z+.29*sin(k*PI/2);
        m.ring(a,b,.17,.15,1.63,.267,.268,1.99,0x465c2a,6,0xdda960);
        m.disc(a,b,.117,1.99,2.11,k%2?0xc64246:0xec8672,6);
      }
    }
  }
  for(const [x,w] of [[-36,11],[-10,18],[23,35]]){
    m.frame(x,44.81,-.04,()=>{
      m.box(0,0,w,.078,.77,.84,steel);
      m.box(0,0,w,.07,.26,.32,steel);
      m.rect(0,0,w,.13,.85);
      const n=Math.round(w/1.75);
      for(let i=0;i<=n;i++){
        const x=(i/n-.5)*w;
        m.box(x,0,.079,.085,.02,.87,steel);
        if(i<n)roundel(m,x+.77,.017,.54,.116,.04,brass,0,6);
      }
    });
  }
  for(const x of [-32.15,-6.47,24.81])lamp(m,x,42.41);
  lamp(m,-48.97,-2.53,PI/2);
  lamp(m,-51.23,-26.61,PI/2);
}

export function hamhungCorner(m){
  elbow(m);
  plaza(m);
}

// Pale green access gallery behind the side road, with pink reveals,
// a screened staircase at the corner and an unbroken shallow roof.
export function hamhungGallery(m){
  const bay=73.13/16,mint=0xb6d6c0,teal=0x71998a,rose=0xe4a295;
  const front=6.94;
  m.box(-.3,-1.03,73.2,12.16,-.65,15.87,mint,0,1,1,0x887866);
  m.rect(-.3,-1.03,73.2,12.16,15.87);
  m.box(-.33,front,73.78,.49,15.21,16.42,mint);
  m.box(-.33,0,74.65,15.52,16.01,16.41,0x95826a,0,1,1,0x9b7359);
  m.loft(-.33,0,74.77,15.81,16.57,16.01);
  m.loft(-.34,-.58,73.98,15.05,16.79,16.54);
  m.box(-.33,-.1,74.77,15.81,16.39,16.57,sill,0,1,1,0x998467);
  m.box(-.34,-.58,73.98,15.05,16.54,16.79,0x816046);
  ground(m,-.48,13.52,77.15,13.16,.052,0xb4ac97,5);
  for(let k=0;k<5;k++){
    const y=.16+k*3.08;
    m.box(-.31,6.03,73.63,2.24,y-.17,k?y+.11:.196,mint);
    if(k)m.box(-.31,6.99,73.64,.26,y+.08,y+1.12,mint);
    if(!m.near){
      panel(m,-.3,6.71,73.39,y+.13,y+2.9,0x785c53);
      continue;
    }
    if(k)m.box(-.31,6.99,73.64,.35,y+1.063,y+1.22,sill);
    if(k===0){
      m.tread(-.31,6.03,73.63,2.24,.196);
      m.box(-.31,6.03,73.66,2.24,-.09,.183,base);
    }else{
      m.loft(-.31,6.03,73.63,2.24,y+.11,y-.17);
    }
    for(let i=0;i<16;i++){
      const x=-.35+(i-7.5)*bay;
      panel(m,x,5.125,bay-.04,y+.12,y+2.99,rose);
      panel(m,x-.72,5.21,1.95,y+1.13,y+2.62,white,(i*3+k*7+i*k)%11<2?14:15);
      panel(m,x+1.2,5.2,1.14,y+.13,y+2.68,white,12);
      if(k===0&&[3,7,11].includes(i)){
        m.box(x+.97,5.19,.085,.126,y+1.11,y+1.33,brass);
        continue;
      }
      if(k===0)m.rect(x,6.99,bay+.022,.32,1.31);
      if(k===0)m.box(x,6.99,bay+.022,.32,.174,1.39,mint);
      if(k>0&&((i+7*k)%5===1||i===2))plant(m,x-.81,7.01,y+1.218,.125,i+k);
    }
  }
  for(let i=0;i<=16;i++){
    const u=-.35+(i-8)*bay;
    m.box(u,6.12,.271,1.88,.06,15.49,i%4?mint:teal);
    if(m.near){
      m.box(u,7.11,.327,.35,.11,15.89,mint);
      m.rect(u,6.13,.286,1.91,15.88);
      if(i%4===1)drain(m,u+.17,7.36,15.91,teal);
    }
  }
  // A common wind screen turns the near end of the gallery.
  m.box(34.63,6.18,3.41,2.1,-.07,15.63,teal);
  m.rect(34.63,6.18,3.41,2.1,15.63);
  if(!m.near)return;
  m.frame(-.33,-7.16,PI,()=>patch(m,0,0,70.98,.65,15.45,white,3,22,5));
  for(let i=0;i<4;i++){
    const x=-29.01+i*18.05;
    m.box(x,.42,1.41,1.13,16.76,17.21,shade);
    m.box(x,.42,1.62,1.35,17.2,17.36,base);
    m.rect(x,.42,1.62,1.35,17.36,16.76);
    if(i%2===0)dish(m,x+2.89,-2.14,16.75,.4+i);
  }
  step(m,34.63,7.96,3.22,1.46,.186,base);
  m.frame(34.63,7.27,0,()=>{
    patch(m,0,0,2.53,3.8,15.57,white,1,2,4);
    door(m,0,0,2.57,.186,2.61);
  });
  for(const s of pair)lamp(m,s*26.74,18.47,0);
}

// Slim blue frames and chain guards. The spokes use the two shallow
// cones of a tensioned wheel, with room between the tyres and mudguards.
function cycle(m,x,z,angle,paint){
  m.frame(x,z,angle,()=>{
    const black=0x242729,alloy=0xb9b5a6,y=.414;
    const p=(u,v,w=0)=>[u,y+v,w];
    for(const s of pair){
      const u=s*.537;
      const at=(j,r,w=0)=>p(u+r*cos(j*PI/9),r*sin(j*PI/9),w);
      for(let j=0;j<18;j++){
        m.beam(at(j,.342),at(j+1,.342),.047,black);
        m.face(at(j,.328),at(j+1,.328),at(j+1,.303),at(j,.303),alloy);
        const hub=p(u,0,j%2?.034:-.034);
        m.tri(hub,at(j,.314),at(j+.109,.314),steel);
        if(j<=8)m.face(at(j,.394,-.032),at(j+1,.394,-.032),at(j+1,.394,.032),at(j,.394,.032),paint);
      }
      m.beam(p(u,0,-.07),p(u,0,.07),.087,alloy,6);
      for(const t of pair)m.beam(p(u,0,.056*t),p(.396*s,.545,.034*t),.042,paint);
    }
    const cog=p(-.08,-.061),saddle=p(-.231,.519),neck=p(.403,.49);
    m.beam(cog,saddle,.066,paint);m.beam(cog,neck,.061,paint);
    m.beam(saddle,neck,.048,paint);m.beam(cog,p(-.537,0),.054,paint);
    m.beam(p(-.537,0),saddle,.04,paint);
    m.beam(p(.411,.453),p(.321,.831),.036,alloy);
    m.beam(p(.321,.831,-.292),p(.321,.831,.292),.038,steel);
    for(const t of pair){
      m.beam(p(.321,.831,.292*t),p(.143,.791,.292*t),.04,black);
      m.beam(p(-.08,-.061,.085*t),p(-.053,-.061+.145*t,.085*t),.034,alloy);
      m.box(-.053,.143*t,.11,.093,y-.085+.145*t,y-.035+.145*t,black);
    }
    roundel(m,-.08,.064,y-.061,.095,.039,alloy,0,10);
    m.beam(p(-.538,.008,.056),p(-.081,.024,.056),.069,paint);
    m.beam(saddle,p(-.219,.59),.068,alloy);
    m.box(-.219,0,.241,.171,y+.542,y+.63,black);
    m.box(-.53,0,.443,.284,y+.422,y+.467,steel);
    for(const s of pair)m.beam(p(-.537,0,s*.04),p(-.697,.43,s*.13),.031,alloy);
    m.beam(p(-.268,.039,0),p(-.354,-.36,.127),.031,black);
    m.rect(0,0,1.86,.54,y+.85);
  });
}

function streetFlat(m,x,w,green){
  const rise=green?3.05:3.39,n=green?5:4,h=rise*n+.13;
  const wall=green?0xa1b489:0xd1a153,ledges=green?pearl:0xebc679;
  m.frame(x,0,0,()=>{
    m.box(0,0,w,10.65,-.58,h,wall,0,1,1,0xae9982);
    m.rect(0,0,w,10.65,h);
    m.box(0,0,w+.46,11.14,h-.23,h+.46,sill);
    m.box(0,0,w+.07,10.69,h+.43,h+.88,ledges,0,1,1,0xaa895c);
    m.loft(0,0,w+.07,10.69,h+.88,h-.11);
    m.box(0,5.45,w,.31,-.09,.59,base);
    if(green)for(const q of [-10.65,-3.55,3.55,10.65]){
      m.tri([q-3.46,h+.7,5.35],[q+3.46,h+.7,5.35],[q,h+1.92,5.35],wall);
      for(const t of pair)m.beam([q+3.57*t,h+.76,5.35],[q,h+2.02,5.35],.37,pearl,6);
    }
    if(!m.near){
      for(let k=0;k<n;k++)panel(m,0,5.38,w*.81,.95+k*rise,2.52+k*rise,shade);
      return;
    }
    const bays=green?8:10;
    m.frame(0,-5.37,PI,()=>patch(m,0,0,w-.53,.41,h-.24,white,3,bays,n));
    for(let k=0;k<n;k++){
      const y=k*rise;
      for(let j=0;j<bays;j++){
        const u=(j+.5-bays/2)*w/bays,v=green&&j%2===0;
        if(green && k===0 && j%2===0){
          const a=u+w/bays*.54;
          m.box(a,5.51,.55,.46,.52,h+.89,pearl);
        }
        if(v){
          m.box(u,5.45,w/bays,.627,y+.11,y+rise+.122,sill);
          panel(m,u,5.83,1.726,y+.99,y+2.37,white,(j+k*5)%7<2?14:15);
          m.box(u,5.87,2.04,.328,y+.83,y+.99,lip);
        }else if(k===0&&(j===1||j===(green?bays-1:bays-2))){
          door(m,u,5.46,2.02,.286,2.53,cyan);
          stairs(m,u,5.533,2.54,.74,2,.36,.143);
        }else{
          const width=green?2.51:2.03;
          panel(m,u,5.42,width,y+1.03,y+2.537,white,(j*2+k*5+j*k)%13<3?14:green?15:11);
          m.box(u,5.47,width+.24,.376,y+.943,y+1.05,sill);
          if((j+k*7)%9===1)plant(m,u+.44,5.63,y+1.08,.114,j+k);
        }
      }
      if(!green){
        for(const s of pair)m.box(s*(w*.5-.37),5.352,.139,.226,y-.01,y+rise+.114,ledges);
        const pole=-w/2+2.18;
        if(k===1){
          m.beam([pole,y+.35,5.4],[pole-.59,y+2.86,6.57],.056,brass,6);
          banner(m,pole-.51,6.44,y+2.82,.778,2.04,7);
        }
      }
    }
    for(const s of pair){
      drain(m,s*(w/2-.46),5.56,h-.06);
      m.box(s*w*.31,1.61,3.49,3.46,h+.85,h+2.21,wall,0,1,1,sill);
      m.loft(s*w*.31,1.61,3.49,3.46,h+2.21,h+.74);
      if(green)dish(m,s*w*.221,3.91,h+.86,s*1.2);
      else{
        const x=s*w*.118;
        m.box(x,-.64,.92,.81,h+.864,h+1.83,brick);
        m.box(x,-.64,1.06,.96,h+1.829,h+1.94,sill);
        m.rect(x,-.64,.96,.92,h+1.94,h+.8);
      }
    }
  });
}
// A single high shop between the two housing blocks. The entrance in
// the station view has paired round columns and a recessed front door.
function studio(m){
  m.frame(-5.51,0,0,()=>{
    const pink=0xc1947f,sand=0xf2d6b3,stone=0x947360;
    m.box(0,-.83,14.16,8.78,-.35,6.59,pink,0,1,1,0x8e7059);
    m.loft(0,-.83,14.16,8.78,6.59,-.35);
    for(const s of pair)m.box(s*5.17,3.63,3.82,.46,-.29,.71,stone);
    m.box(0,3.58,14.25,.34,6.19,6.62,0xc6a180);
    m.box(0,3.61,14.38,.431,6.52,6.69,lip);
    m.box(0,4.814,6.89,2.69,4.21,4.69,pink);
    m.box(0,4.814,7.16,2.84,4.68,4.88,sand);
    m.loft(0,4.814,7.16,2.84,4.88,4.21);
    stairs(m,0,3.67,6.54,2.68,3,.313,.165);
    if(!m.near)return;
    door(m,0,3.743,2.14,.495,3.49,stone);
    for(const s of pair){
      m.box(1.69*s,3.649,.36,.43,.49,4.24,tint(pink,.86));
      for(const k of [1.89,2.88]){
        const x=k*s;
        m.box(x,5.758,.561,.556,.49,.698,stone);
        m.disc(x,5.758,.241,.68,4.12,pink,12);
        m.disc(x,5.758,.277,4.08,4.24,sand,12);
        m.rect(x,5.758,.553,.55,4.219,.486);
      }
      const u=4.866*s;
      m.box(u,3.62,2.55,.23,1.56,3.69,shade);
      panel(m,u,3.78,2.29,1.61,3.58,white,14);
      m.box(u,3.79,2.68,.46,1.49,1.67,sand);
      m.box(u,3.69,2.77,.42,3.61,3.773,pink);
      for(const h of [3.51,6.16])m.box(h*s,3.66,.224,.348,.68,5.97,0xc89c86);
      m.box(u,3.61,2.91,.27,5.33,5.62,tint(pink,.87));
      m.box(s*1.28,3.72,.11,.43,4.86,5.67,steel);
    }
    m.box(0,3.9,3.74,.24,4.91,5.81,0x987765);
    panel(m,0,4.06,3.63,4.945,5.78,white,9);
    for(let i=0;i<3;i++){
      const x=(i-1)*1.17;
      m.beam([x,4.85,5.82],[x,5.18,5.41],.055,dark);
      m.box(x,5.41,.436,.279,5.16,5.29,pearl);
    }
  });
}
export function hamhungShops(m){
  streetFlat(m,-26.76,28.4,true);
  streetFlat(m,21.18,39.22,false);
  studio(m);
  ground(m,0,10.28,83.21,13.65,.05,0xaca590,5);
  if(!m.near)return;
  for(let i=0;i<3;i++){
    const x=13.67+i*1.48;
    m.box(x,13.41,.07,.088,.04,.971,steel);
    cycle(m,x+.296,12.276,1.049,[0x486179,0x285346,0x703e3a][i]);
  }
  m.box(15.14,13.4,3.1,.086,.91,1.01,steel);
  m.rect(15.14,13.4,3.12,.091,1.01);
  for(const s of pair){
    lamp(m,s*31.43,22.91,.03);
    for(let j=0;j<4;j++)shrub(m,s*(5.61+j*6.23),17.96,.052,1.18,j);
  }
}
