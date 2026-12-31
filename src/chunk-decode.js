export * from './chunk-base.js';
import {decodeBaseTile} from './chunk-base.js';
// Local tools decode synchronously. The browser prepares the extension only
// for tiles whose payload runs past the regular DEM and cover planes.
let survey;
export async function prepareSurvey(buf) {
  if (survey) return;
  if (buf && buf.byteLength <= 16 + new DataView(buf.buffer || buf,buf.byteOffset || 0).getUint16(12,true) ** 2 * 3) return;
  survey = await import(/* @vite-ignore */ new URL('./survey-surface.js', import.meta.url));
}
// Node map tools need synchronous decoding. Keep the browser module graph
// free of top-level await and fetch the survey only when the tile needs it.
if (!import.meta.env?.PROD && globalThis.process?.getBuiltinModule && import.meta.url.startsWith('file:')) {
  survey = process.getBuiltinModule('node:module').createRequire(import.meta.url)('./survey-surface.js');
}
export const fineHeight = (tile,x,z,local) => tile.fine ? survey.fineHeight(tile,x,z,local) : undefined;
// Share one lazy module with the surveyed paths and banks.
export const refineMeter = (...args) => survey.refineMeter(...args);
export const refineSteps = (...args) => survey.refineSteps(...args);
// Only a tile produced by refineMeter has distance ranges. Use its
// already loaded code so the worker need not import the page's renderer.
export const patchHalf = tri => survey.patchHalf(tri);
export const decodeMeter = (...args) => survey.decodeMeter(...args);

export function decodeTerrainTile(buf, fixWater, prepareSurface, transitions = !!prepareSurface) {
  const tile=decodeBaseTile(buf,fixWater);
  // Classify water on the unmodified DEM before the survey replaces bank vertices.
  if(prepareSurface)prepareSurface(tile);
  if(buf.byteLength>16+tile.n*tile.n*3)survey.applySurvey(buf,tile,transitions);
  return tile;
}
