// The page and the terrain helper build exactly the same view ranges.
// Only the page keeps a recycler for the old index buffer.
import { meterView as prepare } from '../public/lib/meter-view.js';
import { spent } from './spent.js';
export { farPatch, colorsToBytes } from '../public/lib/meter-view.js';
export const meterView = (pack, sliced, rgb) => prepare(pack, sliced, rgb, spent);
