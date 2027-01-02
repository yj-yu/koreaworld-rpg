// Physics only. Use the same DEM, colliders, surfaces and triangle split as
// the game. Never project collision from a decorative PC replacement mesh.
import { readFileSync } from 'node:fs';
import { CHUNK_SIZE, TERRAIN_TILE_SIZE as S } from '../../../src/chunk-format.js';
import { ChunkCollider, createDeckSampler, decodeSurfaceTile, initTerrainOverview, createRoadQueries, pickY, sampleTerrainTile } from '../../../src/streamer.js';
import { deckHeightAt as hanDeck } from '../../../src/han-geo.js';
import { cgcFloorAt } from '../../../src/cheonggyecheon.js';
import { manifest, openMap, validTile } from './terrain.mjs';
import { palaces } from './landmarks.mjs';
import { localWorker } from './local-worker.mjs';
import { landmarkContacts } from './landmark-contacts.mjs';
import { northSeatContacts } from './north-seats.mjs';

// The palace survey includes terraces and islands across tile
// boundaries. Index the browser's actual extents once per process.
const precinct=new Set();
for (const {row:{x,z,radius:r}} of palaces) {
  for (let a=Math.floor((x-r)/S);a<=Math.floor((x+r)/S);++a)
    for (let b=Math.floor((z-r)/S);b<=Math.floor((z+r)/S);++b) precinct.add(a+','+b);
}

