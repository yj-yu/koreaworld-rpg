// Run directly against the public models. Use the same mesh, lamp and
// texture codecs as the editor import, with no writes to a staged world.
import assert from 'node:assert/strict';
import { mkdtempSync,readFileSync,rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { readModel } from '../gltf.mjs';
import { encodeMesh } from '../ue-mesh.mjs';
import { surfaceCoordinates,texturePack } from '../ue-textures.mjs';
import { lightsFor } from './landmark-light.mjs';
import { heritageDetail } from './heritage-art.mjs';

const cases={
  'gangneung-ojukheon':['stone_normal','tile_normal'],
  'tongyeong-sebyeonggwan':['carved_normal','tile_normal'],
  'cheonan-independence-hall':['stone_normal','tile_normal'],
  'palace-kr-hanok-jeonju-1':['palace-giwa-n'],
  'palace-kr-hanok-jeonju-3':['carved_normal','tile_normal'],
  'gyeongju-cheomseongdae':['carved_normal'],
  'hongcheon-huimangri-pagoda':['carved_normal'],
  'jeju-gwandeokjeong':['tile_normal'],
  changdeokgung:['stone_normal','tile_normal']
};
const base='models/heroes/';
const bytes=name=>readFileSync(new URL('../../../public/'+base+name+'.glb',import.meta.url));
const tmp=mkdtempSync(join(tmpdir(),'koop-heritage-')),pack=texturePack(tmp);

// A split mesh may change primitive order and vertex sharing. Compare all
// triangles, preserving winding, encoded position, normal, linear RGBA and
// the actual UVs, images and lamp settings used by the original material.
async function faces(root,table) {
  const nodes=[],triangles=[],finish=new Set();
  root.listScenes()[0].traverse(n=>nodes.push(n));
  const lamps=lightsFor(nodes);
  for (const node of nodes) for (const p of node.getMesh()?.listPrimitives()??[]) {
    const mat=p.getMaterial(),coords=surfaceCoordinates(p);
    const {maps}=await pack(p,coords);
    const data=encodeMesh(node,p,!!maps,coords,mat?.getAlphaMode()!=='OPAQUE');
    const count=data.readUInt32LE(4),indices=data.readUInt32LE(8),stride=data.readUInt32LE(12)*4;
    assert.equal(stride,56);
    const name=mat?.getNormalTexture()?.getName();
    const added=['tile_normal','stone_normal','carved_normal','palace-giwa-n'].includes(name);
    if (added) {
      finish.add(name);
      assert.equal(maps.normal.uv,0);
      assert.equal(maps.albedo.uv,0);
      assert.ok(mat.getNormalScale()>0 && mat.getNormalScale()<=1);
    }
    const inherited=Object.entries(maps??{}).filter(([slot])=>!added ||
      (slot!=='normal' && (slot!=='albedo'|| name==='palace-giwa-n')));
    const surface=JSON.stringify([node.getName(),lamps.get(mat),mat?.getEmissiveFactor()??[0,0,0],
      mat?.getMetallicFactor()??0,mat?.getDoubleSided()??false,mat?.getAlphaMode()??'OPAQUE',
      inherited.map(([slot,s])=>[slot,s.hash])]);
    const vertices=[];
    for (let i=0;i<count;i++) {
      const at=16+stride*i;
      if (name==='tile_normal') {
        // Converted vertex is (-Z, X, Y) in cm. Stable 3 m roof repeat.
        assert.ok(Math.abs(data.readFloatLE(at+24)-data.readFloatLE(at+4)/300)<1e-5);
        assert.ok(Math.abs(data.readFloatLE(at+28)+data.readFloatLE(at)/300)<1e-5);
      }
      let key=surface+data.toString('hex',at,at+24)+data.toString('hex',at+40,at+56);
      for (const [,s] of inherited) key+=data.toString('hex',at+24+8*s.uv,at+32+8*s.uv);
      if (!table.has(key)) table.set(key,table.size);
      vertices.push(table.get(key));
    }
    const vertex=i=>vertices[data.readUInt32LE(16+count*stride+4*i)];
    for (let i=0;i<indices;i+=3) triangles.push([vertex(i),vertex(i+1),vertex(i+2)].join('/'));
  }
  return {triangles:triangles.sort(),finish:[...finish].sort()};
}

let total=0;
try {
  for (const [site,expected] of Object.entries(cases)) {
    const id=base+site,source=bytes(site),made=await heritageDetail(id,source);
    assert.ok(made?.replacement,site);
    assert.equal(made.entry.license,'CC-BY-SA-4.0');
    const before=(await readModel(source,id)).getRoot(),after=(await readModel(made.glb,id)).getRoot();
    assert.equal(before.getAsset().copyright,after.getAsset().copyright);
    assert.deepEqual(before.getAsset().extras,after.getAsset().extras);
    const table=new Map(),a=await faces(before,table),b=await faces(after,table);
    assert.deepEqual(b.finish,expected,site);
    assert.equal(a.triangles.length,b.triangles.length,site);
    assert.ok(a.triangles.every((t,i)=>t===b.triangles[i]),site+' altered an original triangle or material');
    total+=a.triangles.length;
    // Repeating the transformation must leave authored normals intact.
    assert.equal(await heritageDetail(id,made.glb),undefined);
  }
  for (const name of ['jeonju-hanok-street','gfc-tower','samsung-seocho','seongsu-towers',
    'goyang-gyeongneung','seoul-plaza']) assert.equal(await heritageDetail(base+name,bytes(name)),undefined,name);
  assert.equal(await heritageDetail(base+'unrelated',bytes('gangneung-ojukheon')),undefined);
  assert.equal(await heritageDetail('models/props/bus',bytes('palace-kr-hanok-jeonju-1')),undefined);
  console.log('Original landmark geometry, lighting and textures preserved:',Object.keys(cases).length,'sites,',total,'triangles');
} finally {
  rmSync(tmp,{recursive:true,force:true});
}
