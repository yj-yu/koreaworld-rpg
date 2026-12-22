// Forest estimates are made per 500 m chunk, independently of camera
// distance. Surveyed street trees have their own species data.
export const broadleafSpecies = (tx, tz) => (tx + tz) & 1 ? 'ginkgo' : 'zelkova';
