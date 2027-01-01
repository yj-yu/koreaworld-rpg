// The towers share the first three retail levels. Each keeps its own
// six-corner street outline, entrance pin, lift and rooftop collision.
import assert from 'node:assert/strict';
import {hotelGlazing} from './songpa-hotel-glass.mjs';
import {splitPalette} from './split-palette.mjs';
import {officeKit} from './teheran-office.mjs';
import {shopfront} from './yeouido-facades.mjs';
import {offset} from './yeouido-station-lobby.mjs';
import {roofTerraces} from './roof-terraces.mjs';
import {roofStairs} from './roof-stairs.mjs';

const ink=0x1c2b35,graphite=0x36444f,steel=0x677986,alloy=0xa9b8bd;
const bronze=0xa68255,brass=0xe2c593,oak=0xad8763,stone=0xb8b6af;
const roof=125.4;
const round=x=>+x.toFixed(3);

function entrance(k,w,hotel){
  const mid=w.length/2-(hotel?0:6.4),width=hotel?1.12:1.06;
  const pos=(a,d,y=0)=>w.p(mid+a,y,d);
  const level=(a,d)=>k.grade(pos(a,d));
  const porch=[...k.world(pos(0,1.2)).map(round),3.2];
  const sill=level(0,.32),walk=level(0,1.2),head=sill+2.82;
  const high=walk+4.27,low=high-(hotel?.34:.27);
  const half=hotel?5.98:5.46,depth=hotel?3.93:3.44;
  const trim=hotel?bronze:steel,light=hotel?brass:alloy;
  const rib=(a,b,...args)=>w.extrusion(mid+a,mid+b,...args);
  const pane=(a,b,...args)=>w.surface(mid+a,mid+b,...args);
  const box=(a,b,d,D,y,h,lift=false)=>{
    const plan=k.rect(a,b,d,D).map(([u,v])=>{
      const [x,,z]=pos(u,v);
      return [x,z];
    });
    k.volume(plan,y,h,lift);
  };

  // Double doors, three pairs. The plinth meets the terrain at every
  // jamb. Keep the first solid pane at the face of the door collider.
  box(-half,half,-.21,.26,walk-1,k.one,0);
  pane(-half,half,sill-1,k.one-.14,.134,k.uv('lobby'));
  rib(-half+.052,half-.052,k.one-.21,k.one-.12,.036,.166,trim,light);
  rib(-3*width-.14,3*width+.14,head,head+.23,.084,.346,graphite,light,ink);
  for(let i=-3;i<3;i++){
    const a=i*width,b=a+width;
    const foot=(u,d,y)=>pos(u,d,level(u,.31)+y);
    k.face([foot(a,.04,.076),foot(b,.04,.076),foot(b,.322,.076),foot(a,.322,.076)],light);
    k.face([foot(a,.322,-.42),foot(a,.322,.076),foot(b,.322,.076),foot(b,.322,-.42)],trim);
    pane(a,b,sill-.55,head,.26,k.uv('lobby',(i+6)/12,(i+7)/12,.97,.53));
    const grip=i%2===0?b-.16:a+.16;
    rib(grip-.028,grip+.028,sill+.61,sill+1.94,.329,.391,light);
    pane(grip+.028,grip-.028,sill+.61,sill+1.94,.329,light);
    for(const h of [.71,1.79])
      rib(grip-.017,grip+.017,sill+h,sill+h+.067,.245,.34,trim);
    pane(a+.044,b-.044,sill+1.13,sill+1.195,.276,alloy);
    k.detail(()=>{
      for(let j=1;j<=5;j++){
        const x=a+j*width/6;
        pane(x-.037,x+.037,sill+1.05,sill+1.092,.276,stone);
      }
      pane(a+.04,b-.04,head+.073,head+.119,.362,k.uv('light'));
    });
  }
  for(let i=-3;i<=3;i++){
    const x=i*width;
    rib(x-.05,x+.05,sill-.54,head+.06,.13,.31,trim,light);
    rib(x-.033,x+.033,head+.21,k.one-.13,.125,.202,steel,alloy);
  }
  for(const side of [-1,1]){
    const end=side*(half-.22);
    rib(end-.22,end+.22,level(end,.2)-.56,k.one-.14,.11,.39,trim,light);
    pane(end-.068,end+.068,sill+.24,k.one-.22,.407,k.uv(hotel?'light':'liner'));
  }
  const mark=half-1.16;
  rib(mark-.48,mark+.48,sill+1.71,sill+2.02,.11,.18,trim);
  k.nameplate(w,mid+mark,sill+1.65,.242,.45,'209');

  // A continuous roof and deep fascia. The two hotel columns lie
  // outside the pedestrian target. The office hood is cantilevered.
  const l=half-.24;
  rib(-l,l,low+.023,high-.021,.092,depth-.04,ink,steel,hotel?0x886746:graphite);
  rib(-l-.036,l+.036,low,high,depth-.14,depth,trim,light,ink);
  pane(l+.036,-l-.036,low,high,depth-.14,trim);
  pane(-l+.1,l-.1,low+.048,low+.107,depth+.013,k.uv('light'));
  box(-l,l,.06,depth,low,high,0);
  for(let j=0;j<11;j++){
    const a=(j-5)*l/5.5;
    const t=hotel?.304:.09;
    w.cap(mid+a-t,mid+a+t,low+.004,depth-.22,.39,hotel?bronze:k.uv('liner'));
    if(hotel)w.cap(mid+a-.071,mid+a+.071,low-.013,depth-.45,.78,k.uv('light'));
  }
  if(hotel)for(const s of [-1,1]){
    const a=s*(l-.57),d=depth-.82,y=level(a,d)-.62;
    rib(a-.234,a+.234,y,low+.06,d-.21,d+.21,bronze);
    pane(a+.234,a-.234,y,low+.05,d-.21,bronze);
    box(a-.234,a+.234,d-.21,d+.21,y,low);
    for(let j=-1;j<=1;j++){
      const x=a+j*.117;
      pane(x-.023,x+.023,sill+.11,low,d+.224,brass);
    }
  }
  k.nameplate(w,mid,high+.31,.253,hotel?1.22:1.05,hotel?'SOFITEL':'KT SONGPA');
  return porch;
}

