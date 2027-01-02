// Keep the actual head, hair, clothes, shoes and up to four joint
// influences of the fitted actor. Rest positions share the coordinate
// system of public/people's 66-joint texture, even on the rigid head.
import { BufferAttribute,BufferGeometry,Matrix4,Quaternion,Vector3 } from 'three';
import { fitPerson } from './person.mjs';
import { weld } from './skate-face.mjs';
import { fieldModel } from './activity-kit.mjs';

export async function fineKit(look) {
  const person=await fitPerson(look,'rink');
  try {
    const {bones,body,rigid}=person,head=bones.findIndex(b=>b.name==='Head');
    if (head<0 || bones.length!==66) throw Error('Changed player skeleton');
    const {bindP,bindQ}=bones[head];
    const home=new Matrix4().compose(new Vector3(...bindP),new Quaternion(...bindQ),new Vector3(1,1,1));
    const pieces=[...body,...rigid],solid=Uint8Array.of(head,0,0,0),one=Uint8Array.of(255,0,0,0);
    const meshes=pieces.map(l=>{
      if (l.name==='hair' && l.rigid) {
        const {geometry}=weld(l);
        geometry.applyMatrix4(home);
        return {geometry,joints:solid,weights:one};
      }
      const g=new BufferGeometry(),attribute=(name,a)=>g.setAttribute(name,new BufferAttribute(a,3));
      if (l.rigid) {
        const {position,normal}=l.mesh.geometry.attributes;
        g.setAttribute('position',position);
        g.setAttribute('normal',normal);
        g.applyMatrix4(home);
      } else {
        attribute('position',l.position);
        attribute('normal',l.normal);
      }
      attribute('color',l.colours);
      g.setIndex(new BufferAttribute(l.index,1));
      return {geometry:g,joints:l.rigid?solid:l.joints,weights:l.rigid?one:l.weights,owners:l.own};
    });
    const {bytes,vertices}=fieldModel(meshes);
    // A byte per point preserves the original eye, skin, cloth and hair
    // roughness without an additional draw or texture. KAM1 stays intact.
    const out=Buffer.allocUnsafe(8+bytes.length+vertices);
    out.write('KFA1');
    out.writeUInt32LE(bytes.length,4);
    bytes.copy(out,8);
    let i=8+bytes.length;
    for (const [j,part] of pieces.entries()) {
      if (!Number.isFinite(part.rough)) throw Error('Missing field surface');
      const end=i+meshes[j].geometry.attributes.position.count;
      out.fill(Math.round(255*Math.min(1,Math.max(.04,part.rough))),i,end);
      i=end;
    }
    if (i!==out.length) throw Error('Unexpected player surface');
    return out;
  } finally { person.dispose(); }
}
