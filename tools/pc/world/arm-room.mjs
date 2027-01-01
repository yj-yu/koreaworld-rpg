// A relaxed standing clip was recorded for one build. A wider hip or coat
// can engulf a resting hand, especially on the leg bearing the weight.
// Fit the two arms once, in the local space of their own shoulders.
import { Quaternion,Vector3 } from 'three';

// Follow each shoulder blade through a stride. Measure the outside of the
// shirt in the same samples already being baked for a fitted wardrobe.
// Only two depths per sample stay in the local solver. No vertex search
// is needed while a group is walking.
export function backDepths(points,height,track,row) {
  let left=track[2*row],right=track[2*row+1];
  for (let i=0;i<points.length;i+=3) {
    if (Math.abs(points[i+1]-.756*height)>.033*height ||
        Math.abs(Math.abs(points[i])-.056*height)>.033*height) continue;
    if (points[i]>0) left=Math.min(left,points[i+2]);
    else right=Math.min(right,points[i+2]);
  }
  track[2*row]=left;track[2*row+1]=right;
}

// Both the uncut garment and the simplified pieces refer to the same
// forearm. Measure from its axis, starting at the wrist.
function visitCuff(h,side,part,fn) {
  const arm=h.bones.findIndex(b=>b.name==='LowerArm.'+side);
  const wrist=h.bones.find(b=>b.name==='Wrist.'+side);
  if (arm<0 || !wrist) return;
  const start=new Vector3(...wrist.bindP),offset=new Vector3();
  const axis=new Vector3(...h.bones[arm].bindP).sub(start);
  const length2=axis.lengthSq();
  if (!length2) return;
  const count=part.own?.length??part.position.length/3;
  for (let i=0;i<count;i++) {
    if (part.joints[4*(part.own?part.own[i]:i)]!==arm) continue;
    offset.fromArray(part.position,3*i).sub(start);
    const t=offset.dot(axis)/length2;
    if (t>0 && t<.36) fn(i,t,offset.addScaledVector(axis,-t).length(),offset);
  }
}

export function measureRoom(actor,h,stand) {
  const cloth=h.kinds.cloth;
  if (!cloth || !stand) return;
  const {bones,leg}=h,hip=actor.names.indexOf('Hips'),height=bones[hip].bindP[1];
  const trunk=bones.map(b=>!/Arm|Shoulder|Wrist/.test(b.name));
  const widths=[[],[]];
  for (let i=0;i<cloth.position.length;i+=3) {
    if (!trunk[cloth.joints[i/3*4]]) continue;
    const y=(cloth.position[i+1]-height)/leg;
    if (y<-.28 || y>.07) continue;
    const x=cloth.position[i]-bones[hip].bindP[0];
    widths[x>0?0:1].push(Math.abs(x));
  }
  const rest=[];
  for (const [i,side] of ['L','R'].entries()) {
    const values=widths[i].sort((a,b)=>b-a);
    if (!values.length) continue;
    // Disregard isolated folds. The final few millimetres of clearance
    // and the radius of each finger are estimates relative to leg length.
    const width=values[Math.floor(.01*values.length)],sign=i?-1:1;
    const arm='UpperArm.'+side,joint=actor.names.indexOf(arm),parent=actor.names.indexOf(bones[joint].parent);
    const probes=['Wrist','Thumb3','Index4','Ring4','Pinky4'].map(n=>actor.names.indexOf(n+'.'+side));
    // A thick sleeve can meet the thigh even with all fingers clear.
    // Sample a fifth of the way from wrist to elbow, only on long sleeves.
    const sleeve=[];
    visitCuff(h,side,cloth,(_,t,r)=>{if (t>=.08 && t<=.32) sleeve.push(r);});
    const radius=sleeve.length>=8?sleeve.sort((a,b)=>b-a)[Math.floor(.025*sleeve.length)]:0;
    const elbow=actor.names.indexOf('LowerArm.'+side);
    let angle=0;
    const axis=new Vector3();
    for (const t of [0,.6,1.2]) {
      actor.play(stand,t/stand.T);
      const m=actor.world();
      if (t===.6) axis.fromArray(m,parent*12+8).normalize();
      for (const [j,k] of probes.entries()) {
        if (k<0) continue;
        let x=m[k*12+3],y=m[k*12+7],room=leg*(j===0?.039:.033);
        if (j===0 && radius>room && elbow>=0) {
          x+=.2*(m[elbow*12+3]-x);
          y+=.2*(m[elbow*12+7]-y);
          // Leave room for folds and for the sideways shift as the
          // first few frames of a gesture blend out of the idle clip.
          room=radius+.018*leg;
        }
        const down=m[joint*12+7]-y;
        if (down<leg*.3) continue;
        const lateral=sign*(x-m[hip*12+3]);
        const need=width+room-lateral;
        if (need>0) angle=Math.max(angle,Math.atan2(need,down));
      }
    }
    // A firm limit also covers unusually wide garments.
    if (angle>0) rest.push([arm,new Quaternion().setFromAxisAngle(axis,sign*Math.min(angle,.25)).toArray()]);
  }
  return rest;
}

