// The surveyed ground floors are not rectangles. Follow every corner,
// including the short drain return at the south end of Tower 730.
import assert from 'node:assert/strict';
import {officeKit} from './teheran-office.mjs';
import {shopfront} from './yeouido-facades.mjs';
import {offset} from './yeouido-station-lobby.mjs';
import {roofTerraces} from './roof-terraces.mjs';

const frost=0xb4cdce,steel=0x627987,slate=0x243744,stone=0xe4dfd1;
const fix=x=>+x.toFixed(3);

export function offices(site,top,entrance,blueGlass){
  const {ground,x,z,ry}=site;
  const c=Math.cos(ry),s=Math.sin(ry),base=ground(x,z);
  const world=([a,,b])=>[x+a*c+b*s,z+b*c-a*s];
  const level=p=>ground(...world(p))-base;
  const k=officeKit({...site,blueGlass,joinLetters:true,strokeRadius:.392,letters:{
    T:'11 91/52 5a',E:'91 11 1a 9a/25 75',W:'11 2a 56 8a 91',
    R:'1a 11 71 93 94 76 26/67 9a',3:'21 71 82 89 7a 2a/45 75',
  }});

  // Return each border at the actual bisector. Separate square caps
  // otherwise draw on top of each other where the wall turns inward.
  function border(path,y,h,d,wall,up,under=wall){
    const outer=offset(path,d);
    const pos=([x,z],v)=>[x,v,z];
    for(const [i,w] of k.sides(outer).entries()){
      const j=(i+1)%path.length;
      const a=path[i],b=path[j],u=outer[i],v=outer[j];
      w.surface(0,w.length,y,h,0,wall);
      k.face([pos(a,h),pos(b,h),pos(v,h),pos(u,h)],up);
      k.face([pos(a,y),pos(u,y),pos(v,y),pos(b,y)],under);
    }
  }
  const skin=shopfront(k,site,top,{
    cornice:ring=>border(ring,top-.31,top,.054,0x323c44,0x959da3),
  });
  const sides=k.sides(skin.pts);
  const coll=[{...skin,lift:false}],far=[],walls=[];
  const deck=roofTerraces(k,coll,far,walls);
  const silver=blueGlass?0x9db4c1:0xd7d8d2;
  const stonework=blueGlass?0x91918e:stone;
  const dark=blueGlass?0x18334b:0x35404a;

  // Maintain the alignment of the actual signs on the retained shops.
  // The new lower mullions finish within 12 cm of the worker wall.
  for(const [i,w] of sides.entries()){
    if(i===entrance)continue;
    const n=Math.max(1,Math.round(w.length/3.22)),pitch=w.length/n;
    if(w.length<1.4)continue;
    for(let j=0;j<n;j++){
      const a=j*pitch,pier=j%3===0;
      const y=level(w.p(a,0,.1));
      const b=pier?.134:.044;
      const l=Math.max(.03,a-b),r=Math.min(w.length-.03,a+b);
      w.extrusion(l,r,y-.49,top-.32,.025,pier?.116:.097,pier?stonework:steel,silver);
      if(pier)k.detail(()=>{
        for(let h=y+1.18;h<top-.6;h+=1.23)
          w.surface(l,r,h,h+.025,.127,dark);
      });
    }
    for(const y of [top-.46,top-2.43])
      w.surface(0,w.length,y-.057,y+.057,.083,steel);
  }

  const w=sides[entrance],m=w.length/2;
  const pt=(u,d,h=0)=>w.p(m+u,h,d);
  const porch=[...world(pt(0,1.2)).map(fix),3.2];
  const walk=level(pt(0,1.2)),sill=level(pt(0,.3));
  const high=walk+4.27,low=high-(blueGlass?.44:.27);
  const beam=(a,b,y,h,d,D,t,u=t,v=t)=>w.extrusion(m+a,m+b,y,h,d,D,t,u,v);
  const pane=(a,b,y,h,d,t)=>w.surface(m+a,m+b,y,h,d,t);
  const cap=(a,b,y,d,D,t)=>w.cap(m+a,m+b,y,d,D,t);
  const volume=(a,d,b,D,y,Y)=>{
    const pts=[[a,d],[b,d],[b,D],[a,D]].map(([u,v])=>{
      const [p,,q]=pt(u,v);
      return [fix(p),fix(q)];
    });
    coll.unshift({pts,low:fix(y),h:fix(Y),lift:0});
  };
  const half=blueGlass?6.25:5.64;
  assert.ok(m>half);
  volume(-half,-.32,half,.26,walk-.84,top);
  // At SDS the portal interrupts one long elevation. Return the
  // transom glass and stone piers into the uninterrupted shop wall.
  for(const e of [-1,1]){
    const end=e*half;
    if(m>half+2)for(let i=1;i<=8;i++){
      const a=e*(half+i*(m-half)/9);
      beam(a-.14,a+.14,level(pt(a,.1))-.52,top-.29,.012,.215,stonework,silver);
    }
    beam(end-.191,end+.191,level(pt(end,.1))-.47,top-.1,-.13,.296,stonework,silver);
    pane(end-.083,end+.083,walk+.29,top-.32,.311,k.uv('liner'));
  }
  // Split the hall at the entrance head. Reflect the light floor in
  // the bottom row only, and carry the vertical posts into the transom.
  pane(-half,half,walk-.9,top-.29,.092,k.uv('lobby'));
  for(let i=-5;i<=5;i++){
    const a=i*half/6;
    beam(a-.043,a+.043,walk-.81,top-.22,.08,.181,dark,silver);
    k.detail(()=>pane(a-.018,a+.018,high,top-.25,.193,silver));
  }
  for(const y of [low+.13,top-2.39,top-.42])
    beam(-half,half,y-.087,y+.028,.072,.219,steel,silver);
  for(const e of [-1,1]){
    const b=e*(half-.83);
    beam(b-.22,b+.22,level(pt(b,.11))-.57,top-.29,.08,.245,stonework,stone);
    for(let i=1;i<=6;i++)pane(b-.22,b+.22,walk+i*1.16,walk+i*1.16+.022,.259,steel);
  }

  // A continuous roof reaches back into the wall. The lights and
  // edge trim remain below the lid and away from the walking pin.
  const l=blueGlass?5.05:4.33,depth=blueGlass?3.26:3.49;
  beam(-l,l,low+.035,high-.021,.04,depth-.08,dark,steel,blueGlass?slate:0xa49074);
  beam(-l-.05,l+.05,low,high,depth-.127,depth,silver,stone,dark);
  pane(-l+.14,l-.14,low+.058,low+.108,depth+.012,k.uv('light'));
  volume(-l-.05,.06,l+.05,depth,low,high);
  const n=blueGlass?6:11;
  for(let i=0;i<n;i++){
    const a=2*l*(i+.5)/n-l,b=l/n;
    if(blueGlass){
      cap(a-b+.068,a+b-.068,low+.022,depth-.24,.4,k.uv('liner'));
      cap(a-b+.15,a+b-.15,low+.004,depth-.53,depth-.621,k.uv('light'));
    }else{
      cap(a-.046,a+.046,low+.02,depth-.21,.43,k.uv('light'));
      k.detail(()=>beam(a-.034,a+.034,high-.03,high+.023,.23,depth-.11,silver));
    }
  }
  k.nameplate(w,m,high+.35,.255,blueGlass?1.05:1.21,blueGlass?'SDS':'TOWER730');
  beam(-half,half,top-.32,top-.04,-.02,.263,stonework,silver);
  pane(-half+.18,half-.18,top-.28,top-.218,.28,k.uv('light'));

  // Six leaves. Slope the sill itself, keeping the threshold 72 mm
  // above the ground under each leaf. Keep the handrail off the glass.
  const width=blueGlass?1.054:1.124,head=sill+2.78;
  beam(-3*width-.13,3*width+.13,head,head+.24,.088,.32,slate,silver);
  for(let i=-3;i<3;i++){
    const a=i*width,b=a+width;
    const floor=u=>level(pt(u,.314));
    const p=(x,d,h)=>pt(x,d,floor(x)+h);
    const bottom=(lo,hi,d,t)=>k.face([p(a,d,lo),p(a,d,hi),p(b,d,hi),p(b,d,lo)],t);
    k.face([p(a,.035,.072),p(b,.035,.072),p(b,.314,.072),p(a,.314,.072)],silver);
    bottom(-.32,.072,.314,steel);
    bottom(.028,.181,.281,dark);
    pane(a,b,sill-.56,head,.26,k.uv('lobby',(i+6)/12,(i+7)/12,.98,.54));
    const grip=i%2===0?b-.143:a+.143;
    beam(grip-.026,grip+.026,sill+.597,sill+1.984,.321,.375,silver,stone);
    for(const y of [.7,1.84])beam(grip-.019,grip+.019,sill+y,sill+y+.057,.242,.331,steel);
    pane(a+.043,b-.043,sill+1.17,sill+1.224,.274,frost);
    k.detail(()=>{
      pane(a+.043,b-.043,sill+1.24,sill+1.263,.274,frost);
      for(let j=1;j<6;j++){
        const u=a+j*width/6;
        pane(u-.025,u+.025,sill+1.09,sill+1.135,.274,stone);
      }
      pane(a+.044,b-.044,head+.071,head+.111,.334,k.uv('light'));
    });
  }
  for(let i=-3;i<=3;i++){
    const a=i*width,t=i%2===0?.032:.059;
    beam(a-t,a+t,sill-.41,head+.032,.113,.308,steel,silver);
    k.detail(()=>pane(a-.017,a+.017,sill+.201,head,.319,silver));
  }
  // Fit the number between the jamb and the stone pier.
  const {address}=site;
  const centre=(3*width+.09+half-1.08)/2;
  k.nameplate(w,m+centre,sill+1.61,.242,blueGlass?.44:.328,address);

  async function finish(landing){
    assert.equal(Math.max(...coll.map(b=>b.h)),site.h);
    // The door, its hood and the raised landing share the same lift.
    // No stop should be offered under the separate garden or roof piers.
    const stops=coll.filter(b=>b.h===site.h);
    assert.equal(stops.length,1);
    stops[0].lift=0;
    return {asset:await k.finish(),coll,porch,landing,far,walls};
  }
  return {...k,...deck,border,finish};
}
