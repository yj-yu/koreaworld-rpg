// The middle of Academy Suite ends in a round roof. The wings stop
// several storeys below it, leaving a succession of accessible terraces.
import { panes } from './dogok-west-glass.mjs';

const concrete=0xb9b2a1,pale=0xd0c8b8,shade=0x746f63,deck=0x888a80;
const glass=0x486475;
function facade(kit,plan,y,h,rows,seed){
  const sides=kit.tier(plan,y,h,deck);
  for(const [i,w] of sides.entries()){
    const {length:l,extrusion:rib,surface}=w;
    if(l<1.18){
      surface(0,l,y,h,0,concrete);
      continue;
    }
    // The thick central spine carries narrower uniform service lights.
    const center=l>28 && i===0;
    const slot=l<4.1;
    panes(kit,w,0,l,y,h,rows,i+3*seed,slot);
    if(l>5){
      rib(0,.43,y,h,-.12,.46,pale);
      rib(l-.43,l,y,h,-.12,.46,pale);
    }
    if(center){
      rib(l*.39,l*.61,y,h,0,.33,concrete);
      panes(kit,w,l*.4,l*.6,y,h,rows,1,true,.35);
    }
    if(l>9){
      const n=Math.round(l/7.74);
      for(let j=1;j<n;j++){
        const t=l*j/n;
        if(center && Math.abs(t-l/2)<l*.12)continue;
        rib(t-.19,t+.19,y,h,0,.28,pale);
      }
    }
    const step=(h-y)/rows;
    for(let j=4;j<rows;j+=4){
      const k=y+j*step;
      if(l<5.4)surface(0,l,k-.17,k+.03,.05,shade);
      else rib(.02,l-.02,k-.14,k+.04,.01,.22,concrete,pale,shade);
    }
    rib(-.04,l+.04,h-.42,h,-.13,.31,shade,pale);
    if(l>4.6)kit.edge(w,0,l,h,.69);
  }
  return sides;
}

function braces(kit,x,z,y,count){
  const {face,block}=kit;
  // Pale V braces at the exposed ends of the stepped balconies.
  for(let j=0;j<count;j++){
    const a=x+j*2.78;
    for(const d of [-1,1]){
      const dx=1.33*d;
      const p=(r,t,k)=>[a+dx*t+r,y+2.82*t,z+k];
      for(const k of [-.12,.12]){
        const q=[p(.19,0,k),p(.19,1,k),p(-.19,1,k),p(-.19,0,k)];
        face(k<0?q:q.reverse(),pale);
      }
      for(const r of [-.19,.19]){
        const q=[p(r,0,-.12),p(r,1,-.12),p(r,1,.12),p(r,0,.12)];
        face(r>0?q:q.reverse(),concrete);
      }
    }
  }
  block(x-1.53,x+2.78*count-1.25,z-.2,z+.2,y+2.74,y+2.99,concrete,pale);
}

function disc(kit,x,z,y,h){
  const {face,volume,roof,rect,circle,uv,sides}=kit;
  const disk=r=>circle(x,z,r,40);
  const ring=disk(12.07),base=h-.86,paint=0xded9af;
  for(const [j,w] of sides(ring).entries()){
    w.surface(0,w.length,base,h,0,0x414947);
    if(j%5===0)w.surface(.39,.86,base+.23,h-.21,.025,uv('light'));
  }
  roof(ring,h-.035,0x647567);
  const inner=disk(7.37),outer=disk(7.72);
  const hub=disk(8.59);
  for(const [j,w] of sides(hub).entries()){
    w.surface(0,w.length,y,base,0,j%4===0?pale:uv('reveal',.2,.42,.76,.018));
    const m=(j+1)%ring.length;
    face([inner[j],inner[m],outer[m],outer[j]].map(([a,b])=>[a,h,b]),paint);
    face([ring[j],ring[m],hub[m],hub[j]].map(([a,b])=>[a,base,b]),shade);
  }
  for(const w of sides(rect(x-5.43,x+5.43,z-5.43,z+5.43)))w.cap(0,w.length,h,.01,.25,paint);
  for(const v of [z-1.89,z+1.89])roof(rect(x-3.12,x+3.12,v-.37,v+.37),h,paint);
  roof(rect(x-.35,x+.35,z-1.52,z+1.52),h,paint);
  volume(hub,y,base);
  volume(ring,base,h,0);
}

export function academySuite(kit){
  const {site:{landing:[x,z],h},base,rect,proxy,garden,shed}=kit;
  const arch=[[9.43,7.16],[7.25,9.98],[4.32,12.12],[.85,13.38],[-3.28,13.28],
    [-6.36,12.03],[-9.28,10.36],[-12.05,7.11]];
  const wing=[[-39.68,-18.09],[-26,-18.09],[-26,-19.12],[-16.44,-19.12],
    [-16.44,-10.73],[14.51,-10.73],[14.51,-18.94],[24.11,-18.94],
    [24.11,-18.09],[37.73,-18.09],[37.73,7.05],...arch,[-39.68,7.05]];
  const first=110.42,second=129.97,third=145.91,crown=158.13;
  facade(kit,wing,base,first,33,3);
  proxy([-39.68,37.73,-17.71,7.13],base,first,concrete);
  proxy([-12.03,9.37,7.13,12.23],base,third,shade);
  const mid=[[-29.5,-16.54],[-16.59,-16.54],[-16.59,-10.25],
    [14.48,-10.25],[14.48,-16.54],[27.43,-16.54],[27.43,6.97],...arch,[-29.5,6.97]];
  facade(kit,mid,first,second,6,2);
  proxy([-29.5,27.43,-12.8,7.11],first,second,concrete);
  const top=[[-20.71,-9.64],[18.54,-9.64],[18.54,6.83],...arch,[-20.71,6.83]];
  facade(kit,top,second,third,5,5);
  proxy([-20.71,18.54,-9.64,7.04],second,third,concrete);
  const core=[x-10.46,x+10.46,z-9.41,z+9.41];
  facade(kit,rect(...core),third,crown,4,11);
  proxy(core,third,h,shade);
  for(const [a,b] of [[-38.52,-30.64],[28.65,36.64]]){
    braces(kit,a+1.26,-16.78,first,3);
    shed([a+.56,b-.44,-9.19,-3.24],first,first+3.97);
    garden([a+.48,b-.51,2.89,5.27],first);
  }
  for(const [a,b] of [[-28.49,-21.47],[19.6,26.53]]){
    garden([a+.21,b-.15,-3.62,-1.23],second);
    shed([a+.51,b-.5,-13.76,-7.73],second,second+4.18);
  }
  for(const [a,b] of [[-19.37,-12.42],[10.49,17.28]]){
    shed([a+.32,b-.31,.15,5.07],third,third+3.51);
    garden([a,b,-8.44,-6.03],third);
  }
  disc(kit,x,z,crown,h);
}
