import { PUFFER } from './collection.js';
// Only fixed NPC outfits reach this path. Share vertices between wearers,
// keep one dye palette per body and leave all skin, prints and props alone.
const shared = new Map();
function* join(T, meshes, mapped) {
  const first = meshes[0], base = first.skeleton, count = g => g.attributes.position.count;
  let n=0, t=0;
  const transforms=[], test=new T.Matrix4();
  for (const m of meshes) {
    const g=m.geometry, a=g.attributes, s=m.skeleton, inv=s.boneInverses;
    if (!g.index || !a.normal || !a.skinIndex || !a.skinWeight || !a.position ||
        a.skinIndex.itemSize!==4 || a.skinWeight.itemSize!==4 || a.skinIndex.normalized || a.skinWeight.normalized ||
        a.skinIndex.isInterleavedBufferAttribute || a.skinWeight.isInterleavedBufferAttribute ||
        m.material.map && !a.uv || !m.bindMatrix.equals(first.bindMatrix) ||
        s.bones.length!==base.bones.length || !s.bones.length) return;
    // Each GLB quantizes its bind space separately. One transform is valid
    // only if it takes every joint to the same space, including the wrists.
    const tx=base.boneInverses[0].clone().invert().multiply(inv[0]);
    for (let j=0; j<s.bones.length; j++) {
      if (s.bones[j] !== base.bones[j]) return;
      test.multiplyMatrices(base.boneInverses[j],tx);
      for (let k=0;k<16;k++) if (Math.abs(test.elements[k]-inv[j].elements[k])>1e-5) return;
    }
    transforms.push(first.bindMatrix.clone().invert().multiply(tx).multiply(m.bindMatrix));
    n+=count(g); t+=g.index.count;
  }
  if (n>65535) return;
  yield;
  const g=new T.BufferGeometry(), v=new T.Vector3();
  const add=(key,size,Type) => g.setAttribute(key,new T.BufferAttribute(new Type(n*size),size)).attributes[key].array;
  const pos=add('position',3,Float32Array), norm=add('normal',3,Float32Array), dye=add('color',1,Uint8Array);
  const skin=add('skinIndex',4,Uint16Array), wt=add('skinWeight',4,Float32Array), index=new Uint16Array(t);
  const uv=mapped && add('uv',2,Float32Array);
  let o=0, k=0;
  for (let slot=0;slot<meshes.length;slot++) {
    const src=meshes[slot].geometry, a=src.attributes, tx=transforms[slot], textured=!!meshes[slot].material.map;
    for (let i=0; i<count(src); i++) {
      if (!(i & 511)) yield;
      v.fromBufferAttribute(a.position,i).applyMatrix4(tx).toArray(pos,(o+i)*3);
      v.fromBufferAttribute(a.normal,i).transformDirection(tx).toArray(norm,(o+i)*3);
      dye[o+i]=slot;
      if (uv) {
        uv[(o+i)*2] = textured ? a.uv.getX(i) : -1;
        uv[(o+i)*2+1] = textured ? a.uv.getY(i) : -1;
      }
    }
    skin.set(a.skinIndex.array,o*4); wt.set(a.skinWeight.array,o*4);
    for (let j=0;j<src.index.count;j++) index[k++]=o+src.index.getX(j);
    o+=count(src);
  }
  g.setIndex(new T.BufferAttribute(index,1));
  g.userData.tx=transforms; // 부품별 본 공간 변환 (패딩 누빔이 부품 원래 좌표를 되찾는 데 쓴다)
  return g;
}

