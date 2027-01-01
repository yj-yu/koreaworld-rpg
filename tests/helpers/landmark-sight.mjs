import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {NodeIO} from '@gltf-transform/core';
import {Ray,Vector3} from 'three';

// Check the actual faces at a landmark in model coordinates. Looking
// past the first hit also catches surfaces that compete at one depth.
export async function landmarkSight(id){
  const data=await readFile('public/models/heroes/'+id+'.glb');
  const model=await new NodeIO().readBinary(data);
  const triangles=model.getRoot().listMeshes().flatMap(m=>m.listPrimitives()).map(p=>({
    pos:p.getAttribute('POSITION').getArray(),idx:p.getIndices().getArray()
  }));
  const A=new Vector3(),B=new Vector3(),C=new Vector3(),hit=new Vector3();
  function intersections(eye,target){
    const ray=new Ray(eye,target.clone().sub(eye).normalize());
    const hits=[];
    for(const {pos,idx} of triangles){
      for(let j=0;j<idx.length;j+=3){
        A.fromArray(pos,3*idx[j]);
        B.fromArray(pos,3*idx[j+1]);
        C.fromArray(pos,3*idx[j+2]);
        if(ray.intersectTriangle(A,B,C,false,hit))hits.push(eye.distanceTo(hit));
      }
    }
    return hits.sort((a,b)=>a-b);
  }
  function finish(eye,target,label){
    const hits=intersections(eye,target),d=eye.distanceTo(target);
    assert.ok(Math.abs(hits[0]-d)<.006,label+' missing at '+d);
    assert.ok(hits.length===1||hits[1]-hits[0]>.01,label+' has competing faces at '+hits[0]);
  }
  return {intersections,finish};
}
