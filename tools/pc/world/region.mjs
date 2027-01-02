// The same terrain and chunk worker as the offline GLB path. Do expensive
// geometry work off the game and frame delivery threads.
import { Document,NodeIO } from '@gltf-transform/core';
import { Worker } from 'node:worker_threads';
import * as modules from 'node:module';
import { existsSync, mkdirSync, readFileSync, rmSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { join, resolve } from 'node:path';
import { locate, validTile } from './terrain.mjs';
import { encodeMesh } from '../ue-mesh.mjs';
import { writeCurrents } from '../current.mjs';
import { publish } from './protocol.mjs';
import { toEditor } from '../layout.mjs';
import { tileCanopy } from './canopy.mjs';

export const surfaces = ['terrain','water','road','wall','glass','shop','det','prop'];
export const directory = fileURLToPath(new URL('../../../out/pc-world/Regions/', import.meta.url));

export function bundle(x,z,parts) {
  if (!validTile(x,z) || !parts.length) throw Error('Invalid tile');
  const head = Buffer.alloc(16);
  head.write('KWR1');
  head.writeInt32LE(x,4);
  head.writeInt32LE(z,8);
  head.writeUInt32LE(parts.length,12);
  const all = [head];
  for (const { kind, bytes } of parts) {
    const header = Buffer.alloc(8);
    header.writeUInt32LE(surfaces.indexOf(kind));
    header.writeUInt32LE(bytes.length,4);
    all.push(header, bytes);
  }
  return Buffer.concat(all);
}

export async function packageRegion(glb, meta) {
  const [x,z] = meta.tile;
  const doc = glb instanceof Document ? glb : await new NodeIO().readBinary(glb);
  const scene = doc.getRoot().getDefaultScene(), source = scene?.getExtras();
  if (source?.world !== 'seoulworld-rpg' || source.schema !== 1 || source.units !== 'm' ||
      String(source.tile) !== String(meta.tile) || String(source.axes) !== 'east,up,south' ||
      String(source.anchor) !== String([x*1000,0,z*1000])) throw Error('Mismatched reference tile');
  const parts = [];
  scene.traverse(node => {
    for (const prim of node.getMesh()?.listPrimitives() ?? [])
      parts.push({ kind: prim.getMaterial()?.getName(), bytes: encodeMesh(node,prim) });
  });
  if (parts.filter(p => p.kind === 'terrain').length !== (meta.neighbours ? 9 : 1)) throw Error('Missing terrain');
  const water = parts.filter(p => p.kind === 'water');
  if (water.length) writeCurrents(water.map(p => p.bytes),{streamed:!!meta.mapSource});
  return bundle(x,z,parts);
}

export function publishRegion(x,z,folder,result,utc) {
  const { packed, meta, trees, landmarks, banks=[], street=[], cover=[], lighting } = result;
  if (String(meta.tile) !== String([x,z])) throw Error('Wrong tile in worker response');
  const name = join(folder, x + '_' + z);
  const rows = new URL('../../../public/chunks/bake_' + x + '_' + z + '.json', import.meta.url);
  const props = result.props ?? toEditor(existsSync(rows) ? JSON.parse(readFileSync(rows)) : [],x,z).instances;
  const height=trees.length ? trees.reduce((sum,item)=>sum+item.location[2],0)/trees.length/100 : undefined;
  const canopy=tileCanopy(utc,meta.origin,z,height);
  mkdirSync(folder, { recursive: true });
  publish(name + '.json', JSON.stringify({ ...meta,
    layout: { axes: ['north','east','up'], units: 'cm', lights:lighting.lights,canopy,ocean:result.ocean,seaLights:result.seaLights,
      windFarms:result.windFarms,turf:result.turf,parkLawn:result.lawn,
      instances: [...props,...trees,...landmarks,...lighting.instances,...banks,...cover,...street] } }) + '\n');
  // KWR is the ready marker. Retire a former sign sheet on an empty tile.
  if (result.lettering) publish(name + '.ksg',result.lettering);
  else rmSync(name + '.ksg',{force:true});
  publish(name + '.kwr', packed);
  const inputs=result.inputs?.concat('public/chunks/bake_'+x+'_'+z+'.json');
  return { tile: [x,z], props: props.length, street:street.length, cover:cover.length, trees: trees.length, landmarks: landmarks.length,
    lights:lighting.lights.length,districts:meta.districts?.length??0,bytes: packed.length,inputs };
}

// A serial producer for the live queue only. Inspection scenes still have
// an isolated worker so file tracking includes every import of each sample.
export function liveRegions() {
  let worker,root,pending,closed=false;
  function fail(error) {
    if (pending) pending.reject(error);
    pending=undefined;
  }
  function build(x,z,folder=directory,utc) {
    if (closed || pending || !validTile(x,z) || (root && root!==folder))
      throw Error('Invalid region request');
    if (!worker) {
      root=folder;
      const task=worker=new Worker(new URL('../tile.mjs',import.meta.url),
        {workerData:{stream:true,folder},execArgv:[],argv:[]});
      task.on('message',record=>{
        const job=pending;
        if (!job || String(record?.tile)!==job.key) {
          fail(Error('Wrong tile in worker response'));
          return;
        }
        pending=undefined;
        job.resolve(record);
      });
      task.once('error',fail);
      task.once('exit',code=>{
        if (worker!==task) return;
        worker=undefined;
        fail(Error('Region worker stopped '+code));
      });
    }
    return new Promise((resolve,reject)=>{
      pending={resolve,reject,key:x+','+z};
      worker.postMessage([x,z,utc]);
    });
  }
  return {build,async stop() {
    closed=true;
    if (worker) await worker.terminate();
  }};
}

export function buildRegion(x,z,folder = directory,inspection = false,signBook,utc,focus) {
  if (!validTile(x,z)) throw Error('Outside the Korea atlas');
  const capture=inspection && typeof modules.registerHooks==='function';
  const source = new URL(capture?'./compile-region.mjs':'../tile.mjs', import.meta.url);
  const worker = new Worker(source, { argv: [String(x), String(z), inspection ? '--visit' : '--korea'],
    workerData:{capture,signBook,utc,focus:inspection && focus ? {x:focus.x,z:focus.z} : undefined},execArgv: [] });
  return new Promise((ok, fail) => {
    let result;
    worker.once('message', packet => { result = packet; });
    worker.once('error', fail);
    worker.once('exit', code => {
      if (code || !result) return fail(Error('No geometry for tile ' + x + ',' + z));
      try {
        ok(publishRegion(x,z,folder,result,utc));
      } catch (e) { fail(e); }
    });
  });
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const [lat,lon] = process.argv.slice(2).map(Number);
  const { tile } = locate(lat,lon);
  console.log(await buildRegion(...tile));
}
