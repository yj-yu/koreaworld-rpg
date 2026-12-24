// Samsung SDS west tower, 125 Olympic-ro 35-gil. The neighbouring
// east tower has a different elevation and its own address and pin.
// The 26th floor opens to a planted double-sided terrace. The top
// beam joins the stone end piers to the narrower occupied floors.
import {offices} from './jamsil-offices.mjs';
import {roofStairs} from './roof-stairs.mjs';

const first=10,step=4.15,garden=first+23*step,roof=first+28*step;
const left=-29.1,right=28.5,north=-19,south=19.13,cut=-10.95;
const base=[left,right,north,south],upper=[cut,right,north,south];
const blue=0x28557a,ink=0x243a4e,fog=0x98b0c2,alloy=0x71899d;
const rock=0x938d84,pale=0xc6c5bc,shade=0x56585a,steel=0x65727c;

// A long stone course passes in front of alternate groups of bays.
// The intervening bay is glass. Keep the opaque spandrels behind
// the shade and give the ends of each projecting slab a dark return.
function ribbons(k,w,n,side,rows,bottom){
  const pitch=w.length/n;
  const start=side===0?2:side===1?9:side===2?0:5;
  const row=side*2+(rows===5?0:5);
  const stop=rows===5?1.053:0;
  const pane=k.uv('office',start/42,(start+n)/42,(row+rows)/37,(row+stop/step)/37);
  w.surface(0,w.length,bottom,bottom+rows*step-stop,0,pane);
  const deep=side===1;
  for(let i=1;i<n;i++){
    const s=i*pitch;
    w.surface(s-.045,s+.045,bottom,bottom+rows*step-stop,.048,alloy);
    if(i%4===0)k.detail(()=>{
      w.end(s-.045,bottom,bottom+rows*step-stop,0,.048,ink);
      w.end(s+.045,bottom,bottom+rows*step-stop,.048,0,fog);
    });
  }
  for(let j=0;j<rows;j++){
    if(rows===5 && j===4)break;
    const y=bottom+j*step;
    const top=y+step;
    const shift=(side+j)%3;
    w.surface(0,w.length,top-.64,top-.43,.064,alloy);
    w.surface(0,w.length,top-.43,top-.36,.082,fog);
    for(let i=-shift;i<n;i+=7){
      const a=Math.max(0,i)*pitch,b=Math.min(n,i+6)*pitch;
      // Leave the intersection-facing end transparent. On the south
      // elevation this end is the last bay.
      const fromWest=side===2?w.length-(a+b)/2:(a+b)/2;
      const light=side===3 || side!==1 && rows!==5 && fromWest<19;
      if(light){
        const u=a+pitch*(shift%2===0?.24:1.12);
        if(u+pitch<b)w.surface(u,u+pitch*.83,y+.11,top-.73,.037,side===3?0x315675:alloy);
        continue;
      }
      const depth=deep?.46:.367;
      const height=(j+side)%3===0?1.04:.82;
      const l=a+.082,r=b-.082;
      const tint=(i+shift+j)%2===0?rock:0xa19f99;
      w.extrusion(l,r,top-height,top-.051,-.016,depth,tint,pale,shade);
      k.detail(()=>{
        w.surface(l,r,top-.26,top-.19,depth+.014,pale);
        if(b-a>4*pitch){
          const t=a+(shift===0?2:4)*pitch;
          w.surface(t-.029,t+.029,top-height,top-.27,depth+.015,shade);
        }
      });
    }
  }
}

// Return the glazed walls into the five-storey opening. The roof of
// the large plate continues across the entire floor of the garden.
function elevations(k){
  const walls=k.tier(k.rect(...base),first-.037,garden,0x788887);
  const crown=k.tier(k.rect(...upper),garden-.055,roof-.988,0x768688);
  for(const [i,w] of walls.entries()){
    ribbons(k,w,i%2===0?39:25,i,23,first);
    w.surface(0,w.length,first-.037,first,0,blue);
    if(i!==3){
      ribbons(k,crown[i],i%2===0?26:25,i,5,garden);
    }else{
      const inside=crown[i],l=inside.length;
      inside.surface(0,l,garden,roof-.6,0,k.uv('office',.18,.78,6/37,1/37));
      for(let p=0;p<=24;p++){
        const t=p*l/24;
        inside.extrusion(t-.045,t+.045,garden-.025,roof-.66,.006,.14,ink,fog);
      }
      for(let j=1;j<=4;j++){
        const h=garden+j*step;
        inside.extrusion(0,l,h-.36,h+.045,0,.25,alloy,pale,shade);
      }
      inside.surface(l*.34,l*.66,garden-.17,garden+3.56,.19,k.uv('lobby'));
      for(const t of [.34,.42,.5,.58,.66])
        inside.extrusion(t*l-.072,t*l+.072,garden-.05,garden+3.66,.146,.312,alloy,pale);
    }
  }
  k.border(k.rect(...base),first-.24,first+.131,.396,steel,pale,ink);
  k.border(k.rect(...base),garden-.13,garden,.294,steel,pale,shade);
  // Continue two thin vertical mullions on the transparent west side.
  const west=walls[3];
  for(const a of [west.length/3,west.length*2/3])
    west.extrusion(a-.136,a+.136,first+.1,garden-.103,.031,.312,fog,pale);
  const face=crown[0],x=face.length-10.94;
  face.extrusion(x-6.24,x+6.24,roof-6.68,roof-1.26,.077,.497,ink,alloy);
  k.nameplate(face,x,roof-5.49,.558,3.24,'SDS');
}