// Run once per isolated game process. The web streamer has module-level
// tile caches. A headless session holds a separate cache of decoded cells.
export async function openGround({yardLayout=false}={}) {
  const previous = { self:globalThis.self, postMessage:globalThis.postMessage };
  const map = await openMap(), chunks = new Map(), tiles = new Map();
  let closed = false, locked = false, revision = 0;
  const deckHeightAt=createDeckSampler(chunks,()=>revision);
  let contacts,foot,sites,seats;
  function close() {
    if (closed) return;
    closed = true;
    contacts?.();
    foot?.close();
    contacts=foot=undefined;
    sites?.clear();
    seats?.close();
    map.restore();
    for (const [key,value] of Object.entries(previous)) {
      if (value === undefined) delete globalThis[key];
      else globalThis[key] = value;
    }
  }
  try {
    const overview = new URL('../../../public/'+manifest.terrain.overview, import.meta.url);
    initTerrainOverview(manifest.grid, Uint8Array.from(readFileSync(overview)).buffer);
    const send = await localWorker(manifest);
    function checkOpen() { if (closed) throw Error('Ground closed'); }
    async function load(x,z) {
      if (closed || locked || !Number.isFinite(x) || !Number.isFinite(z)) throw Error('Invalid ground request');
      const cx=Math.floor(x/CHUNK_SIZE), cz=Math.floor(z/CHUNK_SIZE);
      const origin=cx+','+cz;
      if (!validTile(Math.floor(x/S),Math.floor(z/S))) throw Error('Outside the atlas');
      locked = true;
      try {
        // A seat can enter the original interaction range before the next
        // terrain cell does. Do not rebuild colliders from the render mesh.
        if (origin===centre) {
          const loading=seats.move(x,z);
          if (loading) { await loading; checkOpen(); }
          return;
        }
        const wanted = new Set(), needed = new Set();
        for (let i=cx-1;i<=cx+1;i++) for (let j=cz-1;j<=cz+1;j++) {
          const key=i+','+j, a=Math.floor(i*CHUNK_SIZE/S), b=Math.floor(j*CHUNK_SIZE/S);
          if (!validTile(a,b)) continue;
          const tile=a+','+b;
          wanted.add(key);
          needed.add(tile);
          if (!tiles.has(tile)) {
            await map.prepare(a,b);
            checkOpen();
            const raw=await map.ground(a,b);
            checkOpen();
            const grid=decodeSurfaceTile(raw);
            if (grid.tx!==a || grid.tz!==b || !(grid.cell>0)) throw Error('Bad DEM '+tile);
            tiles.set(tile,grid);
          }
          if (chunks.has(key)) continue;
          const cell=await map.cell(i,j);
          checkOpen();
          const reply=await send({ type:'build', id:1, lod:'near', ...cell },'built');
          checkOpen();
          if (reply.key!==key || !Array.isArray(reply.coll)) throw Error('Bad chunk '+key);
          collider.setChunk(key,reply.coll,reply.bounds);
          collider.setRoad(key,reply.road,reply.roadSegs);
          chunks.set(key,{ tx:i,tz:j,lod:'near',buildings:reply.coll.length,rs:reply.roadSegs || [] });
        }
        for (const key of chunks.keys()) if (!wanted.has(key)) {
          collider.setChunk(key,null);
          collider.setRoad(key,null);
          chunks.delete(key);
        }
        for (const key of tiles.keys()) if (!needed.has(key)) tiles.delete(key);
        await sites?.load(needed,checkOpen);
        checkOpen();
        const north=map.korea.north;
        if (!contacts && north?.sites?.length) {
          const {openLandmarks}=await import('./north.mjs');
          checkOpen();
          contacts=openLandmarks(north.sites).contacts(collider,north);
        }
        contacts?.(needed);
        if (![...needed].some(key=>precinct.has(key))) {
          foot?.close();
          foot=undefined;
        } else {
          if (!foot) {
            const {palaceFloors}=await import('./palace-contact.mjs');
            checkOpen();
            foot=palaceFloors(palaces,observerHeight);
          }
          foot.update(needed);
        }
        const loading=seats.move(x,z);
        if (loading) { await loading; checkOpen(); }
        revision++;
        centre=origin;
      } finally {
        locked=false;
      }
    }
    let centre;
    const tileAt = (x,z) => tiles.get(Math.floor(x/S)+','+Math.floor(z/S));
    function heightAt(x,z) {
      const t=tileAt(x,z);
      if (!t) throw Error('Load physics before moving to '+x+','+z);
      return cgcFloorAt(x,z) ?? map.korea.north?.deck?.(x,z) ??
        sampleTerrainTile(t,x,z);
    }
    // The original crowd and route searches look further ahead than a
    // walking avatar. Off-screen terrain queries may use the regional DEM.
    // Player motion above always requires the detailed cell.
    const observerHeight=(x,z)=>tileAt(x,z)?heightAt(x,z):map.korea.macroHeightAt(x,z);
    // Citizens use collider.surfaceAt. Keep the DEM available separately
    // for ground cover, camera clearance and the fitting pass itself.
    class SessionCollider extends ChunkCollider {
      surfaceAt(x,z,y=Infinity,step=1.6) {
        const base=super.surfaceAt(x,z,y,step);
        return foot ? Math.max(base,foot.at(x,z,y,step)) : base;
      }
    }
    const collider=new SessionCollider(observerHeight);
    seats=northSeatContacts(collider);
    // The outdoor-place baker already installs its own bounded yardWalls.
    if (!yardLayout) sites=landmarkContacts(collider,heightAt,(x,z)=>!!tileAt(x,z),palaces);
    function coverAt(x,z) {
      if (map.korea.north?.deck?.(x,z)!=null) return 0;
      const t=tileAt(x,z);
      if (t) {
        const i=Math.round((x-t.x0)/t.cell),j=Math.round((z-t.z0)/t.cell);
        if (i>=0 && i<t.n && j>=0 && j<t.n) return t.cover[j*t.n+i];
      }
      return map.korea.macroCoverAt(x,z);
    }
    function surfaceAt(x,z,y=Infinity,step=2.8,contact) {
      const ground=heightAt(x,z);
      const hit=pickY(ground,collider.roadAt(x,z,y+step,y),y);
      const road=pickY(hit,deckHeightAt(x,z,y,step),y);
      const base=Math.max(ground,sites?.platformAt(x,z,y,step)??-Infinity,pickY(road,hanDeck(x,z,y,step),y));
      if (foot) return Math.max(base,foot.at(x,z,y,step,false,contact));
      if (contact) contact.bankY=-Infinity;
      return base;
    }
    const streamer={
      korea:map.korea,deckHeightAt,
      get committedCount(){ return revision; },
      isChunkLoaded:(tx,tz)=>chunks.has(tx+','+tz),
      hasTerrainAt:(x,z)=>!!tileAt(x,z),
      ...createRoadQueries(chunks)
    };
    return { load,close,heightAt,surfaceAt,collider,ready:streamer.hasTerrainAt,chunks,tiles,
      streamer,coverAt,observerHeight,
      presentHall(ready){foot?.present(ready);},pressHall(){foot?.press();},
      get passage(){return foot?.passage;} };
  } catch(e) {
    close();
    throw e;
  }
}
