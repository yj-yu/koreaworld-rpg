import { DataTexture, LinearFilter, RepeatWrapping } from 'three';

// How the open ground between the pavement and the buildings is laid: which way its courses run and what it is made of.
// One texel is 125 m of ground, a quarter of a chunk. The texture repeats every 4 km, far beyond the chunks with footprints.
// r: direction of the walls around it, 0 to 90 degrees. g: 0 stone, 1 poured concrete, 2 small blocks, 3 rough palace slabs. The material is an estimate.
// a: share of the texel inside the grounds of a palace, a shrine or a tomb.
// b: how bare the ground is, 255 without buildings or avenues. Read between the texels, so a yard has no straight edge.
const N = 32;
export const lotGrid = new DataTexture(new Uint8Array(N * N * 4), N, N);
lotGrid.magFilter = lotGrid.minFilter = LinearFilter;
lotGrid.wrapS = lotGrid.wrapT = RepeatWrapping;
lotGrid.needsUpdate = true;

// The rules live in public/app-ext/lot-lay.js. Until they are here the ground is stone and tiles wait in the queue of the streamer.
export const lots = { lay: null };
if (!globalThis.process?.versions?.node) import(/* @vite-ignore */ new URL('app-ext/lot-lay.js', document.baseURI).href).then(m => { lots.lay = m.layLots; }).catch(e => { lots.lay = () => {}; console.warn('[lots]', e.message); });
