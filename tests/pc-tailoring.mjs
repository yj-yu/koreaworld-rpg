// Exercise real garment boundaries at low cost. Full animated GLBs and the
// C++ outfit reader are covered by test:pc-expression and test:pc-outfit.
import assert from 'node:assert/strict';
import { Object3D,Vector3 } from 'three';
import { collection } from '../public/avatar/collection.js';
import { atelier } from '../tools/pc/world/atelier.mjs';
import { sample,sections } from '../tools/pc/world/fitting.mjs';

const studio=await atelier();
const centre=(p,{start,sides},at)=>{
  const v=new Vector3(),q=new Vector3();
  for (let j=0;j<sides;j++) v.add(q.fromArray(p,3*(start+at*sides+j)));
  return v.divideScalar(sides);
};
let looks=0,poses=0,seams=0;
try {
  for (const {label,...base} of collection) {
    const hood=base.top==='m-casualhoodie-top';
    if (!hood && base.top!=='f-suit-top') continue;
    const model=await studio.dress(base);
    try {
      model.pose('idle',0);
      const {head,eyes}=model.fittings;
      // The studio and the native player both use the point between the
      // wardrobe's eyes. No need to generate the entire face for this test.
      const anchor=new Object3D();
      anchor.name='portrait';
      anchor.position.copy(eyes.l).lerp(eyes.r,.5);
      head.add(anchor);
      const plain=sections(model.obj,'mini');
      assert.ok(!plain.some(l=>l.hood || l.trim));
      const layers=sections(model.obj,looks===0?'ultra':'full');
      const edges=layers.filter(l=>l.trim);
      if (!hood) {
        assert.equal(edges.length,2);
        assert.equal(edges[0].trim.loop.length,edges[1].trim.loop.length);
        assert.ok(!layers.some(l=>l.hood));
        const shirt=edges.find(l=>l.trim.sides).mesh;
        const saved=shirt.bindMatrix;
        try {
          shirt.bindMatrix=saved.clone();
          shirt.bindMatrix.elements[12]+=.02;
          assert.ok(!sections(model.obj,'full').some(l=>l.trim),'incompatible bind spaces');
        } finally { shirt.bindMatrix=saved; }
        seams++;
        continue;
      }
      looks++;
      assert.equal(edges.length,0,'do not turn sleeve cuffs into a neckline');
      const cloth=layers.find(l=>l.hood);
      assert.ok(cloth);
      const [left,a,right,b,stitches]=cloth.hood;
      assert.equal(stitches.start+stitches.sides*stitches.count,cloth.colours.length/3);
      assert.ok(cloth.index.every(i=>i>=0 && i<cloth.colours.length/3));
      const reference=sample(cloth);
      const last={};
      for (const motion of ['idle','walk','run']) for(let j=0;j<16;j++) {
        model.pose(motion,j/16);
        const p=sample(cloth);
        assert.equal(p.length,cloth.colours.length);
        assert.ok(p.every(Number.isFinite));
        for (const [ring,cord] of [[left,a],[right,b]]) {
          const eye=new Vector3();
          for(let i=0;i<ring.count;i++) eye.add(centre(p,ring,i));
          eye.divideScalar(ring.count);
          const knot=centre(p,cord,0),end=centre(p,cord,cord.count-1);
          assert.ok(eye.distanceTo(knot)<.004,'cord detached');
          assert.ok(end.distanceTo(knot)>.09 && end.distanceTo(knot)<.19);
          if(j) assert.ok(end.distanceTo(last[cord.start])<.092,'discontinuous cord');
          last[cord.start]=end;
        }
        poses++;
      }
      model.pose('idle',0);
      assert.deepEqual(sample(cloth),reference);
      // Unknown garment IDs never inherit decorations from coincident points.
      cloth.mesh.userData.koopGarment.id='different';
      assert.ok(!sections(model.obj,'full').some(l=>l.hood));
    } finally {model.dispose();}
  }
} finally {studio.dispose();}
assert.ok(looks>=2 && poses===48*looks && seams>0);
console.log('[PASS] Cuffs, neckline, raised seam and anchored cords across',poses,'poses');
