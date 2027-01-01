// Fit the glass lobby to a surveyed lot. Entrances on the same podium
// have separate lift indices for different roofs or garden terraces.
import assert from 'node:assert/strict';
import {officeKit} from './teheran-office.mjs';
import {roofTerraces} from './roof-terraces.mjs';
import {shopfront} from './yeouido-facades.mjs';

const f=n=>+n.toFixed(3);

// Measure the bottom of each leaf directly under its kickplate. The
// height at the lift prompt, two metres out, can differ by over half a
// metre on these streets. Keep the transom horizontal and the two door
// handles aligned. All dimensions here are in metres along the shop wall.
function vestibule(kit,wall,grade,level,top,label,style){
  const {surface:glass,extrusion:rib,cap,p,length:w}=wall;
  const R=w/2;
  const {stone=0x938575,trim=0x394954,metal=0xb6c1c2,span=3.64,
    pairs=1,blade=false}=style;
  const leaf=1.01, step=2.22;
  const base=Math.min(...Array.from({length:25},(_,i)=>grade(w*i/24)))-.31;
  const jamb=grade(R),head=jamb+2.58,soffit=level+3.88;
  assert.ok(soffit>head+.35 && top>soffit+.62);
  glass(0,w,base,top,.09,kit.uv('lobby'));
  for(let i=0;i<=8;i++){
    const pos=w*i/8,half=i%4===0?.16:.059;
    rib(pos-half,pos+half,i===4?head:base,top,.07,.235,metal);
  }
  for(const y of [head,soffit,(soffit+top)/2])
    rib(0,w,y-.061,y+.061,.068,.27,trim,metal);

  const midpoints=pairs===3?[R-step,R,R+step]:[R];
  for(const mid of midpoints){
    const handle=grade(mid)+.84;
    for(const j of [-1,1]){
      const side=mid+j*leaf;
      const l=Math.min(side,mid),r=Math.max(side,mid);
      const left=(mid<R?0:mid>R?4:2)+(j===1?1:0);
      glass(l,r,base,head,.292,kit.uv('lobby',left/12,(left+1)/12,.985,.51));
      rib(side-.053,side+.053,base,head,.08,.355,metal);
      // Sample at quarter-leaf intervals so a terrain triangle meeting
      // the middle of a doorway cannot leave an exposed gap underneath.
      for(let i=0;i<4;i++){
        const a=l+leaf*i/4,b=a+leaf/4;
        const toe=(pos,h)=>p(pos,grade(pos)+h,.327);
        kit.face([toe(a,-.135),toe(a,.119),toe(b,.119),toe(b,-.135)],metal);
      }
      const h=mid+j*.178;
      rib(h-.027,h+.027,handle,handle+1.04,.344,.411,metal);
      for(const y of [handle+.06,handle+.91])
        rib(h-.022,h+.022,y,y+.044,.283,.357,trim);
      glass(l,r,handle+.35,handle+.407,.318,0xb2c8ca);
    }
    rib(mid-.031,mid+.031,base,head,.12,.352,trim);
    rib(mid-leaf,mid+leaf,head,head+.138,.072,.41,metal);
    glass(mid-leaf+.07,mid+leaf-.07,head+.04,head+.077,.424,kit.uv('light'));
  }
  for(const j of [-1,1]){
    const x=R+j*(span+.41);
    rib(x-.34,x+.34,base,top,0,.45,stone);
    glass(x-.027,x+.027,grade(x)+.38,soffit,.476,kit.uv('liner'));
  }
  const l=R-span,r=R+span;
  rib(l,r,soffit+.105,soffit+.322,.08,3.49,trim,metal,stone);
  rib(l-.09,r+.09,soffit+.04,soffit+.39,3.43,3.63,trim,metal);
  cap(l+.22,r-.22,soffit+.077,3.26,3.14,kit.uv('light'));
  for(let i=0;i<6;i++){
    const x=l+(r-l)*(i+.5)/6;
    cap(x-.21,x+.21,soffit+.08,1.58,1.43,kit.uv('light'));
    if(blade)rib(x-.04,x+.04,soffit,soffit+.34,.24,3.44,metal);
  }
  if(!blade){
    for(const y of [.08,.29])
      glass(l-.09,r+.09,soffit+y,soffit+y+.034,3.652,metal);
  }
  style.surround?.({kit,wall,R,l,r,grade,base,head,soffit,top,stone,trim,metal});
  kit.nameplate(wall,R,soffit-.19,3.746,.739,label);
  rib(0,w,top-.25,top,.085,.41,trim,metal);

  function volume(a,b,d,D,low,h){
    const pts=[[a,d],[b,d],[b,D],[a,D]].map(([x,t])=>{
      const [u,,v]=p(x,0,t);
      return [f(u),f(v)];
    });
    return {pts,low:f(low),h:f(h)};
  }
  return [volume(0,w,-.62,.292,Math.min(level-.38,base),top),
    volume(l-.09,r+.09,.19,3.63,soffit,soffit+.39)];
}

export function towerLobby(site,top,facade,style={}){
  const kit=officeKit({...site,joinLetters:true},facade);
  const {ry,x,z,ground}=site;
  const c=Math.cos(ry),s=Math.sin(ry),base=ground(x,z);
  const parts=[],far=[],walls=[],doors=[],coll=[];
  const courtyard=shopfront(kit,site,top);
  function entrance(which,label,at,design=style){
    const w=kit.sides(courtyard.pts)[which],m=at??w.length/2;
    assert.ok(m>=6.05 && m+6.05<=w.length,site.name+' entrance '+which);
    const plan=(p,d)=>{
      const [a,,b]=w.p(p,0,d);
      return [a,b];
    };
    const [a,b]=plan(m,2.49);
    const X=x+a*c+b*s,Z=z+b*c-a*s;
    const lift=doors.push([f(X),f(Z),6.5])-1;
    const low=ground(X,Z)-base;
    const wall=kit.strip(plan(m-5.6,.094),plan(m+5.6,.094));
    function grade(u){
      const [a,,b]=wall.p(u,0,.327);
      return ground(x+c*a+s*b,z+c*b-s*a)-base;
    }
    const ring=vestibule(kit,wall,grade,low,top,label,design);
    for(const v of ring)parts.push({...v,lift});
    for(const j of [-5.96,5.96]){
      const p=m+j;
      w.extrusion(p-.37,p+.37,grade(j+5.6)-.72,top,0,.57,design.stone??0x69635a,0xc5bdad);
      w.surface(p-.195,p+.195,grade(j+5.6)+.24,low+4.45,.58,kit.uv('liner'));
    }
    w.extrusion(m-6.33,m+6.33,top-.61,top,0,.78,0xcac3b6,0xe1dcd1);
  }
  // A rotated wing keeps its facade on the same line after the detailed
  // building leaves the camera range. The depth is measured inwards.
  function facadeProxy(w,width,depth,y,h,color){
    const [x,,z]=w.p(w.length/2,0,-depth/2);
    const angle=-Math.atan2(w.dz,w.dx);
    far.push([x-width/2,x+width/2,z-depth/2,z+depth/2,y,h,color,angle]);
    walls.push(-14);
  }
  async function finish(landings){
    coll.unshift(...parts,{...courtyard,lift:false});
    assert.equal(Math.max(...coll.map(t=>t.h)),site.h);
    assert.equal(landings.length,doors.length);
    return {asset:await kit.finish(),coll,far,walls,doors,landings};
  }
  return {...kit,...roofTerraces(kit,coll,far,walls),site,entrance,finish,facadeProxy,outline:courtyard.pts};
}
