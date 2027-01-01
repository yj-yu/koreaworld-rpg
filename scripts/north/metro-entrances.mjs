// Pyongyang Metro, four different street approaches. Measurements of the
// ground plans come from OSM. Heights and the unseen sides are estimates.
import { ShapeUtils, Vector2 } from 'three';
import { TEX, PI, TAU, cos, sin, hypot } from './model-kit.mjs';

const stone=0xbab7ae, white=0xebe9e1, metal=0x8e9698, aluminium=0xc1c6c5;
const dark=0x2a3236, blue=0x13508c, red=0xd03329, sign=TEX.ryomyong;
const sides=[-1,1];
const uv=(x,y)=>[(x-2.3)/251.4,1-(y-2.3)/251.4];

function label(m,x,z,w,y,t,u,v,r,b) {
  m.face([x-w/2,y,z],[x+w/2,y,z],[x+w/2,t,z],[x-w/2,t,z],0xffffff,sign,
    [uv(u,b),uv(r,b),uv(r,v),uv(u,v)]);
}

// Cylinders facing the street, with a true circular silhouette at both LODs.
function medallion(m,x,z,y,r,depth,edge,u,v,half,single=false) {
  const n=m.near?40:16;
  function p(a,w){return [x+r*cos(a),y+r*sin(a),z+w];}
  const q=a=>uv(u+half*cos(a),v-half*sin(a));
  for(let i=0;i<n;i++){
    const a=i*TAU/n,b=(i+1)*TAU/n;
    m.face(p(a,0),p(b,0),p(b,depth),p(a,depth),edge);
    for(const d of [0,depth]){
      const tex=t=>q(d?t:PI-t);
      if(!d && single)m.tri([x,y,z],p(a,0),p(b,0),edge);
      else m.tri([x,y,z+d],p(a,d),p(b,d),0xffffff,sign,[uv(u,v),tex(a),tex(b)]);
    }
  }
}
function emblem(m,x,z,y,s) {
  for(const side of sides) {
    const a=[x,y-.89*s,z],b=[x+side*.89*s,y-.08*s,z];
    m.beam(a,b,s*.28,blue);
    for(const k of sides)m.beam([a[0],a[1],z+k*.145*s],[b[0],b[1],z+k*.145*s],s*.182,red);
  }
  medallion(m,x,z-.103*s,y+.32*s,s*.68,s*.206,blue,43,105,38.2);
}
function paving(m,x,z,w,d,low,top,shade=stone,scale=1.45) {
  m.box(x,z,w,d,low,top-.035,shade);
  const l=x-w/2,r=x+w/2,a=z-d/2,b=z+d/2;
  m.wall([l,top,b],[r,top,b],[l,top,a],[r,top,a],shade,m.near?TEX.paving:0,w/scale,d/scale);
  for(const k of sides){
    const y=top-.04;
    m.face([l,y,z+k*d/2],[r,y,z+k*d/2],[r,top,z+k*d/2],[l,top,z+k*d/2],shade);
    m.face([x+k*w/2,y,a],[x+k*w/2,y,b],[x+k*w/2,top,b],[x+k*w/2,top,a],shade);
  }
  m.tread(x,z,w,d,top);
}
function flight(m,x,z,w,count,run,low,high) {
  for(let i=0;i<count;i++){
    const v=z+run*(i+.5),t=high-(high-low)*(i+1)/(count+1);
    m.box(x,v,w,run,low-.24,t,0xa5a296,0,1,1,0xc3c0b6);
    m.tread(x,v,w,run,t);
    if(m.near)m.box(x,v+run/2,w+.012,.043,t-.052,t,0xd2cfc5);
  }
}
function sill(m,x,z,w,b,t,cols=2,doors=false) {
  m.box(x,z,w,.13,b,t,aluminium);
  for(let i=0;i<cols;i++){
    const u=x-w/2+(i+.5)*w/cols,span=w/cols-.084;
    m.box(u,z+.076,span,.05,b+.07,t-.092,doors?dark:0x506064,TEX.glass,span,3.4);
    if(!m.near)continue;
    if(doors){
      m.box(u,z+.129,span,.065,b+.02,b+.41,metal);
      m.box(u,z+.11,span,.063,b+2.31,b+2.415,aluminium);
      m.box(u+(i%2?-1:1)*(span/2-.16),z+.19,.05,.07,b+.82,b+1.4,white);
      if(i===0||i===cols-1)label(m,u,z+.125,Math.min(span*.78,.72),b+1.16,b+2.18,i?213:175,155,i?245:207,201);
    }else {
      m.box(u,z+.11,span,.05,t-.68,t-.62,aluminium);
      m.box(u,z+.14,span+.15,.22,b-.07,b+.035,white);
    }
  }
}
function grille(m,x,z,b,w,h) {
  m.box(x,z,w,.14,b,b+h,white);
  m.box(x,z+.085,w-.12,.07,b+.064,b+h-.064,0x69493e);
  if(m.near)for(let j=0;j<7;j++)m.box(x,z+.137,w-.12,.07,b+.076+h*j*.12,b+.114+h*j*.12,0xc4a08a);
}
function light(m,x,z,b) {
  m.box(x,z,.22,.17,b,b+.5,metal);
  m.box(x,z+.114,.168,.206,b+.06,b+.47,0xfff4d6);
  m.box(x,z+.08,.3,.32,b+.47,b+.56,dark);
}
function barrier(m,x,z,w,base) {
  m.box(x,z,w,.08,base+.9,base+1,0x2d7dab);
  m.rect(x,z,w,.14,base+1);
  const n=m.near?Math.ceil(w/.19):3;
  for(let i=0;i<=n;i++)m.box(x+w*(i/n-.5),z,.054,.064,base,base+.92,0x2576a9);
}

