// The curved curtain wall is split into chords. A second set of faceted
// elevations runs past the service belt of the three residential towers.
import { grid } from './saemunan-glass.mjs';
import { lifeRoof,housingRoof,twinRoofs } from './dongja-roofs.mjs';

const {PI,sin,cos,sign,abs,round,max,min}=Math;
const steel=0x607788,silver=0xc3c9c9,shade=0x344955,slate=0x304555;
const copper=0x9c7a60,cream=0xd9d3c6,frame=0x7b898e;
const fix=x=>+x.toFixed(3);

function curvedOffice(){
  const arc=v=>sign(v)*abs(v)**.69;
  return Array.from({length:32},(_,i)=>{
    const a=PI*i/16;
    return [fix(-2.12+20.4*arc(cos(a))+2.3*sin(a)),fix(1.07+20.65*arc(sin(a)))];
  });
}

// The lighter band climbs through the blue glass on the north corner.
function ribbon(k,w,h,H,d,depth,tint){
  const p=(f,y,z=0)=>w.p(w.length*f,y,depth+z);
  k.face([p(0,h),p(0,h+d),p(1,H+d),p(1,H)],tint);
  k.face([p(0,h+d),p(0,h+d,-depth),p(1,H+d,-depth),p(1,H+d)],silver);
  k.face([p(0,h,-depth),p(0,h),p(1,H),p(1,H,-depth)],shade);
}

function eye(k){
  const {entry:[a,b,dx,dz],base}=k.site;
  const wall=k.strip([a-10*dx,b-10*dz],[a+10*dx,b+10*dz]);
  const curve=(u,t)=>base-.62+t*.12+t*6.46*Math.sqrt(max(0,1-((u-10)/10)**2));
  for(let j=0;j<14;j++){
    const l=10-10*cos(j*PI/14),r=10-10*cos((j+1)*PI/14);
    const p=(s,t,d)=>wall.p(s,curve(s,t),d);
    k.face([p(l,0,.08),p(l,1,.08),p(r,1,.08),p(r,0,.08)],k.uv('lobby',j/14,(j+1)/14,.74,.26));
    for(const t of [.37,.69,1]){
      const thick=t===1?.37:.087;
      const P=(u,h,d)=>wall.p(u,curve(u,t)+h,d);
      const out=t===1?.68:.17;
      k.face([P(l,0,out),P(l,thick,out),P(r,thick,out),P(r,0,out)],t===1?silver:shade);
      k.face([P(l,thick,-2.37),P(l,thick,out),P(r,thick,out),P(r,thick,-2.37)],steel);
      if(t===1)k.face([P(l,0,out),P(l,0,-2.37),P(r,0,-2.37),P(r,0,out)],shade);
    }
    if(j)wall.extrusion(l-.074,l+.074,base-.64,curve(l,1),-.13,.29,silver);
  }
}

export function lifeTower(k){
  const {base,roof:y,floors}=k.site;
  const ring=curvedOffice(),rows=floors-2;
  const glass=k.tier(ring,base,y,0xa2a59c);
  const rise=i=>y-1.39-(i<14?(14-i)*2.53:(i-14)*1.96);
  // All 28 occupied courses fit in the life tower's atlas. Continue a
  // row across adjacent chords instead of changing the reflection level.
  let column=0;
  for(const [i,w] of glass.entries()){
    const {length:l,extrusion:rib,surface}=w;
    const count=max(2,round(l/1.56));
    if(column+count>34)column=0;
    surface(0,l,base,y,0,k.uv('office',column/34,(column+count)/34));
    column+=count;
    for(let j=0;j<count;j++){
      const x=l*j/count,b=j===0?.061:.03;
      rib(x-b,x+b,base,y,-.03,.084,j===0?0x8eabb6:steel);
    }
    for(let j=1;j<=rows;j++){
      const h=base+(y-base)*j/rows;
      surface(0,l,h-.071,h,.019,0x425f70);
    }
    if(i>=14&&i<26){
      const P=(u,v)=>w.p(u,v,.145);
      const a=rise(i),b=rise(i+1);
      // Pale triangular glass above the diagonal at the railway end.
      const tex=k.uv('office',.39,.39+count/34,(y-b)/((y-base)),0);
      tex[0][1]=tex[1][1]+(tex[0][1]-tex[1][1])*(y-a)/(y-b);
      k.face([P(0,a),P(0,y),P(l,y),P(l,b)],tex);
      ribbon(k,w,a,b,.38,.31,silver);
      rib(-.046,.046,a,y,-.05,.224,frame);
    }
    rib(-.04,l+.04,y-.29,y,-.08,.21,steel,silver);
    if(i===14||i===21||i===2)rib(-.21,.21,base,y,-.09,.4,silver);
    if(i>=17&&i<19){
      const slope=t=>base+2.12+(y-base-3.72)*(t-17)/2;
      ribbon(k,w,slope(i),slope(i+1),3.32,.353,silver);
    }
  }
  eye(k);
  k.proxy([-21,16,-15.6,17.8],base,y,0x517b91);
  k.proxy([-14,10,-19.4,-15.6],base,y,0x436577);
  k.proxy([-13,10,17.8,21.56],base,y,0x5d8391);
  lifeRoof(k,ring);
}

