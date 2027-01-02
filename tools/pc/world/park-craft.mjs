// The original square park deck and posts stay in park-fittings, along
// with the untouched lamp boxes. Curved parts share one opaque section.
import {Kit} from '../../../scripts/lib/park-props/kit.mjs';
import {pavilionTile} from '../../../scripts/lib/park-props/structures.mjs';
import {siteStreams} from './site-geometry.mjs';
import {displayHull} from './park-ship.mjs';

// Exact binary fractions survive half precision UVs. Restricted to the
// park's stoneware/timber/lawn/soil kinds, never a lamp's kind 0.
export const trim=(kind,slot)=>[kind,slot/4096];

// The modelling kit builds six independent eaves around a single crown.
// Capture whole transformed parts, not triangle offsets or slices of the
// finished GLB. Stairs and hexagonal railings would obstruct the original
// four entrances, so only use the roof, rafters, hip caps and finial.
class Roof extends Kit {
  wings=[];
  at(p,r,generate) {
    if(this.inside) return super.at(p,r,generate);
    this.inside=true;
    super.at(p,r,generate);
    this.inside=false;
    const faces=this.tris.splice(0);
    if(!faces.length || !faces.every(f=>f.p.every(v=>v.y>2.4))) return this;
    if(faces.every(f=>f.p.every(v=>v.y>=3.99))) this.crown=faces;
    else if(r && faces.some(f=>f.p.some(v=>v.y>4))) this.wings.push({faces,angle:r[1]});
    return this;
  }
}

function roof(items) {
  const original=new Roof(1);
  pavilionTile(original);
  const {wings,crown}=original;
  if(wings.length!==6 || !crown?.length) throw Error('Unrecognised park pavilion kit');
  const deck=items[0],tile=items[9],cap=items[12];
  const base=deck.y+deck.s[1]/2,high=cap.y+cap.s[1]/2-base;
  const eave=tile.y-tile.s[1]/2-base;
  const out=[];
  // The slope and 20 cm corner lift come from the same giwa model.
  // Transform one 60 degree wedge to 90 degrees. Do not stretch the
  // finial, or change the source pavilion's overall width and apex.
  let span=0;
  const panels=wings.slice(0,4).map(({faces,angle})=>{
    const u=Math.sin(angle),v=Math.cos(angle);
    return faces.map(f=>{
      const p=f.p.map(({x,y,z})=>{
        const X=(v*x-u*z)*Math.sqrt(3),Z=u*x+v*z;
        span=Math.max(span,Math.abs(X),Math.abs(Z));
        return [X,y,Z];
      });
      return {...f,p};
    });
  });
  const scale=tile.s[0]/(2*span);
  const rise=y=>eave-.075+(y-2.45)*(high-eave+.075)/(4.44-2.45);
  for(let i=0;i<4;i++) {
    const u=Math.sin(i*Math.PI/2),v=Math.cos(i*Math.PI/2);
    for(const f of panels[i]) {
      const uv=f.p.map(([x,,z])=>[x*scale,z*scale]);
      const p=f.p.map(([x,y,z])=>original.vec((x*v+z*u)*scale,rise(y),(z*v-x*u)*scale));
      const face=p[1].clone().sub(p[0]).cross(p[2].clone().sub(p[0])).normalize();
      const slate=f.c[0][0]===.052 && f.c[0][1]===.055;
      const c=slate?[tile.col,tile.col,tile.col]:f.c;
      out.push({p,uv,c,n:[face,face,face],slot:slate?6:7});
    }
  }
  for(const face of crown) out.push({...face,slot:7,p:face.p.map(v=>v.clone().setY(rise(v.y)))});
  // Place the kit's tapered bearing blocks directly on the original
  // crossbeams, inside the deck. Each upper face enters the roof soffit.
  const pads=new Kit(1);
  // The source finial has an open underside. Close it over the centre
  // of the square rafters so there is no sky hole when looking up.
  pads.box([0,rise(3.73),0],[.82,.08,.82],deck.col);
  for(const post of items.slice(1,5)) {
    const dx=post.x-deck.x,dz=post.z-deck.z,c=Math.cos(deck.yaw),s=Math.sin(deck.yaw);
    const x=dx*c-dz*s,z=dx*s+dz*c;
    pads.box([x,eave+.093,z],[.22,.194,.22],[.03,.16,.10],{taper:[1.4,1.4],skip:'y'});
    pads.box([x,eave-.19,z],[.26,.12,.26],deck.col,{taper:[1.25,1.25]});
  }
  return out.concat(pads.tris.map(face=>({...face,slot:7})));
}

// Compile shared vertices once per shape on demand. All conversions and
// rotations still use doubles until the kilometre origin has been removed.
function template(faces) {
  const entries=new Map(),indices=[],vertices=[];
  for(const {p,n,c,slot,uv} of faces) for(let i=0;i<3;i++) {
    const v=p[i],b=n[i],col=c[i],q=uv?.[i]??[v.z,v.y];
    const key=[v.x,v.y,v.z,b.x,b.y,b.z,...col,slot,...q].join();
    let j=entries.get(key);
    if(j===undefined) {
      j=vertices.length;
      const kind=slot===9 || slot===12?6:2;
      vertices.push({v,b,col,q,tag:trim(kind,slot)});
      entries.set(key,j);
    }
    indices.push(j);
  }
  return {vertices,indices};
}

export function parkCraft({tx,tz},groups) {
  if(!groups.length) return;
  let pavilion,vertices=0,indices=0;
  const jobs=groups.map(({type,items})=>{
    const ship=type==='ship',first=items[0];
    const shape=ship?template(displayHull(items)):pavilion??=template(roof(items));
    vertices+=shape.vertices.length;
    indices+=shape.indices.length;
    return {shape,x:first.x-tx*1000,z:first.z-tz*1000,y:ship?first.y-.6:first.y+first.s[1]/2,yaw:first.yaw};
  });
  const part=siteStreams(vertices,indices/3);
  let i=0,j=0;
  for(const {shape,x,y,z,yaw} of jobs) {
    const c=Math.cos(yaw),s=Math.sin(yaw);
    for(const k of shape.indices) part.idx[j++]=i+k;
    for(const {v,b,col,q,tag} of shape.vertices) {
      part.pos.set([x+c*v.x+s*v.z,y+v.y,z-s*v.x+c*v.z],3*i);
      part.norm.set([c*b.x+s*b.z,b.y,-s*b.x+c*b.z],3*i);
      part.col.set(col,3*i);
      part.uv.set(q,2*i);
      part.finish.set(tag,2*i++);
    }
  }
  return {key:'park-craft',part};
}