function podium(k,site,hotel,coll){
  const skin=shopfront(k,site,k.one,{
    cornice:ring=>k.border(ring,k.one-.19,k.one,.029,graphite,steel),
  });
  const walls=k.sides(skin.pts),door=hotel?2:5;
  const porch=entrance(k,walls[door],hotel);
  coll.push({...skin,lift:false});
  const lip=offset(skin.pts,.032);
  const upper=k.tier(lip,k.one-.028,k.first,0x7c8885);
  const warm=hotel?bronze:steel;
  for(const [i,w] of walls.entries()){
    const m=w.length/2-(hotel?0:6.4),n=Math.round(w.length/2.62);
    // Keep the storefront rails below 11 cm, including the returns.
    // Actual street lettering is placed by the worker on the survey.
    for(let j=1;j<n;j++){
      const t=j*w.length/n;
      if(i===door && Math.abs(t-m)<6.34)continue;
      const y=k.grade(w.p(t,0,.08));
      w.extrusion(t-.049,t+.049,y-.47,k.one-.22,.031,.094,warm,alloy);
      if(j%3===0)k.detail(()=>w.surface(t-.017,t+.017,y+.18,k.one-.25,.107,alloy));
    }
    for(const y of [k.one-.37,k.one-1.77])
      w.surface(.03,w.length-.03,y-.058,y+.058,.079,steel);
    const a=upper[i],length=a.length;
    const count=Math.max(2,Math.round(length/2.85));
    for(let j=0;j<count;j++){
      const u=j*length/count,v=(j+1)*length/count;
      a.surface(u,v,k.one,k.first,0,k.uv('lobby',(j%6)/6,(j%6+1)/6));
      if(j)a.extrusion(u-.058,u+.058,k.one-.036,k.first-.18,-.01,.079,warm,alloy);
    }
    a.surface(0,length,k.two-.19,k.two+.053,.083,graphite);
    a.surface(0,length,k.two-.025,k.two+.028,.101,k.uv('liner'));
  }
  k.border(lip,k.first-.31,k.first,.358,graphite,alloy);
  // The towers have different DEM anchors. The arcade levels and the
  // bridge are set in a single world elevation across both sites.
  k.proxy(hotel?[-20.2,10.4,-23.9,32.9]:[-11.15,22.5,-19.2,24.3],site.podium??6.5,k.first,0x596877);
  return porch;
}

