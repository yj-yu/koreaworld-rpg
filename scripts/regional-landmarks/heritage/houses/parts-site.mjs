// Start and finish of a site in this group. The kit and the wood palettes come from halls-south, the seat on the streamed ground from churches-east.
import { finish as seated } from '../churches-east/parts-finish.mjs';

export { C, KHS, floor, keep, lines, quad, start } from '../halls-south/parts-site.mjs';
export const finish = (k, site) => seated(k, { town: false, night: 0.9, ...site });
