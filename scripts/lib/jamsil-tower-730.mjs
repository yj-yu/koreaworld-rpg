// 570 Songpa-daero. The two retail floors include the projecting
// west hall. The straight upper volume has a deeper screen towards
// Songpa-daero. See contributions/assets/jamsil-tower-730.json.
import {offices} from './jamsil-offices.mjs';
import {roofStairs} from './roof-stairs.mjs';

const first=8.76,storey=4.35,deck=first+25*storey;
const floor=i=>first+i*storey;
const plan=[-15.04,23.49,-24.71,30.58];
const bright=0xe3e1d8,metal=0xb7c0c5,shade=0x506475;
const pale=0xc3ccce,slate=0x334757,cedar=0xae7955;

// A thin, continuous inner post behind a deeper folded aluminium blade.
// Alternate which end carries the wider face over five floors so the
// joints stagger, while the glazing and the floor slabs stay level.
function fin(k,w,s,slot,west){
  const d=west?.67:.26;
  const inner=west?.117:.09;
  w.extrusion(s-.071,s+.071,first,deck-.058,.002,inner,shade,metal);
  for(let j=0;j<5;j++){
    const left=(slot+j)%2===0;
    const a=left?-.12:-.048,b=left?.047:.12;
    const y=floor(j*5)+.038,Y=floor(j*5+5)-.023;
    const depth=left?d:d-.074;
    // Raking cheeks touch the lower and upper returns. The outside
    // tip has a contrasting glint even from the far side of the road.
    const p=(u,v,t)=>w.p(s+u,v,t);
    const q=inner-.016;
    k.face([p(-.065,y,q),p(-.065,Y,q),p(a,Y,depth),p(a,y,depth)],left?metal:shade);
    k.face([p(b,y,depth),p(b,Y,depth),p(.065,Y,q),p(.065,y,q)],left?shade:metal);
    w.surface(s+a,s+b,y,Y,depth,left?bright:pale);
    k.detail(()=>{
      k.face([p(-.065,Y,q),p(.065,Y,q),p(b,Y,depth),p(a,Y,depth)],pale);
      k.face([p(.065,y,q),p(-.065,y,q),p(a,y,depth),p(b,y,depth)],shade);
      if(west)w.surface(s+a+.01,s+a+.042,y+.07,Y-.073,depth+.012,bright);
    });
  }
}

function curtain(k){
  const sides=k.tier(k.rect(...plan),first-.041,deck,0x78847c);
  for(const [i,w] of sides.entries()){
    const west=i===3,main=i%2===1,n=main?30:20,pitch=w.length/n;
    const a=[9,2,1,0][i],row=[0,8,6,3][i];
    w.surface(0,w.length,first-.041,deck,0,k.uv('office',a/32,(a+n)/32,(row+25)/34,row/34));
    for(let bay=0;bay<n;bay++){
      const s=bay*pitch;
      if(bay===0 || !west && bay%2){
        w.extrusion(Math.max(.012,s-.053),s+.053,first-.06,deck-.46,0,.099,metal,bright);
      }else fin(k,w,s,bay,west);
      if(west || bay%2===0){
        const u=s+pitch/2;
        k.detail(()=>w.surface(u-.021,u+.021,first,deck,.048,shade));
      }
    }
    for(let j=1;j<25;j++){
      const y=floor(j);
      w.surface(0,w.length,y-.062,y+.034,.026,metal);
      k.detail(()=>{
        w.cap(0,w.length,y+.034,0,.061,pale);
        w.cap(0,w.length,y-.062,.061,0,shade);
      });
    }
    w.surface(0,w.length,deck-.38,deck-.297,.141,k.uv('liner'));
    k.edge(w,.29,w.length-.29,deck,1.03);
  }
  k.border(k.rect(...plan),first-.24,first+.22,.132,slate,pale);
  k.border(k.rect(...plan),deck-.5,deck,.129,metal,bright);
  // Read the place name from the intersection without a tenant logo.
  const south=sides[2];
  south.extrusion(3.4,19.7,deck-3.72,deck-.62,.058,.319,shade,pale);
  k.nameplate(south,11.55,deck-3.04,.382,1.85,'TOWER730');
}

// Open roof garden. A low stone wall, terrace slats and the shadows
// between them distinguish the planted perimeter from the raised core.
function garden(k,h){
  const platform=[-4.5,11.8,-5.85,7.65];
  const y=deck;
  k.box(platform,y-.04,h,shade,0x93a698);
  const landing=[3.65,.9];
  roofStairs(k,[platform[0],.4],[-1,0],y,h);
  const plantRoom=[-3.89,10.51,-16.79,-7.37];
  for(const w of k.box(plantRoom,y-.055,h-.24,shade,pale)){
    w.surface(.64,w.length-.64,y+.28,h-.62,.031,k.uv('vent'));
  }
  k.border(k.rect(...plantRoom),h-.48,h-.24,.19,metal,bright);
  for(const x of [-8.9,16.8]){
    k.plant(x,-14.8,6.74,6.06,y,1.75);
    k.volume(k.rect(x-3.37,x+3.37,-17.83,-11.77),y,y+1.75);
  }
  for(const bounds of [[-11.2,20.2,26.22,28.26],[-12.88,19.98,-22.29,-20.11],
    [15.88,20.83,9.74,12.3],[15.88,20.83,16.58,19.14],
    [-12.52,-6.21,-4.42,-2.13],[-12.52,-6.21,3.04,5.31]]){
    k.garden(bounds,y);
  }
  // A real, open slatted trellis. Collision includes the posts and
  // only the canopy overhead. Leave a continuous two-metre clear path.
  k.box([-12.98,10.92,10.32,19.14],y-.06,y+.124,shade,cedar);
  k.detail(()=>{
    for(let j=0;j<32;j++){
      const x=-12.73+j*.748;
      k.roof(k.rect(x,x+.048,10.32,19.14),y+.14,0x8a654c);
    }
  });
  for(const z of [10.92,18.54]){
    for(const x of [-12.12,-5,2.12,9.24])
      k.box([x-.092,x+.092,z-.092,z+.092],y+.081,y+2.28,shade,metal);
    k.block(-12.62,9.75,z-.12,z+.12,y+2.21,y+2.34,slate,bright);
    // Back edge of the garden benches.
    k.box([-4.53,1.64,z-.37,z+.37],y+.102,y+.55,slate,cedar);
  }
  for(let j=0;j<28;j++){
    const x=-12.51+j*.819;
    k.block(x-.078,x+.078,10.42,19.06,y+2.32,y+2.43,cedar,0xcf9963);
    k.face([[x-.078,y+2.32,10.42],[x+.078,y+2.32,10.42],
      [x+.078,y+2.32,19.06],[x-.078,y+2.32,19.06]],shade);
  }
  k.volume(k.rect(-12.62,9.75,10.42,19.06),y+2.21,y+2.43);
  k.proxy(platform,y,h,0x8c9689);
  return landing;
}

export function tower730(site){
  const k=offices(site,first,5,false);
  curtain(k);
  k.proxy(plan,6.5,deck,0x627e90);
  return k.finish(garden(k,site.h));
}
