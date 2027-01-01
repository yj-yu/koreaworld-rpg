import { wikidataProvider } from './wikidata.mjs';

const snapshot = new URL('../../data/places/wikidata-nature.json', import.meta.url);
const types = { Q39715: 'lighthouse', Q8502: 'mountain', Q23442: 'island', Q34038: 'waterfall' };
const provider = wikidataProvider(snapshot, types);
export const { extract, places: nature } = provider;
if (import.meta.main) await provider.refresh(process.argv[2]);
