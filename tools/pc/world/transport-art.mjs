// The actor catalogue and live view use one geometry writer. Emit one
// editable reference per actual car type, with the original pivot and UV.
import * as T from 'three';
import { createHash } from 'node:crypto';
import { existsSync,readFileSync } from 'node:fs';
import { inflateRawSync } from 'node:zlib';
import { loadStations } from '../../../public/props-ext/small-stations/data.js';
import { createTrains } from '../../../public/props-ext/trains.js';
import { MODELS,carGeometry,carMaterial } from '../../../public/props-ext/train-models.js';
import { decoder } from '../../../public/app-ext/pyongyang.js';
import { installTransport } from './transport-source.mjs';

const families=['express-cab','express-coach','diesel','coach','container','tank','metro'];
const digest=data=>createHash('sha256').update(data).digest('hex');
// The timetable and platform signs resolve their catalogues at construction.
// Use the same checkout as the mesh export, without requesting file URLs.
function makeStock() {
  const create=()=>createTrains({THREE:T,scene:new T.Scene()});
  if (typeof document!=='undefined') return create();
  globalThis.document={baseURI:new URL('../../../public/',import.meta.url).href};
  try {
    loadStations(async url=>JSON.parse(readFileSync(url,'utf8')));
    return create();
  } finally { delete globalThis.document; }
}

export function stageTransport(save) {
  const shapes=new Map(),groups=[];
  const encode=installTransport('full',true);
  function add(key,geometry,part,material,credit) {
    const bytes=Buffer.from(encode(geometry,part,material));
    const sourceHash=digest(bytes),id='transport/'+key;
    if (shapes.has(sourceHash)) return;
    shapes.set(sourceHash,id);
    const base={sourceNode:id,material:'prop',vertices:bytes.readUInt32LE(4),indices:bytes.readUInt32LE(8),
      twoSided:material.side===T.DoubleSide,recalcNormals:false,roughness:.45,
      metal:.15,specular:.45,emission:[0,0,0],nanite:false};
    save(base,bytes);
    // Content identifier for UE's FSHA1 lookup. Pack integrity and
    // replacement validation use the usual SHA-256 sourceHash.
    const transport=createHash('sha1').update(bytes).digest('hex');
    groups.push({id,category:'actor',transport,variants:[{tier:'base',sourceHash,parts:[base],
      credit:'KO-OP, '+credit,license:'Review LICENSE-DATA.md and docs/ASSETS.md before distribution'}]});
  }
  const trains=makeStock();
  try {
    const {geometry,material}=trains.mesh;
    const parts=[...new Set(geometry.attributes.aPart.array)];
    for (const part of parts) {
      if (!Number.isInteger(part) || part<0) throw Error('Invalid car part');
      add('rail-'+(families[part]??('car-'+part)),geometry,part,material,'public/props-ext/trains.js');
    }
  } finally { trains.dispose(); }
  // The same cars close up. The live page swaps these in near the player.
  const near=carMaterial(T,{value:0,gain:1.8});
  for (const name of Object.keys(MODELS)) {
    const geometry=carGeometry(T,name,'fine');
    try { add('rail-near-'+name,geometry,0,near,'public/props-ext/train-models.js'); }
    finally { geometry.dispose(); }
  }
  near.dispose();
  for (const file of ['trolley','hamhung-trolley']) {
    const path='public/north/'+file+'-cars.bin';
    const url=new URL('../../../'+path,import.meta.url);
    if (!existsSync(url)) continue;
    const bytes=Uint8Array.from(inflateRawSync(readFileSync(url))).buffer;
    const {directory,geo}=decoder(T,bytes);
    for (const part of ['body','door','wheel']) {
      const row=directory.get(part);
      for (const lod of part==='body'?['near','far']:['near']) {
        if (!row?.[lod]) continue;
        const g=geo(row[lod]);
        try { add(file+'-'+part+'-'+lod,g,0,{side:T.DoubleSide,vertexColors:true},path); }
        finally { g.dispose(); }
      }
    }
  }
  return groups;
}
