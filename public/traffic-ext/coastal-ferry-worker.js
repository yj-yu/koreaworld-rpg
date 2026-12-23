// Builds the walk-in passenger ship off the main thread: message true = detailed outside, false = normal. Answers with plain arrays.
import { packed } from './coastal-ferry-cabin.js';
onmessage = async e => {
  const D = packed(e.data ? (await import('./boat-details.js')).coastalFerry : undefined);
  postMessage(D, [D.p, D.n, D.c, D.s, D.i, D.glass].map(a => a.buffer));
};