const hex=[[10.3,18.1],[21,-1.1],[9.4,-20.2],[5.4,-20.2],[3.3,-16.4],[-10.8,-16.4],
  [-16.3,-6.5],[-20.4,-6.5],[-23.4,-1.1],[-11.9,18.1]];
function edges(m,shape,fn) {
  shape.forEach(([x,z],i)=>{
    const [u,v]=shape[(i+1)%shape.length];
    m.frame((x+u)/2,(z+v)/2,Math.atan2(v-z,u-x),()=>fn(hypot(u-x,v-z),i));
  });
}
function shell(m,shape,b,t,shade,roof=shade) {
  const points=shape.map(([x,z])=>[x,t,z]);
  for(const [i,j,k] of ShapeUtils.triangulateShape(shape.map(([x,z])=>new Vector2(x,z)),[])) {
    m.tri(points[i],points[j],points[k],roof);
    if(b>0)m.tri(...[i,j,k].map(a=>[shape[a][0],b,shape[a][1]]),shade);
  }
  edges(m,shape,w=>m.wall([-w/2,b,0],[w/2,b,0],[-w/2,t,0],[w/2,t,0],shade,m.near?TEX.panel:0,w/.584,(t-b)/.327));
}

function kaesonFront(m,z,b) {
  for(const s of sides) {
    sill(m,s*4.42,z,2.17,b,b+3.68,2,true);
    sill(m,s*8.8,z,1.06,b+1.02,b+3.78,1);
    grille(m,s*.77,z,b+4.22,1.47,.63);
    light(m,s*2.83,z+.12,b+2.8);
    barrier(m,s*3.63,z+1.63,2.63,b);
  }
  sill(m,0,z,4.51,b,b+3.68,4,true);
  m.box(0,z+.067,11.43,.236,b+3.68,b+3.91,white);
  stationName(m,z+1.266,b);
}
function stationName(m,z,b) {
  for(let j=0;j<3;j++){
    const x=(j-1)*3.53;
    m.box(x,z,1.67,.23,b+5.57,b+6.95,metal);
    label(m,x,z+.144,1.61,b+5.58,b+6.93,5+j*56,5,56+j*56,57);
  }
  m.box(0,z-.526,.128,.134,b+6.6,b+8.14,blue);
  emblem(m,0,z-.516,b+7.99,.522);
}

function conifer(m,x,z,y,h,k) {
  const n=m.near?9:5;
  m.disc(x,z,.16,y-.28,y+h*.71,0x574e40,7);
  m.rect(x,z,.35,.35,y+h*.6);
  for(let i=0;i<n;i++){
    const a=i/n,b=Math.min(1,a+.363);
    const r=h*(1-a)*(.202+.048*sin(28*i+k));
    m.ring(x+sin(i+k)*.12,z,r,r*.9,y+h*(.18+a*.74),.064,.053,y+h*b,
      [0x395e40,0x456949,0x365d43,0x527651][(i+k)%4],m.near?9:6,null,i*.4);
  }
}

export function kaesonMetro(m) {
  // The basement rises towards the rear court. The stair and the second
  // entrance face opposite sides of the chamfered hall.
  const b=2.04, upper=[[6.72,13.34],[13.38,-.55],[5.74,-12.7],[-8.4,-12.7],[-14.06,-.55],[-6.57,13.34]];
  shell(m,hex,-.52,b+.58,0xb5a993);
  shell(m,hex,b+.58,b+5.42,0xe0e3e0);
  m.block(hex,b+6.5);
  const roof=hex.map(([x,z])=>[x*1.067,z*1.065]);
  shell(m,roof,b+5.39,b+6.44,0xd6d8d6,0x9b9f9a);
  shell(m,upper,b+6.44,b+9.72,0xe3e5e7);
  shell(m,upper.map(([x,z])=>[x*1.076,z*1.085]),b+9.72,b+10.36,white,0x858888);
  m.block(upper,b+10.36);
  edges(m,hex,(w,i)=>{
    if(i===9||i===4)return;
    const n=Math.floor((w-2)/2.34);
    for(let j=0;j<n;j++){
      const x=(j+.5-n/2)*2.34;
      sill(m,x,0,.83,b+2.88,b+4.49,1);
      if(j%3!==1)sill(m,x,0,.82,b+.89,b+2.19,1);
    }
    if(m.near){
      m.box(-w/2+.36,.18,.104,.133,b,b+5.47,metal);
      m.box(0,.036,w,.13,b+4.91,b+5.01,white);
    }
  });
  edges(m,upper,w=>{
    const n=Math.floor(w/2.3);
    for(let j=0;j<n;j++)sill(m,(j+.5-n/2)*2.27,0,1.33,b+6.92,b+9.33);
  });
  edges(m,roof,w=>{
    m.box(0,0,w+.072,.126,b+6.32,b+6.47,white);
    m.box(0,0,w+.08,.097,b+7.13,b+7.22,metal);
    if(!m.near)return;
    for(let j=.48;j<w;j+=1.31)m.box(j-w/2,0,.071,.114,b+6.43,b+7.14,metal);
    m.box(0,0,w,.06,b+6.93,b+6.99,aluminium);
    for(let j=1;j<w;j+=2.27)m.box(j-w/2,-.62,.386,.338,b+5.31,b+5.405,0x676662);
  });
  m.frame(-.8,0,0,()=>kaesonFront(m,18.1,b));
  // A clock looks out over each of the two photographed approaches.
  // Hand positions are computed by stationClock in pyongyang.js.
  for(const s of sides)m.frame(0,s>0?13.34:-12.7,s>0?0:PI,()=>{
    m.box(0,0,.21,.24,12.12,13.72,metal);
    medallion(m,0,-.15,13.61,1.15,.3,dark,211,46,39.5,true);
  });
  m.frame(-3.75,-16.4,PI,()=>{
    stationName(m,1.195,b);
    sill(m,0,0,4.21,b,b+3.65,4,true);
    for(const s of sides){
      sill(m,s*4.12,0,2.12,b,b+3.65,2,true);
      light(m,s*2.74,.16,b+2.91);
      grille(m,s*.76,0,b+4.16,1.37,.72);
    }
    paving(m,0,2.3,13.87,4.6,-.4,b,0xc6c0b4);
    flight(m,0,4.6,13.87,11,.39,0,b);
  });
  paving(m,-.8,24.8,22.2,13.4,-.31,b,0xb9b6ac);
  flight(m,2.14,31.5,14.34,11,.444,0,b);
  for(const s of sides){
    const x=2.14+7.33*s;
    m.beam([x,b+.18,31.31],[x,.19,36.59],.31,0x938f82);
    for(let i=0;i<11;i++){
      const y=b*(11-i)/12;
      m.box(x,31.71+.444*i,.314,.46,-.02,y,0x9a9a8e);
      m.rect(x,31.71+.444*i,.314,.46,y+.18);
    }
    m.box(-.8+11.01*s,24.91,.2,13.67,b,b+.21,0xbebdb2);
    m.rect(-.8+11.01*s,24.91,.2,13.67,b+.21);
  }
  for(const [i,x] of [-13.5,-15.9,-12.6,12.4,15.54,14.94].entries())
    conifer(m,x,21.65+(i%3)*4.49,0,6.45+2*cos(i),i);
}

