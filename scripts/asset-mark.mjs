// Offline origin check. No runtime code, network, user identifier or secret.
// Cyclic rotations ABC, BCA and CAB preserve triangle order, winding and attributes.
// SHA-256 of the binary payload also recognizes original files after JSON edits.
import fs from 'node:fs';
import path from 'node:path';
import { createHash } from 'node:crypto';
import { pathToFileURL } from 'node:url';

const root = path.resolve(import.meta.dirname, '..');
const source = path.join(root,'public/models/heroes');
const hash = b => createHash('sha256').update(b).digest();
const signature = hash('https://github.com/yj-yu/koreaworld-rpg#mesh-v1');
// Split the signature into 96 base-three symbols, repeated across the mesh.
const symbols = Array.from({length:96},(_,i) => Math.floor(signature[i >> 2] / 3 ** (i % 4)) % 3);

export function unpack(raw) {
  if (raw.length < 28 || raw.readUInt32LE(0) !== 0x46546c67 || raw.readUInt32LE(4) !== 2 ||
      raw.readUInt32LE(8) !== raw.length || raw.readUInt32LE(16) !== 0x4e4f534a) throw Error('Expected GLB 2');
  const end = 20 + raw.readUInt32LE(12);
  if (end+8 > raw.length || raw.readUInt32LE(end+4) !== 0x004e4942 ||
      end+8+raw.readUInt32LE(end) > raw.length) throw Error('Invalid GLB binary chunk');
  return {doc:JSON.parse(raw.toString('utf8',20,end)), bin:raw.subarray(end+8,end+8+raw.readUInt32LE(end))};
}

// Only touch dense, non-overlapping, uncompressed triangle index streams.
function streams({doc,bin}) {
  const found = new Map();
  for (const mesh of doc.meshes || []) for (const p of mesh.primitives) {
    if (p.indices == null || (p.mode ?? 4) !== 4 || p.extensions?.KHR_draco_mesh_compression) continue;
    const a = doc.accessors[p.indices], v = doc.bufferViews?.[a.bufferView];
    const size = ({5121:1,5123:2,5125:4})[a.componentType];
    if (!v || v.buffer !== 0 || v.byteStride || v.extensions || a.sparse || !size || a.type !== 'SCALAR' ||
        a.count % 3 || a.count < 180) continue;
    const start = (v.byteOffset ?? 0) + (a.byteOffset ?? 0), length = a.count * size;
    if (!Number.isSafeInteger(start) || start < 0 || !Number.isSafeInteger(length) ||
        start+length > bin.length || length+(a.byteOffset ?? 0) > v.byteLength) throw Error('Index range');
    // glTF exporters often pack multiple index arrays into a single view.
    if (doc.accessors.some(b => {
      if (b===a || b.bufferView!==a.bufferView) return false;
      const offset=(v.byteOffset ?? 0)+(b.byteOffset ?? 0);
      const width=({5121:1,5123:2,5125:4})[b.componentType];
      return !width || b.type!=='SCALAR' || (offset < start+length && offset+b.count*width > start);
    })) continue;
    found.set(start,{start,size,count:a.count/3});
  }
  return [...found.values()].sort((a,b)=>b.count-a.count);
}

function scan(bin,{start,size,count},write) {
  const samples = Math.min(count,192);
  let hits = 0, used = 0;
  for (let i=0;i<samples;i++) {
    const off = start + Math.floor(i*count/samples)*size*3;
    const tri = [0,1,2].map(k=>bin.readUIntLE(off+k*size,size));
    if (new Set(tri).size !== 3) continue;
    const shift = (tri.indexOf(Math.min(...tri)) - symbols[i % symbols.length] + 3) % 3;
    used++;
    if (!shift) hits++;
    else if (write) for (let k=0;k<3;k++) bin.writeUIntLE(tri[(k+shift)%3],off+k*size,size);
  }
  return {hits,used,match:used>=56 && hits>=used*.90};
}
export function mark(model) {
  for (const s of streams(model)) {
    if (scan(model.bin,s,false).used < 56) continue;
    scan(model.bin,s,true);
    return true;
  }
  return false;
}
export function detect(model) {
  return streams(model).some(s=>scan(model.bin,s,false).match);
}
const files = dir => fs.readdirSync(dir).filter(f=>f.endsWith('.glb'));
async function build() {
  const dir = path.join(root,'dist/models/heroes');
  if (!fs.existsSync(dir)) return;
  const { deliveryHeroes, plainHeroes, packHeroVertices } = await import('./lib/pack-hero-vertices.mjs');
  let marked=0, total=0, saved=0, packed=0, refused=0;
  for (const f of files(dir)) {
    const target=path.join(dir,f), raw=fs.readFileSync(target), model=unpack(raw);
    total++;
    if (!mark(model)) continue;
    if (!detect(model)) throw Error('Mesh mark failed: '+f);
    // Pack the web copy, after the original mesh has its mark. A model the packer cannot take stays plain and is
    // counted, unless it is one of the eight that were reviewed: those stop the build.
    let out = raw;
    if (!plainHeroes.has(f)) try { out = await packHeroVertices(raw); } catch (e) { if (deliveryHeroes.has(f)) throw e; refused++; }
    if (out !== raw) { if (!detect(unpack(out))) throw Error('Lost mesh mark: '+f); packed++; }
    saved += raw.length - out.length;
    fs.writeFileSync(target,out);
    marked++;
  }
  console.log('KO-OP mesh mark',marked,'of',total);
  if (saved) console.log('Landmark vertex bytes saved',saved,'in',packed,'models'+(refused ? ', '+refused+' kept plain after an error' : ''));
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const arg=process.argv[2];
  if (arg==='--build') await build();
  else if (arg) {
    const model=unpack(fs.readFileSync(arg));
    const digest=hash(model.bin);
    let original;
    for (const f of files(source)) {
      const raw=fs.readFileSync(path.join(source,f));
      const m=unpack(raw);
      if (m.bin.length===model.bin.length && (hash(m.bin).equals(digest) ||
          (mark(m) && hash(m.bin).equals(digest)))) { original=f; break; }
    }
    console.log(JSON.stringify({meshMark:detect(model),matchingBinary:original ?? null}));
  } else throw Error('Usage: npm run asset:check -- file.glb');
}