// Seven-sided, tapered limbs. The crown is made of offset clusters so
// that lower branches and patches of sky show through the leaves.
function zelkova(k,x,z,y){
  const bark=0x685443;
  const ring=(u,v,r,h,n)=>k.circle(x+u,z+v,r,n).map(([a,b])=>[a,y+h,b]);
  const limb=(a,b)=>{
    const low=ring(...a,7),high=ring(...b,7);
    for(let i=0;i<7;i++){
      const j=(i+1)%7;
      k.face([low[i],high[i],high[j],low[j]],i%2?bark:0x776049);
    }
  };
  const tones=[0x476d40,0x568043,0x7d9949,0x739644,0x537b42];
  function leaves(u,v,h,r,seed){
    const n=9;
    const path=(dy,size)=>ring(u,v,r*size,h+dy*r,n).map(([a,b,c],i)=>{
      const s=.98+.11*Math.sin(2.3*i+seed);
      return [x+u+(a-x-u)*s,b+.128*Math.sin(i*3.2+seed*3+dy),z+v+(c-z-v)*s];
    });
    const lower=path(-.49,.72),middle=path(.086,1),top=path(.48,.67);
    for(let i=0;i<n;i++){
      const j=(i+1)%n;
      const mid=tones[(seed+i)%5],light=tones[2+(seed+i)%2];
      k.face([[x+u,y+h-r*.68,z+v],lower[i],lower[j]],0x354f39);
      k.face([lower[i],middle[i],middle[j]],tones[(seed+i+4)%5]);
      k.face([lower[i],middle[j],lower[j]],mid);
      k.face([middle[i],top[i],top[j]],mid);
      k.face([middle[i],top[j],middle[j]],light);
      k.face([top[i],[x+u+.3,y+h+r*.76,z+v],top[j]],light);
    }
  }
  limb([0,0,.53,-.05],[.24,-.06,.315,3.43]);
  limb([.24,-.06,.315,3.43],[-.49,.76,.16,7.38]);
  for(const [i,[u,v,h,r]] of [
    [-3,-1,6.32,2.85],[1.1,-3.08,6.29,3.42],[3.24,-.5,7.5,3.02],
    [-2.1,3.53,7.33,3.04],[2.22,3.77,7.34,2.75],[-2.57,-1.1,9.65,3.57],
    [2.22,-.34,9.8,3.48],[-.67,2.26,10.95,3.95],[-.52,-1,11.92,3.25],
  ].entries()){
    const joint=[.51*u,.51*v,.104,h*.69];
    limb(i<5?[.18,0,.186,3.08]:[-.36,.6,.142,6.18],joint);
    limb(joint,[u,v,.06,h-.21]);
    leaves(u,v,h,r,i);
  }
  k.volume(k.circle(x,z,.52,9),y,y+3.54);
  k.volume(k.circle(x,z,4.93,12),y+5.34,y+13.3);
}