// A single second-floor gallery north of the mapped service road.
// Its ends return into the two podiums, with no ground obstruction.
function bridge(k){
  const bounds=[10.29,33.61,-13.26,-7.28],low=k.one-.33;
  const frame=k.tier(k.rect(...bounds),low,k.two,steel);
  for(const [i,w] of frame.entries()){
    const l=w.length;
    if(i%2){w.surface(0,l,low,k.two,0,graphite);continue;}
    w.surface(0,l,low,k.one,0,graphite);
    w.surface(0,l,k.one,k.two,0,k.uv('gallery'));
    for(let j=1;j<12;j++){
      const s=l*j/12;
      w.extrusion(s-.081,s+.081,k.one-.087,k.two-.016,-.022,.162,
        j%3===0?bronze:steel,alloy);
    }
    w.extrusion(0,l,k.two-.265,k.two,0,.306,graphite,alloy,steel);
    w.surface(.27,l-.27,k.two-.196,k.two-.129,.321,k.uv('light'));
    w.extrusion(0,l,k.one,k.one+.73,0,.143,steel,alloy,graphite);
    w.cap(.39,l-.39,low-.025,-.35,-.49,k.uv('light'));
    k.edge(w,.22,l-.22,k.two,.89);
  }
  k.proxy(bounds,low,k.two,0x496577);
}

function parapet(k,plan){
  // Continuous corners follow both the long rakes and their short
  // returns. The colliding polygon uses the very same mitre lines.
  const out=offset(plan,.035),back=offset(plan,-.24),h=roof+.98;
  const inside=k.sides(back),p=([x,z])=>[x,h,z];
  for(const [i,w] of k.sides(out).entries()){
    const j=(i+1)%plan.length;
    w.surface(0,w.length,roof,h,0,steel);
    inside[i].surface(inside[i].length,0,roof,h,0,stone);
    k.face([out[i],back[i],back[j],out[j]].map(p),alloy);
    k.volume([out[i],out[j],back[j],back[i]],roof-.06,h);
  }
}

