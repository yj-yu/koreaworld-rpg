// Refine the original Seokjojeon bowl in place. The fountain belongs to the
// web landmark, not to the KHS facade. Leave all other stone alone even if
// it shares the same primitive, colour or height.
import * as T from 'three';
import { gardenBowl } from '../../../public/app-ext/fountains.js';
import { palaceGarden } from './landmarks.mjs';

export function detachBowl(doc) {
  const {poolC:[u,v],ry,fnt}=palaceGarden;
  const x=u*Math.cos(ry)+v*Math.sin(ry),z=v*Math.cos(ry)-u*Math.sin(ry);
  const tiers=fnt.filter(([kind])=>kind==='stone');
  if (tiers.length!==4) throw Error('Unknown fountain section');
  const count=tiers.map(()=>0),work=[];
  let base=Infinity;
  const p=new T.Vector3(),buf=[];
  doc.getRoot().listScenes()[0].traverse(node=>{
    const m=new T.Matrix4().fromArray(node.getWorldMatrix());
    for (const part of node.getMesh()?.listPrimitives()??[]) {
      if (part.getMaterial()?.getName()!=='stone') continue;
      const position=part.getAttribute('POSITION'),indices=part.getIndices();
      const points=new Map();
      const raw=indices.getArray();
      for (const i of raw) if (!points.has(i)) {
        p.fromArray(position.getElement(i,buf)).applyMatrix4(m);
        const r=Math.hypot(p.x-x,p.z-z);
        points.set(i,[r,p.y]);
        if (Math.abs(r-tiers[0][2])<.001) base=Math.min(base,p.y-tiers[0][1]);
      }
      work.push({part,indices,raw,points});
    }
  });
  if (!Number.isFinite(base)) throw Error('Missing fountain foot');
  for (const row of work) {
    const {raw,points}=row,match=new Map(),keep=[];
    // A top cap also contains a vertex on the axis. Require all three
    // corners to belong to the same section, including either shoulder.
    for (const [i,[r,y]] of points) {
      let bits=0;
      for (const [k,[,dy,r0,r1,h]] of tiers.entries()) {
        const above=y-(base+dy);
        if ((Math.abs(above)<.001 && Math.abs(r-r0)<.001) ||
            (Math.abs(above-h)<.001 && (r<.001 || Math.abs(r-r1)<.001))) bits|=1<<k;
      }
      match.set(i,bits);
    }
    for (let i=0;i<raw.length;i+=3) {
      const a=raw[i],b=raw[i+1],c=raw[i+2],hit=match.get(a)&match.get(b)&match.get(c);
      if (!hit) keep.push(a,b,c);
      else if (hit&(hit-1)) throw Error('Overlapping fountain profiles');
      else ++count[31-Math.clz32(hit)];
    }
    row.keep=keep;
  }
  // The shared assembler emits two triangles on the side and one on
  // the cap per segment. Do not publish a partial removal on layout drift.
  if (tiers.some((t,i)=>count[i]!==3*t[5])) throw Error('Incomplete garden vessel');
  for (const {part,indices,raw,keep} of work) if (keep.length!==raw.length) {
    if (!keep.length) throw Error('Missing palace stone');
    part.setIndices(indices.clone().setArray(new raw.constructor(keep)));
  }
  return {base,tiers,removed:count.reduce((a,b)=>a+b)};
}

