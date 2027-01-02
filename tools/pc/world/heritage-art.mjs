// Optional PC finish on the original, stationary landmark. Preserve the
// quantized points, vertex colours, normals, authored night maps and signs.
// Deciding by the building's outline alone would tile unrelated buildings.
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { NodeIO } from '@gltf-transform/core';
import { ALL_EXTENSIONS } from '@gltf-transform/extensions';
import { Matrix4, Vector3 } from 'three';
import sharp from 'sharp';
import { readModel } from '../gltf.mjs';
import { headerEnd } from '../hero-images.mjs';

const prefix='models/heroes/';
const kit=new Set(['gangneung-ojukheon','gangneung-chilsadang','folk-gangneung-seongyojang',
  'lit-gangneung-heogyun','pavilion-gangneung-haeunjeong','hyanggyo-gangneung',
  'palace-kr-hanok-jeonju-3']);
const timber=new Set(['Painted timber, stone and tile','Painted wood, granite and roof tile',
  'Stone, timber and tile','Painted timber, tile and stone','Painted wood, basalt and roof tile',
  'Stone, painted timber and tile','Painted timber and tile','Timber plaster stone and tile']);
const monument=/-(?:pagoda|stupa|lantern|flagpole-supports|stele|yangaktap|honggyo)$/;
const paired='tex/palace-giwa.jpg';
const read=path=>readFileSync(new URL('../../../public/'+path,import.meta.url));
const io=new NodeIO().registerExtensions(ALL_EXTENSIONS);
const maps=new Map();

// Match the original wall shader's 3 m roof tile and 1.8 m masonry repeats.
// It divides the sampled albedo by its linear mean. In a standard glTF
// material, apply just the darkening part to the painted vertex colours.
// The figures below control only the estimated depth of the finish.
async function relief(kind) {
  const tile=kind==='tile',name=tile?'hanok_giwa':'granite_wall';
  const picture=suffix=>{
    const image=sharp(read('textures/'+name+'_'+suffix+'.webp'));
    // A carved stone or pagoda already has its own masonry joints. Use
    // the interior of a single slab without extra courses through a block.
    return kind==='carved'?image.extract({left:20,top:23,width:112,height:112}):image;
  };
  const {data,info}=await picture('albedo').removeAlpha().raw().toBuffer({resolveWithObject:true});
  const mean=tile ? .1128 : .1091;
  const k=tile ? .72 : kind==='carved' ? .24 : .38;
  for (let i=0;i<data.length;i++) {
    const s=data[i]/255,linear=s<=.04045?s/12.92:((s+.055)/1.055)**2.4;
    const shade=Math.min(1,1+k*(linear/mean-1));
    data[i]=Math.round(255*(1.055*shade**(1/2.4)-.055));
  }
  return {colour:await sharp(data,{raw:info}).png().toBuffer(),normal:await picture('normal').png().toBuffer()};
}

// Each scene owns its texture objects. Reuse the encoded pixels across
// sites, and let the UE texture store deduplicate the final KWT files.
async function coat(doc,original,kind,channel) {
  if (!maps.has(kind)) maps.set(kind,relief(kind));
  const {colour,normal}=await maps.get(kind);
  const make=(role,data)=>doc.createTexture(kind+'_'+role).setMimeType('image/png').setImage(data);
  const m=original?.clone()??doc.createMaterial('Granite').setMetallicFactor(0).setRoughnessFactor(.94);
  m.setBaseColorTexture(make('colour',colour)).setNormalTexture(make('normal',normal));
  m.getBaseColorTextureInfo().setTexCoord(channel);
  m.getNormalTextureInfo().setTexCoord(channel);
  m.setNormalScale(kind==='tile' ? .46 : .65);
  return m;
}

// The palace and Bukchon kits already carry the real roof UVs, including
// a KHR_texture_transform. Use the matching normal from palace_textures.py
// only when the shared diffuse image is the exact companion of that map.
function palace(doc,material,texture) {
  const base=material.getBaseColorTextureInfo();
  material.setNormalTexture(texture??doc.createTexture('palace-giwa-n').setMimeType('image/jpeg')
    .setImage(read('models/heroes/tex/palace-giwa-n.jpg')));
  material.getNormalTextureInfo().copy(base);
  material.setNormalScale(.58);
  return material.getNormalTexture();
}

