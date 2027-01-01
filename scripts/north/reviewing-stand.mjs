// West side of the square, as photographed in 2018 and 2019. The footprint
// and storeys follow w119268977 and parts w594227926 through w594227933.
// Here +z faces the river, +x points along the facade towards the north.
import { TEX, PI, tint } from './model-kit.mjs';
import { pictures } from './stations.mjs';

const sides=[-1,1], stone=0xd0cac0, pale=0xeee9df, base=0xb3ada4, dark=0x514e48;
const wall=(m,x,z,w,d,b,h,c=stone)=>m.box(x,z,w,d,b,h,c,TEX.stone,2.23,1.06);
const face=(m,x,z,w,b,t,c)=>m.face([x-w/2,b,z],[x+w/2,b,z],[x+w/2,t,z],[x-w/2,t,z],c);

// Long continuous risers, with slab joints and narrow bands at the two
// edges. Only exposed faces are needed between consecutive steps.
function stair(m,x,front,w,run,low,rise,n,c){
  const l=x-w/2,r=x+w/2;
  const y=low+rise;
  if(m.near){
    for(let i=0;i<n;i++){
      const h=low+rise*i/n,t=low+rise*(i+1)/n,a=front-run*i/n,b=front-run*(i+1)/n;
      face(m,x,a,w,h,t,tint(c,i%4?.78:.735));
      m.wall([l,t,a],[r,t,a],[l,t,b],[r,t,b],tint(c,(i%3===2)?.941:1),TEX.paving,w/3,1);
      m.tread(x,(a+b)/2,w,a-b+.006,t);
      for(const u of [l,r])m.face([u,low-.06,a],[u,low-.06,b],[u,t,b],[u,t,a],base);
    }
  }else{
    m.face([l,low,front],[r,low,front],[r,y,front-run],[l,y,front-run],tint(c,.85));
    for(const u of [l,r])m.tri([u,low,front],[u,low,front-run],[u,y,front-run],base);
  }
}

function pot(m,x,z,y,w){
  m.box(x,z,w,w*.72,y-.12,y+.18,pale);
  m.ring(x,z,w*.35,w*.26,y+.18,w*.41,w*.3,y+.68,0xafa69b,8);
  m.ring(x,z,w*.42,w*.31,y+.68,w*.44,w*.33,y+.83,pale,8);
  m.foliage(()=>{
    m.ring(x,z,w*.46,w*.34,y+.8,w*.36,w*.29,y+1.16,0x405235,9,0x536641);
    for(let i=-1;i<=1;i++)m.ring(x+i*w*.245,z,w*.205,w*.24,y+1.11,w*.123,w*.13,
      y+1.46-Math.abs(i)*.1,i===0?0xb43929:0x8e3627,6,0xcd5943);
  });
}

