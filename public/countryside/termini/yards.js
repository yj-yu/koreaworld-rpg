// The grounds of the termini and depots as outlines, for the layers that guess what else lies on bare ground: public/props/block-yards.js marks no car park there.
import { outlines } from '../works/yards.js';

const FILE = new URL('../../data/country/termini.json', import.meta.url);

/** [x, z, x, z, ...] of every ground, or none where the list does not arrive */
export const loadYards = () => fetch(FILE).then(r => (r.ok ? r.json() : { termini: [] })).then(d => outlines(d.termini)).catch(() => []);
