// Chongchun Street, from the arched gym to the table tennis hall.
// Mapped plans, estimated heights and dated photographs in NORTH_PHOTOS.md.
import { PI, TAU, sin, cos, abs, tint } from './model-kit.mjs';
import {
  white, chalk, rim, dark, steel, brass, paving, slate, pair,
  panel, patch, edge, roundel, door, sconce, stairs, strip, shrub, border
} from './sport-kit.mjs';

// Whitewashed lower trunks and clipped crowns, as beside the pink sign.
// Bare branches remain in winter. The leaves share the local season.
function prunedTree(m,x,z,y,scale,seed){
  const wood=0x594437,r=scale;
  m.disc(x,z,.092*r,y-.3,y+1.024*r,0xd8d5c6,7);
  m.beam([x,y+r,z],[x+.14*r,y+1.98*r,z-.06*r],.149*r,wood,6);
  m.rect(x,z,.272*r,.272*r,y+2.28*r);
  for(let j=0;j<6;j++){
    const a=seed+j*2.399,d=(j===5?.21:1.034)*r;
    const u=x+d*cos(a),v=z+d*sin(a),h=y+r*(j===5?3.58:2.61+.23*cos(j*13));
    m.beam([x+.13*r,y+1.68*r,z-.06*r],[u,h,v],.091*r,wood);
    m.beam([u,h-.1*r,v],[u+.4*r*cos(a+1),h+.37*r,v+.36*r*sin(a+1)],.056*r,wood);
    m.foliage(()=>{
      const c=tint(0x496532,.91+.092*sin(seed+3*j));
      m.ring(u,v,r*.36,r*.41,h-r*.48,r*1.037,r*.942,h+r*.048,c,7,null,a);
      m.ring(u,v,r*1.037,r*.942,h+r*.048,r*.591,r*.472,h+r*.669,tint(c,1.15),7,tint(c,1.32),a);
    });
  }
}
// Small planting islands. Only the grass and seasonal plants are raised.
// Keep the same paved walk and leave the terrain outside these beds alone.
function grassBed(m,outline,h=.069){
  const n=outline.length;
  const [x,z]=outline.reduce(([u,v],[a,b])=>[u+a/n,v+b/n],[0,0]);
  for(let i=0;i<n;i++){
    const [a,b]=outline[i],[u,v]=outline[(i+1)%n];
    m.face([a,-.11,b],[u,-.11,v],[u,h,v],[a,h,b],0x8a856d);
    m.turf(()=>m.tri([x,h,z],[u,h,v],[a,h,b],0x778649));
  }
}
function flowerRow(m,x,z,w,seed){
  const n=Math.round(w/.37);
  m.foliage(()=>{
    for(let i=0;i<n;i++){
      const u=x+w*((i+.5)/n-.5),v=z+.18*sin(seed+i*5);
      const h=.191+.047*cos(i*1.3),col=[0xb45346,0xffc369,0xe5a68c][(i+seed)%3];
      m.ring(u,v,.14,.19,.076,.208,.154,h,0x385332,5,0x638338);
      m.ring(u,v,.048,.046,h,.093,.085,h+.102,col,5,tint(col,1.12));
    }
  });
}

