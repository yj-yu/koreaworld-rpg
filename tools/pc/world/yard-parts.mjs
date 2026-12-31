// The live temple deforms ranges of its lantern mesh with four rigid
// poses. Keep each range in the painter's local coordinates. A paused
// reader or a failed link should never leave a water dipper at world zero.
import * as T from 'three';
import { build as temple } from '../../../public/places/bongeunsa-yard-build.js';
import { build as park, units } from '../../../public/places/forest-park-build.js';

function range(mesh,from,n,name) {
  const src=mesh.geometry,g=new T.BufferGeometry();
  const dst=[];
  for (let k=0;k<src.index.count;k+=3) {
    const a=src.index.getX(k)-from,b=src.index.getX(k+1)-from,c=src.index.getX(k+2)-from;
    const size=+(a>=0 && a<n)+(b>=0 && b<n)+(c>=0 && c<n);
    if (!size) continue;
    if (size!==3) throw Error('Outdoor triangle crosses a moving joint '+name);
    dst.push(a,b,c);
  }
  if (!dst.length) throw Error('Empty outdoor range '+name);
  g.setIndex(dst);
  for (const [key,attr] of Object.entries(src.attributes)) {
    const {array,itemSize,normalized}=attr;
    g.setAttribute(key,new T.BufferAttribute(array.slice(from*itemSize,(from+n)*itemSize),itemSize,normalized));
  }
  const part=new T.Mesh(g,mesh.material);
  part.name=name;
  return part;
}

const templePieces=['log','ladle','lamp','chime'];
const templeBase='place-bongeunsa-yard-glow';
export function monastery(K) {
  const home=!!K.coll().hits({x:6899,z:5658},.5);
  const {S,P,movers}=temple(K,home);
  const stone=S.mesh(new T.MeshStandardMaterial({vertexColors:true,roughness:.88}),'place-bongeunsa-yard-levels');
  const soft=P.mesh(new T.MeshStandardMaterial({vertexColors:true,roughness:.72,alphaTest:.4,
    side:T.DoubleSide,emissive:0xffffff}),templeBase);
  const end=Math.min(...Object.values(movers).map(m=>m.from));
  let cursor=end;
  const moving=templePieces.map((name,i)=>{
    const {from,n}=movers[name];
    if (cursor!==from || n<3) throw Error('Check temple rig '+name);
    cursor+=n;
    const part=range(soft,from,n,'yard-bell-'+name);
    part.userData.yardSlot=1+i;
    return part;
  });
  if (cursor!==soft.geometry.attributes.position.count) throw Error('Check temple rig end');
  const base=range(soft,0,end,templeBase);
  soft.geometry.dispose();
  for (const part of [base,...moving]) part.userData.ramp=[0,1.15*.45,1.15];
  return [stone,base,...moving];
}

// One original draw and one spare UV channel for the whole picnic area.
// Zero is static scenery. A nonzero vertex has one seat in the source mask.
function picnicTags(mats,geometry) {
  const tags=new Float32Array(geometry.attributes.position.count*2),index=geometry.index;
  const ids=new Set();
  for (const {i,range:[a,b]} of mats) {
    if (!Number.isInteger(i) || i<0 || i>=16 || ids.has(i) || !(a>=0 && a<b && b<=index.count) || a%3 || b%3)
      throw Error('Check picnic range '+i);
    ids.add(i);
    for (let k=a;k<b;k++) tags[2*index.getX(k)]=i+1;
  }
  for (let k=0;k<index.count;k+=3) {
    const id=tags[2*index.getX(k)];
    if (tags[2*index.getX(k+1)]!==id || tags[2*index.getX(k+2)]!==id)
      throw Error('Picnic material crosses visibility groups');
  }
  return tags;
}

export function greenway(K) {
  units(T);
  const {still,water,mats}=park(K,{
    still:new T.MeshStandardMaterial({vertexColors:true,alphaTest:.5,roughness:.88,emissive:0xffffff}),
    water:new T.MeshStandardMaterial({vertexColors:true,transparent:true,opacity:.5,
      roughness:.07,metalness:.05,depthWrite:false})
  });
  still.userData.ramp=[0,.45*.45*2.1,2.1];
  still.userData.yardSlot=5;
  still.userData.mats=picnicTags(mats,still.geometry);
  water.userData.yardSlot=6;
  return [still,water];
}