// The south glass opens to Seokchon Lake. Cant the west curtain wall
// in four broad returns towards the tower and lake. The exact angle,
// pier spacing and level heights are a fit to the six-corner footprint.
function guestRooms(k){
  const plan=[[-19.04,-23.6],[10.21,-23.6],[10.21,32.4]];
  for(let i=0;i<4;i++){
    const z=32.4-14*i;
    plan.push([-19.04,z]);
    plan.push([-21.46,z-11.98]);
  }
  const sides=k.tier(plan,k.first,roof,0x899494);
  k.proxy([-20.34,10.21,-23.6,32.4],k.first,roof,graphite);
  const floor=n=>k.first+(n-4)*(roof-k.first)/28;
  for(const [i,w] of sides.entries()){
    const l=w.length,short=l<5,view=i===2;
    const bays=Math.round(l/3.55),cols=2*bays;
    const u=(i*5%(17-bays))/16;
    if(short){
      w.surface(0,l,k.first,roof,0,k.uv('reveal'));
      w.extrusion(.039,l*.49,k.first+.03,roof-.03,0,.12,graphite,alloy);
      w.surface(.12,.23,k.first,roof,.142,bronze);
    }else{
      // One atlas row per storey. Align every mullion with the same
      // reflection on each side of the public floor at the pool.
      const glass=(a,b)=>w.surface(0,l,floor(a),floor(b),0,
        k.uv('office',u,u+cols/32,(35-a)/34,(35-b)/34));
      glass(4,16);
      glass(17,32);
      const y=floor(16),h=floor(17);
      if(view){
        w.surface(0,l,y,h,0,k.uv('pool'));
        w.extrusion(0,l,y,y+.88,0,.46,0x356775,alloy,graphite);
        w.surface(2.1,l-2.1,y+.47,y+.71,.477,k.uv('liner'));
        for(let j=1;j<12;j++){
          const m=j*l/12;
          w.extrusion(m-.046,m+.046,y+.86,h-.042,0,.156,alloy,steel);
        }
      }else glass(16,17);
      const front=i>=2;
      // The paired metal reveals and dark piers stop at the pool.
      // On the street side, wider spandrels mask part of the glazing.
      for(let j=0;j<=bays;j++){
        const a=j*l/bays,b=Math.min(l,a+(front?.184:.34));
        const left=j===bays?l-.27:a;
        const deep=j%3===0?.364:.219;
        for(const [lo,hi] of [[4,16],[17,32]]){
          const y=floor(lo)+(lo===4?.03:-.031),h=floor(hi)-.041;
          w.extrusion(left,b,y,h,0,deep,graphite,steel,ink);
          w.surface(left+.029,left+.087,y,h,deep+.016,j%3?steel:bronze);
          if(j===bays)continue;
          const m=a+l/(bays*2);
          k.detail(()=>w.extrusion(m-.04,m+.04,y,h,0,.081,steel,alloy,graphite));
        }
      }
      for(let j=5;j<32;j++){
        if(j===16||j===17)continue;
        const y=floor(j),band=j%4===3?.145:.073;
        w.extrusion(.016,l-.016,y-band,y+.064,-.015,.134,graphite,steel,ink);
      }
      // Bronze cheeks alternate across two-storey room groups.
      if(front)k.detail(()=>{
        for(let j=0;j<bays;j++)for(let n=5+j%3;n<31;n+=4){
          if(n===15||n===16)continue;
          const a=(j+.5)*l/bays;
          w.extrusion(a-.068,a+.068,floor(n)+.11,floor(n+2)-.17,-.014,.205,bronze,brass);
        }
      });
    }
  }
  parapet(k,plan);
  for(const n of [4,16,17,32]){
    const y=n===4?k.first+.30:floor(n);
    k.border(plan,y-.36,y,.53,graphite,n===32?alloy:bronze);
  }
  const face=sides[2];
  for(const n of [16,17,32]){
    const y=floor(n);
    face.surface(1.21,face.length-1.21,y-.18,y-.09,.551,k.uv('light'));
  }
}

// A folded band follows each office floor around the three more
// opaque city elevations. The small change in depth catches the light
// at an angle, independently of the pattern behind the spandrel.
function wave(k,w,panels,phase,y){
  const l=w.length;
  const sample=i=>{
    // Both ends close inside the corner posts.
    const a=i/panels,t=.09+a*(l-.18);
    const bend=Math.sin(2*Math.PI*a+phase);
    const d=.408+.221*bend;
    const low=y+.58+.52*bend;
    const top=low+1.16+.17*Math.cos(2*Math.PI*a+phase);
    return {t,low,top,d};
  };
  for(let j=0;j<panels;j++){
    const a=sample(j),b=sample(j+1);
    const point=(q,Y,D)=>w.p(q.t,q[Y],D??q.d);
    const quad=(lo,hi,back,front,col)=>k.face([
      point(a,lo,back),point(a,hi,front),point(b,hi,front),point(b,lo,back),
    ],col);
    quad('low','top',null,null,0x9aabb3);
    quad('low','low',-.016,null,graphite);
    quad('top','top',null,-.016,alloy);
    k.detail(()=>{
      const lip=(q,v)=>w.p(q.t,q.low+v,q.d+.021);
      k.face([lip(a,.12),lip(a,.21),lip(b,.21),lip(b,.12)],steel);
    });
  }
}

