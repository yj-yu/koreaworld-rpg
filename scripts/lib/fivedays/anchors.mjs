// Where in its town a market is: the national bus stop named after it, the place the older list of the game gives, or the centre of the town.
//   data/bus/official/stops.tsv.gz: Korea Transportation Safety Authority, data.go.kr, no restrictions on use. A stop lies on the street next to the market.
import { nationalStops } from '../../bus/lib.mjs';
import { anchorsOf } from '../country/town-anchors.mjs';
import { createTowns } from '../country/towns.mjs';
import { xz } from '../korea-cells.mjs';

const MARKET = /시장|장터|5일장|오일장/;
/** Stops with such a word that do not stand at the market of the town: wholesale, cattle and fish markets, villages called after a market, the old ground of a moved one */
const OTHER = /도매|우시장|가축|축산|어시장|수산|매일|구\s?\.?\s?(오일)?(시장|장터)|구장터|시장\d*[리구동]|터미널|고추시장|인삼시장|수삼|약초|나들이|주말|토요/;

/** 'the city of Seongnam' and a word that begins with jang: no market */
const NAME = /시장(애인|례|학|기)/;

const plain = name => name.replace(/[^가-힣0-9]/g, '');

function indexed(towns) {
  const byCounty = new Map();
  for (const s of nationalStops()) {
    const [x, z] = xz(s.lon, s.lat);
    if (Math.hypot(x, z) < 13000) continue;
    const at = towns.at(x, z);
    if (!at) continue;
    const [sido, county, town] = at.split('|');
    const key = sido + '|' + county;
    if (!byCounty.has(key)) byCounty.set(key, []);
    byCounty.get(key).push({ name: s.name, x, z, town });
  }
  return byCounty;
}

/** The middle of the stops of both directions that stand closest together */
function middle(stops) {
  const first = stops[0];
  const pair = stops.filter(s => Math.hypot(s.x - first.x, s.z - first.z) < 160);
  return { x: pair.reduce((n, s) => n + s.x, 0) / pair.length, z: pair.reduce((n, s) => n + s.z, 0) / pair.length };
}

/** names: every 'sido|county|town' there is. Answers find(market) -> { x, z, by: 'stop' | 'list' | 'town', stop } or null */
export function createAnchors(names) {
  const towns = createTowns();
  const stops = indexed(towns);
  const centres = anchorsOf(towns, names);
  return function find(m) {
    const near = (stops.get(m.sido + '|' + m.county) || []).filter(s => (!m.town || s.town === m.town) && !NAME.test(s.name));
    if (m.place && !m.stop) {
      const [x, z] = xz(m.place.lon, m.place.lat);
      return { x, z, by: 'list' };
    }
    const own = m.stop ? near.filter(s => plain(s.name).includes(plain(m.stop))) : near.filter(s => MARKET.test(s.name) && !OTHER.test(s.name));
    // the stop whose name starts like that of the market goes before one that only says market
    const base = plain(m.name).slice(0, 2);
    own.sort((a, b) => plain(b.name).includes(base) - plain(a.name).includes(base));
    if (own.length) return { ...middle(own), by: 'stop', stop: own[0].name };
    if (m.weak || !m.town) return null;
    const office = centres.get([m.sido, m.county, m.town].join('|'))?.office;
    return office ? { x: office.x, z: office.z, by: 'town' } : null;
  };
}