function lintel(m,x,z,y,w) {
  const cream=0xdad3c6;
  m.box(x,z,w,.21,y,y+1.43,cream);
  if(!m.near)return;
  for(const s of sides){
    m.box(x,z+.133,w,.065,y+(s>0?1.32:.034),y+(s>0?1.393:.106),white);
    // Radial petals and the two carved sprays over the transom.
    for(let i=0;i<3;i++){
      const a=.31+i*.46;
      const other=[x+s*.54*cos(a),y+.68+.43*sin(a),z+.173];
      m.beam([x,y+.43,z+.138],other,.098,white,5);
      m.beam(other,[x+s*.12,y+.6,z+.15],.082,0xbeb6a3);
      const dx=x+s*(.64+i*.318);
      m.beam([dx,y+.44,z+.156],[dx+s*.32,y+.84-i*.073,z+.156],.118,white);
    }
    m.beam([x,y+.27,z+.19],[x+s*w*.38,y+.47,z+.2],.063,0xb9b3a7);
  }
}
function niche(m,x,z,y) {
  m.box(x,z,2.59,.132,y,y+4.53,0xc2b9a8);
  m.box(x,z+.091,2.24,.16,y+.05,y+4.47,0xddd6cb);
  m.box(x,z+.145,1.87,.173,y+.1,y+4.34,0xd1cabd);
  for(const s of sides) {
    m.box(x+s*1.172,z+.237,.19,.164,y+.019,y+4.48,white);
    if(m.near)for(let i=0;i<15;i++)m.box(x+s*1.186,z+.33,.16,.084,y+.2+i*.284,y+.39+i*.284,stone);
  }
  for(let j=0;j<16;j++){
    const p=i=>[x+1.18*cos(i*PI/16),y+4.44+1.18*sin(i*PI/16),z+.249];
    m.tri([x,y+4.44,z+.19],p(j),p(j+1),0xd4cdbf);
    m.beam(p(j),p(j+1),.179,j%2?white:0xddd8cc);
  }
}

