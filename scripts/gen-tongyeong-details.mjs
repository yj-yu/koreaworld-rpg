// Tongyeong, Geoje, Sacheon, Goseong and Namhae landmarks, each with a standard version and close-up detail.
// Usage: node scripts/gen-tongyeong-details.mjs [id ...]
import { exportLeveled } from './lib/leveled-kit.mjs';
import { tongyeongCablecar } from './lib/tongyeong/cablecar.mjs';
import { jungleDome } from './lib/tongyeong/jungledome.mjs';
import { jeseungdang } from './lib/tongyeong/jeseungdang.mjs';
import { jungangMarket } from './lib/tongyeong/market.mjs';
import { sacheonDaebang } from './lib/tongyeong/sacheon.mjs';
import { dinosaurMuseum } from './lib/tongyeong/dinosaur.mjs';
import { seolliSkywalk } from './lib/tongyeong/skywalk.mjs';
import { somaemuldoLighthouse } from './lib/tongyeong/lighthouse.mjs';
import { ferryTerminal } from './lib/tongyeong/ferry.mjs';

const BUILD = {
  'tongyeong-cablecar-station': tongyeongCablecar,
  'arboretum-geoje-jungle': jungleDome,
  'fort-tongyeong-jeseungdang': jeseungdang,
  'tongyeong-jungang-market': jungangMarket,
  'cablecar-sacheon-sea': sacheonDaebang,
  'eco-goseong-dinosaur': dinosaurMuseum,
  'obs-namhae-seolli-skywalk': seolliSkywalk,
  'tongyeong-somaemuldo-lighthouse': somaemuldoLighthouse,
  'ferry-tongyeong-coastal': ferryTerminal,
};
const ids = process.argv.slice(2);
for (const id of ids.length ? ids : Object.keys(BUILD)) {
  if (!BUILD[id]) throw Error(`unknown id ${id}`);
  const levels = BUILD[id]();
  const stats = await exportLeveled(levels, id, levels.output);
  levels.register?.(stats);
  console.log(JSON.stringify(stats));
}