export function* batchOutfit(T,ins,nightOf,p) {
  const parts=[];
  let map=null, top=null;
  for (const {sl,m} of ins.pc) {
    const u=m.material;
    if (sl==='head' || sl==='top' && p.trim && p.trim!=='work' && p.trim!=='puffer') continue;
    if (sl==='top' && !Array.isArray(u) && u.isMeshToonMaterial) top=m;
    if (u.alphaTest || !m.isSkinnedMesh || !m.visible || !u.isMeshToonMaterial || !u.visible ||
        /^skin/i.test(u.name) || u.vertexColors || u.transparent || u.side!==T.DoubleSide || u.opacity!==1) continue;
    if (u.map) {
      if (u.map!==u.emissiveMap || u.map.channel || map && u.map!==map) continue;
      map=u.map;
    }
    parts.push(m);
  }
  if (parts.length<2 || parts.length>8) return;
  const key=parts.map(m=>m.material.map ? -m.geometry.id : m.geometry.id).join('/');
  let entry=shared.get(key);
  if (!entry) {
    const g=yield* join(T,parts,map);
    if (!g) return;
    entry=shared.get(key);
    if (entry) g.dispose();
    else shared.set(key,entry={g,refs:0});
  }
  const first=parts[0], colour=new Float32Array(24);
  parts.forEach((m,i)=>m.material.color.toArray(colour,3*i));
  const mat=nightOf(new T.MeshToonMaterial({side:T.DoubleSide,gradientMap:first.material.gradientMap}));
  // Suit panels sample their mask once. Shoes use a negative U so the
  // unprinted material keeps the same dye, including in the night fill.
  mat.map=map;
  mat.vertexColors=true;
  const finish=mat.onBeforeCompile;
  // 겨울옷 부피: 거리 시민 윗옷(재질 userData.padU, avatar.js dye)만 법선 쪽으로 부풀린다
  const padU=parts.find(m=>m.material.userData.padU)?.material.userData.padU, padS=new Float32Array(8);
  parts.forEach((m,i)=>{ padS[i]=m.material.userData.padU ? 1 : 0; });
  // 패딩 누빔: 윗옷 부품의 원래(양자화된) 본 좌표에서 칸을 나눈다. collection.js tailor와 같은 무늬라 묶이든 아니든 같게 보인다
  const qi=p.trim==='puffer' && top ? parts.indexOf(top) : -1, qS=new Float32Array(8), qM=qi>=0 && entry.g.userData.tx?.[qi] ? entry.g.userData.tx[qi].clone().invert() : null;
  if (qM) qS[qi]=1;
  mat.customProgramCacheKey=()=> (padU ? 'koop-outfit-pad' : 'koop-outfit')+(qM ? '-q' : '');
  mat.onBeforeCompile=sh=>{
    finish(sh);
    sh.uniforms.uDye={value:colour};
    sh.vertexShader='uniform vec3 uDye[8];\n'+sh.vertexShader.replace('#include <color_vertex>','#include <color_vertex>\n vColor.rgb=uDye[int(color.x)];');
    if (padU) { sh.uniforms.uPad=padU; sh.uniforms.uPadS={value:padS}; sh.vertexShader='uniform float uPad;uniform float uPadS[8];\n'+sh.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n transformed+=normal*uPad*uPadS[int(color.x)];'); }
    if (map) sh.fragmentShader=sh.fragmentShader.replace('#include <map_fragment>',`
      if (vMapUv.x>=0.) {
        #include <map_fragment>
      }`);
    if (qM) {
      sh.uniforms.uQM={value:qM}; sh.uniforms.uQS={value:qS};
      sh.vertexShader='uniform mat4 uQM;uniform float uQS[8];varying vec4 vCloth;\n'+sh.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n vCloth=vec4((uQM*vec4(position,1.)).xyz,uQS[int(color.x)]);');
      sh.fragmentShader='varying vec4 vCloth;\n'+sh.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
      if (vCloth.w>.5) {
        float x=abs(vCloth.x),y=vCloth.y;
        ${PUFFER}
        diffuseColor.rgb=mix(diffuseColor.rgb,ink,ivory);
      }`);
    }
    sh.fragmentShader=sh.fragmentShader.replace('#include <emissivemap_fragment>','totalEmissiveRadiance *= diffuseColor.rgb;');
  };
  const batch=new T.SkinnedMesh(entry.g,mat);
  batch.bind(first.skeleton,first.bindMatrix);
  batch.frustumCulled=false;
  batch.name='npc-outfit';
  first.parent.add(batch);
  for (const m of parts) m.visible=false;
  entry.refs++;
  ins.outfit=()=>{
    ins.outfit=null; batch.removeFromParent(); mat.dispose();
    if (!--entry.refs) { shared.delete(key); entry.g.dispose(); }
  };
}