export function puhungMetro(m) {
  const face=15.89, base=.8, top=9.21, x0=-.88;
  // The service wing is set in from the south wall. Keep the eastern
  // abutting building, which has its own footprint and elevation.
  m.box(-.2,-1.23,42.96,34.24,-.3,top,0xe0dbd3,TEX.panel,1.57,1.02);
  m.rect(-.2,-1.23,42.96,34.24,top);
  m.box(-1.81,-19.87,27.94,3.52,-.3,8.28,0xd8d2c4,TEX.panel,1.41,.97);
  m.rect(-1.81,-19.87,27.94,3.52,8.29);
  m.box(-.21,-1.28,43.51,34.89,9.12,9.67,0xd7d0c1);
  m.box(-.21,-1.28,43.68,35.08,9.66,9.84,0x9c9b94);
  m.box(-.21,-.22,24.72,18.13,9.79,11.16,0xbab8b2);
  m.box(-.21,-.22,25.41,18.65,11.14,11.43,0xd1d0cd);
  m.rect(-.21,-.22,25.41,18.65,11.43);
  for(const s of sides){
    m.frame(-.2+21.48*s,-1.16,-s*PI/2,()=>{
      for(let i=-4;i<=4;i++){
        const x=i*3.34;
        if(s===1 && x<-8)continue;
        sill(m,x,0,1.63,2.41,6.48,2);
        if(m.near)grille(m,x,.01,7.1,1.63,.77);
      }
    });
    m.frame(-.2,s*9.065-.22,s===1?0:PI,()=>{
      for(let i=-4;i<=4;i++)grille(m,i*2.55,0,10.01,2.23,.83);
    });
  }
  m.frame(-1.81,-21.63,PI,()=>{
    sill(m,0,0,3.64,.16,3.51,4,true);
    for(const s of sides)for(let j=0;j<3;j++)sill(m,s*(3.95+j*3.26),0,1.81,2.01,5.22);
    m.box(0,1.16,5.4,2.72,3.71,4,0xc1bdae);
    m.rect(0,1.16,5.4,2.72,4,3.71);
  });
  // Six projecting marble piers with recessed overhead lighting.
  m.frame(x0,face,0,()=>{
    paving(m,0,2.91,34.18,5.82,-.18,base,0xb6ada4);
    flight(m,0,5.82,25.36,4,.364,0,base);
    for(const s of sides){
      m.box(s*14.95,6.41,4.54,1.37,-.24,1.08,0xbdb7a8,TEX.stone,1.4,.5,0xe1dbce);
      m.rect(s*14.95,6.41,4.54,1.37,1.08);
      niche(m,s*12.25,.02,base);
      niche(m,s*15.47,.02,base);
    }
    for(let j=-2;j<=2;j++){
      const x=j*4.38;
      sill(m,x,0,3.77,base,base+3.78,4,true);
      lintel(m,x,.029,base+3.81,3.83);
      m.box(x,2.49,3.65,4.98,7.73,8.03,0xe3dcd0);
      if(m.near) {
        m.box(x,2.42,.22,2.78,7.63,7.74,white);
        for(const side of sides)m.box(x+side*1.62,2.41,.139,4.91,7.61,7.74,0xc4bfb4);
      }
    }
    for(let i=-2.5;i<=2.5;i++){
      const x=i*4.38;
      m.box(x,4.69,.802,.98,base,9.64,0xe7e1d6,m.near?TEX.panel:0,1.19,1.33);
      m.rect(x,4.69,.802,.98,9.64);
      m.box(x,4.69,.924,1.09,base,base+.41,0xc3bcaf);
      m.box(x,.093,.632,.23,base,7.77,0xebe4d8);
      light(m,x,.26,3.45);
    }
    m.box(0,2.41,34.16,5.33,8.14,9.66,0xddd7cb,TEX.panel,1.35,1.54);
    m.box(0,2.63,34.56,5.8,9.53,9.91,0xe1dcd1);
    m.box(0,2.61,34.72,5.98,9.88,10.019,0xb1afa9);
    m.rect(0,2.6,34.72,5.98,10.01,7.57);
    for(const s of sides){
      m.box(s*16.88,2.42,.473,4.95,base,8.19,0xddd8cb);
      m.rect(s*16.88,2.42,.473,4.95,8.19);
    }
  });
}

function rail(m,x,z,y,end,t) {
  m.beam([x,y+.97,z],[x,t+.97,end],.079,aluminium,m.near?8:4);
  if(m.near)m.beam([x,y+.49,z],[x,t+.49,end],.042,metal);
  const n=Math.ceil(Math.abs(end-z)/1.31);
  for(let j=0;j<=n;j++) {
    const k=j/n,v=z+(end-z)*k,b=y+(t-y)*k;
    m.box(x,v,.067,.082,b-.12,b+.975,aluminium);
  }
}

function yonggwangStair(m,depth,poster) {
  // Two curb cuts, both ending at a shadowed first landing. The apron
  // surrounding them covers the relieved ground triangles below the walk.
  const span=4.56,b=.06,low=-2.76,run=.364,n=16,foot=depth-run*n;
  const stoneWall=0x989487;
  paving(m,0,foot/2,span,foot,-4.13,low,0x656665);
  m.frame(0,depth,PI,()=>flight(m,0,0,span,n,run,low,b));
  m.box(0,-.103,span,.21,-3.19,b,0x272c30);
  // A narrow beam with inset soffit and the glazed barrier in deep shade.
  m.box(0,.194,span,.423,-.49,b,0x8b8981);
  m.box(0,.062,span,.21,-.588,-.46,0x575651);
  m.rect(0,.18,span,.45,b,-.54);
  m.rect(0,-.104,span,.21,b);
  m.box(0,.041,span-.074,.08,-2.45,-.728,0x121a21);
  if(m.near)for(let j=-2;j<=2;j++)m.box(j*.835,.107,.05,.08,low,-.64,0x303c42);
  for(const s of sides){
    const x=s*(span/2+.18);
    m.box(x,depth*.5,.405,depth+.4,-3.42,.46,stoneWall,TEX.panel,1,.61);
    m.box(x,depth*.5,.467,depth+.46,.432,.542,0xc1bdb3);
    m.rect(x,depth*.5,.46,depth+.42,1.12);
    rail(m,x-.055*s,0,.13,depth,.13);
    rail(m,x-.423*s,.52,low,foot,low);
    rail(m,x-.423*s,foot,low,depth,b);
    if(m.near) {
      for(let j=0;j<=4;j++)m.box(x-s*.209,depth/2,.055,depth,.4-.53*j,.443-.53*j,0x9a968a);
      m.box(x-.32*s,1.122,.24,1.07,-.79,-.66,0xb5b4a3);
    }
  }
  m.box(0,-.114,5.39,.402,b,.53,stoneWall);
  m.rect(0,-.114,5.39,.402,1.18);
  m.frame(0,-.118,PI/2,()=>rail(m,0,-2.4,.13,2.4,.13));
  if(poster) {
    m.box(0,-.18,.177,.17,.46,3.19,metal);
    m.box(0,-.16,2.48,.22,1.163,4.634,metal);
    m.rect(0,-.16,2.49,.22,4.636,1.16);
    label(m,0,-.02,2.31,1.25,4.54,91,68,163,171);
  }
  // Blue post, route emblem with a red Ji and the green street bin.
  const px=3.621;
  m.box(px,depth-.94,1.19,.76,b,.49,blue);
  m.box(px,depth-.94,.27,.28,.47,3.61,blue);
  m.rect(px,depth-.94,1.19,.76,3.52);
  emblem(m,px,depth-.94,3.77,.95);
  if(!m.near)return;
  m.box(px,depth+.52,.728,.491,b,.947,0x316545);
  m.box(px,depth+.52,.798,.542,.93,1.075,0x447358);
  m.box(px,depth+.52,.56,.36,1.065,1.091,0x162c28);
  m.rect(px,depth+.52,.79,.54,1.08);
  for(const s of sides){
    m.box(px+s*.354,depth+.52,.082,.459,.95,1.29,0x34674f);
    m.box(px,depth+.52+s*.261,.271,.054,.54,.679,0xd2cab4);
  }
  m.box(px,depth+.52,.797,.585,1.27,1.34,0x316545);
}
export function yonggwangMetro(m) {
  const u=.75,w=2.28,t=.06,slab=(x,z,dx,dz)=>paving(m,x,z,dx,dz,-4.48,t,0xa6a39b,2.22);
  slab(u+11.85,-2.15,19.14,61.3);
  // Leave room for the neighbouring corner building on the west.
  slab(u-11.85,-20.4,19.14,24.8);
  slab(-6.015,10.25,8.97,36.5);
  slab(u,21.9,2*w,13.2);
  slab(u,-25.25,2*w,15.1);
  slab(u,-3.85,2*w,12.5);
  m.frame(u,2.4,0,()=>yonggwangStair(m,12.9,true));
  m.frame(u,-10.1,PI,()=>yonggwangStair(m,7.6,false));
  for(let i=0;i<5;i++){
    const z=15-i*8.31;
    m.box(11.77,z,3.4,5.1,t,.238,0xb4b0a2);
    m.box(11.77,z,3.11,4.86,.22,.271,0x72794d);
    m.tread(11.77,z,3.4,5.1,.261);
    conifer(m,11.77,z,.23,6.1+cos(i),i+1);
  }
}

