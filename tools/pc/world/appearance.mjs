// Extra detail belongs to the citizen. It never appears in browser
// localStorage or the rendering protocol. The base wardrobe is authoritative.
import { checkSculpt } from './portrait.mjs';
import { parseGameRecord,safeID } from '../life-state.mjs';

export const SCULPT='koop.portraits.v1';
export function verifyEdits(edits) {
  if (!edits || typeof edits!=='object' || Array.isArray(edits)) throw Error('Invalid portrait edits');
  for (const [owner,values] of Object.entries(edits)) {
    if (!safeID(owner))
      throw Error('Invalid portrait owner');
    checkSculpt(values);
  }
  return edits;
}
export function facialEdits(rows) {
  return rows?.[SCULPT]===undefined ? {} : verifyEdits(parseGameRecord(rows[SCULPT]));
}
