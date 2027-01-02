// Bake the actual game's model packs for the editor. Use the shipping FMB
// decoder and the crowd's 20-bone weights, never another traffic simulation.
import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { crc32 } from 'node:zlib';
import { Color, Euler, Matrix3, Matrix4, Quaternion, Vector3 } from 'three';
import { Document, NodeIO } from '@gltf-transform/core';
import { loadFleetPack, loadTrafficPack, parkedGeometry } from '../../../src/fleet/models.js';
import { buildCar, finishOptions, measureWheels, spinReference, trafficOptions } from './garage.mjs';
import { passerSurface } from './passer-surface.mjs';
import { encodeRig } from './crowd-motion.mjs';
import { encodeMesh } from '../ue-mesh.mjs';

const read = path => readFileSync(new URL('../../../public/' + path, import.meta.url));
const json = path => JSON.parse(read(path));
const digest = bytes => createHash('sha256').update(bytes).digest('hex');
const io = new NodeIO();

// A single merged mesh for the default visible parts of each vehicle.
// Keep transformed normals and vertex colours. Wheels, panels and lamps are
// fixed in their default poses in this fallback. Native tiers can rig them.
function vehicle(root, meshFor, options) {
  const xyz = [], normals = [], colours = [], indices = [];
  const materials = json('data/streamer-shaders.json').ui.fltM;
  function visit(part,parent) {
    if (part.v === 0) return;
    const m = parent.clone().multiply(new Matrix4().compose(
      new Vector3(...(part.p || [0,0,0])), new Quaternion().setFromEuler(new Euler(...(part.r || [0,0,0]))),
      new Vector3(...(part.s || [1,1,1]))));
    if (part.g != null) {
      const geo = meshFor(part.g), pos = geo.getAttribute('position'), n = geo.getAttribute('normal');
      const rgb = geo.getAttribute('color'), mat = materials[part.m || 0] ?? materials[0];
      const colour = new Color(mat.c ?? 0xffffff), v = new Vector3();
      const normalMatrix = new Matrix3().getNormalMatrix(m);
      const offset = xyz.length/3;
      options?.sample(part,geo,offset);
      for (let i = 0; i < pos.count; i++) {
        v.fromBufferAttribute(pos,i).applyMatrix4(m);
        xyz.push(v.x,v.y,v.z);
        v.fromBufferAttribute(n,i).applyNormalMatrix(normalMatrix);
        normals.push(v.x,v.y,v.z);
        if (rgb) colours.push(rgb.getX(i)*colour.r,rgb.getY(i)*colour.g,rgb.getZ(i)*colour.b);
        else colours.push(colour.r,colour.g,colour.b);
      }
      const count = geo.index?.count ?? pos.count, flip = m.determinant() < 0;
      for (let i = 0; i < count; i++) {
        const j = flip && i%3 ? i + (i%3 === 1 ? 1 : -1) : i;
        indices.push(offset + (geo.index ? geo.index.getX(j) : j));
      }
    }
    for (const child of part.c || []) visit(child,m);
  }
  visit(root,new Matrix4());
  if (!indices.length) throw Error('Missing vehicle fallback');
  const doc = new Document(), buffer = doc.createBuffer();
  const attr = a => doc.createAccessor().setBuffer(buffer).setType('VEC3').setArray(Float32Array.from(a));
  const prim = doc.createPrimitive().setAttribute('POSITION',attr(xyz)).setAttribute('NORMAL',attr(normals))
    .setAttribute('COLOR_0',attr(colours)).setIndices(doc.createAccessor().setBuffer(buffer).setType('SCALAR')
      .setArray(Uint32Array.from(indices)));
  return [doc.createNode('vehicle'),prim];
}

async function packs(traffic) {
  const previous = globalThis.fetch;
  globalThis.fetch = async path => {
    if (!['models/traffic-pack.fmb','models/fleet-pack.fmb','data/fleet-meta.json'].includes(path))
      return new Response(null,{ status: 404 });
    return new Response(read(path));
  };
  try {
    const fleet = await loadFleetPack('models/fleet-pack.fmb');
    if (traffic) await loadTrafficPack('models/traffic-pack.fmb');
    return fleet;
  } finally {
    globalThis.fetch = previous;
  }
}

export async function driverReferences() {
  const fleet = await packs(false), result = {};
  for (const [id,model] of Object.entries(fleet.models)) {
    const body = model.c.find(part => part.n === 'body');
    if (!body) continue;
    const geometry = fleet.getGeo(body.g), wheels = measureWheels(model,geometry);
    if (wheels) result[id] = [geometry.getAttribute('position').count,...spinReference(wheels)];
  }
  return result;
}