// Hwanggumbol at the junction of Ponghwa and Kyonghung streets. The
// three projections, curved outer walls and upper hexagon follow OSM
// 42384648 and 1106628849 in a local frame turned 22.41 degrees.
// The doors sit behind the front edge of the free-standing portico.
const drum=[
  [-8.39,16.34],[7.7,16.27],[9.41,15.49],[12.89,12.75],[15.61,9.29],
  [17.43,5.29],[18.22,1],[18.1,-.93],[23.06,-3.71],[15.29,-17.44],
  [10.36,-14.67],[7.43,-16.36],[3.21,-17.59],[-1.21,-17.78],[-5.55,-16.92],
  [-9.59,-15.06],[-9.93,-14.8],[-15.01,-17.74],[-23.33,-4.06],
  [-18.3,-1.15],[-18.4,-.57],[-18.14,3.76],[-16.82,7.89],[-14.53,11.58],[-11.4,14.61],
];
const lantern=[[-8.32,13.68],[7.78,13.73],[16.09,.04],[8.32,-13.69],[-7.78,-13.72],[-16.1,-.04]];
const silverGrey=0xcaced0,porcelain=0xf1efe8,shadow=0x50585d,teal=0x174c48;

// A narrow strip flush with a wall. With a solid backing these do not
// need a rear face or four separate edges in the packed vertex stream.
function flatBar(m,x,z,w,b,t,color) {
  m.face([x-w/2,b,z],[x+w/2,b,z],[x+w/2,t,z],[x-w/2,t,z],color);
}

// A single recessed arch, with a bevel and a fanlight divided by a
// mullion. Work in the plane of a face of the hexagon.
function archedPane(m,x,z){
  const r=1.25,spring=7.49,b=6.54;
  const n=m.near?9:5;
  const point=(j,r,d)=>[x+r*cos(PI*j/n),spring+r*sin(PI*j/n),z+d];
  const pane=0x314b56,reveal=0x929496;
  m.face([x-r,b,z],[x+r,b,z],[x+r,spring,z],[x-r,spring,z],pane);
  for(let j=0;j<n;j++){
    m.tri([x,spring,z],point(j,r,0),point(j+1,r,0),0x44616c);
    if(!m.near)continue;
    m.face(point(j,r,0),point(j+1,r,0),point(j+1,r+.101,.075),point(j,r+.101,.075),reveal);
    m.face(point(j,r+.101,.075),point(j+1,r+.101,.075),point(j+1,r+.157,.071),point(j,r+.157,.071),porcelain);
  }
  if(!m.near)return;
  for(const d of sides)flatBar(m,x+d*(r+.052),z+.078,.101,b,spring,reveal);
  flatBar(m,x,z+.068,2*r,spring-.055,spring+.045,aluminium);
  flatBar(m,x,z+.097,.083,b,spring+r,aluminium);
  m.box(x,z+.096,r*2+.21,.21,b-.093,b+.01,porcelain);
}