const hull=[
  [-21,-1.27],[-18.82,-4.82],[-15.72,-7.86],[-11.84,-10.42],
  [-7.91,-10.72],[-3.54,-10.63],[1.18,-9.43],[1.18,-10.88],[6.26,-10.51],
  [10.45,-9.55],[12.26,-8.84],[13.48,-7.57],[14.14,-5.7],[14.82,-.54],
  [14.7,3.12],[13.1,3.12],[12.94,6.76],[12.32,8.79],[10.88,10.13],
  [8.42,11.29],[2.72,12.95],[-2.41,13.24],[-2.41,12.11],[-6.86,12.62],
  [-11.56,12.14],[-15.24,11.16],[-15.06,10.03],[-17.72,7.28],[-20.76,3.32],[-22.36,-1.13],
];
function housingRing(wing,shrink){
  const d=wing==='B'?-1:1;
  return hull.map(([x,z])=>[fix(d*shrink*x+(wing==='B'?.72:wing==='A'?.61:0)),
    fix(d*shrink*z+(wing==='B'?2.93:0))]);
}

export function asterium(k){
  const {base,roof:y,wing,floors}=k.site;
  const upper=wing==='A'?6:10,lower=floors-upper-3;
  const dy=(y-base)/(floors-2),cut=base+dy*lower;
  const belt=cut+dy;
  const render=(plan,lo,hi,rows,upper)=>{
    const faces=k.tier(plan,lo,hi,0xaaa995);
    for(const [i,w] of faces.entries()){
      const {length:l,surface,extrusion:rib}=w;
      const seam=i===6||i===14||i===21||i===25;
      const silverBay=(i>=10&&i<=12)||(i>=16&&i<=18)||i===2||i===24;
      if(seam){
        surface(0,l,lo,hi,0,shade);
        rib(l-.29,l+.035,lo,hi,-.04,.29,silver);
        continue;
      }
      const count=max(1,round(l/(silverBay?1.91:1.32)));
      grid(k,w,0,l,lo,hi,rows,count,i+3,0,silverBay);
      const big=[3,7,13,15,19,22,26].includes(i);
      const deep=big?.53:.17,wide=big?.43:.073;
      rib(-.03,wide*2,lo,hi,-.07,deep,big?silver:frame);
      if(big)surface(.046,.125,lo,hi,deep+.019,cream);
      if(!silverBay&&l>3.9){
        for(let j=1;j<count;j++){
          const x=l*j/count;
          rib(x-.044,x+.044,lo,hi,-.01,.094,steel);
        }
      }
      for(let j=1;j<rows;j++){
        const t=lo+(hi-lo)*j/rows;
        if(silverBay||i<3||i>=26)surface(0,l,t-.51,t+.14,.008,silver);
        else surface(0,l,t-.117,t+.071,.014,shade);
      }
      rib(-.033,l+.033,hi-(upper?.51:.35),hi,-.04,.3,silver,cream);
      if(upper)rib(-.036,l+.036,lo,lo+.44,-.04,.34,frame,silver);
    }
  };
  render(housingRing(wing,1),base,cut,lower,false);
  for(const [i,w] of k.tier(housingRing(wing,.946),cut,belt,shade).entries()){
    const {length:l,surface,extrusion:rib}=w;
    surface(0,l,cut,belt,0,slate);
    surface(.05,l-.05,cut+.24,belt-.18,.013,k.uv('vent'));
    if(i%2===0)rib(-.22,.22,cut,belt,-.036,.31,silver);
  }
  render(housingRing(wing,.992),belt,y,upper,true);
  const d=wing==='B'?-1:1;
  k.proxy([-12.1,12.1,-9.87,11.34],base,y,0x8495a3);
  k.proxy(d===1?[-18.81,-12.1,-5.02,7.58]:[12.1,19.5,-5.82,8.11],base,y,0xb4c0c4);
  housingRoof(k,housingRing(wing,.992));
}