// The gym runs along the street. The northern end adjoins way 674130722.
// The broad steps and cast screen face the open court to the south.
const crown=x=>29.64-10.6*(x/42)**2;
const lintel=x=>26.86-10.52*(x/42)**2;
const sill=x=>2.69+9.23*(abs(x)/42)**3.86;
const roofPaint=0xd48472, brick=0x8f4840, sand=0xe3cbb1;
function barrel(m){
  // Each rib has the same curve as the deep entrance reveal. The straight
  // seam lines in the covering run across the long axis.
  const n=m.near?48:14,r=42,d=71.16;
  for(let i=0;i<n;i++){
    const a=(2*i/n-1)*r,b=(2*(i+1)/n-1)*r;
    const y=crown(a),t=crown(b);
    const p=[a,y,d],q=[b,t,d],u=[b,t,-d],v=[a,y,-d];
    if(!m.near){m.face(p,q,u,v,roofPaint);continue;}
    for(let j=0;j<12;j++){
      const z=d*(1-j/6),h=z-d/6;
      m.face([a,y,z],[b,t,z],[b,t,h],[a,y,h],roofPaint,15,[[0,0],[0,1],[1,1],[1,0]]);
    }
    for(const s of pair){
      const z=(d-1.92)*s;
      m.beam([a,y+.046,z],[b,t+.046,z],.192,0xba6154);
      m.beam([a,y+.053,d*s],[b,t+.053,d*s],.183,sand);
    }
    const k=4;
    for(let j=0;j<k;j++){
      const x=a+(b-a)*(j+.5)/k,h=crown(x);
      m.loft(x,0,(b-a)/k+.012,d*2,h,15.98);
    }
  }
}
function trackEnd(m,s){
  const z=69.72,front=71.16;
  const open=s<0,steps=16;
  const mirror=0x354859;
  const n=m.near?40:12;
  if(!open){
    m.box(-3,z-.177,36.48,1.61,-.72,14.73,sand,m.near?3:0,5,3);
    m.rect(-3,z-.177,36.48,1.62,14.73);
    m.rect(0,z+.15,83.96,1.04,16.31);
  }
  for(let i=0;i<n;i++){
    const a=84*i/n-42,b=84*(i+1)/n-42;
    const p=crown(a),q=crown(b),h=lintel(a),t=lintel(b);
    const y=sill(a),w=sill(b);
    m.face([a,h,front],[b,t,front],[b,q,front],[a,p,front],sand);
    m.face([a,h,front],[b,t,front],[b,t,z],[a,h,z],0xb6ae9e);
    // Continuous lower sweep tying the two long walls into the entrance.
    m.face([a,-.72,front],[b,-.72,front],[b,w,front],[a,y,front],abs(a)>23?sand:0xb8aea0);
    m.face([a,y,front],[b,w,front],[b,w,z],[a,y,z],0xddd8cf);
    const a1=[a,y,z],b1=[b,w,z],c1=[b,t,z],d1=[a,h,z];
    m.face(a1,b1,c1,d1,m.near?0xbec7cc:mirror,m.near?14:0);
    if(!m.near)continue;
    m.beam([a,h,front],[b,t,front],.46,rim);
    m.beam([a,y,front],[b,w,front],.34,rim);
    for(let j=1;j<7;j++){
      const f=j/7,pc=y+f*(h-y),qc=w+f*(t-w);
      m.face([a,pc-.069,z+.149],[b,qc-.069,z+.149],[b,qc+.069,z+.149],[a,pc+.069,z+.149],0x422e2b);
    }
    if(i%2===0)m.box(a,z+.081,.18,.21,y-.13,h+.06,0x44322e);
  }
  if(!open)return;
  const deck=stairs(m,0,z,22.43,3.47,steps,.4,.17);
  m.box(0,z+.24,19.82,1.42,8.33,26.55,chalk);
  m.box(0,z+2.19,24.68,5.1,7.55,8.59,0xd4d0ca);
  m.loft(0,z+2.19,24.68,5.1,8.59,7.55);
  for(const f of pair){
    m.box(f*9.48,z+1.01,.68,.68,8.53,26.48,rim);
    m.box(f*10.02,z+2.86,.82,.82,deck-.02,7.64,0xcac5bc);
    m.rect(f*10.02,z+2.86,.82,.82,7.6);
    m.box(f*26.6,z+.47,30.55,1.57,-1,2.42,0xaea99d);
    m.rect(f*26.6,z+.47,30.55,1.57,2.42);
  }
  if(!m.near)return;
  patch(m,0,z+1.036,18.59,8.6,26.45,white,8,32,32);
  roundel(m,0,z+1.55,18.52,2.36,.567,0x96664a,9,40);
  m.box(0,z+.236,18.92,.58,deck,7.63,0x304047);
  m.rect(0,z+.236,18.92,.58,7.64,deck-.37);
  for(let i=-2;i<=2;i++){
    const a=i*3.37;
    door(m,a,z+.611,2.91,deck,3.77);
    m.box(a,z+.65,2.87,.11,6.55,7.37,0x344543,4);
    m.box(a,z+2.5,1.51,.33,7.46,7.564,white,7);
  }
  for(const f of pair){
    sconce(m,9.04*f,z+.573,4.22);
    const x=11.44*f,z0=z+3.47;
    m.box(x,z+1.76,.51,3.54,-.4,deck+.58,paving,5);
    m.rect(x,z+1.76,.51,3.54,deck+.58);
    for(let j=0;j<steps;j++){
      const h=deck-j*.17+.54,q=z0+(j+.5)*.4;
      m.box(x,q,.53,.41,-.33,h,0xbcb9b0,5);
      m.rect(x,q,.53,.41,h);
    }
  }
}
function trackSide(m,doors){
  // The street photograph shows two long recessed strips of glazing.
  m.box(0,39.4,139.9,1.03,2.47,8.02,brick);
  m.box(0,40.3,142.31,3.4,11.74,13.05,sand);
  m.box(0,40.24,141.62,.67,13.01,17.14,0x344958);
  m.box(0,40.46,142.32,3.08,16.34,19.04,sand);
  m.face([-71.16,8.01,39.87],[71.16,8.01,39.87],[71.16,11.75,42],[-71.16,11.75,42],0xd9bda0);
  m.rect(0,39.82,141.36,1.68,8.01);
  m.rect(0,41.06,142.24,1.84,19.06,8.1);
  if(!m.near)return;
  m.box(0,39.45,141.98,1.53,-1.16,2.55,0xaea697,5);
  m.rect(0,39.45,141.98,1.53,2.55);
  for(let j=-15;j<=15;j++){
    const x=j*4.43;
    panel(m,x,40.69,4.41,13.03,16.36,white,13);
    m.box(x-2.15,40.74,j%7===0?.81:.123,.26,13,16.38,j%7===0?sand:0x694437);
    if(doors&&abs(j)<2)continue;
    panel(m,x,40.008,4.17,3.17,7.49,white,11);
    m.box(x,40.13,4.41,.293,2.951,3.18,0xe5d9ce);
    m.box(x+2.22,40.046,.237,.269,2.56,7.82,0x854939);
  }
  if(!doors)return;
  const h=stairs(m,0,40.18,15.25,2.36,15,.404,.17);
  m.box(0,40.06,14.04,.48,h,7.66,dark);
  m.rect(0,40.06,14.04,.48,7.66,h-.16);
  for(const i of [-1,0,1])door(m,i*3.83,40.385,3.37,h,4.24);
  for(const f of pair){
    m.box(f*6.51,40.32,.7,.46,h,7.8,brick);
    m.rect(f*6.51,40.32,.7,.46,7.8);
    sconce(m,f*6.51,40.617,h+1.33);
  }
}
export function athleticsHall(m){
  m.box(0,0,139.29,78.84,-1.46,2.54,slate);
  m.box(0,0,139.29,78.52,2.52,16.01,brick);
  m.rect(0,0,139.44,78.84,16.14);
  m.frame(0,0,PI/2,()=>barrel(m));
  for(const s of pair){
    m.frame(0,0,s*PI/2,()=>trackEnd(m,s));
    m.frame(0,0,s===1?0:PI,()=>trackSide(m,s===1));
  }
  if(!m.near)return;
  for(const s of pair){
    strip(m,77,s*19.82,7.44,11.84,.081,0x688353);
    prunedTree(m,76.93,s*19.57,.075,s>0?1.318:1.591,s*.776);
    shrub(m,75.38,s*15.39,.077,2.013,1.47*s);
    border(m,s*23.41,51.6,23.21,1.22,0);
    border(m,s*49.7,51.6,21.39,1.23,0);
    for(const x of [15.21,32.84,44.51,57.23])shrub(m,s*x,47.3,.077,2.21,x*s);
    strip(m,s*36.16,46.72,50.08,5.04,.083,0x638048);
  }
}

