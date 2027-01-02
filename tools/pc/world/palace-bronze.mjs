// The four web sculptures each supply a pedestal and a body, head and
// muzzle. Sculpt in their local frame. The two real jet starts own the
// lip positions. No new world transforms, collision volumes or emitters.
import * as T from 'three';
import { spinBowl } from './palace-bowl.mjs';
import { gardenJets } from '../../../public/app-ext/fountains.js';
import { palaceGarden } from './landmarks.mjs';

const tau=2*Math.PI,up=new T.Vector3(0,1,0);
const brass=new T.Color(0xc58c54),oxide=new T.Color(0x5e9688);

// The rim is above the water. Recover the actual plane from the assembled
// glass, never from a copied offset or from the approximate particle drop.
function waterline(scene) {
  const {pool,ry,poolTri}=palaceGarden;
  const c=Math.cos(ry),s=Math.sin(ry);
  const outline=pool.map(([x,z])=>[x*c+z*s,z*c-x*s]);
  const p=new T.Vector3(),hits=new Set();
  let level,n=0;
  scene.traverse(node=>{
    for (const prim of node.getMesh()?.listPrimitives()??[]) {
      if (prim.getMaterial()?.getName()!=='glass') continue;
      const points=prim.getAttribute('POSITION'),index=prim.getIndices();
      const m=new T.Matrix4().fromArray(node.getWorldMatrix());
      const v=[];
      for (let i=0;i<index.getCount();++i) {
        p.fromArray(points.getElement(index.getScalar(i),v)).applyMatrix4(m);
        const k=outline.findIndex(([x,z])=>Math.hypot(x-p.x,z-p.z)<.001);
        if (k<0) continue;
        level??=p.y;
        if (Math.abs(level-p.y)>.001) throw Error('Non-planar garden water');
        hits.add(k);
        ++n;
      }
    }
  });
  if (hits.size!==pool.length || n!==poolTri.length || !Number.isFinite(level))
    throw Error('Missing garden plane');
  return level;
}