// The open lower and upper banks meet at a long intermediate landing.
// The openings beside the central wall let walkers reach the two flights.
function bank(m,s){
  const x=38.13*s,w=49.36;
  stair(m,x,22.58,w,18.9,0,7,35,0xd4cbbf);
  wall(m,x,1.68,w,4,-1.9,7,base);
  m.tread(x,1.68,w,4.01,7);
  const u=s*47.58,upper=30.46;
  stair(m,u,-.32,upper,18,7,4,20,0xb6afa7);
  wall(m,x,-22.82,w,9,-1.8,11,base);
  // Solid block under the upper seating. The plateau at the rear is
  // closed off. A low rail keeps the walkable landing clear of the roof.
  wall(m,u,-9.32,upper,18,-1.6,6.96,base);
  m.rect(x,-22.82,w,9,12.15);
  for(const [offset,front,end,low,high] of [
    [24.56,22.58,3.68,0,7],[24.56,-.32,-18.32,7,11],
    [-24.56,22.58,3.68,0,7],[-5.72,-.32,-18.32,7,11],
  ]){
    const u=x+s*offset;
    m.beam([u,low+.25,front],[u,high+.25,end],.44,pale);
    m.rect(u,(front+end)/2,.52,front-end+.16,high+1);
    if(!m.near)continue;
    const a=[u,low+1.12,front],b=[u,high+1.12,end];
    m.beam(a,b,.115,0x8e8478);
    const n=offset>0?7:5;
    for(let i=0;i<=n;i++){
      const h=low+(high-low)*i/n,l=front+(end-front)*i/n;
      m.box(u,l,.12,.12,h+.27,h+1.13,0x9e9688);
    }
  }
  // Low lip in front of the planting strip, with narrow square joints.
  const mid=48.9*s;
  wall(m,mid,-18.62,29.4,.55,10.88,11.72);
  m.rect(mid,-18.62,29.4,.55,11.74);
  if(!m.near)return;
  for(let j=0;j<=5;j++){
    const at=s*(34.32+5.69*j);
    m.box(at,-18.6,.28,.66,10.78,11.89,pale);
  }
  // The long landing breaks the rhythm of the inclined stone bands.
  for(const span of [[6.92,7.14,.38],[6.62,6.78,.29]]){
    m.box(s*47.71,3.67,29.92,span[2],span[0],span[1],pale);
  }
  // Three planters and their granite supports follow the inner edge.
  for(const i of [6,15,24]){
    const z=22.58-.54*i,h=.2*i,u=s*14.87;
    wall(m,u,z,2.44,2.14,h-.77,h+.61);
    m.rect(u,z,2.51,2.2,h+2.1);
    pot(m,u,z,h+.61,1.95);
  }
  // Gaps give access to the steps on both sides of each bed.
  for(const [u,length]of [[-11.8,12.2],[7.05,17.8],[20.49,3.7]]){
    const cx=x+s*u;
    wall(m,cx,23.49,length,1.46,-.08,.28,base);
    m.foliage(()=>m.box(cx,23.49,length-.16,1.24,.24,.99,0x384a30));
    m.rect(cx,23.49,length,1.46,.99);
  }
  for(const k of [-1,1]){
    const u=x+k*12.44;
    m.box(u,23.91,6.78,.84,-.16,.34,pale);
    m.box(u,23.88,6.34,.81,.34,1.18,0x805040);
    face(m,u,24.321,4.98,.55,.63,0xc89c51);
    m.rect(u,23.93,6.78,.9,1.22);
  }
}

// The low centre garden sits between two shorter flights. Four strips
// frame the grass and a single low stone ornament stands at the centre.
function garden(m){
  const front=21.7;
  stair(m,0,front,24,10.4,0,3.2,16,0xbdb7aa);
  wall(m,0,5.66,24,11.36,-1.2,3.2);
  m.tread(0,5.66,24,11.36,3.2);
  // The lawn slopes back from the short central flight. It must not
  // form a sheer wall across the lower steps at eye height.
  const frontZ=17.82,backZ=8.36,top=z=>2.38+(frontZ-z)*.157;
  const strip=(l,r,a,b,dy,c)=>m.face([l,top(a)+dy,a],[r,top(a)+dy,a],
    [r,top(b)+dy,b],[l,top(b)+dy,b],c);
  face(m,0,frontZ,15,1,2.38,stone);
  face(m,0,frontZ+.07,15.14,2.26,2.39,pale);
  face(m,0,backZ,15,3.18,top(backZ),stone);
  strip(-7.54,7.54,frontZ,backZ,0,pale);
  for(const s of sides){
    const x=7.5*s;
    m.face([x,1,frontZ],[x,3.15,backZ],[x,top(backZ),backZ],[x,2.38,frontZ],base);
    m.beam([x,2.33,frontZ],[x,top(backZ)-.05,backZ],.15,pale);
  }
  m.rect(0,13.09,15,9.46,4.5);
  m.turf(()=>{
    strip(-7.23,7.23,17.49,8.63,.054,0x61783b);
    if(m.near)for(const s of sides){
      const u=s*3.18;
      strip(u-2.26,u+2.26,14.52,11.18,.13,0x3a542b);
      strip(u-2.21,u+2.21,14.48,11.25,.2,0x496333);
      face(m,u,14.54,4.57,top(14.54)+.04,top(14.54)+.2,0x36472b);
    }
  });
  const datum=top(13.81);
  wall(m,0,13.81,1.45,1.29,datum-.14,datum+.2,pale);
  wall(m,0,13.81,1.08,.94,datum+.17,datum+.64);
  m.box(0,13.81,1.25,1.06,datum+.6,datum+.78,pale);
  for(const s of sides){
    const x=12.72*s;
    wall(m,x,5.53,1.47,11.12,-.43,3.46,base);
    m.rect(x,10.74,1.47,21.55,4.35);
    m.foliage(()=>m.box(x,5.4,1.38,11.15,3.4,4.32,0x344e2c));
    // The hedge runs downhill, retaining the shape of the short stair.
    for(let i=0;i<4;i++){
      const l=10.92+2.65*i,t=3.82-i*.79;
      m.box(x,l,1.65,2.79,-.24,t,base);
      m.foliage(()=>m.box(x,l,1.51,2.71,t-.12,t+.52,0x435632));
    }
  }
  if(m.near){
    for(const s of sides)for(let i=0;i<8;i++){
      const u=s*(8+.43*i);
      m.box(u,4.6,.22,1.02,3.18,3.25,tint(base,i%2?.91:1));
    }
  }
}