// On the athletes' residence a real cup projects from the narrow central
// shaft. Its handles attach to the bowl on two sides, never to the glazing.
const bone=0xe1e1de, mullion=0x8ca2ab, denim=0x2d7390, blue=0x386588;
function trophy(m,x,z,y){
  const gold=0xc18a38,light=0xecbd61;
  m.frame(x,z,0,()=>{
    const profile=[[.78,0],[.74,.29],[.49,.42],[.42,.6],[.24,.86],[.23,1.11],
      [.62,1.32],[.51,1.53],[.93,1.93],[1.14,2.58],[1.22,3.31],
      [1.29,3.43],[1.13,3.55],[.72,4.19],[.26,4.48],[.27,4.64],[.08,4.75]];
    for(let i=1;i<profile.length;i++){
      const [r,h]=profile[i-1],[w,t]=profile[i];
      m.ring(0,0,r,r*.31,y+h,w,w*.31,y+t,i%5===1?light:gold,16,null);
    }
    m.box(0,.023,1.67,.87,y-.13,y+.05,0x76502a);
    roundel(m,0,.243,y+4.88,.25,.33,light,0,12);
    for(const s of pair){
      const pts=[[1.14,3.06],[1.57,3.45],[1.89,3.48],[2.08,3.22],[2.01,2.81],
        [1.77,2.61],[1.37,2.49],[1.09,2.21],[.86,1.84]];
      for(let j=1;j<pts.length;j++){
        const at=([u,v])=>[s*u,y+v,.063];
        m.beam(at(pts[j-1]),at(pts[j]),.117,light,6);
      }
      for(const h of [.25,3.1])m.box(s*.43,-.34,.152,.64,y+h,y+h+.139,0x806040);
    }
  });
}
function medal(m,z,y,w){
  m.box(0,z,w,.32,y,y+3.59,bone);
  if(!m.near)return;
  const a=w*.142;
  m.box(0,z+.175,a*2,.178,y+.29,y+3.31,denim);
  for(const s of pair){
    m.box(w*.243*s,z+.192,w*.082,.196,y+.3,y+3.27,denim);
    for(const h of [.94,2.62])m.box(s*w*.319,z+.172,w*.33,.048,y+h,y+h+.101,mullion);
  }
  roundel(m,0,z+.286,y+1.8,.802,.098,dark,0,20);
  roundel(m,0,z+.366,y+1.81,.729,.096,brass,0,24);
  roundel(m,0,z+.452,y+1.779,.454,.129,0xe1d9c3,0,20);
}
// Eight stepped bays in plan. The glass has narrow open transoms between
// opaque vertical fingers. The tiers are estimates from the 2019 photograph.
function dormWing(m,s){
  const a=[10.62*s,20.73],b=[35.92*s,-15.17],n=4;
  edge(m,s===1?a:b,s===1?b:a,w=>{
    const d=w/n;
    for(let j=0;j<n;j++)m.frame(s*((j+.5)*d-w/2),0,0,()=>{
      const count=12-2*j,h=6+count*2.89,cap=h+3.98;
      m.box(0,-6.624,d+.072,13.17,-1.67,h+.31,m.near?bone:0xc6cdd2);
      m.box(0,-6.51,d-.61,12.07,h+.26,cap,bone);
      m.rect(0,-6.624,d+.072,13.17,h+.31);
      m.loft(0,-6.51,d-.61,12.07,cap,h+.3);
      panel(m,0,.068,d-.54,2.31,h,m.near?white:blue,m.near?2:0);
      medal(m,-.11,h+.39,d-.83);
      for(const f of pair)m.box(f*(d/2-.27),.141,.52,.562,2.04,h+.62,bone);
      if(!m.near)return;
      m.box(0,.14,d,.56,-1.22,2.13,0xaea697,5);
      m.box(0,.28,d,.51,5.78,6.14,bone);
      m.box(0,.06,d-.84,.223,h-.09,h+.24,mullion);
      m.box(0,-6.48,d-.51,12.24,cap-.02,cap+.097,rim);
      for(const i of [-1,0,1])m.box(i*d*.24,.236,i?.21:1.08,.54,6.04,h-.06,i?mullion:bone);
      for(let i=0;i<count;i++){
        const y=6.1+i*2.89;
        m.box(0,.125,d-.71,.149,y,y+.068,0x6590a3);
        if((j+i)%4===1){
          const u=(i%3?1:-1)*d*.362;
          m.box(u,.24,1.63,.32,y+1.758,y+2.26,0x192d39);
          m.box(u,.437,1.71,.28,y+2.22,y+2.37,mullion);
        }
      }
      m.frame(0,-13.31,PI,()=>{
        panel(m,0,.017,d-.91,3.01,h-.43,white,2);
        for(const f of pair)m.box(f*d*.151,.16,.62,.482,2.32,h+.046,bone);
      });
      if(j===3)m.frame(s*(d/2+.072),-6.41,-s*PI/2,()=>{
        panel(m,0,.039,9.62,2.49,h-.42,white,2);
        m.box(0,.189,.77,.372,2.2,h-.11,bone);
      });
    });
  });
}
function lanesideLamps(m,s){
  for(const z of [38,51]){
    const x=s*15.8;
    m.disc(x,z,.146,-.11,.52,0xbfbcb2,8);
    m.disc(x,z,.062,.49,3.69,bone,8);
    for(const f of pair){
      const xx=x+f*.474;
      m.beam([x,3.01,z],[xx,3.44,z],.064,steel);
      m.disc(xx,z,.085,3.37,3.68,steel,8);
      m.ring(xx,z,.195,.195,3.66,.294,.294,3.878,0xffefd5,10,rim);
      m.box(xx,z,.38,.34,3.71,3.85,white,7);
    }
    m.rect(x,z,.275,.275,3.72);
  }
}
function dormGarden(m){
  // Walkway through the hedges and a short green barrel canopy over a seat.
  // Simplified lawn strips that flank ways 1097532640 and 1097532655.
  grassBed(m,[[-24,34.68],[-18.61,33.14],[-16.47,35.67],[-18.17,39.94],[-21.41,44.2],[-24,48.19]]);
  grassBed(m,[[14.94,34.18],[21.74,32.55],[24.1,37.98],[24.15,50.21],[22.16,51.34],[20.08,44.19],[16.97,40.66],[17.41,38.18]]);
  prunedTree(m,-23.11,40.61,.071,.977,1.68);
  prunedTree(m,21.11,36.52,.069,1.157,.196);
  for(const s of pair){
    strip(m,s*8.38,42.29,11.48,4.98,.071,0x778848);
    strip(m,s*9.67,53.04,13.43,3.87,.071,0x7d8c52);
    flowerRow(m,8.67*s,44.17,8.26,s<0?1:2);
    flowerRow(m,9.29*s,52.92,7.6,s<0?4:5);
    border(m,8.9*s,39.27,9.73,1.25,0);
    border(m,13.41*s,49.93,12.84,1.24,0);
    border(m,7.42*s,55.83,7.51,1.18,0);
    lanesideLamps(m,s);
    for(const x of [6.29,11.61,18.08]){
      const u=x*s,z=x<15?42.66:47;
      m.disc(u,z,.93,-.226,.141,0xa89d8c,12);
      m.disc(u,z,.771,.121,.173,0x604737,12);
      m.disc(u,z,.137,.087,1.185,0x604e39,7);
      m.ring(u,z,.769,.769,.89,.172,.172,2.66,0x395334,10,0x4c6034);
      m.foliage(()=>m.ring(u,z,.61,.61,1.46,.06,.06,2.88,0x547937,10,0x728647));
      m.rect(u,z,1.23,1.23,2.46);
    }
  }
  m.frame(25.67,45.86,-PI/2,()=>{
    const mint=0x348b83;
    for(const s of pair){
      for(const v of [-.81,.81]){
        m.disc(s*3.71,v,.069,-.13,2.44,mint,6);
        m.rect(s*3.71,v,.182,.182,2.38);
      }
      for(const x of [1,3]){
        m.box(s*x,-.09,.152,.683,-.15,.408,slate);
        m.box(s*x,-.468,.124,.097,.21,.908,slate);
      }
    }
    for(let j=0;j<3;j++){
      m.box(0,-.293+j*.213,6.93,.173,.429,.516,0x955538);
      m.box(0,-.413,6.93,.071,.592+j*.147,.692+j*.147,0x965436);
    }
    m.rect(0,-.074,6.97,.818,1.03);
    for(let i=0;i<12;i++){
      const curve=(x,j)=>[x,2.22+.71*sin(j*PI/12),-1.04*cos(j*PI/12)];
      m.face(curve(-4,i+1),curve(4,i+1),curve(4,i),curve(-4,i),i%2?0x47a69d:0x499995);
      for(const x of [-4,-2,0,2,4])m.beam(curve(x,i),curve(x,i+1),.053,0x347269);
    }
    m.loft(0,0,8,2.08,2.94,2.21);
  });
}
export function athletesDorm(m){
  for(const s of pair)dormWing(m,s);
  const h=stairs(m,0,21.3,14.86,2.62,11,.377,.17);
  m.box(0,13.27,21.47,12.57,-1.44,43.82,bone);
  m.rect(0,13.27,21.49,12.57,43.82);
  m.box(0,14.02,8.611,13.32,5.97,48.59,bone);
  m.loft(0,14.02,8.62,13.32,48.59,5.97);
  m.box(0,20.13,18.34,1.87,h-.04,6.43,denim);
  m.rect(0,20.13,18.34,1.87,6.43);
  panel(m,0,20.75,7.36,7.69,44.75,m.near?white:blue,m.near?2:0);
  medal(m,20.711,44.97,8.4);
  for(const s of pair)panel(m,6.922*s,19.65,1.843,7.8,39.53,m.near?white:blue,m.near?2:0);
  if(!m.near)return;
  m.box(0,20.06,17.94,3.46,6.07,8.19,bone,3,3,2);
  m.loft(0,20.06,17.94,3.46,8.19,6.07);
  panel(m,0,21.854,9.87,6.154,8.11,white,12);
  for(const s of pair){
    m.box(s*3.972,20.73,.62,.736,8.01,48.51,bone);
    m.box(s*7.91,19.68,.21,.25,7.56,39.97,chalk);
    sconce(m,s*6.91,21.15,h+1.48);
    panel(m,6.05*s,6.91,5.35,6.19,41.62,white,2);
  }
  for(let i=1;i<=13;i++){
    const y=8.13+2.82*i;
    m.box(0,20.84,7.45,.232,y,y+.16,0xced6d6);
    if(i%3===0)m.box((i%2?1:-1)*1.46,20.939,1.69,.25,y+.13,y+.61,0x203b4e);
  }
  for(const x of [-3.96,0,3.96]){
    door(m,x,21.19,3.47,h,3.878,0xbfb6a0);
    m.box(x,21.53,1.15,.32,5.996,6.094,white,7);
  }
  trophy(m,0,21.32,31.91);
  dormGarden(m);
}