export function twinCity(k,lot){
  const {base,roof:y,landings:stops}=k.site;
  const top=16.53;
  for(const [i,w] of k.tier(lot,base,top,0xb59b7d).entries()){
    const {length:l,surface,extrusion:rib}=w;
    if(l<.47){surface(0,l,base,top,0,steel);continue;}
    grid(k,w,0,l,base,top,2,max(1,round(l/1.57)),i,.01);
    const steps=max(1,round(l/5.67));
    for(let j=0;j<steps;j++){
      const x=(j+.5)*l/steps,b=min(.42,l*.16);
      rib(x-b,x+b,base,top,-.06,.24,copper,cream);
    }
    rib(0,l,top-.86,top,-.07,.28,frame,cream);
    surface(0,l,top-.73,top-.57,.29,slate);
  }
  k.proxy([-8.8,11.9,-14.61,.78],base,top,0x8d8170);
  // The north block faces the residential side street. The hotel above
  // its own office building faces the broad south approach.
  for(const [i,[,,floors]] of stops.entries()){
    const north=!!i;
    const bounds=north?[-14.31,24.46,-44.69,-15.18]:[-27.59,9.73,-1.12,24.09];
    const [l,r,a,b]=bounds;
    const sides=k.tier(k.rect(...bounds),top,y,0xa68167);
    const rows=floors-4;
    const change=top+(y-top)*14/rows;
    for(const [j,w] of sides.entries()){
      const {length:L,surface,extrusion:rib}=w;
      const street=j%2===0,small=north?1.62:1.26;
      const n=round(L/(street?3.46:3.1));
      grid(k,w,0,L,top,change,14,2*n,j*4,.012,north);
      grid(k,w,0,L,change,y,rows-14,2*n,j*4+1,.012,true);
      for(let t=0;t<=n;t++){
        const X=L*t/n,corner=!t||t===n,core=!street&&t===round(n/2);
        const b=corner?.54:core?small:.114;
        rib(max(0,X-b),min(L,X+b),top,y,-.035,core?.47:.21,corner||core?frame:cream);
        if(core){
          for(let t=0;t<rows;t++){
            const h=top+(y-top)*(t+.5)/rows;
            surface(X-.82,X+.82,h-.75,h+.87,.481,k.uv('vent'));
          }
          rib(X-.16,X+.16,top,y,-.08,.54,copper,cream);
        }
      }
      for(let t=1;t<rows;t++){
        const h=top+(y-top)*t/rows;
        surface(0,L,h-.38,h+.13,.033,north?0x9b978e:0xa99f92);
        if(!(t%5)||t===14)rib(-.02,L+.02,h-.39,h+.21,-.06,.27,frame,cream);
      }
      rib(-.098,L+.098,y-.73,y,-.11,.39,frame,silver);
      rib(-.08,L+.08,y-1.31,y-1.04,-.11,.29,cream);
    }
    const edge=u=>k.box(u,y,y+.77,0xae9c88,cream);
    edge([l,r,a,a+.24]);
    edge([l,r,b-.24,b]);
    edge([l,l+.24,a+.24,b-.24]);
    edge([r-.24,r,a+.24,b-.24]);
    k.proxy(bounds,base,y,north?0x979b99:0x807e7a);
  }
  twinRoofs(k);
}
