// Daegu landmarks as KO-OP's own procedural models (CC BY-SA 4.0).
// Plans: OpenStreetMap building outlines (ODbL) read from the national map tiles, true world axes (x east, z south).
// 83 Tower: 202 m = 153 m body + 49 m mast, octagonal, 3-storey base (https://namu.moe/w/83%ED%83%80%EC%9B%8C). Tier sizes and levels estimated.
// Baseball park: octagonal bowl opened in 2016, 99.5 m foul lines and 122.5 m centre; stand levels, roofs and bearing estimated.
// Stadium: two inclined arches of 273 m span, 28.3 m rise, 24 membrane panels per roof
//   (https://www.newsteelconstruction.com/wp/taegu-stadium-south-korea/). Bowl section and colours estimated.
// Gyesan Cathedral: Latin cross, nave and two aisles, red and black brick, granite footing, two octagonal spires
//   (https://encykorea.aks.ac.kr/Article/E0014060). Heights and bays estimated.
// Dongdaegu Station, Seomun Market, EXCO: map outlines; heights, bays and materials estimated from general knowledge.
// Art Museum: map outline; 1 basement and 3 upper floors, entrance hall 15 x 55 x 20 m (https://www.imaeil.com/page/view/2011051815023280893).
//   Fronts, colours, roof lights and floor levels on the slope estimated.
// City hall, Sangyeok: outlines of the former provincial office; four floors, entrance tower, porch and materials estimated.
// Airport: 26,993 m2, opened May 2001 (https://encykorea.aks.ac.kr/Article/E0067947). Only the middle hall (88 m) is here because the
//   airport code adds both side wings; roof, heights and fronts estimated.
// National Museum: 1 basement and 2 upper floors, red-brown brick, Jeongdosa five storey pagoda outdoors
//   (https://encykorea.aks.ac.kr/Article/E0006213). Map outline; roofs, heights, entrance and pagoda place estimated.
// Suseong Lake: music fountain 90 x 12 m (https://www.telltrip.com/domestic-travel/daegu-suseongmot-lake-park-night-fountain-show/).
//   Shore line from ESA WorldCover (40 m cells). Deck, stage, pier, boats, islet and all places in the lake estimated.
// Usage: node scripts/gen-daegu-details.mjs [id ...]
import { registerFiles } from './watermark-assets.mjs';
import { exportLeveled } from './lib/leveled-kit.mjs';

const MODELS = {
  'daegu-83-tower': ['tower83', 'tower83'],
  'daegu-stadium': ['stadium', 'stadium'],
  'daegu-gyesan-cathedral': ['gyesan', 'gyesan'],
  'dongdaegu-station-ktx': ['dongdaegu', 'dongdaegu'],
  'daegu-seomun-market': ['seomun', 'seomun'],
  'civic-daegu-exco': ['exco', 'exco'],
  'daegu-suseong-baseball': ['baseball', 'baseball'],
  'daegu-art-museum': ['artmuseum', 'artMuseum'],
  'civic-daegu-city-hall': ['sangyeok', 'sangyeok'],
  'airport-daegu-terminal': ['airport', 'airport'],
  'daegu-national-museum': ['nationalmuseum', 'nationalMuseum'],
  'lake-suseong-daegu': ['suseonglake', 'suseongLake'],
};
const only = process.argv.slice(2);
for (const [id, [file, fn]] of Object.entries(MODELS)) {
  if (only.length && !only.includes(id)) continue;
  const m = await import(`./lib/daegu/${file}.mjs`);
  const L = m[fn]();
  if (id === 'civic-daegu-exco') {
    const {writeExco} = await import('./lib/daegu/exco-porch.mjs');
    console.log(JSON.stringify(await writeExco(L)));
    continue;
  }
  // The old town centre holds many models in one view: glass goes into the wall call.
  if (id === 'daegu-gyesan-cathedral') L.b.flat = true;
  const report = await exportLeveled(L, id, { finish: L.finish });
  L.register?.();
  if (id === 'airport-daegu-terminal' || id === 'daegu-art-museum') {
    registerFiles(['public/models/heroes/' + id + '.glb']);
  }
  console.log(JSON.stringify(report));
}
