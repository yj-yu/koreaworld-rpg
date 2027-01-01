// The reserve training centres outside the Seocho site, one file of rows for each region. Row: see grounds/region.js.
// Only places whose address is public (병무청 directions, notices of universities and cities, press) and which are open: planned: true keeps a row off the map.
import { CAPITAL } from './capital.js';
import { GANGWON_CHUNGCHEONG } from './gangwon-chungcheong.js';
import { YEONGNAM } from './yeongnam.js';
import { HONAM_JEJU } from './honam-jeju.js';
export const REGIONS = [...CAPITAL, ...GANGWON_CHUNGCHEONG, ...YEONGNAM, ...HONAM_JEJU].filter(p => !p.planned);
