// The crowd mesh bakes relaxed fingers into the wrist. Recover the
// surviving source skin points, then apply the recorded phone grip once.
// No second wardrobe, skin mesh or animation table is sent to the game.
import { Matrix4,Quaternion,Vector3 } from 'three';
import { surfaces } from './person-format.mjs';

const unit=new Vector3(1,1,1);
const matrix=(p,q)=>new Matrix4().compose(new Vector3(...p),new Quaternion(...q),unit);
// 17 bits per signed coordinate cover the rig's 3.5 m bounds at .1 mm.
const key=v=>Math.round(v.x*10000)+131072*(Math.round(v.y*10000)+131072*Math.round(v.z*10000));

function sourceFingers(h,ref,scale,phone) {
  const skin=h.kinds.skin,states=new Map(),convert=new Matrix4().makeScale(1/scale,1/scale,1/scale);
  // Same hierarchy as people/parts.far(). Children of the wrist keep the
  // source hand rotations. The two states share the original inverse bind.
  const poses=h.bones.map((source,i)=>{
    const b=ref.bones[i],parent=states.get(b.parent);
    const wrist=b.name==='Wrist.L'||b.name==='Wrist.R';
    if (source.name!==b.name || (!wrist && !parent)) return;
    const bind=matrix(b.bindP,b.bindQ),neutral=ref.hand[b.name]??b.rest;
    const open=wrist?bind:parent[0].clone().multiply(matrix(b.offset,neutral));
    const closed=wrist?bind:parent[1].clone().multiply(matrix(b.offset,phone[b.name]??neutral));
    states.set(b.name,[open,closed]);
    const local=convert.clone().multiply(matrix(source.bindP,source.bindQ).invert());
    return [open.clone().multiply(local),closed.clone().multiply(local)];
  });
  const start=new Vector3(),v=new Vector3(),a=new Vector3(),b=new Vector3(),points=new Map();
  for (let i=0;i<skin.position.length/3;i++) {
    if (!poses[skin.joints[4*i]]) continue;
    start.fromArray(skin.position,i*3);
    a.set(0,0,0);b.set(0,0,0);
    let sum=0;
    for (let k=0;k<4;k++) {
      const j=4*i+k,w=skin.weights[j],pose=poses[skin.joints[j]];
      if (!w || !pose) continue;
      a.addScaledVector(v.copy(start).applyMatrix4(pose[0]),w/255);
      b.addScaledVector(v.copy(start).applyMatrix4(pose[1]),w/255);
      sum+=w;
    }
    // Clothing may hide a cuff. Only move a point actually retained by
    // the source simplifier, with all of its finger influences present.
    if (sum===255 && b.distanceToSquared(a)>1e-9) points.set(key(a),{open:a.clone(),held:b.clone()});
  }
  return points;
}

// Quaternion skinning and matrix skinning can round the same surviving
// point to opposite sides of a cell boundary. Search one adjacent cell
// on each axis and require agreement to five micrometres in bind space.
function retained(points,p) {
  const id=key(p),near=q=>q && q.open.distanceToSquared(p)<25e-12;
  const match=points.get(id);
  if (near(match)) return match.held;
  for (let z=-1;z<=1;z++) for (let y=-1;y<=1;y++) for (let x=-1;x<=1;x++) {
    const q=points.get(id+x+131072*(y+131072*z));
    if (near(q)) return q.held;
  }
}

// Convert an exported Unreal basis into a tool-local transform from the
// phone's centimetres (+Z through the glass) to the rig's metres.
function handset(grips,offset) {
  const v=(i,k=1)=>new Vector3(grips[offset+i+1],grips[offset+i+2],-grips[offset+i]).multiplyScalar(.01*k);
  const toRig=new Matrix4().makeBasis(v(3),v(6),v(0,-1)).setPosition(v(9));
  return {toRig,local:toRig.clone().invert(),sign:offset?-1:1};
}

// Estimated contact for a coarse hand. The recording curls the fingertips
// right through the solid phone on some bodies. Roll them along its back,
// retaining a thumb on the outside edge, without shifting wrist or device.
function pad(point,{toRig,local,sign}) {
  const p=point.clone().applyMatrix4(local),x=sign*p.x;
  if (x>=-8 && x<=6.5 && p.y>=-9.7 && p.y<=6.5 && p.z>-2.45 && p.z<5.2) {
    if (x< -3.4 && p.y< -1.2) p.x=sign*Math.min(x,-3.9);
    else {
      const d=p.z+2.45,h=1.93*Math.sin(Math.min(2.48,d/1.93));
      p.z=h-2.45;
      p.y+=.42*Math.sqrt(Math.max(0,d*d-h*h));
    }
  }
  return p.applyMatrix4(toRig);
}

export function phoneFingers(person,h,ref,scale,bank,grips) {
  const phone=bank.hands?.phone;
  if (!phone || !ref.hand || !grips || !h.kinds.skin || h.bones.length!==ref.bones.length) return [];
  const points=sourceFingers(h,ref,scale,phone);
  const left=handset(grips,0),right=handset(grips,12),p=new Vector3(),moves=[];
  for (let i=0;i<person.pair.length;i++) {
    const joint=person.pair[i]>>8;
    if ((joint!==9 && joint!==13) || person.share[i]!==1 || person.classes[i] ||
        person.finish[i]!==surfaces.skin) continue;
    p.fromArray(person.position,i*3);
    const held=retained(points,p);
    if (!held) continue;
    const delta=pad(held,joint===9?left:right).sub(p).multiplyScalar(1000);
    if (delta.lengthSq()>.06 && delta.lengthSq()<=6400)
      moves.push({vertex:i,delta:[-delta.z,delta.x,delta.y]});
  }
  return moves;
}
