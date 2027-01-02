// Turn the web nozzles into one translucent, lit surface. Bake the entire
// ballistic envelope once. The GPU advances water along it without a frame
// packet, particle components, CPU animation or a second schedule.
import * as T from 'three';
import { gardenJets,gardenBowl } from '../../../public/app-ext/fountains.js';

export function sprayGeometry({group,fountainSource}) {
  const {jets,reach,gravity,arc}=gardenBowl();
  const figures=gardenJets(...fountainSource.centre);
  const pos=[],normal=[],uv=[],clock=[],colour=[],idx=[];
  const v=new T.Vector3(),centre=new T.Vector3(),outward=new T.Vector3();
  const across=new T.Vector3(),rise=new T.Vector3(),tangent=new T.Vector3();
  const start=new T.Vector3(),end=new T.Vector3(),delta=new T.Vector3();
  const up=new T.Vector3(0,1,0);
  const n=10,rows=32;
  function surface(j,limit,local) {
    const arch=j.kind===arc;
    if ((!arch && j.kind) || !(j.h>0 && j.h<5) || !(j.phase>=-16 && j.phase<48) ||
        !Number.isInteger(limit) || limit<20 || limit>500 ||
        !j.glow.every(c=>c>=0 && c<=1) || !(gravity>0)) throw Error('Unexpected garden nozzle');
    // The bowl already lives in landmark space. The figures follow
    // the rotated survey. Neither uses an absolute map coordinate.
    const drop=j.drop??0;
    start.fromArray(j.at);
    end.copy(start);
    if (arch) end.add(delta.set(j.to[0],-drop,j.to[1]));
    if (local) {
      start.applyMatrix4(group.matrixWorld);
      end.applyMatrix4(group.matrixWorld);
    }
    delta.subVectors(end,start);
    const run=Math.hypot(delta.x,delta.z);
    if (arch && (!(run>.01) || Math.abs(delta.y+drop)>1e-5)) throw Error('Tilted fountain');
    if (arch) across.set(delta.z/run,0,-delta.x/run);
    else across.set(1,0,0);
    // p.y(s) = 4*h*s*(1-s) - drop*s*s as in the original vertex
    // shader. The flight time accounts for the lower receiving bowl.
    const flight=arch ? Math.sqrt(2*(4*j.h+drop)/gravity) : -j.h;
    const tag=limit+(j.phase+16)/64;
    function vertex(p,axis,u,t,seconds) {
      pos.push(p.x,p.y,p.z);
      normal.push(axis.x,axis.y,axis.z);
      uv.push(u,t);
      clock.push(tag,seconds);
      colour.push(...j.glow,j.still??0);
    }
    for (let i=0;i<=rows;++i) {
      const t=i/rows;
      centre.copy(start).addScaledVector(delta,t);
      if (arch) {
        centre.y=start.y+j.h*4*t*(1-t)-drop*t*t;
        tangent.set(delta.x,j.h*(4-8*t)-2*drop*t,delta.z).normalize();
      } else {
        centre.y+=j.h*1.06*t;
        tangent.copy(up);
      }
      rise.crossVectors(tangent,across);
      // Estimate a thin core and a growing band of entrained air.
      // Carry a continuous circular frame over the apex. No camera-facing strips.
      const radius=arch ? .012+.009*t+.013*t*t : .019+.011*t+.033*t*t*t;
      for (let k=0;k<=n;++k) {
        const angle=2*Math.PI*(k%n)/n;
        outward.copy(across).multiplyScalar(Math.cos(angle)).addScaledVector(rise,Math.sin(angle));
        const a=pos.length/3,b=a+n+1;
        vertex(v.copy(centre).addScaledVector(outward,radius),outward,k/n,t,flight);
        if (i<rows && k<n) idx.push(a,a+1,b,b,a+1,b+1);
      }
    }
    if (!j.splash) return;
    if (!(j.splash>0 && j.splash<=1)) throw Error('Invalid splash size');
    // Preserve each impact radius, including the small lip above the
    // original water surface. A zero flight time selects the ring shader.
    end.y+=.03;
    const first=pos.length/3,m=24;
    vertex(end,up,0,0,0);
    for (let k=0;k<m;++k) {
      const f=2*Math.PI*k/m,x=Math.cos(f),z=-Math.sin(f);
      vertex(v.set(x*j.splash,0,z*j.splash).add(end),up,x,z,0);
      idx.push(first,first+k+1,first+(k+1)%m+1);
    }
  }
  if (!jets.length || !figures.length || jets.length+figures.length>96) throw Error('Incomplete fountain');
  for (const j of jets) surface(j,reach,false);
  for (const j of figures) surface(j,fountainSource.reach,true);
  const g=new T.BufferGeometry();
  for (const [key,values,stride] of [['position',pos,3],['normal',normal,3],['uv',uv,2],
    ['uv1',clock,2],['spray',colour,4]]) {
    const attr=new T.Float32BufferAttribute(values,stride);
    if (!attr.array.every(Number.isFinite)) throw Error('Invalid spray '+key);
    g.setAttribute(key,attr);
  }
  return g.setIndex(idx);
}