// Hand-cut lettering on four separate panels. The centres of the two
// round consonants remain open. Distances in the letter grid run downwards.
function hwangName(m){
  const signs=[
    [[9,1,20,1],[4,5,24,5],[14,10,4],[14,14,14,18],[4,18,23,18],[27,2,27,18],[27,10,31,10],[16,25,5]],
    [[5,3,26,3,26,13],[2,15,29,15],[6,20,25,20,25,30,6,30,6,20]],
    [[2,2,2,14,16,14,16,2],[2,8,16,8],[17,8,26,8],[26,1,26,15],[6,18,26,18,26,23,6,23,6,29,27,29]],
    [[9,9,6.6],[17,6,26,6],[17,12,26,12],[26,2,26,16],[5,20,26,20,26,30]],
  ];
  for(const [index,strokes] of signs.entries()){
    const x=-.37+2.067*(index-1.5),y=6.36;
    m.box(x,18.12,1.26,.135,y-.53,y+.54,shadow);
    m.box(x,18.2,1.194,.064,y-.478,y+.493,porcelain);
    const project=(u,v)=>[x+(u-16)*.028,y+(.5+15-v)*.028,18.266];
    const red=0xc4271e;
    for(const p of strokes){
      if(p.length===3){
        const [u,v,r]=p;
        const n=m.near?14:7;
        const pt=(j,d)=>project(u+d*cos(TAU*j/n),v+d*sin(TAU*j/n));
        for(let j=0;j<n;j++)m.face(pt(j,r+1.57),pt(j+1,r+1.57),pt(j+1,r-1.57),pt(j,r-1.57),red);
      }else{
        for(let j=2;j<p.length;j+=2){
          const i=Math.min(p[j-2],p[j])-1.47,k=Math.min(p[j-1],p[j+1])-1.47;
          const a=Math.max(p[j-2],p[j])+1.47,b=Math.max(p[j-1],p[j+1])+1.47;
          m.face(project(i,k),project(i,b),project(a,b),project(a,k),red);
        }
      }
    }
    if(m.near)m.box(x,18.1,.085,.105,y+.54,6.97,shadow);
  }
  m.box(-.37,17.97,.105,.13,6.79,7.72,teal);
  emblem(m,-.37,18.05,7.39,.518);
}


// Four tiled piers and a cantilevered slab. The main doors are just
// behind the arcade, leaving both ends of the porch open to pedestrians.
function hwangHall(m){
  // The first pair of risers leads to a pale, tiled doorstep under cover.
  paving(m,-.36,18.82,16.31,5.83,-.26,.3,0xc3bbac,1.55);
  flight(m,-.36,21.735,15.92,1,.46,0,.3);
  m.box(-.36,16.48,15.92,.29,.26,4.41,0x989997);
  m.rect(-.36,16.54,15.96,.59,4.41);
  for(let i=-1;i<=1;i++){
    const x=-.36+4.69*i;
    if(!m.near)flatBar(m,x,16.78,3.91,.31,3.52,dark);
    else{
      sill(m,x,16.724,3.91,.31,3.52,4,true);
      for(const d of sides)m.box(x+d*2.16,16.68,.33,.304,.3,4.16,porcelain);
      m.box(x,17.05,4.01,.97,3.57,3.71,silverGrey);
      light(m,x,16.99,3.78);
    }
  }
  for(let j=0;j<4;j++){
    const x=-.36+(j-1.5)*4.69,w=j===0||j===3?.89:.46;
    m.box(x,20.03,w,1.62,.27,4.38,silverGrey,m.near?TEX.panel:0,1,.61);
    m.rect(x,20.03,w,1.62,4.38);
    if(m.near){
      m.box(x,20.03,w+.098,1.73,.3,.66,metal);
      m.box(x,20.03,w+.15,1.735,3.91,4.12,porcelain);
    }
  }
  m.box(-.36,18.31,16.13,6.15,4.11,4.86,0xb6b7b8,m.near?TEX.panel:0,.91,.54);
  m.rect(-.36,18.31,16.13,6.15,4.86,4.11);
  m.box(-.36,18.42,16.38,6.22,4.81,5.01,porcelain);
  m.box(-.36,21.447,16.29,.094,4.23,4.34,metal);
  if(m.near){
    for(let j=-1;j<=1;j++){
      const x=-.36+4.69*j;
      m.box(x,18.75,3.73,.77,4.046,4.16,metal);
      m.box(x,18.75,3.49,.55,4.011,4.07,0xf3eedd);
    }
    m.box(-.36,21.42,16.34,.073,4.56,4.69,0xdfe2e1);
  }
  m.box(-.36,17.48,13.15,1.06,4.97,6.81,silverGrey);
  m.box(-.36,18.035,10.73,.055,5.01,5.87,shadow);
  // Pairs of flared stone struts and the narrow horizontal shadow line.
  for(let i=-4;i<=4;i++){
    const x=-.36+i*1.14;
    m.face([x-.119,5,18.134],[x+.119,5,18.134],[x+.29,5.91,18.134],[x-.29,5.91,18.134],porcelain);
    if(m.near)for(const s of sides){
      m.face([x+s*.119,5,18.134],[x+s*.119,5,17.99],[x+s*.29,5.91,17.99],[x+s*.29,5.91,18.134],metal);
    }
  }
  m.box(-.36,18.107,11.16,.19,5.78,5.91,porcelain);
  for(const d of sides){
    m.box(-.36+d*6.38,16.39,2.629,3.46,4.93,6.8,metal);
    if(m.near)for(let j=0;j<4;j++)m.box(-.36+d*6.38,16.27,2.69,3.95,5.121+j*.439,5.31+j*.439,silverGrey);
  }
  hwangName(m);
}

