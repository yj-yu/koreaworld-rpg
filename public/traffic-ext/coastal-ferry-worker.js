// Builds the walk-in passenger ship off the main thread: boolean detail flag or a detail flag with a service line. Answers with plain arrays.
import { packed } from './coastal-ferry-cabin.js';
onmessage = async e => {
  const { fine, route } = typeof e.data === 'boolean' ? { fine: e.data } : e.data;
  const D = packed(fine ? (await import('./boat-details.js')).coastalFerry : undefined, route);
  postMessage(D, [D.p, D.n, D.c, D.s, D.i, D.glass].map(a => a.buffer));
};