export async function cars(add, detail) {
  const fleet = await packs(true);
  const license = { credit: 'gwanak-rpg and KO-OP, scripts/bake-fleet-models.mjs', license: 'Review LICENSE-DATA.md and NOTICE' };
  const source = digest(read('models/fleet-pack.fmb')), traffic = digest(read('models/traffic-pack.fmb'));
  for (const [name,model] of Object.entries(fleet.models)) {
    const body = model.c.find(part => part.n === 'body');
    const options = detail && body ? finishOptions(model,fleet.getGeo(body.g)) : null;
    const [node,prim] = vehicle(model, fleet.getGeo, options);
    add('fleet/' + name,source,license,node,prim);
    if (options) detail.set('fleet/'+name,await buildCar(name,prim,options));
  }
  for (const [name,id,finish] of json('data/traffic-meta.json').agentSpec) {
    const g = parkedGeometry(id,finish);
    const [node,prim] = vehicle({g:0},() => g);
    add('traffic/'+name,traffic,license,node,prim);
    const options = detail && trafficOptions(g,name);
    if (options) detail.set('traffic/'+name,await buildCar(name,prim,options));
  }
}

// The crowd: one realistic person for each kind of citizen in the manifest, on
// its 20 joints and in its 48 rows. A person that cannot be built stops the
// bake, so nobody else ever stands in for them unnoticed.
export async function* citizenRigs(social=false) {
  const manifest = json('models/citizens/manifest.json'), bones = manifest.boneAnimation;
  const poses = read(bones.file);
  if (digest(poses) !== bones.sha256 || bones.framesPerArchetype !== 48 ||
      bones.format !== 'int16-3x4-rowmajor' || bones.bones !== 20 ||
      poses.length !== manifest.archetypes.length * bones.framesPerArchetype * bones.bones * 24)
    throw Error('Unknown citizen pose pack');
  for (const [index,body] of manifest.archetypes.entries())
    yield await passer({manifest,body,bones,poses,index},social);
}

const credit='KO-OP people: MakeHuman data and garments (CC0, CC BY), FreeSewing patterns (MIT), motion 100STYLE (CC BY 4.0). See LICENSE-DATA.md';
async function passer({manifest,body,bones,poses,index},social) {
  const { fitPasser }=await import('./passer.mjs');
  const p=await fitPasser(body,bones.boneNames,social),doc=new Document(),buffer=doc.createBuffer();
  const array=(type,data)=>doc.createAccessor().setType(type).setArray(data).setBuffer(buffer);
  const joints=new Float32Array(p.pair.length*2);
  p.pair.forEach((v,i)=>{ joints[i*2]=v;joints[i*2+1]=p.share[i]; });
  const prim=doc.createPrimitive().setIndices(array('SCALAR',p.index)).setAttribute('POSITION',array('VEC3',p.position))
    .setAttribute('NORMAL',array('VEC3',p.normal)).setAttribute('COLOR_0',array('VEC3',p.colour)).setAttribute('TEXCOORD_0',array('VEC2',joints));
  const node=doc.createNode(body.id).setMesh(doc.createMesh(body.id).addPrimitive(prim)),rows=Buffer.from(poses),size=p.poses.length;
  p.poses.copy(rows,index*size);
  const sha256=digest(Buffer.concat([p.position,p.normal,p.colour,joints,p.index].map(a=>Buffer.from(a.buffer,a.byteOffset,a.byteLength))));
  return {manifest:{...manifest,sourceAttribution:credit},body:{...body,sha256},bones:{...bones,sha256:digest(p.poses)},poses:rows,index,node,prim,person:p};
}

export async function citizens(add,grips) {
  for await (const {manifest,body,bones,poses,index,node,prim,person} of citizenRigs()) {
    if (grips) {
      const grip=person.phoneGrips();
      if (grip) grips[body.id]=grip;
    }
    const xyz = prim.getAttribute('POSITION').getArray(), normals = prim.getAttribute('NORMAL').getArray();
    const rest = xyz.slice(), normal = normals.slice(), uv = prim.getAttribute('TEXCOORD_0').getArray();
    // Replace the old joint pair with optional, half-safe rig references
    // after skinning. The plain prop material ignores both channels.
    const uvSource=prim.getAttribute('TEXCOORD_0'),surface=passerSurface(person,index);
    let surfaceHash='';
    const info = { credit: manifest.sourceAttribution, license: body.license };
    if (surface) {
      // The animated instance shader indexes KGC1 by vertex order. A
      // same-sized remesh, a new joint table or a different archetype
      // order must not sample an unrelated rest vertex.
      info.crowdRig=index;
      info.crowdBind=crc32(person.poses,crc32(encodeRig(encodeMesh,node,prim,person)))||1;
      prim.setAttribute('TEXCOORD_0',uvSource.clone().setArray(surface.where));
      prim.setAttribute('TEXCOORD_1',uvSource.clone().setArray(surface.finish));
      surfaceHash=digest(Buffer.concat([Buffer.from(surface.where.buffer),Buffer.from(surface.finish.buffer)]))+':'+info.crowdBind;
    } else prim.setAttribute('TEXCOORD_0',null);
    for (let frame = 0; frame < bones.framesPerArchetype; frame++) {
      const row = (index*bones.framesPerArchetype+frame)*bones.bones*12;
      for (let i = 0, j = 0; i < rest.length; i += 3, j += 2) {
        const joint = Math.round(uv[j]), weight = uv[j+1];
        const a = joint >>> 8, b = joint & 255;
        if (a >= bones.bones || b >= bones.bones || !(weight >= 0 && weight <= 1)) throw Error('Bad skin');
        for (let axis = 0; axis < 3; axis++) {
          const at = row + axis*4;
          const v = col => (weight*poses.readInt16LE((at+a*12+col)*2) +
            (1-weight)*poses.readInt16LE((at+b*12+col)*2)) / bones.quantScale;
          const x = v(0), y = v(1), z = v(2);
          xyz[i+axis] = x*rest[i] + y*rest[i+1] + z*rest[i+2] + v(3);
          normals[i+axis] = x*normal[i] + y*normal[i+1] + z*normal[i+2];
        }
      }
      add('crowd/' + body.id + '_' + frame, digest(Buffer.from(body.sha256+bones.sha256+surfaceHash+':'+frame)), info, node,prim);
    }
  }
}

