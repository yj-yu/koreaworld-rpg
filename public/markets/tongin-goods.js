// The goods on the counters of Tongin Market: heaps with relief from the picture sheets all markets share (kit/sheets.js), one mesh, one draw.
// What lies where comes from scripts/markets/tongin/mesh.py (tongin.json: goods); here each kind gets its picture.
import { goodsMaterial } from './kit/sheets.js';
import { maker } from './kit/build.js';
import { pause } from '../visit/pause.js';
export const SHEETS = ['tongin1', 'tongin2'];
// kind: its picture, and a tint where the picture shows something of another colour
const TAN = [.93, .74, .56], SOY = [.66, .52, .40], DUST = [.80, .74, .62];
export const KINDS = {
  namul: ['spinach'], lettuce: ['lettuce'], cabbage: ['cabbage'], pumpkin: ['cucumber'], carrot: ['carrot'], onion: ['onion'], potato: ['potato'], chilli: ['greenchilli'], radish: ['radish'], 'spring-onion': ['scallion'], mushroom: ['anchovy', DUST], sprouts: ['glass-noodle', [1, .98, .86]],
  apple: ['apple'], mandarin: ['tangerine'], pear: ['tangerine', [.9, 1.05, 1]], persimmon: ['tangerine', [1, .8, .8]], strawberry: ['apple'], grape: ['apple', [.42, .34, .62]], banana: ['tangerine'], tomato: ['tangerine', [.9, .3, .4]],
  anchovy: ['anchovy'], squid: ['pollack'], pollack: ['pollack'], laver: ['laver'], kelp: ['laver'], 'shrimp-dry': ['anchovy', [1, .72, .58]], nuts: ['bean', SOY], jujube: ['bean', [.62, .22, .16]], egg: ['dumpling', TAN], tofu: ['ricecake-rolls'], fishcake: ['egg-roll', TAN], muk: ['ricecake-rolls', SOY], sikhye: ['bean', [1, .9, .74]],
  bean: ['bean'], salt: ['bean', [1.25, 1.35, 1.6]], sesame: ['bean', DUST], rice: ['bean', [1.25, 1.3, 1.5]], 'namul-dry': ['namul-spinach', SOY], 'chilli-dry': ['drychilli'], redbean: ['bean', [.5, .16, .14]], 'chilli-powder': ['kimchi', [1, .62, .5]], barley: ['bean', TAN], millet: ['bean', [1.15, 1, .6]], blackbean: ['bean', [.16, .15, .17]], garlic: ['onion', [1.1, 1.2, 1.4]],
  kimchi: ['kimchi'], jeotgal: ['kimchi', [1, .72, .62]], 'kimchi-radish': ['kimchi', [1.1, .9, .8]], kkakdugi: ['kimchi', [1.1, .8, .7]], japchae: ['glass-noodle'], 'namul-dish': ['namul-spinach'], jorim: ['kimchi', SOY], 'anchovy-fried': ['anchovy', [.86, .66, .48]], 'egg-roll': ['egg-roll'], braised: ['trotters', SOY],
  gimbap: ['kimbap'], yubu: ['egg-roll', TAN], jeon: ['bindae'], 'pumpkin-jeon': ['smalljeon'], 'jeon-kimchi': ['bindae', [1, .62, .46]], donggeurang: ['smalljeon'], songpyeon: ['ricecake-half'], injeolmi: ['egg-roll', DUST], sirutteok: ['egg-roll', [.62, .46, .56]], garae: ['ricecake-rolls'], jeolpyeon: ['ricecake-half', [.9, 1, .86]],
  mandu: ['dumpling'], donkatsu: ['bindae', TAN], jjinppang: ['dumpling'], ginseng: ['radish', TAN], bellflower: ['ricecake-rolls', TAN], honey: ['bean', [.7, .42, .1]], chicken: ['trotters', [1.2, 1.15, 1]], duck: ['trotters'], beef: ['beef'], bulgogi: ['beef', SOY], pork: ['pork'], samgyeop: ['pork'],
  tteokbokki: ['tteokbokki'], 'tteokbokki-soy': ['tteokbokki', [.62, .82, .9]], soup: ['kimchi', [.9, .6, .5]], mackerel: ['mackerel'], hairtail: ['mackerel', [1.2, 1.2, 1.2]], croaker: ['mackerel', [1.3, 1.1, .8]], 'squid-fresh': ['mackerel', [1, .8, .76]], clam: ['mackerel', SOY], shrimp: ['mackerel', [1.1, .8, .66]],
  shoes: ['shoes'], shoes2: ['shoes'], rack: ['sleeves2'], rack2: ['dresses'], dress: ['dresses'], underwear: ['quilts'], socks: ['quilts'], shirt: ['sleeves2'], bags: ['wares'], bags2: ['wares'], umbrella: ['sleeves2'], pots: ['wares'], pots2: ['wares'], bowls: ['wares'], basins: ['wares'], basins2: ['wares'], plastics: ['wares'], gifts: ['wares'], gifts2: ['wares'], bedding: ['quilts'], bedding2: ['quilts'],
  'shoes-flat': ['shoesT'], 'shoes2-flat': ['shoesT'], 'pots-flat': ['giftsT'], 'pots2-flat': ['giftsT'], 'bowls-flat': ['giftsT'], 'basins-flat': ['giftsT'], 'basins2-flat': ['giftsT'], 'plastics-flat': ['giftsT'], 'gifts-flat': ['giftsT'], 'gifts2-flat': ['giftsT'], 'bags-flat': ['giftsT'], 'bags2-flat': ['giftsT'], 'umbrella-flat': ['socksT'], 'underwear-flat': ['socksT'], 'socks-flat': ['socksT'], 'shirt-flat': ['socksT'], 'bedding-flat': ['socksT'], 'bedding2-flat': ['socksT'],
};
/** Builds in small steps. Gives the mesh, or null when the market has gone meanwhile */
export async function goods(K, list, origin) {
  const material = goodsMaterial(K, SHEETS); await material.ready; let m;
  try { m = maker(origin, SHEETS); } catch (e) { material.release(); throw e; }
  for (let i = 0; i < list.length; i++) {
    const q = list[i], [cell, tint] = KINDS[q.n] || []; if (i % 60 === 59 && !await pause(K.signal, 4)) { material.release(); return null; }
    if (!m.cells[cell]) continue; const s = q.r ? .84 : 1, c = m.cells[cell];
    if (q.up) { if (c.view === 'front') m.card(cell, q.x, q.y, q.z, q.a, { w: q.w, h: q.d, lean: .1, lit: .12, ...(tint && { col: tint }) }); }
    else if (c.view === 'top') m.tray(cell, q.x, q.y, q.z, q.a, { w: q.w * s, d: q.d * s, tilt: q.t * q.d, up: Math.min(1, q.w / .5) * .8, far: q.b, lit: .12, ...(tint && { col: tint }) });
  }
  const mesh = m.mesh(K.THREE, material); mesh.name = 'market-tongin-goods'; return mesh;
}
