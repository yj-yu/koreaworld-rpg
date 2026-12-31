import { chapters } from './editions.js';

// Only the small save codec is needed when the directory opens. The
// engraved plates, letters and deduction engine arrive with the album.
export const thresholds = [1,4];
export const sideLength = side=>side===0 ? 6 : side===1 ? 8 : 0;

export function cardAccess(binding,region,side) {
  if (!sideLength(side)) return false;
  return chapters.filter(mode=>binding(region,mode)?.best).length>=thresholds[side];
}

export function validImpression(side,board) {
  const size = sideLength(side);
  return size>0 && typeof board==='string' && board.length===size*size && !/[^01?]/.test(board);
}

export function restoreCards(data,regions) {
  const result = {};
  for (const region of regions) {
    const pair = data?.[region];
    if (!Array.isArray(pair)) continue;
    const boards = thresholds.map((_,i)=>validImpression(i,pair[i]) ? pair[i] : null);
    // A later album may contain additional plates. Keep them even when
    // both known sides are blank, so a first stamp cannot erase them.
    if (boards.some(Boolean) || pair.length > boards.length)
      result[region] = boards.concat(pair.slice(boards.length));
  }
  return result;
}