function profile(site,node,mat) {
  const name=mat?.getName()??'';
  if (mat && (mat.getNormalTexture() || mat.getAlphaMode()!=='OPAQUE')) return;
  if (mat?.getBaseColorTexture()) return mat.getBaseColorTexture().getURI()===paired?'palace':undefined;
  if (name==='Roof_Giwa') return 'tile';
  if (name==='Stone_Granite') return 'stone';
  if (site==='gyeongju-cheomseongdae' && node.getName()==='Cheomseongdae' && !mat) return 'carved';
  if (monument.test(site) && /^(?:weathered[ -])?granite$/i.test(name)) return 'carved';
  if (timber.has(name)) return 'timber';
  if (name!==site+'_panel') return;
  if (site==='palace-kr-hanok-jeonju-3') return 'honam';
  if (kit.has(site)) return 'kit';
  if (site==='cheonan-independence-hall') return 'hall';
}

// Match the source palette along its own shading range. The tolerance
// covers byte rounding of each corner in the exported glTF.
function paint(style,r,g,b,y,ny) {
  const same=(a,c,d)=>{
    const k=g/c;
    return k>.34 && k<1.42 && Math.abs(r-k*a)<1.6 && Math.abs(b-k*d)<1.6;
  };
  if (style==='timber') {
    // gen_hero_jecheon_cheongpung_hanbyeongnu.py and its hall kit.
    if (y>1 && ny>.12 && g>18 && g<40 && r<=g && b>=g &&
        (same(29.84,31.11,32.13) || same(23.72,26.52,29.33) || same(25.5,30.09,32.13))) return 'tile';
    if (y<2.5 && same(119.85,94.35,68.85)) return 'carved';
  } else if (style==='kit') {
    // gen-gangneung-hanok-kit.mjs. Exclude paper, plaster and the soffit.
    if (ny>.15 && b>g && g>r && (same(17.46,20.46,24.90) || same(18.43,20.98,24.30))) return 'tile';
    if (same(93.40,84.70,71.10) || same(52.30,47.08,39.00)) return 'stone';
  } else if (style==='honam') {
    // scripts/lib/honam-kit.mjs uses a different palette on the two
    // pitched roofs. Their ground levels are below the landmark pivot.
    if (ny>.12 && b>g && g>r && (same(11.91,14.32,17.94) || same(23.73,27.91,33.87))) return 'tile';
    if (same(70.08,62.83,50.52)) return 'carved';
  } else if (style==='hall') {
    // Cheonan's green tile rows and white ridge are distinct. Leave the
    // white ridge, painted soffit, open central bays and light strips alone.
    if (y>21 && ny>.15 && (same(24,34,25) || same(16,23,17))) return 'tile';
    if (y<22.5 && ny<.3 && g>80 && (same(166,161,147) || same(186,181,166) || same(124,119,108))) return 'stone';
  } else return style;
}