// Spin a connected exterior through the four original profiles. UV0 is
// still measured from the pool surface, even on the elevated basins.
// Leave room just inside both lips for the water and the falling jets.
export function spinBowl({base,tiers},surface,vertex) {
  const {jets,arc}=gardenBowl();
  const ring=[];
  function band(y,r,wear=.25,wave=0,ribs=0,drain=0) {
    ring.push({y,r,wear,wave,ribs,drain});
  }
  const [foot,lower,shaft,upper]=tiers;
  const [,dy,r0,r1,h]=foot,y=base+dy;
  band(y,.97*r0);band(y+.019,r0);band(y+.046,r0);
  band(y+.067,.976*r0,.15);band(y+.092,.976*r0,.11);
  band(y+.107,.99*r0);band(y+.124,.99*r0,.47);
  band(y+.14,.967*r0);band(y+.153,.96*r0,.09);
  band(y+.17,.957*r0,.13,.003,48);
  band(y+h-.128,.973*r1,.13,.003,48);band(y+h-.115,.976*r1);
  band(y+h-.092,.992*r1,.38);band(y+h-.076,r1,.39);
  band(y+h-.04,r1,.22);band(y+h-.013,.988*r1);
  band(y+h,.955*r1,.28);
  function dish([,offset,stem,rim,height],mouth,crown) {
    const start=base+offset,top=start+height;
    const exits=jets.filter(j=>j.kind===arc && Math.abs(j.at[1]-top)<.06);
    if (!exits.length) throw Error('Garden vessel needs a discharge ring');
    const lips=exits.length;
    // Rolled stem, shallow radial ribs, then the recurved lip. Decrease
    // the radius on the inner surface to turn the rim in one strip.
    band(start,stem+.065,.18);band(start+.012,stem+.032,.12);
    band(start+.034,stem,.27);band(start+.055,stem,.49);
    for (let j=0;j<=16;++j) {
      const s=j/16,channel=Math.sin(s*Math.PI);
      band(start+.066+(height-.162)*(.4*s+.6*s*s),
        stem+(rim-stem-.071)*(.03+.97*s),.18+.15*s,
        .016*channel,lips*2);
    }
    band(top-.087,rim-.046);band(top-.084,rim-.025,.21);
    band(top-.073,rim-.014,.48);band(top-.062,rim-.014,.45);
    band(top-.055,rim-.025,.15);band(top-.046,rim-.025,.16);
    band(top-.038,rim-.012,.33);band(top-.032,rim-.005,.47);
    band(top-.026,rim,.54,0,lips,.003);
    band(top-.01,rim,.49,0,lips,.014);
    band(top-.002,rim-.007,.56,0,lips,.026);
    band(top,rim-.021,.61,0,lips,.031);
    band(top-.003,rim-.038,.54,0,lips,.029);
    band(top-.015,rim-.052,.36,0,lips,.019);
    band(top-.038,rim-.061,.22,0,lips,.008);
    band(top-.06,rim-.073,.12);
    band(top-.068,rim-.093,.08);
    band(top-.079,mouth+.07,.11);
    band(top-.07,mouth+.04,.24);
    band(top-.059,mouth+.026,.37);
    if (crown) band(top-.054,mouth,.28);
  }
  dish(lower,shaft[2],false);
  const [,offset,a,b,l]=shaft,start=base+offset,end=start+l;
  band(start-.02,a+.026);band(start+.005,a+.042,.28);
  band(start+.032,a+.042,.53);band(start+.057,a+.027);
  band(start+.078,a,.12);band(start+.096,a,.18);
  band(start+.121,a+.021,.44);band(start+.134,a+.021,.34);
  band(start+.153,a-.003,.15,.003,32);
  for (let i=0;i<=10;++i) {
    const s=i/10;
    band(start+.165+s*(l-.368),a*(1-s)+b*s+.014*Math.sin(s*Math.PI),
         .18,.009,32);
  }
  band(end-.191,b+.012,.13);band(end-.17,b+.027,.44);
  band(end-.14,b+.027,.29);band(end-.119,b+.012,.13);
  band(end-.067,b+.03);band(end-.038,b+.074,.38);
  band(end-.019,b+.074,.46);band(end-.003,b+.049,.24);
  dish(upper,.17,true);
  surface(320,ring.length-1,(angle,t,pole)=>{
    const {y,r,wear,wave,ribs,drain}=ring[Math.round(t*(ring.length-1))];
    const slot=Math.cos((angle+palaceGarden.ry-Math.PI/2)*ribs);
    const R=pole?0:r+wave*slot;
    return vertex(R*Math.sin(angle),y-drain*Math.max(0,slot)**4,R*Math.cos(angle),wear);
  });
  // The seven vertical jets have their own low bronze collars. Map the
  // web nozzle into garden coordinates before spinning its lip.
  const {poolC:[u,v],ry}=palaceGarden,cs=Math.cos(ry),sn=Math.sin(ry);
  for (const j of jets) if (j.kind!==arc) {
    const [X,Y,Z]=j.at,x=X*cs-Z*sn-u,z=X*sn+Z*cs-v;
    const collar=[[-.062,.044],[-.035,.044],[-.029,.038],[-.024,.034],
      [-.011,.032],[-.009,.035],[-.003,.035],[0,.031],[0,.023],[-.026,.023]];
    surface(24,collar.length-1,(a,t,pole)=>{
      const [rise,r]=collar[Math.round(t*(collar.length-1))];
      const width=pole?0:r;
      return vertex(x+width*Math.sin(a),Y+rise,z+width*Math.cos(a),.56,t>.9 ? .38 : 1);
    });
  }
}
