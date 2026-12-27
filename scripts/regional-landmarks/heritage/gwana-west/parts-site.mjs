// Start and finish of a site in this group: the kit and palettes of ../halls-south, the seat on the streamed ground of ../houses.
import { finish } from '../houses/parts-site.mjs';

export { C, KHS, floor, keep, lines, quad, start } from '../halls-south/parts-site.mjs';

/** Record of the open API: code as "class-number-region". */
const source = code => `Korea Heritage Service open API (https://www.khs.go.kr), record ${code}`;

/** level: height above the sea of an even yard over the whole outline (photographs show it), with a soft edge. notes: { documented, seen, estimated, left } sentences, joined in that order behind the source. */
export const publish = (k, { code, notes: { documented, seen, estimated, left }, level, reach = 14, ...site }) => finish(k, {
  ...site, ...(level && { yard: { level, outline: site.footprint, edge: 3, reach } }), notes: `Source: ${source(code)}. Documented there and shown: ${documented} Read by eye from the official photographs: ${seen} Estimated: ${estimated}${left ? ` Left out: ${left}` : ''}`,
});
