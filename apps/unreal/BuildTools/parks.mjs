// Exercise an actual offset field beside the Olympic stadium, plus all
// the other layouts found by the source game. No DOM or network required.
import assert from 'node:assert/strict';
import { writeFileSync } from 'node:fs';
import { Group,Matrix4,Vector3 } from 'three';
import { parks } from '../../../tools/pc/world/park-sites.mjs';
import { assemblePark,fitPark } from '../../../tools/pc/world/park-ground.mjs';
import { parkModel } from '../../../tools/pc/world/landmark-parks.mjs';
import { encodeMesh } from '../../../tools/pc/ue-mesh.mjs';

export async function verifyParks(index) {
  let checked=0;
  const fixtures=[];
  for (const park of parks) {
    const row={id:park.id,x:-4,z:996,light:{ramp:[0,.55,1]}};
    const sampled=new Set(),grade=(x,z)=>4+.02*x+.006*z;
    const bed=await fitPark(park,row.x,row.z,async(a,b)=>{
      sampled.add(a+','+b);
      return grade;
    });
    assert.ok(sampled.size>1);
    const {doc,bytes,count,banks}=parkModel({row,park,bed});
    const {positions}=index(bytes,18);
    assert.equal(count,park.capacity);
    assert.equal(positions.size,count);
    assert.equal(bytes.toString('ascii',0,4),'KST2');
    const nodes=doc.getRoot().listNodes();
    const byName=name=>nodes.find(n=>n.getName()===name).getMesh().listPrimitives()[0];
    // A machine without canvas can still see through the backstop.
    assert.equal(byName('Backstop').getMaterial().getBaseColorFactor()[3],0);
    const visit=assemblePark(park),parent=new Group(),{group}=visit;
    try {
      assert.equal(visit.elevation(row.x,row.z,grade),bed.y);
      parent.add(group);
      parent.updateMatrixWorld(true);
      const surfaces=group.children.slice();
      const centre=new Vector3().setFromMatrixPosition(group.matrixWorld);
      assert.equal(banks.length,6);
      fixtures.push(banks.map(b=>[b.area,b.at[2],-b.aim[2],...b.color].join(' ')).join('\n'));
      assert.equal(new Set(banks.map(b=>b.at.join(','))).size,6);
      for (const {at,aim,color,area,lenses} of banks) {
        const point=new Vector3(at[1],at[2],-at[0]).multiplyScalar(.01);
        const ray=new Vector3(aim[1],aim[2],-aim[0]);
        assert.ok(point.y>35 && point.y<45 && ray.y<0);
        assert.ok(Math.abs(ray.length()-1)<.000001);
        assert.ok(ray.multiplyScalar(point.distanceTo(centre)).add(point).distanceTo(centre)<.00001);
        assert.equal(lenses,48);
        assert.ok(area>18 && area<19);
        assert.deepEqual(color.map(c=>Math.round(c*255)),[255,239,211]);
      }
      const v=new Vector3();
      for (const mesh of surfaces) {
        const n=nodes.find(n=>n.getName()===mesh.name);
        const p=byName(mesh.name);
        const kwm=encodeMesh(n,p,false,null,p.getMaterial().getAlphaMode()!=='OPAQUE');
        const src=mesh.geometry.getAttribute('position');
        assert.equal(kwm.readUInt32LE(4),src.count);
        for (let i=0;i<src.count;i+=37) {
          v.fromBufferAttribute(src,i).applyMatrix4(mesh.matrixWorld);
          const at=16+56*i;
          assert.ok(Math.abs(kwm.readFloatLE(at)+v.z*100)<.002);
          assert.ok(Math.abs(kwm.readFloatLE(at+4)-v.x*100)<.002);
          assert.ok(Math.abs(kwm.readFloatLE(at+8)-v.y*100)<.002);
        }
      }
      for (const [i,k] of row.light.ramp.entries()) {
        visit.update(parent,new Vector3(0,200,0),k,true);
        for (const m of surfaces) {
          const ramp=byName(m.name).getMaterial().getExtras().lampRamp;
          if (ramp) assert.equal(ramp[i],m.material.emissiveIntensity??m.material.color.r);
        }
      }
      const far=group.children.find(m=>m.isInstancedMesh && m.count);
      assert.equal(far.count,count);
      const pose=new Matrix4(),values=new Float32Array(16);
      const seen=new Set();
      for (let i=0;i<far.count;++i) {
        far.getMatrixAt(i,pose);
        pose.premultiply(group.matrixWorld).toArray(values);
        const at=positions.get([-values[14],values[12],values[13]].map(x=>Math.round(x*4096)).join(','));
        assert.ok(at && !seen.has(at),'Missing rotated chair at '+park.id);
        seen.add(at);
        const yaw=bytes.readInt16LE(at+6)*Math.PI/32768;
        assert.ok(Math.abs(Math.sin(yaw)+values[8])<.00005 && Math.abs(Math.cos(yaw)-values[10])<.00005);
        assert.ok(Math.abs(bytes.readUInt16LE(at+16)/32768-Math.hypot(values[0],values[2]))<.000016);
        for (let j=0;j<3;j++)
          assert.ok(Math.abs(bytes.readUInt16LE(at+8+j*2)/32768-far.instanceColor.array[3*i+j])<.000016);
      }
      if (park.id==='jamsil-baseball') writeFileSync('park.kst',bytes);
      checked+=count;
    } finally { visit.dispose(); }
  }
  writeFileSync('pitch.txt',fixtures.join('\n')+'\n');
  console.log('[PASS] Park bearings, approach steps, lights and seats',parks.length,checked);
}
