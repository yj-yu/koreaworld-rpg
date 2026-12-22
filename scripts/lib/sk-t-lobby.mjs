// Eulji-ro frontage. Wrap the paired LED bands round the west end.
// The upper band loops down around the escalator towards the columns.
import { shopfront } from './yeouido-facades.mjs';
import { lobby } from './sk-t-wall.mjs';

const pewter=0x829ba9,silver=0xc6d1d7,steel=0x657887,ink=0x1c3040;
const fix=n=>+n.toFixed(3);

function ribbon({face,uv},side,path,live){
  const offsets=path.map(([u,y],i)=>{
    // Mitred joints keep a constant width at the curved return.
    const normal=(a,b)=>{
      const [x,z]=path[a],[X,Z]=path[b],d=Math.hypot(X-x,Z-z);
      return [(z-Z)/d,(X-x)/d];
    };
    const last=path.length-1;
    const [a,b]=normal(Math.max(0,i-1),Math.max(1,i));
    const [c,d]=normal(Math.min(last-1,i),Math.min(last,i+1));
    const e=.48/(1+a*c+b*d);
    return (k,h)=>side.p(u+k*(a+c)*e,y+k*(b+d)*e,h);
  });
  for(let i=1;i<offsets.length;i++){
    const l=offsets[i-1],r=offsets[i];
    const panel=live?uv('led',(i-1)/(offsets.length-1),i/(offsets.length-1)):pewter;
    face([l(-1,.72),l(1,.72),r(1,.72),r(-1,.72)],panel);
    face([l(1,.48),r(1,.48),r(1,.72),l(1,.72)],silver);
    face([r(-1,.48),l(-1,.48),l(-1,.72),r(-1,.72)],steel);
    face([l(-1,.48),r(-1,.48),r(1,.48),l(1,.48)],ink);
  }
}

export function skLobby(kit){
  const {site,entry,coll,volume,sides,uv,proxy,strip,rect,block}=kit;
  const {x,z,ground}=site;
  const mean=ground(x,z),base=6.83;
  const shell=shopfront(kit,site,base);
  coll.push({...shell,lift:false});
  const [front,west]=sides(shell.pts);
  const center=front.length-9.27,half=6.51;
  const coord=(u,d=.1)=>{
    const [a,,b]=front.p(u,0,d);
    return [a,b];
  };
  const [X,Z]=coord(center,1.85);
  const porch=[fix(x+X),fix(z+Z),7.02];
  const groundY=fix(ground(...porch)-mean);
  coll.push(...entry(coord(center-half),coord(center+half),groundY,base));
  // A darker high foyer behind the free-standing piers and a
  // brighter glazed display facing Euljiro 5-gil.
  const outline=[[-27.6,-20.3],[37.6,-20.3],[37.6,17.32],[29,17.32],
    [29,12.77],[-1.15,12.77],[-3.85,17.37],[-27.6,17.37]];
  volume(outline,base,lobby);
  proxy([-27.6,37.6,-20.3,17.37,base,lobby,0x587584],-7);
  for(const [j,w] of sides(outline).entries()){
    const {length:l,extrusion:rib,surface}=w;
    const n=Math.max(2,Math.round(l/2.21));
    surface(0,l,base,lobby,0,j===4?uv('lobby'):uv('foyer'));
    for(let i=0;i<=n;i++){
      const t=i*l/n;
      rib(t-.039,t+.039,base,lobby,-.04,.122,i%3?steel:pewter);
    }
    for(const y of [base,11.69,16.5,lobby-.18]){
      rib(0,l,y,y+.171,0,.17,j===4?ink:steel,silver);
      if(j!==4)surface(0,l,y+.004,y+.035,.18,uv('liner'));
    }
  }
  for(const u of [-1.83,7.63,17.09,26.55]){
    const a=ground(x+u,z+17.42)-mean-.45;
    block(u-.7,u+.7,16.67,18.16,a,lobby,pewter,silver);
    block(u-.62,u+.62,18.155,18.21,a+.22,lobby-.05,silver);
    block(u-.71,u+.71,16.64,18.24,a,a+.75,steel);
    volume(rect(u-.71,u+.71,16.67,18.21),a,lobby);
  }
  // A recessed return exposes the underside and the sloped belt.
  kit.roof(rect(-2.72,29.06,12.71,17.43),base+.08,ink);
  volume(rect(-2.72,29.06,12.71,17.43),base,base+.08);
  const side=strip([28.94,17.38],[-27.61,17.38]);
  const len=side.length;
  ribbon(kit,side,[[32.6,6.13],[len+.72,6.13]],true);
  ribbon(kit,west,[[-.72,6.13],[west.length-.62,6.13]],true);
  const turn=[[31.4,2.73],[22.65,7.82],[21.84,8.58],[21.4,9.81],
    [21.32,11.31],[21.66,12.89],[22.44,14.61],[23.67,16.48],
    [25.12,17.84],[26.87,18.41],[len+.72,18.41]];
  ribbon(kit,side,turn,false);
  ribbon(kit,west,[[-.72,18.41],[west.length-1.02,18.41]],false);
  for(let i=0;i<41;i++){
    const t=31.32-i*.24,y=2.68+i*.14;
    side.surface(t-.24,t,y-.14,y,.51,steel);
    side.cap(t-.24,t,y,.03,.51,silver);
  }
  return porch;
}
