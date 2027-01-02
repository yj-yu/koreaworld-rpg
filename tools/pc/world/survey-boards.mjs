// Isolated, one-shot PC inspections only. Reuse the public board selector
// and live SGN1 encoder. Never infer names, route numbers or arrival times.
import { readFileSync,realpathSync } from 'node:fs';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { setImmediate as nextTurn } from 'node:timers/promises';
import * as THREE from 'three';
import guideSigns from '../../../public/app-ext/guide-signs.js';
import { disposeSignAtlas,getSignMaterial,GLYPH_CELL } from '../../../src/sign-glyphs.js';
import { readSignBook } from './sign-book.mjs';
import { lettering } from './shop-signs.mjs';
import { installScenes } from './scene-source.mjs';
import { installStopLetters } from './stop-letters.mjs';
import { sceneBlock,unpackScenes } from './scenes.mjs';

// A board is just 3 mm in front of the pole face. Retain the source points
// until the existing scene encoder subtracts the local origin, even at Jeju.
class LegendAttribute extends THREE.BufferAttribute {
  constructor(values,n) { super(n===3?Float64Array.from(values):Float32Array.from(values),n); }
}

async function encode(tile,scope) {
  const source=globalThis.__koopScenes,sample=source.sample(tile[0]*1000,tile[1]*1000);
  if (!sample?.labels || !sample.rows.length) return;
  // Every capture owns a fresh set of scene ids. Several views share one
  // session directory in the editor, so their ids must be disjoint.
  const id=k=>{
    if (!Number.isSafeInteger(k) || k<=0 || k>=256) throw Error('Unexpected survey board id');
    return 256*scope+k;
  };
  const assets=[];
  for (;;) {
    const burst=await source.drain();
    if (!burst) break;
    for (const row of await unpackScenes(burst)) assets.push({id:id(row.id),bytes:row.bytes});
  }
  const rows=sample.rows.map(([slot,shape,image,...rest])=>[id(slot),id(shape),id(image),...rest]);
  if (rows.length>48 || assets.length!==2*rows.length) throw Error('Incomplete survey boards');
  return {assets,labels:sceneBlock({...sample,rows})};
}

export async function surveyBoards(game,stops,tile,scope,atlas) {
  if (!stops.shelters.count) return;
  const path=process.env.KOOP_SIGN_BOOK || join(atlas,'..','..','pc-sync','signs.kgd');
  const book=readSignBook(path);
  if (!book) return;
  const {scene}=game,root=document.baseURI,previous=globalThis.fetch;
  const directory=new URL('busb/',root).href;
  const kit=lettering(book,false);
  const {createTowerNames}=guideSigns({THREE:{...THREE,Float32BufferAttribute:LegendAttribute},
    getSignAtlas:()=>kit,getSignMaterial});
  let boards;
  try {
    // The ground provider already serves data/ and korea/. Restrict the
    // extra OSM input to the public board tiles, including linked paths.
    globalThis.fetch=async(url,...rest)=>{
      const href=String(url);
      if (!href.startsWith(directory)) return previous(url,...rest);
      if (!/^b_-?\d+_-?\d+\.json$/.test(href.slice(directory.length))) return new Response(null,{status:404});
      try {
        const file=realpathSync(new URL(href));
        if (pathToFileURL(file).href===href) return new Response(readFileSync(file));
      } catch (error) { if (error.code!=='ENOENT') throw error; }
      return new Response(null,{status:404});
    };
    // Point just the factory's synchronous extension lookup at the local
    // adapter. The board module resolves all data against the game root.
    document.baseURI=new URL('./',import.meta.url).href;
    try {boards=createTowerNames(scene);}
    finally {document.baseURI=root;}
    await import('./props-ext/sign-extras.js');
    await nextTurn();
    if (!scene.userData.refreshBusLabels) throw Error('Missing bus board extension');
    boards.update(game.st.pos.x,game.st.pos.z);
    while (boards.busy) await nextTurn();
    if (!kit.complete()) throw Error('Missing stop lettering in the local sign book');
    game.THREE=THREE;
    game.busStops=stops;
    if (!installScenes() || !installStopLetters(GLYPH_CELL)) throw Error('Cannot read stop boards');
    return await encode(tile,scope);
  } finally {
    globalThis.__koopScenes?.clear();
    globalThis.__koopScenes?.release();
    delete globalThis.__koopScenes;
    delete globalThis.__koopStopLetters;
    delete game.busStops;
    delete game.THREE;
    globalThis.fetch=previous;
    boards?.dispose();
    disposeSignAtlas();
  }
}
