// Seoullo now supplies its raised walkways. A raw c6/c7 bridge with no
// RSTR deck would otherwise draw a pedestrian ribbon at street level.
// Use the worker's existing non-rendering marker (c9, first point only,
// public/structs/road-structs.js). Keep IDs, width and flags unchanged.
// Source: baked Seoul paths, in decimetres. OSM contributors, ODbL:
// east 495011620, 495011621, 781442236, 767089222 + 767089221,
// 495011618 and 1385817991. West 495003429, 1275296580,
// 495003434 + 183272683, 495011625 and 495011622.
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync, writeFileSync, realpathSync, lstatSync } from 'node:fs';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { decodeChunk, encodeChunk, RFLAG_BRIDGE } from '../src/chunk-format.js';

export const seoulloWalks = {
  '-1,2': [
    [6,-2745,10682,-2824,10532,-2826,10500],
    [6,-2672,10994,-2796,10709],
    [7,-3072,11066,-2965,11294,-2942,11340],
    [6,-3167,10872,-3104,10996,-3072,11066],
    [6,-3770,11064,-3761,11139],
    [7,-4096,11145,-4092,11086],
  ],
  '-2,2': [
    [6,-7757,10609,-7785,10555,-7855,10450,-7858,10425,-7853,10388,-7838,10322],
    [6,-7535,11003,-7528,11289],
    [6,-7903,11868,-7927,11744,-7935,11671,-7939,11614,-7937,11501,-7933,11436,
      -7925,11381,-7908,11324,-7883,11270,-7843,11209,-7788,11145,-7748,11106,
      -7699,11071,-7648,11046,-7584,11023,-7535,11003,-7163,10858,-7618,10728,
      -7653,10714,-7682,10696,-7709,10669,-7757,10609,-8037,10304,-8076,10253],
    [6,-8195,11342,-8250,11307],
    [6,-5589,10901,-5589,10843,-5586,10800],
  ],
};

export function seoulloGroundRoads({tx,tz,roads}) {
  const sites = seoulloWalks[tx+','+tz];
  if (!sites) return roads;
  const result = roads.slice();
  for (const [c,...xy] of sites) {
    const matches = [];
    for (const [i,r] of roads.entries()) {
      if (r.flags !== RFLAG_BRIDGE || Math.round(r.w*10) !== (c===6 ? 55 : 26)) continue;
      if (!((r.c===c && r.pts.length===xy.length) || (r.c===9 && r.pts.length===2))) continue;
      if (r.pts.every((v,j)=>Math.round(v*10)===xy[j])) matches.push(i);
    }
    assert.equal(matches.length,1,'missing, changed or duplicate Seoullo path at '+xy.slice(0,2));
    const [i] = matches, r = roads[i];
    if (r.c!==9) result[i] = {...r,c:9,pts:r.pts.slice(0,2)};
  }
  return result;
}

const path = name => fileURLToPath(new URL('../public/'+name,import.meta.url));
const sha = bytes => createHash('sha256').update(bytes).digest('hex');

function fit() {
  const manifest = path('chunks/manifest.json'), index = path('data/arch-map/index.json');
  const parse = file => {
    const raw = readFileSync(file,'utf8'), data = JSON.parse(raw);
    assert.equal(JSON.stringify(data),raw,'unrecognised JSON serialisation');
    return data;
  };
  const m = parse(manifest), a = parse(index), writes = [];
  assert.ok(Number.isSafeInteger(m.stats.totalChunkBytes));
  for (const key of Object.keys(seoulloWalks)) {
    const row = m.chunks[key], suffix = key.replace(',','_')+'.bin';
    assert.equal(row.file,'c_'+suffix);
    const chunk = path('chunks/'+row.file), inst = path('data/arch-inst/'+suffix);
    const bytes = readFileSync(chunk), hash = sha(bytes), arc = readFileSync(inst);
    const data = decodeChunk(bytes), {tx,tz,buildings,roads} = data;
    assert.deepEqual([tx,tz,bytes.length,buildings.length,roads.length],[row.tx,row.tz,row.bytes,row.b,row.r]);
    const encode = paths => Buffer.from(encodeChunk(tx,tz,buildings,paths));
    assert.ok(encode(roads).equals(bytes),'lossy chunk roundtrip');
    assert.equal(arc.toString('ascii',0,4),'ARCH');
    assert.equal(arc.length,48+28*arc.readUInt16LE(12));
    assert.equal(arc.readUInt16LE(14),buildings.length);
    assert.equal(arc.toString('hex',16,48),hash);
    assert.equal(a.chunks[row.file].chunkSha256,hash);
    const updated = encode(seoulloGroundRoads(data));
    if (bytes.equals(updated)) continue;
    const next = sha(updated);
    m.stats.totalChunkBytes += updated.length-bytes.length;
    row.bytes = updated.length;
    arc.write(next,16,'hex');
    a.chunks[row.file].chunkSha256 = next;
    writes.push([chunk,updated],[inst,arc]);
  }
  if (writes.length) {
    assert.ok(process.argv.includes('--write'),'run scripts/fit-seoullo-walks.mjs --write in a private copy');
    writes.push([manifest,JSON.stringify(m)],[index,JSON.stringify(a)]);
    for (const [file] of writes) {
      const st = lstatSync(file);
      assert.ok(st.isFile() && st.nlink===1 && realpathSync(file)===file,'private file required: '+file);
    }
    for (const [file,bytes] of writes) writeFileSync(file,bytes);
  }
  console.log('Seoullo paths: '+(writes.length?'updated':'current'));
}
if (process.argv[1] && pathToFileURL(process.argv[1]).href===import.meta.url) fit();
