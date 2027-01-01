// The white baffles above the south living rooms spread out as they
// rise. They frame the landing deck without crossing the painted ring.
import {fan,landing} from './boramae-roofs.mjs';

const ivory=0xe7e3db,bronze=0x75615d,slate=0x5f6870,highlight=0xf3eee6;

function visor(k,x,z,w,y,Y){
  const {face,uv,volume}=k;
  const p=(side,t,d)=>[x+side*(w+4.9*t),y+(Y-y)*t,z-.72*t+d];
  const quad=(a,b,c,d,m)=>face([a,b,c,d],m);
  for(const side of [-1,1]){
    const left=p(side,0,0),right=p(side,1,0);
    const a=p(side,0,-1.92),b=p(side,1,-1.92);
    if(side<0)quad(left,right,b,a,ivory);
    else quad(a,b,right,left,ivory);
  }
  const panel=(u,v,d,m)=>{
    const a=p(-1,u,d),b=p(-1,v,d),c=p(1,v,d),e=p(1,u,d);
    if(d<0)quad(a,b,c,e,m);
    else quad(e,c,b,a,m);
  };
  panel(0,1,0,ivory);
  panel(0,1,-1.92,bronze);
  panel(.87,.96,.018,highlight);
  panel(.86,.89,.03,uv('light'));
  quad(p(-1,1,0),p(1,1,0),p(1,1,-1.92),p(-1,1,-1.92),highlight);
  // Give the upper ledge its actual depth.
  volume(k.rect(x-w-4.9,x+w+4.9,z-2.64,z-.72),Y-.66,Y);
  volume(k.rect(x-w,x+w,z-1.92,z-.22),y,Y-.66);
}

// A visible grille covers the north mechanical deck on all five roofs.
// A shoe cannot fall between the blades. Keep the volume at the top
// of the grating, leaving the plant floor accessible underneath.
function shade(k,x,z,roof,h){
  const y=h-.82;
  const left=-13.58,right=14.92;
  const beam=(a,b,t,u,low,high,side,top)=>{
    const X=x+a,Z=z+t;
    k.block(X,x+b,Z,z+u,low,high,side,top);
    k.face([[X,low,Z],[x+b,low,Z],[x+b,low,z+u],[X,low,z+u]],side);
  };
  k.shed([x-9.92,x+4.1,z-16.74,z-10.37],roof,h-2.17);
  for(const a of [-10.36,-5.4,-.46,4.56,9.6]){
    beam(a-.12,a+.12,-18.3,-9.31,y-.56,y-.2,slate,ivory);
  }
  for(let i=0;i<11;i++){
    const t=-18.12+.86*i;
    beam(left,right,t-.133,t+.133,y-.21,y,i%2?ivory:0xbcb8b1,highlight);
  }
  k.volume(k.rect(x+left,x+right,z-18.26,z-9.38),y-.56,y);
  for(const t of [-18.32,-9.29]){
    const w=k.strip([x+left,z+t],[x+right,z+t]),l=w.length;
    w.extrusion(0,l,y-.68,y+.04,-.115,.115,ivory,highlight);
    w.surface(l,0,y-.68,y+.04,-.115,ivory);
  }
  for(const a of [5.91,10.03])for(const t of [-14.39,-10.95]){
    fan(k,x+a,z+t,3.49,3.05);
  }
}

export function crown(k,walls){
  const {site:{offset:[x,z],h,roof},uv}=k;
  for(const i of [0,4,6,7,13,19,20])k.edge(walls[i],.35,walls[i].length-.35,roof,.61);
  landing(k,15.6,15.6,0xb5b5a5);
  visor(k,x+.21,z+16.1,5.05,roof,h-.33);
  // The long side screens are canted in plan.
  for(const [x1,x2,z1,z2] of [[-13.78,-13.78,-18.38,-9.1],[-13.78,-10.55,-9.1,15.48],
    [15.02,15.02,-18.38,-9.35],[15.02,4.57,-9.35,14.36]]){
    const w=k.strip([x+x1,z+z1],[x+x2,z+z2]),l=w.length;
    const y=h-.82;
    w.extrusion(0,l,roof-.24,y,-.28,.28,ivory,highlight);
    w.surface(l,0,roof,y,-.28,ivory);
    w.extrusion(-.11,l+.11,y-.23,y+.12,-.43,.43,ivory,highlight);
    w.surface(.16,l-.16,y-.61,y-.45,.295,uv('light'));
    const pts=[[0,-.28],[l,-.28],[l,.28],[0,.28]].map(([u,v])=>{
      const [a,,b]=w.p(u,0,v);
      return [a,b];
    });
    k.volume(pts,roof,y+.12);
  }
  shade(k,x,z,roof,h);
  for(const z0 of [-5.85,-1.82])fan(k,x+8.23,z+z0,3.1,3.02);
  for(const a of [-8.46,-4.42,-.38]){
    k.box([x+a,x+a+3.56,z+8.31,z+12.6],roof,roof+.65,slate,0x333e48);
  }
  k.proxy([x-13.5,x+6.96,z-18,z+15.2],roof,h-.97,ivory,0);
}