function lakeOffice(k){
  const box=[-10.18,21.72,-18.52,23.89];
  const [x,X,z,Z]=box;
  const plan=k.rect(...box),sides=k.sides(plan);
  const floor=n=>k.first+(n-4)*(roof-k.first)/25;
  k.proxy(box,k.first,roof,0x527694);
  for(const i of [0,1,3]){
    const w=sides[i],len=w.length,bays=i===0?10:14;
    w.surface(0,len,k.first,roof,0,k.uv('office',i/42,(i+2*bays)/42,31/37,6/37));
    for(let j=1;j<bays;j++){
      const a=len*j/bays;
      w.extrusion(a-.068,a+.068,k.first+.03,roof-.043,0,.128,steel,alloy,graphite);
    }
    for(let j=4;j<=28;j++){
      wave(k,w,i===0?6:8,(j-4)*.312+i*.73,floor(j));
    }
    for(const a of [.28,len-.28])
      w.extrusion(a-.26,a+.26,k.first+.036,roof-.047,0,.66,steel,alloy,ink);
  }

  // Keep the lake elevation clear. The four notches are real bays
  // with floors, recessed windows and overhead slabs. Their rhythm,
  // depth and individual levels are estimates.
  const south=sides[2],span=X-x,depth=3.34;
  const reveal=(a,b,j,n)=>{
    const u=X-b,v=X-a;
    south.surface(u,v,floor(j),floor(n),0,
      k.uv('office',(.074+.67*u/span),(.074+.67*v/span),(35-j)/37,(35-n)/37));
    const count=Math.round((b-a)/2.05);
    for(let i=1;i<count;i++){
      const m=u+(v-u)*i/count;
      south.extrusion(m-.057,m+.057,floor(j)+.028,floor(n)-.031,0,.19,alloy,steel,graphite);
    }
  };
  const frames=new Map();
  let start=4;
  for(const [j,mid] of [[8,-3.45],[14,2.54],[20,8.64],[26,14.83]]){
    const y=floor(j),h=floor(j+1),l=mid-4.94,r=mid+4.94;
    const cut=[plan[0],plan[1],plan[2],[r,Z],[r,Z-depth],[l,Z-depth],[l,Z],plan[3]];
    k.volume(plan,floor(start),y);
    reveal(x,X,start,j);
    k.volume(cut,y,h);
    reveal(x,l,j,j+1);
    reveal(r,X,j,j+1);
    start=j+1;
    const u=X-r,v=X-l;
    frames.set(j,[u,v]);
    frames.set(j+1,[u,v]);
    south.cap(u,v,y,-depth,0,stone);
    south.cap(u,v,h,0,-depth,graphite);
    for(const [i,w] of k.sides(cut).slice(3,6).entries()){
      const len=w.length;
      if(i===1){
        w.surface(0,len,y,h,0,k.uv('lobby',0,.5,.975,.52));
        for(let m=1;m<6;m++){
          const a=m*len/6;
          w.extrusion(a-.053,a+.053,y+.02,h-.02,0,.154,bronze,alloy,ink);
        }
      }else w.surface(0,len,y,h,0,k.uv('reveal'));
    }
    for(const [a,b] of [[u-.4,u],[v,v+.4]])
      south.extrusion(a,b,y-.32,h+.31,0,.45,alloy,steel,graphite);
    south.extrusion(u,v,y-.32,y,0,.45,alloy,stone,graphite);
    south.extrusion(u,v,h,h+.31,0,.45,alloy,steel,graphite);
    south.cap(u+.32,v-.32,h-.025,-.35,-.57,k.uv('light'));
    k.edge(south,u+.025,v-.025,y,1);
    south.surface(u+.036,v-.036,y+.11,y+.87,.059,k.uv('liner'));
    k.garden([l+.09,l+1.53,Z-2.7,Z-.5],y);
    k.garden([r-1.53,r-.09,Z-2.7,Z-.5],y);
  }
  k.volume(plan,floor(start),roof);
  reveal(x,X,start,29);
  for(let j=5;j<=28;j++){
    const y=floor(j),frame=frames.get(j);
    const runs=frame?[[.04,frame[0]-.06],[frame[1]+.06,span-.04]]:[[.04,span-.04]];
    for(const [u,v] of runs)south.extrusion(u,v,y-.18,y+.043,0,.225,steel,alloy,graphite);
    if(j%6===1)south.surface(.08,span-.08,y-.141,y-.072,.241,k.uv('liner'));
  }
  // Close the underside and the deck only once across the stacked lots.
  parapet(k,plan);
  south.cap(0,span,k.first,0,z-Z,graphite);
  k.roof(plan,roof,0x899494);
  for(const y of [k.first+.30,roof])k.border(plan,y-.37,y,.739,steel,alloy);
}

