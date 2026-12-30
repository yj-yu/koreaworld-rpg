// The mapped pitches and tracks near a place, read once for what is drawn (theme.js) and for who and what uses them
import { createStore } from '../store.js';
import { decodePitch } from './format.js';
import { partsOf, reachOf } from './parts.js';

/** A pitch as the store lists it. Its sites are made when the player first comes near */
export function itemOf(row, x, z) {
  const pitch = decodePitch(row, x, z);
  let parts = null;
  return { x, z, r: reachOf(pitch), pitch, get parts() { return parts ||= partsOf(pitch); } };
}

export const store = createStore('pitches', itemOf);