function terrace(k){
  // The open sides permit views through the garden. The roof spanning
  // the five floors has full-depth stone supports only at the west end.
  for(const z of [-17.91,17.97]){
    const box=[left+.094,left+1.38,z-.99,z+.99];
    for(const w of k.box(box,garden-.066,roof-.978,rock,steel)){
      w.surface(w.length*.32,w.length*.68,garden+.1,roof-1.33,.036,shade);
      w.surface(w.length*.41,w.length*.59,garden+.61,roof-2.26,.051,k.uv('liner'));
    }
    k.proxy(box,garden,roof-1,0x939896);
  }
  const x=-20.18,z=-1.54;
  // Low light picks out the outline of the garden against the offices.
  for(const w of k.sides(k.rect(-24.85,-15.97,-5.36,3.21)))
    w.surface(.14,w.length-.14,garden+.359,garden+.486,.026,k.uv('light'));
  k.box([-26.31,-12.13,-12.9,11.8],garden-.062,garden+.146,steel,0xab8b6c);
  k.box([-24.85,-15.97,-5.36,3.21],garden+.11,garden+.73,rock,0x536d43);
  for(const j of [-1,1]){
    k.box([x-3.03,x+3.03,j===1?3.093:-5.77,j===1?3.629:-5.211],
      garden+.54,garden+.782,shade,0xc8a06a);
  }
  zelkova(k,x,z,garden+.73);
  for(const a of [-16.35,14.14])k.garden([-25.89,-14.28,a,a+2.08],garden);
  for(const [i,w] of k.sides(k.rect(...base)).entries()){
    if(i===1)continue;
    if(i!==3){
      const a=i===0?1.67:right-cut+.29;
      const b=i===0?cut-left-.29:w.length-1.67;
      k.edge(w,a,b,garden,1.03);
      w.surface(a,b,garden+.69,garden+.757,.05,k.uv('light'));
    }else{
      k.edge(w,2.36,35.78,garden,1.03);
      w.surface(2.36,35.78,garden+.68,garden+.74,.045,k.uv('light'));
    }
  }
  const girder=[left+.028,left+1.5,north+.034,south-.031];
  for(const w of k.box(girder,roof-1.87,roof-1.029,rock,shade)){
    if(w.length>2)w.surface(.11,w.length-.11,roof-1.746,roof-1.562,.03,k.uv('light'));
  }
  k.proxy(girder,roof-1.87,roof-1,0x8f9791);
  const hood=k.strip([left,north],[right,north]);
  for(let j=0;j<17;j++){
    const a=2.18+j*.914;
    hood.cap(a,a+.43,roof-1.089,-.33,north-south+.33,alloy);
    for(const t of [-5.38,-29.71])
      hood.cap(a+.062,a+.362,roof-1.124,t,t-2.17,k.uv('light'));
  }
}

function lid(k,h){
  // The long shaded soffit is visible from both sides of the garden.
  k.box(base,roof-1.053,roof,steel,0x79847f);
  k.border(k.rect(...base),roof-.924,roof,.36,rock,pale,shade);
  for(const w of k.sides(k.rect(...base))){
    k.edge(w,.31,w.length-.31,roof,1.02);
    w.surface(.06,w.length-.06,roof-.268,roof-.169,.372,k.uv('liner'));
  }
  const lift=[-.26,17.32,-7.53,7.22];
  for(const [i,w] of k.box(lift,roof-.04,h,steel,0x94aa9f).entries()){
    // Stop the grilles and drip course clear of the first stair.
    const bays=i===3?[[0,lift[3]-1.55],[lift[3]+1.55,w.length]]:[[0,w.length]];
    for(const [a,b] of bays){
      w.surface(a+.64,b-.64,roof+.62,h-.66,.014,k.uv('vent'));
      w.extrusion(a+.025,b-.025,h-.26,h,0,.194,fog,pale,shade);
    }
  }
  roofStairs(k,[lift[0],0],[-1,0],roof,h);
  for(const z of [-10.47,0,10.47]){
    const x=-17.8;
    k.plant(x,z,11.49,5.26,roof,2.31);
    k.volume(k.rect(x-5.745,x+5.745,z-2.63,z+2.63),roof,roof+2.31);
  }
  for(const a of [-14.98,10.84]){
    k.box([-4.98,21,a,a+4.29],roof-.033,roof+.41,shade,steel);
    for(let j=0;j<13;j++){
      const x=-4.78+j*1.972;
      k.roof(k.rect(x,x+1.86,a+.142,a+4.13),roof+.44,j%2?0x28384e:0x344d65);
      k.detail(()=>k.roof(k.rect(x,x+1.86,a+2.097,a+2.145),roof+.46,fog));
    }
  }
  k.proxy(base,6.5,garden,0x587492);
  k.proxy(upper,garden,roof-1,0x667e94);
  k.proxy(base,roof-1,roof,0x8e928d);
  k.proxy(lift,roof,h,0x869b96);
  return [8.53,-.15];
}

export function sdsWest(site){
  const k=offices(site,first,0,true);
  elevations(k);
  terrace(k);
  return k.finish(lid(k,site.h));
}