// A glazed lantern above the lake lounge. Its skylight has a closed
// upstand, separate frame and individual panes when viewed from above.
function lounge(k){
  const plan=k.rect(-8.65,6.58,17.4,27.63),top=128.92;
  for(const [i,w] of k.tier(plan,roof,top,steel).entries()){
    const len=w.length,n=i%2?6:9;
    w.surface(0,len,roof,top,0,k.uv('lobby',0,n/12,.48,.01));
    for(let j=0;j<=n;j++){
      const a=.034+j*(len-.21)/n;
      w.extrusion(a,a+.142,roof+.31,top-.032,0,.21,bronze,brass,ink);
    }
    w.extrusion(0,len,roof,roof+.39,0,.126,ink,alloy);
    w.surface(.31,len-.31,top-.188,top-.096,.453,k.uv('light'));
  }
  k.border(plan,top-.29,top,.43,bronze,brass);
  const skylight=[-7.3,5.3,18.89,26.15];
  k.box(skylight,top,129.39,graphite,bronze);
  const glass=k.strip([-7.3,26.15],[-7.3,18.89]);
  for(let i=0;i<7;i++)for(let j=0;j<3;j++){
    const d=i*1.8,l=j*2.42;
    glass.cap(l+.083,l+2.34,129.409,-d-1.72,-d-.08,
      j===1?k.uv('liner'):k.uv('reveal'));
  }
  k.proxy([-8.65,6.58,17.4,27.63],roof,top,bronze);
}