// This FMB is requested separately on duty. Its near body is not in
// fleet-pack and must not become a new selectable vehicle or driver.
export async function sanitationTruck(add,detail) {
  const {readPack}=await import('../../../src/fleet/models.js');
  const {driverModel}=await import('./protocol.mjs');
  const path='models/sanitation.fmb',bytes=read(path);
  const previous=globalThis.fetch;
  let pack;
  try {
    globalThis.fetch=async url=>url===path?new Response(bytes):new Response(null,{status:404});
    pack=await readPack(path);
  } finally { globalThis.fetch=previous; }
  const model=pack.models.near,body=model.c.find(p=>p.n==='body');
  const name=driverModel({vehicle:model.n,sanitation:model.u?.sanitation});
  if (!body || name===model.n) throw Error('Review sanitation truck body');
  const options=detail && finishOptions(model,pack.getGeo(body.g));
  const [node,prim]=vehicle(model,pack.getGeo,options);
  const id='fleet/'+name;
  add(id,digest(bytes),{credit:'KO-OP, scripts/bake-fleet-models.mjs, '+path,
    license:'Review LICENSE-DATA.md and NOTICE'},node,prim);
  if (options) detail.set(id,await buildCar(model.n,prim,options));
  return pack;
}

export async function stageActors(encode, save, detail) {
  const groups = [];
  function add(id, sourceHash, info, node,prim) {
    const bytes = encode(node,prim);
    const part = { sourceNode: id, material: 'prop', vertices: bytes.readUInt32LE(4), indices: bytes.readUInt32LE(8),
      twoSided: true, recalcNormals: false, roughness: id.startsWith('crowd/') ? .72 : .36,
      metal: 0, specular: .45, emission: [0,0,0], nanite: false };
    save(part,bytes);
    groups.push({ id, category:'actor', variants:[{ tier:'base', ...info, sourceHash, parts:[part] }] });
  }
  await cars(add,detail);
  await sanitationTruck(add,detail);
  if (detail) {
    // Traffic uses the exact local offsets already consumed by the game's
    // headlamps.js. Some equipment has no registered lens. Leave it dark.
    const road=json('data/traffic-meta.json').roadLens;
    for (const group of groups) {
      const [family,id]=group.id.split('/');
      let lenses;
      if (family==='traffic') {
        const v=road['traffic-'+id];
        if (!v || !(v[3]>0)) continue;
        lenses={head:[-100*v[2],100*v[0],100*v[1]],tail:[-100*v[6],100*v[4],100*v[5]],power:v[7]};
      } else {
        const rig=detail.get(group.id)?.lenses;
        if (!rig?.head || !rig?.tail) continue;
        lenses={...rig,power:rig.head[1]===0?.45:1};
      }
      const {head,tail,power}=lenses;
      if (![...head,...tail,power].every(Number.isFinite) || !(head[0]<0 && tail[0]>0 &&
          head[1]>=0 && tail[1]>=0 && head[2]>0 && tail[2]>0 && power>0 && power<=1))
        throw Error('Invalid vehicle optics '+group.id);
      group.lenses=lenses;
    }
  }
  const grips={};
  await citizens(add,grips);
  if (Object.keys(grips).length) {
    const {handsetId,handsetMesh}=await import('./handsets.mjs');
    add(handsetId,digest(read('people/props.js')),
      {credit:'KO-OP, public/people/props.js',license:'CC-BY-SA-4.0'},...handsetMesh(new Document()));
    groups.at(-1).grips=grips;
  }
  const { skySuit } = await import('./suit.mjs');
  await skySuit(add,detail);
  const {stageTransport}=await import('./transport-art.mjs');
  groups.push(...stageTransport(save));
  return groups;
}
