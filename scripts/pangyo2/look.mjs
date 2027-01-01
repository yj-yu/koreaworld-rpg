// node scripts/pangyo2/look.mjs OUT [view ...] | --ground     see scripts/lib/district/look.mjs
import { look } from '../lib/district/look.mjs';

await look(new URL('.', import.meta.url));
