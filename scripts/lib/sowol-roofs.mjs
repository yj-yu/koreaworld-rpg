// Three green decks face the foot of Namsan. The two offices at the
// ends of the street have mechanical penthouses without a landing mark.
import { fan,landing } from './boramae-roofs.mjs';

const pearl=0xd8d5cb,steel=0x64788b,shade=0x47525c,gravel=0xb6b2a6;
const pale=0x8c9390,slab=0xc8c1ae;

function railing(k,path,y){
  for(const w of k.sides(path)){
    const {length:l,surface,extrusion:rib}=w;
    if(l<.23)continue;
    rib(-.027,l+.027,y-.097,y+.39,-.19,.015,steel,pearl);
    surface(l,0,y-.06,y+.39,-.19,gravel);
    rib(-.036,l+.036,y+.85,y+.94,-.17,-.059,pearl);
    surface(l,0,y+.85,y+.94,-.17,steel);
    const n=Math.ceil(l/2.24);
    for(let i=0;i<n;i++){
      const t=l*i/n;
      rib(t-.039,t+.039,y+.38,y+.86,-.15,-.078,pale);
      surface(t+.039,t-.039,y+.38,y+.86,-.15,steel);
    }
  }
}

function grilles(k,plan,y,top){
  for(const {surface,length:l,extrusion:rib} of k.tier(plan,y,top,pearl)){
    surface(0,l,y,top,0,pearl);
    if(l>1.3)surface(.22,l-.22,y+.55,top-.67,.02,k.uv('vent'));
    rib(-.03,l+.03,top-.28,top,-.04,.13,steel,pearl);
  }
}

export function gatewayCrown(k,ring){
  const {roof:y,h,landing:[x,z]}=k.site;
  railing(k,ring,y);
  const core=[x-5.19,x+5.19,z-5.49,z+5.49];
  const step=scale=>k.circle(x,z,1,20).map(([u,v])=>[
    x+(u-x)*6.51*scale,z+(v-z)*5.93*scale,
  ]);
  grilles(k,step(.966),y,h-.53);
  for(const w of k.tier(step(1),h-.53,h,gravel)){
    w.surface(0,w.length,h-.53,h,0,pearl);
  }
  k.proxy(core,y,h,pearl,0);
  for(const dir of [-1,1]){
    fan(k,x+dir*8.74,z+3.1,3.31,4.72);
    const a=x+dir*7.79;
    k.shed([a-1.11,a+1.11,z-3.03,z+.19],y,h-2.42);
  }
}

export function stationDeck(k,ring){
  const {roof:y,h}=k.site;
  railing(k,ring,y);
  landing(k,23.85,16.25,0x759782);
  grilles(k,k.rect(7.53,14.61,-12.54,2.32),y,h-1.57);
  k.shed([15.36,18.88,-11.84,-6.13],y,y+2.92);
  fan(k,18.92,-2.53,6.78,5.35);
  fan(k,22.26,-8.64,4.74,6.43);
}

export function houseDeck(k,ring,west){
  const {roof:y,h,landing:[x,z]}=k.site;
  railing(k,ring,y);
  // A tall shaft with open steel props holds up the cantilevered deck.
  const core=[x-5.79,x+5.79,z-5.57,z+5.57];
  k.shed(core,y,h-2.14);
  const w=west?16.07:15.77,d=west?15.53:15.04;
  const pad=k.helipad(x,z,w,d,h-2.14,h,0x638573);
  k.volume(k.rect(...pad.slice(0,4)),h-.50,h);
  k.volume(k.rect(x-w*.32,x+w*.32,z-d*.32,z+d*.32),h-2.14,h-.5);
  k.proxy(core,y,h,pearl,0);
  for(let u of [-1,1])for(let v of [-1,1]){
    const a=x+u*(w/2-1.2),b=z+v*(d/2-1.2);
    k.volume(k.rect(a-.22,a+.22,b-.22,b+.22),h-2.14,h-.5);
  }
  if(west){
    k.shed([x+8.74,x+12.76,z-8.31,z+.55],y,y+2.51);
    fan(k,x-10.52,z-2.4,4.22,5.47);
    fan(k,x-4.86,z-10.12,6.04,3.36);
  }else{
    fan(k,x-.91,z-10.2,6.85,3.49);
    k.shed([x+9.05,x+12.45,z-6.92,z+7.99],y,y+3.01);
    fan(k,x-10.83,z-1.01,4.08,5.02);
  }
}

export function centreRoof(k,ring){
  const {roof:y,h,landing:[x,z]}=k.site;
  railing(k,ring,y);
  const plan=[x-7.36,x+7.36,z-6.42,z+6.42];
  grilles(k,k.rect(...plan),y,h-.48);
  k.box([x-7.68,x+7.68,z-6.74,z+6.74],h-.48,h,shade,slab);
  k.proxy(plan,y,h,pearl,0);
  fan(k,8.37,7.04,6.84,6.79);
  fan(k,8.36,-1.27,6.53,6.91);
  k.shed([-11.53,11.96,-13.16,-8.43],y,y+4.65);
  for(let i=0;i<5;i++){
    const l=-11.32+4.64*i;
    k.box([l,l+4.21,-12.94,-8.75],y+4.65,y+4.96,pale,steel);
  }
  k.garden([-10.79,1.01,11.94,13.12],y);
}
