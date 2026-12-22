// Forest estimates are made per 500 m chunk, independently of camera
// distance. Surveyed street trees have their own species data.
export const broadleafSpecies = (tx, tz) => (tx + tz) & 1 ? 'ginkgo' : 'zelkova';

// Ginkgo is a planted street tree. A chunk full of forest gets the round
// oak-like crown, so that hillsides don't change colour every 500 m. Mats is
// the chunk's broadleaf instance array (16 floats a tree). Mid chunks carry
// a quarter of the forest (PROFILE rows 4 and 18 in worker-tables.js).
export const chunkSpecies = (tx, tz, mats, mid = false) =>
  (mats?.length || 0) > (mid ? 6000 : 24000) ? 'zelkova' : broadleafSpecies(tx, tz);