function wing(m,s){
  // Narrow opening between the observatory windows and the steps.
  // The rear side faces the library, with glazing around the service door.
  const x=s*47.27,w=34.6;
  wall(m,x,-22.98,w,9.28,-2,11.18,0xb1ac9f);
  m.rect(x,-22.98,w,9.28,12.62);
  m.box(x,-23,w+.24,9.33,11.14,11.39,pale);
  if(!m.near)return;
  for(const k of [33.16,61.73]){
    const u=k*s;
    face(m,u,-27.64,2.54,8.58,10.4,dark);
    m.box(u,-27.68,2.8,.34,8.5,8.66,pale);
    m.box(u,-27.69,.14,.16,8.61,10.41,base);
    m.box(u,-27.68,2.47,.16,9.65,9.8,base);
  }
  // A thin screen with corner stays. Leave the space between the bars
  // open instead of adding a translucent material to the district.
  for(let j=0;j<=10;j++){
    const u=s*(30.21+j*3.35);
    m.box(u,-26.23,.097,.097,11.38,14.85,0x777976);
    if(j%5===0)m.beam([u,14.72,-26.23],[u,11.35,-23.69],.1,0x868984);
  }
  for(let j=0;j<4;j++)m.box(x,-26.23,33.5,.076,11.77+j,11.84+j,0x969894);
  // A row of unoccupied sockets is visible from the west.
  for(let j=0;j<9;j++)m.disc(s*(33.72+j*3.16),-18.96,.122,11.38,12.47,0x858783,6);
}

function parapet(m){
  for(const s of sides){
    const u=s*21.46;
    face(m,u,.093,17.56,11.66,12.59,0x464340);
    for(let j=0;j<9;j++){
      const x=s*(13.6+j*1.98);
      const open=j===2||j===3||j===4||j===6||j===8;
      if(!open)wall(m,x,.132,1.955,.168,11.62,12.62,stone);
      else if(m.near)face(m,x,.132,1.48,11.69,12.5,j%2?0x36383a:0x292e32);
    }
    if(m.near)for(let i=0;i<=9;i++){
      const x=s*(12.57+i*1.98);
      m.box(x,.199,.23,.25,11.61,12.68,pale);
    }
  }
  for(const [h,w,c] of [[5.39,.25,base],[9.32,.21,0xd8d1c8],[11.47,.17,base],[12.61,.21,pale],[14.72,.26,pale]]){
    for(const s of sides)wall(m,s*18.1,.14,25.46,.24,h,h+w,c);
  }
  if(m.near)for(const s of sides){
    // A notch in the coping traces the front of the inset upper gallery.
    for(const [u,v,h] of [[8.39,15.88,14.1],[22.84,14.1,14.44]]){
      const x=s*u;
      m.box(x,.338,v,.27,h,h+.19,0xaca69f);
      m.box(x,.356,v+.05,.31,h+.18,h+.31,pale);
    }
    m.beam([s*15.76,14.22,.34],[s*16.42,14.63,.34],.21,pale);
    for(let i=0;i<6;i++){
      const x=s*(3.4+4.96*i);
      m.box(x,.315,.24,.42,14.44,14.98,0xb2aaa0);
      m.box(x,.443,.35,.59,14.89,15.14,stone);
    }
    // Repeated shallow joints across the block below the two dark bands.
    for(const y of [6.08,8.42,10.42,13.36])
      face(m,18.68*s,.071,25.78,y,y+.056,0xada699);
  }
  // Repeat the two fixed pictures on the same atlas as Pyongyang Station.
  // No lettering is invented for the indistinct line below them.
  pictures(m,.68,6.2,5.8);
  for(const s of sides){
    const x=s*2.36;
    m.box(x,.54,4.68,.23,5.94,12.29,0x37382f);
    m.box(x,.78,4.64,.19,12.18,12.31,0x62574a);
  }
}