// Two parked shuttles, a high-window coach and a shorter panel van. Origin
// midway between the axles, local +Z through the windscreen. No branding.
function shuttle(m,x,z,angle,coach){
  const r=coach?1.097:.967,t=coach?2.769:2.21;
  const half=coach?3.819:2.563,axle=coach?2.073:1.53;
  const body=coach?0xc8af8d:0xe5e1d7,band=coach?0x71483b:0x546f85;
  const rubber=0x232326,trim=0x41484a,glass=0x233a40,tyre=coach?.387:.328;
  m.frame(x,z,angle,()=>{
    m.rect(0,0,r*2,half*2,t);
    m.box(0,0,2*r-.29,2*half-.42,.314,.61,trim);
    m.box(0,0,r*2,2*half,.498,1.314,body);
    m.box(0,-.137,r*2-.034,2*half-.331,1.28,t-.239,glass);
    m.box(0,-.087,r*2-.065,2*half-.41,t-.24,t-.085,body);
    m.box(0,-.136,r*2-.231,2*half-.71,t-.093,t,body);
    // Sloping front, rubber surround and recessed metal sun visor.
    const z0=half+.032,z1=half-.302,w=r-.086;
    const a=[-w,1.22,z0],b=[w,1.22,z0],c=[w,t-.253,z1],d=[-w,t-.253,z1];
    m.face(a,b,c,d,white,13);
    for(const [u,v] of [[a,b],[b,c],[c,d],[d,a]])m.beam(u,v,.066,trim);
    m.box(0,z1-.06,2*r-.018,.31,t-.27,t-.127,body);
    for(const s of pair){
      m.beam([s*r,1.19,z0],[s*r,t-.152,z1],.097,body);
      m.tri([s*(r-.018),1.223,z0],[s*(r-.018),1.223,z1],[s*(r-.018),t-.19,z1],glass);
      m.beam([s*(r-.078),t-.494,z1],[s*(r+.169),t-.492,z1+.18],.049,dark);
      m.beam([s*(r+.169),t-.492,z1+.18],[s*(r+.169),t-.832,z1+.18],.048,dark);
      m.box(s*(r+.17),z1+.18,.161,.121,t-.97,t-.638,rubber);
      m.beam([s*.485-.146,1.245,z0+.057],[s*.485+.159,1.49,z0+.018],.032,rubber);
      m.beam([s*.485-.243,1.418,z0+.029],[s*.485+.255,1.543,z0-.009],.034,rubber);
      m.box(s*(r-.286),half+.029,.376,.083,.693,.905,0xe6e6d9);
      m.box(s*(r-.078),half+.028,.104,.09,.693,.904,0xde8533);
      m.box(s*(r-.175),-half,.179,.109,.653,1.17,0x8c3731);
      m.box(s*(r-.175),-half-.018,.19,.112,.846,.936,0xe89f46);
      m.box(0,s*half,r*2-.058,.16,.457,.633,steel);
      m.box(0,s*(half+.089),.492,.048,.551,.673,0x375773);
      m.frame(s*r,0,-s*PI/2,()=>{
        const n=coach?6:3,d=2*(half-.343)/n;
        for(let i=0;i<n;i++){
          const x=d*(i-(n-1)*.5);
          m.box(x,.018,d-.086,.043,1.35,t-.33,i%3===0?0x25434a:0x345257);
          m.box(x,.047,d-.057,.026,t-.629,t-.574,trim);
          m.box(x-d/2,.009,.104,.059,1.27,t-.223,band);
        }
        m.box(0,.015,2*half-.33,.072,1.082,1.143,band);
        m.box(0,.028,2*half-.24,.056,.568,.627,trim);
        const gate=(s===1?1:-1)*(coach?.625:.447);
        m.box(gate,.036,coach?.993:.81,.056,.627,1.316,body);
        for(const f of pair)m.box(gate+f*(coach?.519:.431),.088,.026,.061,.58,t-.26,trim);
        m.box(gate-.251,.108,.253,.041,1.02,1.087,dark);
        for(const f of pair){
          const q=f*axle;
          roundel(m,q,.116,tyre,tyre,.233,rubber,0,16);
          roundel(m,q,.142,tyre,tyre*.67,.037,steel,0,12);
          roundel(m,q,.168,tyre,tyre*.34,.046,trim,0,10);
          for(let i=0;i<5;i++){
            const a=i*TAU/5;
            m.box(q+.149*cos(a),.173,.044,.034,tyre+.149*sin(a)-.022,tyre+.149*sin(a)+.022,rim);
          }
        }
      });
    }
    m.box(0,half+.024,.938,.057,.682,.932,rubber);
    for(const h of [.715,.785,.858])m.box(0,half+.069,.914,.042,h,h+.028,steel);
    if(coach){
      m.box(0,-.113,1.39,2.07,t-.032,t+.153,0xd7c7b0);
      m.disc(0,-.598,.363,t+.147,t+.194,trim,14);
      for(let i=-4;i<=4;i++)m.box(.131*i,.442,.073,.69,t+.124,t+.188,slate);
    }
  });
}