// Split only on changes in surface or projection plane. Copy each selected
// vertex from its raw accessor, including the original UVs for lights and
// material masks. One output triangle for each input triangle, in its
// original winding. No second roof or overlapping wall.
async function project(doc,node,prim,style) {
  if (prim.getMode()!==4 || prim.listTargets().length || prim.getAttribute('TEXCOORD_1')) return false;
  const position=prim.getAttribute('POSITION'),colour=prim.getAttribute('COLOR_0');
  if (!position || !prim.getAttribute('NORMAL') || prim.getAttribute('TANGENT')) return false;
  const matrix=new Matrix4().fromArray(node.getWorldMatrix()),len=position.getCount();
  const xyz=Array.from({length:len},(_,i)=>new Vector3(...position.getElement(i,[])).applyMatrix4(matrix));
  const indices=prim.getIndices()?.getArray()??Array.from({length:len},(_,i)=>i);
  const groups=new Map(),normal=new Vector3(),edge=new Vector3();
  const channel=prim.getAttribute('TEXCOORD_0')?1:0;
  let affected=0;
  for (let t=0;t<indices.length;t+=3) {
    const tri=[indices[t],indices[t+1],indices[t+2]],a=xyz[tri[0]],b=xyz[tri[1]],c=xyz[tri[2]];
    normal.subVectors(b,a).cross(edge.subVectors(c,a)).normalize();
    const x=Math.abs(normal.x),y=Math.abs(normal.y),z=Math.abs(normal.z);
    const tint=[0,0,0];
    if (colour) for (const v of tri) {
      const rgb=colour.getElement(v,[]);
      for (let k=0;k<3;k++) tint[k]+=rgb[k]*85;
    }
    const kind=paint(style,...tint,(a.y+b.y+c.y)/3,y);
    if (kind) affected++;
    let group=groups.get(kind);
    if (!group) {
      group={seen:new Map(),vertices:[],tex:[],indices:[]};
      groups.set(kind,group);
    }
    // The wall shader uses a continuous XZ projection across the roof.
    // Changing axes on individual curved tiles would split each ridge.
    const axis=kind==='tile' || !kind?0:y>Math.max(x,z)?2:x>z?1:0;
    for (const i of tri) {
      const key=3*i+axis;
      if (!group.seen.has(key)) {
        group.seen.set(key,group.vertices.length);
        group.vertices.push(i);
        const p=xyz[i];
        if (kind==='tile') group.tex.push(p.x/3,p.z/3);
        else if (kind) {
          const unit=kind==='carved' ? .4 : 1.8;
          group.tex.push((axis===1?p.z:p.x)/unit,(axis===2?p.z:-p.y)/unit);
        }
      }
      group.indices.push(group.seen.get(key));
    }
  }
  if (!affected) return false;
  const mesh=node.getMesh(),buffer=position.getBuffer();
  const attr=(type,array)=>doc.createAccessor().setType(type).setArray(array).setBuffer(buffer);
  for (const [kind,group] of groups) {
    const p=doc.createPrimitive().setIndices(attr('SCALAR',Uint32Array.from(group.indices)));
    for (const key of prim.listSemantics()) {
      const a=prim.getAttribute(key),src=a.getArray(),stride=a.getElementSize();
      const dest=new src.constructor(group.vertices.length*stride);
      group.vertices.forEach((i,j)=>dest.set(src.subarray(i*stride,(i+1)*stride),j*stride));
      p.setAttribute(key,attr(a.getType(),dest).setNormalized(a.getNormalized()));
    }
    if (kind) {
      p.setAttribute('TEXCOORD_'+channel,attr('VEC2',Float32Array.from(group.tex)));
      p.setMaterial(await coat(doc,prim.getMaterial(),kind,channel));
    } else p.setMaterial(prim.getMaterial());
    mesh.addPrimitive(p);
  }
  mesh.removePrimitive(prim);
  return true;
}

export async function heritageDetail(id,bytes,fit) {
  if (!id.startsWith(prefix)) return;
  const source=Buffer.from(bytes.buffer,bytes.byteOffset,bytes.byteLength),site=id.slice(prefix.length);
  const head=source.subarray(20,headerEnd(source,source.length));
  if (!kit.has(site) && site!=='cheonan-independence-hall' && site!=='gyeongju-cheomseongdae' &&
      !head.includes(paired) && !head.includes('Roof_Giwa') && !head.includes('Stone_Granite') &&
      ![...timber].some(name=>head.includes(name)) && !monument.test(site)) return;
  const doc=await readModel(source,id),root=doc.getRoot();
  if (root.listScenes().length!==1 || root.listAnimations().length || root.listSkins().length) return;
  fit?.apply(doc);
  const used=new Set();
  let changed=false,texture;
  for (const node of root.listNodes()) {
    const mesh=node.getMesh();
    if (!mesh) continue;
    if (used.has(mesh)) return;
    used.add(mesh);
    for (const p of mesh.listPrimitives()) {
      const m=p.getMaterial(),style=profile(site,node,m);
      if (style==='palace') {
        texture=palace(doc,m,texture);
        changed=true;
      } else if (style && await project(doc,node,p,style)) changed=true;
    }
  }
  if (!changed) return;
  for (const ext of root.listExtensionsUsed()) if (ext.extensionName==='EXT_meshopt_compression') ext.dispose();
  const glb=await io.writeBinary(doc);
  return {glb,replacement:true,entry:{sha256:createHash('sha256').update(source).update(glb).digest('hex'),
    license:'CC-BY-SA-4.0',credit:'KO-OP (yj-yu/koreaworld-rpg), estimated surface relief on the original heritage model'}};
}
