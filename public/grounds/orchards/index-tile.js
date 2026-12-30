import { squareIndex } from '../square-index.js';
import { KINDS } from './format.js';
import { FRUITS } from './fruits.js';

// Metres, checked by tests/grounds-orchards-data.mjs.
export const indexTile = squareIndex(26, row => {
  const kind = KINDS[row[2]];
  if (!kind || row.length < 5) return false;
  return kind !== 'rows' || (FRUITS[row[4]] && row.length >= 9 && row.length % 2 === 1);
});