// A deep projecting frame casts a dark band above the mirrored glass.
// Its lower ledge turns smoothly into each splayed end fin.
function tennisFin(m,s,z){
  const c=0xe5e0d7;
  const strip=(a,b,k)=>{
    const at=([x,y],d)=>[s*x,y,z-d];
    for(let i=1;i<a.length;i++){
      const j=i-1;
      const u=at(a[j],0),v=at(a[i],0),w=at(b[i],0),t=at(b[j],0);
      m.face(u,v,w,t,k);
      m.face(v,u,at(a[j],2.87),at(a[i],2.87),tint(k,.79));
      m.face(t,w,at(b[i],2.87),at(b[j],2.87),tint(k,.71));
      if(m.near)m.beam(v,u,.089,rim);
    }
  };
  strip([[44,8.65],[49.3,8.65],[51.1,8.96],[52.26,9.92],[52.8,11.31],[52.89,14.39],[52.89,25.88]],
    [[44,7.6],[50.6,7.6],[52.6,7.6],[54,7.6],[55.42,7.6],[56.75,7.6],[55.33,26.86]],c);
  strip([[46,6.74],[49.33,6.71],[50.91,6.19],[51.91,5.14],[52.61,3.38],[52.71,2.19]],
    [[46,7.6],[50.6,7.6],[52.6,7.6],[54.02,7.6],[56.72,7.6],[54.52,2.19]],0xbebfb6);
  m.face([s*55.33,26.86,z],[s*52.89,25.88,z],[s*52.89,25.88,z-2.87],[s*55.33,26.86,z-2.87],rim);
  m.box(s*53.74,z-1.33,1.79,3.08,-1.62,6.83,0xcec9bc);
  m.rect(s*53.74,z-1.33,1.84,3.13,26.79);
  m.rect(s*54.74,z-1.42,4.13,2.97,25.93,6.42);
}
function paddle(m,x,z,y,r){
  roundel(m,x,z,y,r,.25,0x744c37,0,32);
  roundel(m,x,z+.08,y,r*.854,.146,rim,0,32);
  roundel(m,x,z+.17,y+r*.13,r*.474,.115,0x86513b,0,28);
  m.box(x,z+.19,r*.219,.126,y-r*.67,y-r*.21,0x83513d);
  m.box(x,z+.22,r*1.12,.136,y-r*.614,y-r*.496,0x7f4b34);
  roundel(m,x+r*.53,z+.24,y-r*.39,r*.097,.18,brass,0,10);
}
function tableMarker(m){
  // Keep the whole disk planar on the 2 cm vertex grid. A rise of 1
  // over a run of 2 lines up the edge, centre and face on the same plane.
  m.frame(12.94,80.06,Math.atan(.5),()=>{
    // The verge sits a little below the entrance apron.
    const y=-.54;
    m.box(0,0,1.76,.81,y-.27,y+.12,slate);
    m.box(0,0,1.42,.347,y+.08,y+.81,0x5199b5);
    const d=Math.sqrt(5)*.1;
    roundel(m,0,d,y+1.63,1.27,d*2,rim,10,44,Math.sqrt(5)*.02);
    m.rect(0,0,2.48,.566,y+2.91);
    m.rect(0,0,1.82,.83,y+.13);
  });
  border(m,12.21,82.38,4.29,1.69,-.54);
  prunedTree(m,19.84,81.38,-.54,1.115,.177);
  shrub(m,23.48,77.68,-.541,1.67,1);
  border(m,35.01,81.77,8.59,1.68,-.54);
}
export function tableTennisHall(m){
  const y=2.55,z=38.61,r=52.82;
  m.box(0,-.51,106.96,69.24,-2.91,6.79,0x314243);
  m.rect(0,-.51,106.96,69.24,6.83);
  m.box(0,-.47,106.79,70.31,6.74,18.91,0x24506a);
  m.rect(0,-.47,106.79,70.31,18.94,6.74);
  m.box(0,-.24,109.53,71.89,18.62,23.03,0xb8baba,0,3,3,0x989e9b);
  m.loft(0,-.24,109.53,71.89,23.03,18.62);
  for(const s of pair){
    m.box(54.216*s,0,3.37,75.01,-3.4,22.47,chalk);
    m.rect(54.216*s,0,3.37,75.01,22.47);
    m.frame(0,0,s===1?0:PI,()=>{
      for(const f of pair)tennisFin(m,f,z);
      m.box(0,z-1.94,105.98,3.74,18.86,24.26,0xe4ded4,m.near?3:0,8,4.6);
      m.loft(0,z-1.94,105.98,3.74,24.26,18.86);
      m.box(0,z-1.931,92.03,3.91,7.46,8.68,s===1?bone:chalk);
      m.face([-46,6.68,z-3.95],[46,6.68,z-3.95],[46,7.48,z],[-46,7.48,z],0x999890);
      m.rect(0,z-1.944,92.03,3.921,8.69,6.75);
      panel(m,0,z-3.41,2*r,8.56,18.94,m.near?white:0x1e557c,m.near?1:0);
      if(!m.near)return;
      m.box(0,z-1.917,105.46,3.9,24.184,24.331,rim);
      m.box(0,z-2.4,106.2,3.1,-2.768,2.5,0xaba698,5);
      m.rect(0,z-2.4,106.2,3.1,2.5);
      for(let i=0;i<=40;i++){
        const x=(i/20-1)*r;
        m.box(x,z-3.28,.067,.129,8.59,18.9,0x2e5161);
        if(i===9||i===35||i===39){
          m.box(x-r/40,z-3.147,2.498,.19,15.182,15.927,0x10222d);
          m.box(x-r/40,z-3.079,2.523,.411,15.93,16.061,steel);
        }
      }
      for(let i=-17;i<=17;i++)panel(m,i*2.977,34.284,2.928,2.45,6.8,white,13);
    });
  }
  const h=stairs(m,0,35.67,28.01,3.67,15,.41,.17);
  m.box(0,34.98,12.52,2.06,2.43,6.793,0x303b39);
  m.rect(0,34.98,12.52,2.06,6.79);
  if(!m.near)return;
  for(const i of [-1,0,1]){
    door(m,i*3.57,36.122,3.266,h,3.94,0xaba8a0);
    m.box(i*3.57,37.93,1.57,.218,7.007,7.104,white,7);
  }
  paddle(m,0,z+.177,21.46,1.536);
  for(const s of pair){
    m.box(s*5.68,36.817,.46,2.442,2.51,6.88,bone);
    m.rect(s*5.68,36.817,.46,2.442,6.88);
    sconce(m,s*5.68,38.143,4.07);
    m.box(s*32.51,37.98,36.78,5.45,-1.32,y,0x878788,5);
    m.box(s*32.51,38.21,36.92,5.41,2.44,y+.09,0xd7d2c9);
    m.rect(s*32.51,37.98,36.78,5.45,y+.09);
    for(const i of [22.3,24.33,39.1]){
      const x=s*i;
      m.box(x,37.01,1.31,.63,y+.067,y+.946,0xdcdcd7);
      roundel(m,x,37.369,y+.551,.341,.086,slate,0,14);
      for(let j=-2;j<=2;j++)m.box(x+j*.094,37.406,.023,.049,y+.321,y+.781,steel);
    }
    m.frame(55.95*s,0,-s*PI/2,()=>{
      for(let i=-3;i<=3;i++){
        panel(m,i*9.77,.061,8.54,5.4,7.83,white,13);
        panel(m,i*9.77,.071,8.54,13.32,18.61,white,13);
      }
      m.box(0,.068,73.98,.311,20.1,20.66,rim);
    });
    m.box(51.3*s,0,.123,69.21,22.94,23.51,slate);
    border(m,s*41.47,54.56,18.47,1.27,0);
  }
  shuttle(m,-21.44,51.63,-.29,true);
  shuttle(m,-14.61,53.59,-.09,false);
  tableMarker(m);
}
