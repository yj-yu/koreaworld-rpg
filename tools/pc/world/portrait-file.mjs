// A preset can be shared without sharing a character, name or a game slot.
// Both the offline editor and the local importer use the same schema.
import { checkSculpt } from './portrait.mjs';

export const portraitLimit=4096;
export function portraitFile(values) {
  return JSON.stringify({format:'koop-portrait',version:1,sculpt:checkSculpt(values)},null,2)+'\n';
}

export function readPortrait(text) {
  if (typeof text!=='string' || text.length>portraitLimit) throw Error('Invalid portrait file');
  const entry=JSON.parse(text);
  if (entry?.format!=='koop-portrait' || entry.version!==1 ||
      Object.keys(entry).length!==3) throw Error('Unsupported portrait file');
  return checkSculpt(entry.sculpt);
}