// A shallow hip with a raised border, the long ridge parallel to the river.
// The folds run from the eaves towards the nearest hip or the ridge.
function canopy(m){
  const w=32.24,d=12.72,h=20.32,r=24.9,crest=22;
  m.box(0,0,2*w-.4,2*d-.14,19.73,h,0x83796f);
  m.box(0,0,2*w,2*d,19.75,20.02,pale);
  const near=m.near;
  for(const k of sides){
    const a=[-w,h,k*d], b=[w,h,k*d], l=[-r,crest,0],e=[r,crest,0];
    m.face(a,b,e,l,k>0?0x99887b:0x857669);
    m.tri([k*w,h,-d],[k*w,h,d],[k*r,crest,0],0x928574);
    m.beam(a,l,.19,pale);
    m.beam(b,e,.19,pale);
    m.beam([k*w,h,-d],[k*w,h,d],.28,0xb24e3b);
    if(!near)continue;
    for(let i=-28;i<=28;i++){
      const x=i*1.08;
      m.beam([x,h+.03,k*d],[Math.max(-r,Math.min(r,x)),crest+.04,0],.089,0x685f55);
    }
    for(let i=-9;i<=9;i++)m.beam([k*w,h+.039,i*1.18],[k*r,crest+.04,0],.082,0x756c64);
  }
  m.beam([-r,crest,0],[r,crest,0],.22,0xd1cac2);
}

// Photographs from the study house show eight pairs of window bays
// flanking an orange door and a broad raised connection to the west.
function rear(m){
  wall(m,0,-10.93,60.36,14.58,-1.23,19.87,0xa69c91);
  m.rect(0,-10.3,60.36,15.84,21.92);
  if(!m.near)return;
  for(const s of sides)for(let j=0;j<8;j++){
    const x=s*(4.55+3.26*j);
    face(m,x,-18.284,1.81,16.26,18.81,0x353b42);
    for(const u of [-.93,0,.93])m.box(x+u,-18.34,.095,.11,16.16,18.88,base);
    m.box(x,-18.34,1.86,.107,17.68,17.83,base);
    m.box(x,-18.35,2.04,.32,16.07,16.21,pale);
    if(j>5){
      face(m,x,-18.29,1.9,11.92,14.87,0x383a3b);
      m.box(x,-18.38,.18,.12,11.9,14.91,base);
      m.box(x,-18.38,2.04,.12,13.91,14.07,base);
    }
  }
  face(m,0,-18.275,2.76,15.74,19.29,0x9b5736);
  m.box(0,-18.33,.115,.14,15.8,19.3,0x614235);
  m.box(0,-18.42,3.21,.64,19.19,19.41,pale);
}

function pavilion(m){
  // A full-height central body. The steps either side have their own
  // collision surfaces so the footprint never seals them off.
  wall(m,0,-9.17,64.26,18.4,-1.42,14.92);
  wall(m,0,-9.04,63.34,18.52,14.93,15.29,pale);
  m.rect(0,-9.17,64.26,18.4,22);
  // Side walls behind the inclined rows, seen when approaching from the east.
  for(const s of sides){
    wall(m,s*31.99,-9.29,.58,18.51,6.93,14.89,pale);
    wall(m,s*31.97,-9.17,.72,18.53,14.89,15.26,stone);
  }
  // A narrow gallery behind the open slit. Under the overhang, keep
  // the structural courses in shadow even when the sun is high.
  m.box(2.13,-9.4,63.24,18.99,15.27,15.56,0xc7bfb0);
  m.box(2.13,-9.46,61.14,18.36,15.54,15.83,pale);
  parapet(m);
  // The masonry walls stop at the glass. The front has ten fixed lights.
  m.frame(2.13,-26.36,0,()=>{
    wall(m,0,-.24,56.34,15.84,15.74,19.94,0xbcb6ad);
    wall(m,0,1.12,61.17,18.21,15.41,15.94,pale);
    m.box(0,8.01,52.7,1.03,15.87,19.77,0x31373a);
    m.frame(0,6.8,0,()=>rear(m));
    canopy(m);
    if(!m.near)return;
    for(let i=0;i<10;i++){
      const u=(i-4.5)*5.2;
      face(m,u,8.591,5.14,16.03,19.65,i%3?0x333f48:0x3f4b55);
      face(m,u,8.625,4.93,18.93,19.53,0x28353e);
      for(const x of [u-2.54,u+2.54])m.box(x,8.62,.18,.42,15.9,19.76,0x84796d);
    }
    m.box(0,8.76,53.61,.44,15.85,16.19,0xc2b7a4);
    m.box(0,8.57,54.61,.53,19.41,19.93,0x635d56);
    for(const s of sides)for(let j=0;j<4;j++){
      const z=5.64-3.34*j;
      m.frame(s*28.27,z,s*PI/2,()=>face(m,0,.049,2.21,16.52,19.29,0x42484a));
    }
  });
}