// The return walls carry the same concrete pilasters as the flanks.
// The outer two wings have three small punched windows each, with
// a band of clerestory lights visible between the projecting ribs.
function hwangBays(m,w,i){
  if(!i||w<2.8)return;
  const wing=i===8||i===17;
  if(wing){
    m.box(0,-.25,w+.22,.83,4.86,6.94,metal);
    m.box(0,-.41,w+.35,1.42,6.92,7.09,porcelain);
    if(m.near){
      for(let j=0;j<4;j++)m.box(0,.243,w+.1,.24,5.18+.484*j,5.36+.484*j,silverGrey);
    }
  }
  const n=wing?3:1;
  for(let j=0;j<n;j++){
    const x=w*((j+.5)/n-.5),a=Math.min(w/n*.347,1.62);
    flatBar(m,x,.041,a,1.28,3.05,0x243b42);
    if(!m.near)continue;
    // Glazed transom, metal sill and the reveal under it.
    const z=.078;
    for(const side of sides){
      flatBar(m,x+side*(a/2+.019),z,.082,1.24,3.12,aluminium);
      flatBar(m,x+side*a*.241,z,.057,1.28,2.55,metal);
    }
    flatBar(m,x,z+.034,a,2.55,2.65,aluminium);
    m.box(x,.091,a+.26,.26,1.19,1.29,porcelain);
    if(wing)flatBar(m,x,.193,.63,5.37,5.9,shadow);
  }
  if(!m.near)return;
  for(let j=0;j<(wing?4:1);j++){
    const x=wing?(w-.69)*(j/3-.5):.5*w-.36;
    m.box(x,.18,.63,.46,-.18,wing?5.96:4.91,silverGrey,TEX.panel,1,.46);
  }
  flatBar(m,0,.061,w,.06,.28,0x969797);
  flatBar(m,0,.061,w,4.69,4.86,porcelain);
}

function hwangRoof(m){
  shell(m,lantern,4.85,9.53,silverGrey);
  edges(m,lantern,(w,i)=>{
    for(let j=-1;j<=1;j++)archedPane(m,j*3.84,.069);
    if(!m.near)return;
    m.box(0,.066,w,.19,6.27,6.38,metal);
    m.box(0,.093,w,.296,6.39,6.51,porcelain);
    m.box(-w/2+.206,.069,.44,.28,4.87,9.49,0xd9d8d3);
    if(i!==0)m.box(0,.042,w,.19,5.04,5.16,shadow);
  });
  const rim=f=>lantern.map(([x,z])=>[x*f,z*f]);
  shell(m,rim(1.069),9.46,9.77,0x889093);
  shell(m,rim(1.081),9.76,10,0xe5e4dc,0x959a9b);
  if(m.near)shell(m,rim(1.07),9.61,9.691,shadow);
  // A raised, ventilated crown. Look through the slots at roof level.
  m.disc(0,0,4.32,9.9,10.17,silverGrey,m.near?24:10);
  if(m.near){
    m.disc(0,0,2.91,10.07,11.39,0x81888b,14);
    for(let i=0;i<36;i++)m.frame(0,0,i*TAU/36,()=>{
      m.box(0,4.01,.191,.59,10.16,12.08,aluminium);
    });
    m.ring(0,0,4.16,4.16,11.53,4.16,4.16,11.67,metal,32,null);
  }else m.disc(0,0,4.08,10.17,12.08,metal,12);
  m.frame(0,0,PI/3,()=>{
    m.box(0,13.92,2.33,.32,6.52,9.42,teal);
    medallion(m,0,14.02,7.91,1.15,.3,teal,211,46,39.5,true);
  });
}

