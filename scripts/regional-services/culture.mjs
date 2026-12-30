import { wikidataProvider } from './wikidata.mjs';

// Use explicit site classes. A heritage designation alone can identify
// movable artifacts, including objects displayed at a different location.
const snapshot = new URL('../../data/places/wikidata-culture.json', import.meta.url);
const types = {
  Q33506: 'museum', Q207694: 'museum', // museum, art museum
  Q5393308: 'temple', // Buddhist temple
  Q22698: 'park', Q46169: 'park', // park, national park
  Q839954: 'heritage', Q23413: 'heritage', Q57821: 'heritage' // archaeological site, castle, fortification
};
// Known noisy records in the source. Use IDs, not name blacklists, to
// preserve homonyms in different provinces.
const excluded = new Set([
  'Q12589958', 'Q55727328', // movable manuscripts
  'Q5366736', 'Q27341394', // vehicle showroom and golf driving range
  'Q5316832', // conflicting Duryu Park location
  'Q27308196', 'Q27308465', 'Q27314140', 'Q27314207', 'Q27337740', // second park centroids
  'Q27320704', 'Q31179037' // duplicate science park and temple
]);
const provider = wikidataProvider(snapshot, types, ([id]) => !excluded.has(id));
export const { extract, places: culture } = provider;
if (import.meta.main) await provider.refresh(process.argv[2]);