// Walkway above the west service lane. The rear photo shows the
// edge of its deck, while the underside and parapet are estimates.
function passage(m){
  // The footway points at the central door. Bring the estimated west
  // steps up from the library forecourt without closing the service lane.
  const x=.65,w=41.46,west=-73.51,east=-37.77,z=(west+east)/2,d=east-west;
  m.box(x,z,w,d,15.05,15.79,0xb9b5ad,TEX.paving,2.29,2.29);
  m.loft(x,z,w,d,15.79,15.05);
  wall(m,x,-65.83,w,15.36,10.53,15.065,base);
  m.tread(x,-65.83,w,15.36,15.79);
  m.frame(x,0,PI,()=>stair(m,0,78.45,18.2,4.94,13.5,2.29,13,stone));
  for(const s of sides){
    const u=x+s*20.53;
    wall(m,u,z,.45,d,15.75,16.57);
    m.box(u,z,.49,d,16.53,16.69,pale);
    m.rect(u,z,.49,d,16.69,15.7);
    if(m.near)for(let i=1;i<10;i++)m.box(u,-37.95-3.51*i,.55,.46,15.74,16.79,base);
    const t=x+s*14.88;
    wall(m,t,west+.19,11.65,.42,15.73,16.59);
    m.box(t,west+.19,11.69,.49,16.57,16.71,pale);
    m.rect(t,west+.19,11.69,.49,16.71);
    const a=x+s*9;
    m.beam([a,13.73,-78.45],[a,16.03,west],.35,base);
    m.beam([a,14.39,-78.45],[a,16.68,west],.135,pale);
    m.rect(a,-75.98,.46,4.96,16.68);
    for(let i=0;i<=5;i++){
      const h=13.5+2.29*i/5;
      m.box(a,-78.45+.988*i,.18,.18,h+.04,h+.91,stone);
    }
  }
}

// Paired streetlights at the edge of the vehicle lanes. Two arms sweep
// up from each white post and the lower shaft has a blue enamel sleeve.
function light(m,x,z){
  const white=0xeee9db, blue=0x297795;
  m.disc(x,z,.22,-.3,1.41,blue,8);
  m.disc(x,z,.141,1.4,12.44,white,8);
  m.rect(x,z,.47,.47,12.55);
  if(!m.near)return;
  m.disc(x,z,.31,-.21,.26,0x3f6373,8);
  for(const y of [1.34,1.52,9.86,11.15,12.24])m.disc(x,z,.17,y,y+.09,0xb5b6ab,9);
  // Angled arms, braces and an oval, luminous underside.
  for(const k of sides){
    const point=(t,h)=>[x+k*t*.53,h,z+k*t*.85];
    const a=point(.04,11.23),b=point(.23,12.18),c=point(.87,12.75),d=point(2.27,13.3);
    m.beam(a,b,.119,white);
    m.beam(b,c,.106,white);
    m.beam(c,d,.106,white);
    m.beam(point(.08,11.29),c,.078,white);
    m.frame(d[0],d[2],-.56,()=>{
      m.ring(0,k*.24,.166,.318,13.23,.291,.6,13.43,0xfff3d4,8,null,0,TEX.flame);
      m.ring(0,k*.24,.30,.61,13.43,.18,.47,13.63,white,8,0xbbb8a8);
      m.disc(0,k*.24,.132,13.22,13.25,0xfff5ce,7);
    });
  }
  m.box(x,z-.11,.44,.32,5.32,6.02,0xb6bab4);
  m.box(x,z-.271,.34,.05,5.4,5.88,0x979e9a);
  m.box(x+.15,z-.3,.042,.069,5.55,5.69,0x747b7c);
}
export function reviewingStand(m){
  m.frame(-187.16,21.8,-PI/2+.011,()=>{
    for(const s of sides){
      bank(m,s);
      wing(m,s);
      for(const u of [22.8,61.5]){
        light(m,s*u,37.1);
        light(m,s*u,63.8);
      }
    }
    garden(m);
    pavilion(m);
    passage(m);
  });
}
