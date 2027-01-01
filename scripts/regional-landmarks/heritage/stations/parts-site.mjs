// Start and finish of a site in this group: the record in the notes, the seat on the streamed ground (../churches-east/parts-finish.mjs).
import { finish, source } from '../churches-east/parts-finish.mjs';

export const range = (n, f) => { for (let i = 0; i < n; i++) f(i); };
/** code: record of the Korea Heritage Service as '79/<number, 7 digits + 0000>/<province>'. The registered number is part of it. */
export const publish = (k, { code, documented, estimated, ...site }) =>
  finish(k, { near: 1500, night: 1.1, ...site, notes: `${source(+code.split('/')[1].slice(0, -7), code)}: ${documented} Estimated: ${estimated}` });
/** Collision box from half sizes. */
export const block = (X, Z, h, x = 0, z = 0) => [x - X, x + X, z - Z, z + Z, h];
