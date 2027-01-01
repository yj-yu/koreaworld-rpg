// node scripts/pangyo1/build.mjs [area ...]     builds the named areas (all without a name) and enters them in the catalogue
// node scripts/pangyo1/build.mjs --catalogue    only rewrites the catalogue from out/*.json
import { buildDistrict } from '../lib/district/build.mjs';
import { site } from './site.mjs';

await buildDistrict(site);