function rooftop(k,hotel,h){
  const lift=hotel?[-14.75,1.75,-9.7,5.4]:[-6.6,8.7,-13.4,1.25];
  const [l,r,a,b]=lift,x=hotel?-12:-4.05;
  const trim=hotel?bronze:steel,bright=hotel?brass:alloy;
  const body=k.box(lift,roof,h,graphite,stone);
  k.proxy(lift,roof,h,graphite);
  for(const [i,w] of body.entries()){
    const len=w.length;
    // The stairs meet the south side. Stop the metal copings short
    // of both guards and keep all the bearing surfaces flush.
    const cuts=i===2?[[0,r-x-1.54],[r-x+1.54,len]]:[[0,len]];
    for(const [u,v] of cuts){
      w.extrusion(u,v,h-.41,h-.028,0,.105,trim,bright,ink);
      if(v-u<2.2)continue;
      w.surface(u+.47,v-.47,roof+.52,h-.79,.034,k.uv('vent'));
      w.surface(u+.47,v-.47,h-.31,h-.23,.123,k.uv('light'));
      for(let j=1;j<6;j++){
        const t=u+(v-u)*j/6;
        w.extrusion(t-.046,t+.046,roof+.26,h-.45,-.027,.106,steel,alloy);
      }
    }
  }
  roofStairs(k,[x,b],[0,1],roof,h);
  const fans=hotel?[[-9,-17.25],[3,-17.25]]:[[15,-11.32],[15,-5.37]];
  for(const [x,z] of fans){
    const w=hotel?8.3:7.98,d=4.63;
    k.plant(x,z,w,d,roof,2.31);
    k.volume(k.rect(x-w/2,x+w/2,z-d/2,z+d/2),roof,roof+2.31);
  }

  // Low seats and planting flank the outlook, away from the stair run.
  const seats=hotel?[[-12.96,22.51],[-12.96,26.87]]:[[1.04,16.54],[11.37,16.54]];
  for(const [x,z] of seats){
    const w=hotel?4.15:8.21;
    const p=x-w/2,q=x+w/2;
    k.garden([p,q,z-1.73,z-.43],roof);
    k.box([p,q,z-.38,z+.29],roof,roof+.465,graphite,oak);
    k.detail(()=>{
      for(let j=0;j<4;j++){
        const v=z-.351+j*.156;
        k.block(p+.023,q-.023,v,v+.13,roof+.453,roof+.491,oak,0xc99d6e);
      }
    });
  }
  if(hotel)lounge(k);
  return [round((l+r)/2),round((a+b)/2)];
}

export async function songpaLakefront(site){
  const hotel=site.index===86;
  const mesh=officeKit({...site,blueGlass:!hotel,encodeAtlas:hotel?splitPalette:undefined,joinLetters:true,strokeRadius:.5,
    letters:{L:'11 1a 9a',K:'11 1a/91 55 25/56 57 9a',
      A:'1a 14 31 71 94 9a/28 88',P:'1a 11 71 92 94 76 26',T:'11 91/52 5a',
      E:'91 11 1a 9a/25 75',F:'91 11 1a/25 75',I:'21 81/52 59/2a 8a',
      9:'76 36 25 22 31 71 82 88 6a 3a',' ':''}},hotel?hotelGlazing:undefined);
  const coll=[],far=[],walls=[];
  const c=Math.cos(site.ry),s=Math.sin(site.ry);
  const world=([u,,v])=>[site.x+c*u+s*v,site.z+c*v-s*u];
  const base=site.ground(site.x,site.z);
  const grade=p=>site.ground(...world(p))-base;
  // A mitred cap follows each change in the surveyed ground-floor wall.
  function border(path,y,h,d,tint,cap){
    const rim=offset(path,d);
    const p=([x,z],y)=>[x,y,z];
    for(const [i,w] of mesh.sides(rim).entries()){
      const j=(i+1)%rim.length;
      const a=path[i],b=path[j],u=rim[i],v=rim[j];
      w.surface(0,w.length,y,h,0,tint);
      mesh.face([p(a,h),p(b,h),p(v,h),p(u,h)],cap);
      mesh.face([p(a,y),p(u,y),p(v,y),p(b,y)],ink);
    }
  }
  const k={...mesh,...roofTerraces(mesh,coll,far,walls),world,grade,border,
    one:28.12-base,two:31.98-base,first:35.94-base};
  const porch=podium(k,site,hotel,coll);
  if(hotel){
    bridge(k);
    guestRooms(k);
  }else{
    lakeOffice(k);
  }
  const landing=rooftop(k,hotel,site.h);
  const stops=coll.filter(p=>p.h===site.h);
  assert.equal(stops.length,1);
  assert.equal(Math.max(...coll.map(p=>p.h)),site.h);
  stops[0].lift=0;
  return {asset:await mesh.finish(),coll,far,walls,landing,porch};
}
