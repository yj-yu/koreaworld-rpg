// Nampo, Songdo Bay, Taejongdae and North Port landmarks of Busan.
// node scripts/gen-nampo-details.mjs [id ...]
// Plans: OpenStreetMap footprints (ODbL) where the building is mapped, true axes (x east, z south).
// Sources: seoul.co.kr 20100413017002 (Jagalchi: 7 floors, 2006), en.wikipedia.org Busan_Tower (120 m),
// newsis NISX20200531_0001042640 (Yonggung bridge: 127.1 x 2 m, key plan),
// seoul.co.kr 20141222029005 (Yeongdo lighthouse: 35 m white round concrete tower, three halls),
// seoul.co.kr 20150827014028 (ferry terminal: 5 floors, whale and wave form).
// Estimated: every window layout, colour, wing and roof curve, joint and fitting not named above.
import { createLeveled, exportLeveled } from './lib/leveled-kit.mjs';
import { fixWinding } from './lib/nampo/common.mjs';

const AREA = {
  'busan-jagalchi-market': ['jagalchi', { emissive: [1, .9, .74] }],
  'busan-tower': ['tower', { emissive: [1, .84, .6] }],
  'busan-gukje-market': ['gukje', { emissive: [1, .86, .62] }],
  'cablecar-busan-songdo': ['songdo-station', { emissive: [1, .88, .68] }],
  'sky-busan-songdo-yonggung': ['yonggung', { emissive: [1, .74, .36] }],
  'busan-yeongdo-lighthouse': ['yeongdo', { emissive: [1, .9, .7] }],
  'ferry-busan-intl': ['ferry', { emissive: [1, .92, .78] }],
  'busan-provisional-capital-hall': ['capital-hall', { emissive: [1, .84, .58], flat: true }],
  'airport-gimhae-terminal': ['gimhae-airport', { emissive: [1, .92, .78], flat: true }],
  'hospital-pusan-univ': ['univ-hospital', { emissive: [1, .92, .78], flat: true }],
  'busan-museum-of-contemporary-art': ['eulsuk-museum', { emissive: [1, .92, .78], flat: true }],
  'terminal-busan-sasang': ['sasang-terminal', { flat: 'all' }],
};
const only = process.argv.slice(2);
for (const [id, [file, opts]] of Object.entries(AREA)) {
  if (only.length && !only.includes(id)) continue;
  const L = createLeveled(opts);
  const { build, finish } = await import(`./lib/nampo/${file}.mjs`);
  build(L);
  fixWinding(L);
  const r = await exportLeveled(L, id, { finish });
  console.log(JSON.stringify(r));
  if (r.full > 16000 || r.bytes > 640 * 1024) throw Error(`${id}: over budget`);
}
