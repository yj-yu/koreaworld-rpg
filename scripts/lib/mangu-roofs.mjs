// Two unmarked roof decks at the rail side. The buildings across the
// street have separate marked landings inside an open-sided metal crown.
import { fan } from './boramae-roofs.mjs';

const stone=0xd7d4c7,beige=0xc7c5b7,cap=0xe4e1d8;
const shadow=0x394857,steel=0x576876,side=0x657882;
const panel=0x314258;

export function solarRoof(k){
  const {h,roof:y,landing:[x,z]}=k.site;
  const block=[x-6.32,x+6.32,z-6.24,z+6.24];
  const core=k.rect(...block);
  for(const side of k.tier(core,y,h-.48,stone)){
    side.surface(0,side.length,y,h-.48,0,cap);
    side.surface(1,side.length-1,y+.92,y+2.87,.047,k.uv('vent'));
  }
  const top=[x-6.84,x+6.84,z-6.82,z+6.82];
  k.block(...top,h-.48,h,steel,beige);
  k.volume(k.rect(...top),h-.48,h,0);
  k.proxy(block,y,h,stone,0);
  // The dark equipment rack is clear of the lift landing and leaves a
  // path to the mechanical room down the west side.
  k.shed([4.41,19.93,-9.78,6.28],y,h-1.71);
  k.box([3.97,20.35,-10.13,6.49],h-1.71,h-1.29,side,shadow);
  for(let i=0;i<6;i++)for(let j=0;j<7;j++){
    const a=4.05+i*2.704,b=-10.01+j*2.341;
    k.roof(k.rect(a,a+2.61,b,b+2.27),h-1.252,(i+j)%3?panel:0x35465b);
    k.roof(k.rect(a+1.26,a+1.31,b,b+2.27),h-1.246,side);
  }
  fan(k,16.3,-16.48,7.65,5.3);
  fan(k,-9.71,15.02,6.1,5.32);
}

export function duoRoof(k,x,z,lift){
  const {roof:y,h}=k.site;
  const room=[x-6.13,x+6.13,z-6.11,z+6.11];
  k.shed(room,y,h-1.16);
  k.proxy(room,y,h,cap,0);
  const slab=k.helipad(x,z,15.84,15.84,h-1.16,h,0x536968,{turn:!!lift});
  k.volume(k.rect(...slab.slice(0,4)),h-1.16,h,lift);
  const ring=k.rect(x-12.34,x+12.34,z-12.4,z+12.4);
  for(const w of k.sides(ring)){
    const {p,length:l,extrusion:rib,surface}=w;
    const strip=(a,b,inner,outer,low,high)=>{
      const plan=[[a,inner],[a,outer],[b,outer],[b,inner]].map(([s,t])=>{
        const [u,,v]=p(s,0,t);
        return [u,v];
      });
      k.volume(plan,low,high);
    };
    for(let j=0;j<6;j++){
      const a=l*(j+.5)/6;
      rib(a-.24,a+.24,y,h-1.91,-.79,-.26,steel,cap,shadow);
      surface(a+.24,a-.24,y,h-1.91,-.79,steel);
      strip(a-.24,a+.24,-.79,-.26,y,h-1.91);
    }
    // Full-depth beams leave the four corners visibly open from below.
    rib(-.26,l+.26,h-1.91,h-1.03,-1.76,.26,steel,side,shadow);
    surface(l-.4,.4,h-1.91,h-1.03,-1.76,shadow);
    surface(-.26,l+.26,h-1.41,h-1.28,.277,cap);
    strip(-.26,l+.26,-1.76,.26,h-1.91,h-1.03);
  }
}