// Reuse the same correction for the baked idle and the pose that is
// subtracted from a live arm gesture. Never accumulate it across samples.
export function armRoom(actor,rest) {
  const corrections=rest?.map(([name,q])=>[actor.bones[name].quaternion,new Quaternion(...q)]);
  const mix=new Quaternion();
  return (weight=1)=>{
    if (corrections && weight>0) for (const [joint,q] of corrections)
      joint.premultiply(weight===1?q:mix.identity().slerp(q,weight));
  };
}

// A turned wrist can expose the end of a sleeve. Restore just the nearby
// triangles removed by bareSkin, keeping their original joints and paint.
// Only newly exposed points need to sit a little inside the cuff.
export function coverWrists(h,m,source) {
  if (h.gloved || !source || source.length===m.index.length) return;
  const [p]=m.a.position,[normal]=m.a.normal,wrist=new Uint8Array(p.length/3);
  const v=new Vector3(),bone=name=>new Vector3(...h.bones.find(b=>b.name===name).bindP);
  for (const side of ['L','R']) {
    const centre=bone('Wrist.'+side),radius=.2*centre.distanceTo(bone('LowerArm.'+side));
    for (let i=0;i<wrist.length;i++)
      if (v.fromArray(p,3*i).distanceToSquared(centre)<radius*radius) wrist[i]=1;
  }
  const add=[];
  let next=0;
  for (let i=0;i<source.length;i+=3) {
    const a=source[i],b=source[i+1],c=source[i+2];
    if (m.index[next]===a && m.index[next+1]===b && m.index[next+2]===c) next+=3;
    else if (wrist[a] || wrist[b] || wrist[c]) add.push(a,b,c);
  }
  if (next!==m.index.length || !add.length) return;
  const kept=new Uint8Array(wrist.length);
  for (const i of m.index) kept[i]=1;
  for (const i of add) if (!kept[i]) {
    for (let j=3*i;j<3*i+3;j++) p[j]-=.005*h.leg*normal[j];
    kept[i]=1;
  }
  const index=new Uint32Array(next+add.length);
  index.set(m.index);index.set(add,next);
  m.index=index;
}

// The inner shirt ends just under a knit sleeve. A fold wider than the
// opening can poke through it as the arm turns. Measure each cuff in the
// bind pose, once per outfit. Both pieces follow the same forearm joint.
export function fitCuffs(h,body) {
  let shirt,outer;
  for (const part of body) if (part.name==='cloth') {
    const map=h.slots[h.kinds.cloth.slot[part.own[0]]].map;
    if (/^shirt-[fm]-c$/.test(map)) shirt=part;
    if (/^(sweater-v|cardigan)-[fm]-c$/.test(map)) outer=part;
  }
  if (!shirt || !outer) return;
  for (const side of ['L','R']) {
    const radii=[];
    visitCuff(h,side,outer,(_,t,r)=>{ if (t>=.08 && t<=.25) radii.push(r); });
    if (radii.length<8) continue;
    // Allow for yarn thickness and ignore isolated points in the lining.
    const limit=radii.sort((a,b)=>a-b)[Math.floor(radii.length*.05)]*.95;
    visitCuff(h,side,shirt,(i,t,r,offset)=>{
      if (!(r>limit)) return;
      // Preserve the visible end of the shirt and fade out up the arm.
      const k=Math.min(1,t/.1,(.36-t)/.1);
      const inset=Math.min(.16,1-limit/r)*k*k*(3-2*k);
      for (let j=0;j<3;j++) shirt.position[3*i+j]-=inset*offset.getComponent(j);
    });
  }
}