// White masonry beds step down the two verges. Heights at each end
// follow the baked slope. Leave the mapped approach between them open.
function hwangGarden(m) {
  const earth=0x665044,leaf=0x517332,limestone=0xdfddd0;
  const colors=[0xcf3841,0xf08da6,0xac79c3,0xf6d0ce,0xeb6e31,0xffb742];
  const low=(x,z,y,r,h,c)=>{
    if(!m.near){
      const mid=i=>[x+r*cos(i*PI/2),y+.47*h,z+r*sin(i*PI/2)];
      for(let i=0;i<4;i++){
        m.tri([x,y,z],mid(i+1),mid(i),c);
        m.tri([x,y+h,z],mid(i),mid(i+1),c+0x0e1402);
      }
      return;
    }
    // Three staggered clumps make up one clipped shrub. Scatter the
    // silhouette, but keep shared edges bit-identical after quantisation.
    const phase=x+z*3.1,top=[x+.117*r,y+h,z-.122*r];
    const band=(j,t)=>{
      const a=(j%6)*PI/3+phase+t*.27;
      const k=r*(t?.576:1)*(.94+.131*sin(17*a));
      return [x+k*cos(a),y+h*((t?.812:.38)+.082*sin(5*a)),z+k*sin(a)];
    };
    const bottom=[x,y,z],tint=c===0x345c29?0xb9cbbf:0xf2f6dd;
    for(let i=0;i<6;i++){
      const a=band(i,0),b=band(i+1,0),d=band(i,1),e=band(i+1,1);
      const u=9+i%2*34,v=u+34;
      m.tri(bottom,b,a,0x94a991,sign,[uv(u+17,241),uv(v,221),uv(u,221)]);
      m.face(a,b,e,d,tint,sign,[uv(u,221),uv(v,221),uv(v,177),uv(u,177)]);
      m.tri(d,e,top,0xffffff,sign,[uv(u,177),uv(v,177),uv(u+17,157)]);
    }
  };
  function bush(x,z,y,r,h,k) {
    const w=.086*h;
    if(m.near)m.box(x,z,w,w,y-.085,y+.61*h,0x604936);
    else flatBar(m,x,z,w,y,y+.51*h,0x604936);
    if(m.near)for(const d of sides)m.beam([x,y+h*.29,z],[x+d*.57*r,y+h*.7,z+d*.14],w*.52,0x624934);
    m.foliage(()=>{
      low(x,z,y+.34*h,r,h*.76,k%2?0x345c29:0x3e6029);
      if(m.near){
        const a=k*2.39;
        for(const d of sides){
          low(x+d*r*.62*cos(a),z+.58*r*d*sin(a),y+(.368+d*.039)*h,r*(.61+.09*d),h*(.48+d*.075),d===1?0x537135:0x456431);
        }
      }
    });
  }
  function tub(x,y,i){
    const h=y+.72;
    if(m.near)m.ring(x,0,.59,.61,y-.18,.648,.66,h,limestone,8,earth,PI/8,TEX.panel,3);
    else m.box(x,0,1.21,1.24,y-.18,h,limestone);
    if(m.near)m.ring(x,0,.69,.7,h-.096,.69,.7,h+.02,porcelain,8,null,PI/8);
    m.rect(x,0,1.21,1.24,h);
    bush(x,0,h,.67,.94+i%3*.14,i);
  }
  function bed(x,b,w,k) {
    const t=b+.47;
    m.box(x,0,w,1.054,b-.17,t,limestone,m.near?TEX.panel:0,.43,.215,earth);
    m.rect(x,0,w,1.06,t);
    if(m.near)for(const d of sides){
      m.box(x,.51*d,w,.144,t-.088,t+.028,porcelain);
      flatBar(m,x,.547*d,w,b+.069,b+.135,0xb1b0a3);
    }
    m.foliage(()=>{
      if(!m.near)return m.box(x,0,w,.84,t-.027,t+.126,leaf);
      // Sloped shoulder of the foliage between the tile caps.
      const patch=[uv(8,245),uv(79,245),uv(79,155),uv(8,155)];
      for(let j=0;j<4;j++){
        const u=x-w/2+j*w/4,v=u+w/4;
        for(const d of sides){
          m.face([u,t,.452*d],[v,t,.452*d],[v,t+.141,.277*d],[u,t+.141,.277*d],0xcad178,sign,patch);
        }
        m.face([u,t+.141,.277],[v,t+.141,.277],[v,t+.141,-.277],[u,t+.141,-.277],0xfffeb8,sign,patch);
      }
      // Open cups tilt progressively towards the pavement. Each flower
      // has a recessed amber centre and petals that catch the sun.
      for(let i=0;i<16;i++){
        const a=i*2.4+k,r=.119+.041*cos(i*8.2);
        const u=x+w*((i+.44)/16-.5),z=sin(a)*.26,h=t+.168+.081*(1+sin(a*2));
        const bud=[u,h,z],p=j=>{
          const v=a+j*TAU/10,rim=r*(j%2?.684:1.1);
          return [u+rim*cos(v),h+(j%2?.042:.074)+rim*sin(v)*.58,z-rim*sin(v)*.82];
        };
        m.tri([u-.11,t+.105,z+.076],[u+.086,t+.081,z-.09],bud,0xa6c969,sign,[uv(27,215),uv(62,237),uv(49,165)]);
        const color=colors[(k+(i%4===0?1:0))%colors.length];
        for(let j=0;j<10;j++)m.tri(bud,p(j),p(j+1),j%2?color:color-0x1c1010);
        m.tri([u-.039,h+.045,z+.034],[u+.039,h+.045,z+.034],[u,h+.066,z-.041],0xffce39);
      }
    });
  }
  m.frame(-20.61,57.43,.012,()=>{
    for(let i=-1;i<=1;i++)tub(3.62*i,-.968,1+i);
    for(const d of sides)bed(d*1.81,-.968,2.61,d+1);
  });
  m.frame(.04,61.55,.467,()=>{
    const levels=[-.98,-1.066,-1.13,-1.16,-1.17];
    for(let i=0;i<5;i++){
      const x=(i-2)*4.31;
      tub(x,levels[i],i);
      if(i<4)bed(x+2.155,(levels[i]+levels[i+1])/2,3.27,i+1);
    }
  });
  // Short enamelled rail along the return towards the intersection.
  // Each bay steps up with the pavement. The last post stops before
  // the turn in the public path.
  m.frame(17.82,62.32,-.55,()=>{
    const green=0x16746d;
    for(let i=0;i<5;i++){
      const x=(i-2)*3.16,b=-1.126+(i-2)*.05;
      m.box(x,0,3.16,.234,b-.119,b+.226,0x53bcb3);
      m.rect(x,0,3.16,.238,b+1.01);
      if(!m.near)flatBar(m,x,0,3.16,b+.921,b+1,green);
      else{
        for(const h of [.36,.971])m.box(x,0,3.16,.061,b+h,b+h+.061,green);
        for(let j=-4;j<=4;j++){
          const u=x+j*.318;
          flatBar(m,u,.023,.046,b+.216,b+1.13,green);
          flatBar(m,u,-.026,.046,b+.216,b+1.13,green);
        }
      }
      if(m.near||i===0||i===4){
        m.box(x-1.58,0,.135,.154,b+.12,b+1.2,green);
        if(m.near)m.box(x-1.58,0,.169,.183,b+1.16,b+1.24,0xbdc9ba);
      }
    }
    m.box(7.9,0,.135,.154,-.856,.19,green);
  });
  // Small trees stay behind the low flower border.
  for(const [u,v,y,k] of [[-23,43,-.66,0],[-19,49,-.78,1],[7,41,-.503,2],[2,52,-.83,3],[19,53,-.805,4]]){
    bush(u,v,y,1.18+.13*(k%3),2.93+.22*(k%3),k);
    m.rect(u,v,.271,.271,y+2.1);
  }
}

export function hwanggumbolMetro(m){
  shell(m,drum,-.45,4.93,0xdbdddf,0x94989a);
  m.block(drum,4.93);
  m.block(lantern,10,4.87);
  edges(m,drum,(w,i)=>hwangBays(m,w,i));
  hwangRoof(m);
  hwangHall(m);
  hwangGarden(m);
}
