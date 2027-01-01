// The shared district tools bound to this folder. See scripts/lib/district/site.mjs.
import { district } from '../lib/district/site.mjs';

export * from '../lib/district/site.mjs';
export const site = district(new URL('.', import.meta.url), { gradeFrom: 17010 });
export const { gradePads, ownsTile, ground, groundSpan, outline, createArea, saveArea } = site;