export function gardenBronze({buckets:{round,arch,block},fountainSource,bowl},scene) {
  const level=waterline(scene);
  const streams=gardenJets(...fountainSource.centre);
  if (!round?.length || block?.length || arch?.length!==3*round.length || streams.length!==2*round.length)
    throw Error('Unexpected garden casting layout');
  const pos=[],rgb=[],uv=[],patina=[],indices=[];
  const p=new T.Vector3(),col=new T.Color(),base=new T.Color();
  let frame;
  function vertex(x,y,z,polish,shade=1) {
    const id=pos.length/3;
    // Metric coordinates on both sides of a seam, including the mouth
    // sockets. The final component is rubbed metal versus blue-green oxide.
    p.set(x,y,z).applyMatrix4(frame);
    uv.push(x,p.y-level);
    patina.push(z,polish);
    pos.push(p.x,p.y,p.z);
    const wash=.5+.25*Math.sin(38*x+11*z+7*y)+.25*Math.cos(35*z+24*y-15*x);
    col.copy(base).lerp(oxide,.12+.32*wash).lerp(brass,polish*.72).multiplyScalar(shade);
    rgb.push(col.r,col.g,col.b);
    return id;
  }

  // Welded rings, two poles and no duplicated longitude at the seam.
  // Rows progress from the foot of the cast toward the crown.
  function surface(sides,steps,point) {
    const bottom=point(0,0,true);
    for (let j=0;j<=steps;++j) {
      const a=pos.length/3;
      for (let k=0;k<sides;++k) point(tau*k/sides,j/steps,false);
      for (let k=0;k<sides;++k) {
        const i=a+k,b=a+(k+1)%sides;
        if (!j) indices.push(bottom,b,i);
        else indices.push(i-sides,b-sides,i,b-sides,b,i);
      }
    }
    const top=point(0,1,true),a=top-sides;
    for (let k=0;k<sides;++k) indices.push(top,a+k,a+(k+1)%sides);
  }

  // Axis to axis. The shorter intermediate rings keep the silhouette
  // rounded even when the camera is level with the water.
  function oval(x,y,z,rx,ry,rz,tip,turn,polish,shade=1,n=24) {
    const q=new T.Quaternion().setFromEuler(new T.Euler(tip,turn,0,'YXZ'));
    const v=new T.Vector3();
    surface(n,n/2-2,(a,t,pole)=>{
      const b=Math.PI*(pole?t:(1+t*(n/2-2))/(n/2)),r=pole?0:Math.sin(b);
      v.set(rx*r*Math.sin(a),-ry*Math.cos(b),rz*r*Math.cos(a)).applyQuaternion(q);
      return vertex(x+v.x,y+v.y,z+v.z,polish,shade);
    });
  }

  // Uniform cubic interpolation of the strokes of the sculptor's profile.
  function loft(rows,n,steps,shape) {
    const sample=[];
    surface(n,steps,(a,t,pole)=>{
      const w=t*(rows.length-1),i=Math.min(rows.length-2,Math.floor(w)),s=w-i;
      const A=rows[Math.max(i-1,0)],B=rows[i],C=rows[i+1],D=rows[Math.min(i+2,rows.length-1)];
      for (let k=0;k<B.length;++k) {
        const x=B[k],y=C[k],u=(y-A[k])*.5,v=(D[k]-x)*.5;
        sample[k]=x+s*(u+s*(3*(y-x)-2*u-v+s*(2*(x-y)+u+v)));
      }
      return shape(pole?0:Math.sin(a),pole?0:Math.cos(a),sample,t);
    });
  }

  function plinth(radius,height) {
    const rows=[[0,.94],[.02,.98],[.05,1],[.11,1],[.14,.986],[.155,.965],[.19,.965],
      [.21,.94],[.7,.94],[.745,.956],[.77,.973],[.81,.973],[.85,.956],
      [.88,.975],[.91,.994],[.97,.994],[1,.97]];
    surface(96,rows.length-1,(a,t,pole)=>{
      const [h,r]=rows[Math.round(t*(rows.length-1))];
      const band=h>=.21 && h<=.7;
      const k=pole?0:radius*(r+(band ? .008*Math.cos(32*a) : 0));
      return vertex(k*Math.sin(a),height*(h-1),k*Math.cos(a),pole ? .18 : band ? .07 : .32,
                    h<.19 ? .53 : h===.85 ? .72 : 1);
    });
  }

  function figure(body,head,snout) {
    const [x,y,z,w,h,d]=body,[ax,ay,az,aw,ah,ad]=head,[mx,my,mz,mw,mh,md]=snout;
    // Height, shift toward the bowl, width, depth and wear. A broad rump
    // on the cap, arched breast and a narrow neck rising into the skull.
    loft([
      [-.008,z+.13*d,.32*w,.39*d,.04],[.03*h,z+.13*d,.48*w,.53*d,.1],
      [.14*h,z+.12*d,.55*w,.58*d,.13],[y-.09*h,z+.04*d,.49*w,.47*d,.16],
      [y+.04*h,z,.44*w,.415*d,.21],[y+.15*h,z-.045*d,.38*w,.37*d,.14],
      [ay-.47*ah,az+.23*ad,.41*aw,.41*ad,.12],[ay-.26*ah,az+.09*ad,.46*aw,.44*ad,.13],
      [ay,az,.5*aw,.51*ad,.21],[ay+.22*ah,az-.04*ad,.47*aw,.475*ad,.18],
      [ay+.405*ah,az,.34*aw,.34*ad,.21],[ay+.485*ah,az+.025*ad,.18*aw,.18*ad,.24],
      [ay+.506*ah,az+.025*ad,.06*aw,.06*ad,.23]
    ],72,76,(s,c,[rise,centre,rx,rz,wear],t)=>{
      const throat=Math.max(0,-c)**3*Math.exp(-((t-.49)**2)/.016);
      const fold=Math.sin(115*rise+6*c)*throat;
      return vertex(T.MathUtils.lerp(x,ax,t)+s*rx,rise,centre+c*rz+.005*fold,wear+.035*fold);
    });
    // Mouth and chin follow the original muzzle centre.
    oval(mx,my-.41*mh,mz+.09*md,mw*.5,.32*mh,.52*md,.13,0,.13,.85);
    oval(mx,my-.097*mh,mz-.2*md,mw*.55,.19*mh,.32*md,.12,0,.03,.27);
    for (const L of [-1,1]) {
      // Foreflippers lie along the breast then fan out onto the lip.
      loft([
        [.003,.59,-.42,.06,.09],[.022,.57,-.36,.128,.186],[.058,.55,-.29,.146,.229],
        [.14*h,.504,-.203,.103,.205],[.27*h,.455,-.157,.092,.159],
        [.41*h,.4,-.123,.093,.146],[.52*h,.32,-.11,.06,.074]
      ],36,34,(s,c,[rise,out,front,rx,rz],t)=>{
        const ridges=Math.cos(c*13)*(1-t)**4*Math.min(1,t*8);
        return vertex(x+w*(L*out+s*(rx+.01*ridges)),rise,z+d*(front+c*rz),.14+.095*ridges);
      });
      oval(x+L*.206*w,.032,z+.541*d,w*.236,.052,.213*d,.08,L*.43,.14);
      // Paired cheek pads, bridge of the nose and dark nostrils.
      const cheek=new T.Vector3(mx+L*.258*mw,my+.096*mh,mz-.065*md);
      const a=.344*mw,b=.37*mh,c=.452*md;
      oval(...cheek.toArray(),a,b,c,.19,L*.1,.26,1,32);
      // Cast-in pores on the cheeks, just visible above the two outlets.
      const tilt=new T.Euler(.19,L*.1,0,'YXZ');
      for (let j=0;j<2;++j) for (let k=0;k<4;++k) {
        const s=.23+.18*k+.056*j,t=.26+j*.26-.05*k;
        const q=new T.Vector3(L*a*s,t*b,-c*Math.sqrt(1-s*s-t*t));
        q.applyEuler(tilt).add(cheek);
        oval(q.x,q.y,q.z,.0065,.0065,.0065,0,0,.05,.38,8);
      }
      oval(mx+L*.081*mw,my+.414*mh,mz-.534*md,.045*mw,.061*mh,.034*md,.35,L*.1,.02,.09,12);
      // The eyes sit above and behind the flared cheeks.
      const ex=ax+L*aw*.417,ey=ay+.212*ah,ez=az-ad*.161;
      oval(ex,ey,ez,.047,.046,.048,.04,-L*.92,.17,.64);
      oval(ex+L*.025,ey+.003,ez-.014,.034,.034,.034,.12,0,.02,.11);
      oval(ex+L*.003,ey+.032,ez+.002,.054,.017,.046,-.16,-L*1.04,.315);
      oval(ax+L*.437*aw,ay,az+.185*ad,.024,.047,.029,.31,0,.22,.72);
    }
    oval(mx,my+.356*mh,mz-.396*md,.239*mw,.202*mh,.181*md,.26,0,.15,.54);
  }

  function spout(at,{to:[dx,dz],h},inverse) {
    // Align to the analytic derivative of the original arc at t=0.
    const way=new T.Vector3(dx,4*h,dz).transformDirection(inverse);
    const q=new T.Quaternion().setFromUnitVectors(up,way),v=new T.Vector3();
    // Inner recess, burnished rim, narrow neck and mounting flange.
    const rows=[[-.098,.029],[-.056,.031],[-.051,.036],[-.042,.036],
      [-.035,.026],[-.013,.021],[-.01,.024],[-.003,.024],[0,.021],[0,.013],[-.023,.013]];
    surface(20,rows.length-1,(a,t,pole)=>{
      const [rise,r]=rows[Math.round(t*(rows.length-1))];
      const b=pole?0:r;
      v.set(b*Math.sin(a),rise,b*Math.cos(a)).applyQuaternion(q).add(at);
      return vertex(v.x,v.y,v.z,t>.9 ? .03 : .76,t>.9 ? .12 : 1);
    });
  }

  const used=new Set();
  for (const [i,[matrix,tint]] of round.entries()) {
    const centre=new T.Vector3().setFromMatrixPosition(matrix);
    const scale=new T.Vector3().setFromMatrixScale(matrix);
    const [cx,,cz]=fountainSource.centre;
    centre.y+=scale.y*.5;
    frame=new T.Matrix4().makeRotationY(Math.atan2(centre.x-cx,centre.z-cz)).setPosition(centre);
    const inverse=frame.clone().invert();
    const local=arch.slice(3*i,3*i+3).map(([m])=>{
      const p=new T.Vector3().setFromMatrixPosition(m).applyMatrix4(inverse);
      return [...p.toArray(),...new T.Vector3().setFromMatrixScale(m).toArray()];
    });
    base.setHex(tint);
    plinth(scale.x*.5,scale.y);
    figure(...local);
    const muzzle=new T.Vector3(...local[2].slice(0,3));
    // Pair by proximity, independent of nozzle order.
    const pair=streams.map(j=>({j,p:new T.Vector3(...j.at).applyMatrix4(inverse)}))
      .filter(({p})=>p.distanceTo(muzzle)<.28);
    if (pair.length!==2) throw Error('Detached garden jet');
    for (const {j,p} of pair) {
      used.add(j);
      spout(p,j,inverse);
    }
  }
  if (used.size!==streams.length) throw Error('Ambiguous garden spout');
  // The stacked bowls and the seals share a single opaque metal batch.
  const [u,v]=palaceGarden.poolC;
  frame=new T.Matrix4().makeTranslation(u,0,v);
  base.setHex(round[0][1]).lerp(new T.Color(bowl.tiers[1][6]),.095);
  spinBowl(bowl,surface,vertex);
  const geometry=new T.BufferGeometry();
  for (const [key,values,size] of [['position',pos,3],['color',rgb,3],['uv',uv,2],['uv1',patina,2]])
    geometry.setAttribute(key,new T.Float32BufferAttribute(values,size));
  geometry.setIndex(indices);
  geometry.computeVertexNormals();
  return geometry;
}
