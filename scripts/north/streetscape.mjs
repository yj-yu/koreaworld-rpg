// Moored vessels and the boarding ramp along the Taedong.
import { PI, sin, cos, TEX } from './model-kit.mjs';
import { mujigae } from './mujigae.mjs';
import { rim, cruise, ferry } from '../../public/app-ext/north-land.js';
export { ryomyong, ryomyong70, ryomyong55, ryomyong50, ryomyong40, ryomyong35 } from './ryomyong-avenue.mjs';
const sides = [-1, 1];
const white = 0xeae9de, dark = 0x2e484e;

// Two mapped moored vessels. Hull lengths and bearings follow w979388166 and w304526013.
// The superstructures are estimates. They do not simulate scheduled services.
function hull(m, p, large) {
  const {length,beam}=p;
  const w=length/2, d=beam/2, deck=p.deck-m.site.y;
  const outline=rim.concat(rim.slice(1,-1).reverse().map(([x,z])=>[x,-z]));
  const band=(y0,y1,scale0,scale1,c,cap)=>{
    for(let i=0;i<outline.length;i++) {
      const pt=(j,y,k)=>{const [x,z]=outline[j%outline.length]; return [x*w*k,y,z*d*k];};
      const a=pt(i,y1,scale1),b=pt(i+1,y1,scale1);
      m.face(pt(i,y0,scale0),pt(i+1,y0,scale0),b,a,c);
      if(cap)m.tri([0,y1,0],a,b,cap);
    }
  };
  band(-1.5,.38,.88,.96,0x823d34);
  band(.38,deck,.96,1,large?0x244967:0x1b414e,0xb1a798);
  band(deck-.25,deck,1.002,1.002,white);
  return { deck, d, outline:outline.map(([x,z])=>[x*w,z*d]) };
}

export function ship(m) {
  const {deck,d,outline}=hull(m,cruise,true);
  mujigae(m,deck,outline);
  if(m.near){
    rail(m,-49,44,-d+.28,deck);
    rail(m,-49,-35.17,d-.28,deck);
    rail(m,-30.75,26.92,d-.28,deck);
    rail(m,31.32,44,d-.28,deck);
    for(const x of [-36.4,-29.2,25.5,32.64])lifebuoy(m,x,d-.21,deck+.69);
  }
  m.block(outline,deck);
}

export function launch(m) {
  const {deck,d,outline}=hull(m,ferry,false);
  const h=2.42,l=ferry.length*.712,b=ferry.beam*.65,x=-1,roof=deck+h;
  m.box(x,0,l,b,deck,roof,0xdce4e3,TEX.glass,2.1,h);
  m.box(x,0,l+3,b+1,roof-.5,roof,white);
  m.box(x,0,l+2.8,b+1.15,roof-.69,roof-.51,0x35828c);
  if(m.near)for(const s of sides){
    for(let k=-l*.48;k<l*.5;k+=4.4)m.box(x+k,b*.505*s,.27,.45,deck,roof,white);
    if(s>0)boardingDoors(m,-5.92,b*.5,deck);
    else for(const u of [.5,1.06])m.box(x,(b*.5+.52)*s,l+2,.09,deck+u,deck+u+.085,white);
  }
  m.rect(x,0,l,b,roof);
  launchPier(m,d,deck,roof);
  m.block(outline,deck);
}

function rail(m,a,b,z,y) {
  const n=Math.ceil((b-a)/2.64);
  for(let i=0;i<=n;i++)m.box(a+(b-a)*i/n,z,.078,.096,y,y+1.12,white);
  for(const h of [.49,1.07])m.box((a+b)/2,z,b-a,.092,y+h,y+h+.068,white);
  m.rect((a+b)/2,z,b-a,.11,y+1.14,y);
}

function lifebuoy(m,x,z,y) {
  const at=i=>[x+.325*cos(i*PI/8),y+.325*sin(i*PI/8),z];
  for(let i=0;i<16;i++)m.beam(at(i),at(i+1),.128,i%4?0xdc542b:white);
  m.box(x,z-.04,.04,.036,y+.339,y+.47,white);
}

function boardingDoors(m,x,z,y) {
  m.box(x,z+.118,1.92,.28,y,y+2.13,0x1f5663);
  for(const s of sides){
    const u=x+.439*s;
    m.box(u,z+.263,.83,.06,y+.052,y+1.99,white);
    m.box(u,z+.299,.704,.03,y+.49,y+1.89,0x49757f);
    m.box(x+s*.122,z+.318,.046,.089,y+.754,y+1.064,0xb9ab81);
  }
}

function launchPier(m,d,y,roof) {
  // A float bridges the gap between the bank steps and the narrow side deck.
  const z=d+1.4;
  m.box(.22,z,18.24,2.8,y-1.41,y-.25,0x41616a);
  m.box(.22,z,18.24,2.8,y-.25,y,0xaba393);
  m.tread(.22,z,18.24,2.8,y);
  if(!m.near)return;
  for(let i=0;i<34;i++)m.box(-8.78+i*.54,z,.038,2.78,y,y+.013,0x8d806f);
  rail(m,-8.9,-8.22,d+2.69,y);
  rail(m,-3.79,9.34,d+2.69,y);
  rail(m,-10.84,9.52,-d+.12,y);
  for(const x of [-8.84,9.28])m.frame(x,z,PI/2,()=>rail(m,-1.35,1.35,0,y));
  for(const x of [-1.96,8.12])lifebuoy(m,x,d+2.77,y+.67);
  for(const x of [-7.78,-2.26,3.26,7.64]){
    m.disc(x,1.59,.18,roof,roof+.093,white,9);
    m.box(x,0,1.55,1.35,roof,roof+.16,0x829da0);
    m.box(x,0,1.25,1.07,roof+.15,roof+.22,0x668589);
  }
  for(const x of [-11.85,10.93])for(const s of sides){
    m.disc(x,1.18*s,.205,y,y+.4,dark,8);
    m.disc(x,1.18*s,.262,y+.39,y+.47,0x526566,8);
  }
}
