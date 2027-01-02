// Editable glTF reference for a vehicle, crowd pose or street fixture with the
// same indexed triangles, pivot and dimensions as the fallback used by UE.
import { Document, NodeIO } from '@gltf-transform/core';
import { createHash } from 'node:crypto';
import { existsSync, lstatSync, mkdirSync, readFileSync, realpathSync, writeFileSync } from 'node:fs';
import { join, resolve, relative, isAbsolute, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { readInput } from '../editor-input.mjs';
import { inspect } from '../catalog.mjs';

const root = fileURLToPath(new URL('../../../out',import.meta.url));
const sha = data => createHash('sha256').update(data).digest('hex');
const idPattern = /^(?:(?:fleet|traffic|crowd|transport|fixtures)\/[a-zA-Z0-9_-]+|handheld\/phone)$/;

export function decodeActor(bytes) {
  const n = bytes.readUInt32LE(4), m = bytes.readUInt32LE(8);
  if (bytes.toString('latin1',0,4) !== 'KWM1' || bytes.readUInt32LE(12) !== 14 ||
      !n || !m || m%3 || bytes.length !== 16+56*n+4*m) throw Error('Expected an actor mesh');
  const positions = new Float32Array(n*3), normals = new Float32Array(n*3);
  const rgba = new Float32Array(n*4), indices = new Uint32Array(m),uv=new Float32Array(n*2);
  const min = Array(3).fill(Infinity), max = Array(3).fill(-Infinity);
  for (let i = 0; i < n; i++) {
    const f = j => bytes.readFloatLE(16+i*56+j*4);
    uv.set([f(6),f(7)],2*i);
    positions.set([f(1)*.01,f(2)*.01,-f(0)*.01],3*i);
    const length = Math.hypot(f(3),f(4),f(5));
    normals.set(length > 0 ? [f(4)/length,f(5)/length,-f(3)/length] : [0,1,0],3*i);
    rgba.set([f(10),f(11),f(12),f(13)].map(v => Math.max(0,Math.min(1,v))),4*i);
    for (let k = 0; k < 3; k++) {
      min[k] = Math.min(f(k)+0,min[k]);
      max[k] = Math.max(f(k)+0,max[k]);
    }
  }
  for (let i = 0; i < m; ++i) indices[i] = bytes.readUInt32LE(16+n*56+i*4);
  if (indices.some(k => k >= n) || ![positions,normals,rgba,uv].every(field => field.every(Number.isFinite)))
    throw Error('Invalid mesh data');
  return { min,max,positions,normals,rgba,indices,uv };
}

export async function actorReference(id, bytes) {
  if (!idPattern.test(id)) throw Error('Expected a fleet, traffic, transport or crowd model ID');
  const { positions,normals,rgba,indices,uv } = decodeActor(bytes);
  const doc = new Document(), buffer = doc.createBuffer();
  const array = (type,a) => doc.createAccessor().setBuffer(buffer).setType(type).setArray(a);
  const prim = doc.createPrimitive().setAttribute('POSITION',array('VEC3',positions))
    .setAttribute('NORMAL',array('VEC3',normals)).setAttribute('COLOR_0',array('VEC4',rgba))
    .setIndices(array('SCALAR',indices)).setMaterial(doc.createMaterial().setDoubleSided(true)
      .setMetallicFactor(0).setRoughnessFactor(id.startsWith('crowd/') ? .72 : .36));
  if (id.startsWith('transport/')) prim.setAttribute('TEXCOORD_0',array('VEC2',uv));
  const node = doc.createNode(id).setMesh(doc.createMesh(id).addPrimitive(prim));
  const scene = doc.createScene(id).setExtras({ id, units:'m', axes:['east','up','south'],
    world:'seoulworld-rpg', source:sha(bytes), collision:false }).addChild(node);
  doc.getRoot().setDefaultScene(scene);
  return new NodeIO().writeBinary(doc);
}

export function actorFile(dir, id, tier) {
  if (!idPattern.test(id) || !['ultra','detail'].includes(tier)) throw Error('Invalid actor path');
  const path = join(dir,tier,id+'.glb');
  if (!existsSync(path)) return null;
  const delta = relative(realpathSync(dir),realpathSync(path));
  if (isAbsolute(delta) || delta.split(sep).includes('..') || !lstatSync(path).isFile())
    throw Error('Actor file outside pack');
  return readFileSync(path);
}

export async function checkArt(rule, mesh, glb) {
  if (rule?.baseSha256 !== sha(mesh) || ![rule.credit,rule.license].every(v => typeof v === 'string' && v.trim()))
    throw Error('Missing or stale art credit or base checksum');
  const { min,max } = decodeActor(mesh);
  const { bounds:[x,y,z,X,Y,Z] } = await inspect(glb);
  const expected = [-Z*100,x*100,y*100,-z*100,X*100,Y*100];
  if ([...min,...max].some((v,i) => Math.abs(v-expected[i]) > .2))
    throw Error('Actor bounds or pivot differ by more than 2 mm');
  return { sha256:sha(glb),credit:rule.credit,license:rule.license };
}

async function motionSource(id,mesh) {
  const { suitId,skySuit } = await import('./suit.mjs');
  if (id!==suitId && !/^(?:fleet|traffic)\//.test(id)) throw Error('Select the sky suit or a vehicle for --detail');
  const stage = id===suitId ? skySuit : (await import('./models.mjs')).cars;
  const { encodeMesh } = await import('../ue-mesh.mjs');
  const drafts = new Map();
  let source;
  await stage((key,hash,license,node,prim) => {
    if (id === key) source = encodeMesh(node,prim);
  },drafts);
  if (!drafts.has(id) || !source?.equals(mesh)) throw Error('Rebuild actor pack for '+id);
  return drafts.get(id).glb;
}

export async function checkFixture(rule,reference,glb,id) {
  if (rule?.baseSha256!==sha(reference) || ![rule.credit,rule.license].every(v=>typeof v==='string' && v.trim()))
    throw Error('Missing or stale fixture credit or base checksum');
  const source=await inspect(reference,id),detail=await inspect(glb,id);
  if (source.bounds.some((v,i)=>Math.abs(v-detail.bounds[i])>.002))
    throw Error('Fixture bounds or pivot differ by more than 2 mm');
  return {sha256:sha(glb),credit:rule.credit,license:rule.license};
}

async function fixtureKit(group,base,detailed) {
  const {id}=group;
  const {lampModel}=await import('./lamps.mjs');
  const reference=await lampModel(false,id);
  if (sha(reference)!==base.sourceHash)
    throw Error('Fixture or paint changed. Stage pc:atlas with the same Chromium installation first');
  const glb=detailed ? await lampModel(true,id) : reference;
  const setup={baseSha256:base.sourceHash,credit:base.credit,license:base.license};
  await inspect(glb,id);
  writeKit(id,setup,detailed,glb);
}

async function main() {
  const [, , id, option, ...rest] = process.argv;
  if (rest.length || (option && option !== '--detail')) throw Error('Expected a model ID and optionally --detail');
  const pack = join(root,'pc-ue/Unreal');
  const actors = JSON.parse(readFileSync(join(pack,'World.json'))).groups.filter(g => g.category === 'actor' || g.id.startsWith('fixtures/'));
  if (!actors.length) throw Error('Stage pc:atlas or pc:unreal:world first');
  if (!id || id === '--list') return console.log(actors.map(a => a.id).join('\n'));
  const group = actors.find(g => g.id === id);
  if (!group || !idPattern.test(id)) throw Error('Unknown model ID');
  const base = group.variants.find(v => v.tier === 'base');
  if (id.startsWith('fixtures/')) return fixtureKit(group,base,option==='--detail');
  const [part] = base.parts;
  if (base.parts.length !== 1 || !/^SM_[A-Za-z0-9_]+$/.test(part.name)) throw Error('Bad actor model');
  const mesh = readInput(join(pack,'Meshes',part.name+'.kwm'));
  if (part.hash !== sha(mesh)) throw Error('Rebuild damaged pack');
  const detailed = option === '--detail';
  const glb = detailed ? await motionSource(id,mesh) : await actorReference(id,mesh);
  const setup = { baseSha256:part.hash, credit:base.credit, license:base.license };
  if (detailed) setup.motion = 'factory';
  await checkArt(setup,mesh,glb);
  writeKit(id,setup,detailed,glb);
}

function writeKit(id,setup,detailed,glb) {
  const folder = join(root,'pc-art',id,setup.baseSha256.slice(0,16));
  const dir = detailed ? join(folder,'detail-'+sha(glb).slice(0,16)) : folder;
  mkdirSync(dir,{ recursive:true });
  // Never overwrite an artist's source files.
  if (existsSync(join(dir,'Template.json'))) throw Error('Artist kit already exists in '+dir);
  writeFileSync(join(dir,'Reference.glb'),glb,{ flag:'wx' });
  writeFileSync(join(dir,'Template.json'),JSON.stringify({ [id]:{ ultra:{ ...setup,credit:'',license:'' } } },null,2)+'\n',{ flag:'wx' });
  console.log(dir);
}
if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) await main();
