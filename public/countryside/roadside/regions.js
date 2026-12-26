// In which county a place lies, and where the road offices keep grit at the road.
// The county is the one of the next village (public/data/country), which was found from the nearest town of public/data/kr-dong-points.json: near a border it
// may be the neighbour's. Without a village it is the farm region of env.county. ESTIMATED: the list of snowy counties and the height above which any hill road ices.
const LOOK = 1500; // metres, what a tile of villages is loaded for in any case

const first = county => county.split(' ')[0]; // cities with districts: 'Cheongju Sangdang-gu' is one city

/** { sido, county } of the village next to a place, or null */
export function villageCounty(env, x, z, look = LOOK) {
  let best = null;
  let least = look;
  for (const v of env.villages.near(x, z, look)) {
    const d = Math.hypot(v.x - x, v.z - z) - v.r;
    if (d < least) {
      least = d;
      best = v;
    }
  }
  const t = best && env.villages.town(best);
  return t ? { sido: t.sido, county: first(t.county) } : null;
}

export function regionOf(env, x, z) {
  const near = villageCounty(env, x, z);
  if (near) return near;
  const farm = env.county(x, z);
  return farm ? { sido: null, county: farm.name } : null;
}

// Heavy snow comes to Gangwon and the hills round it, and with the north west wind over the warm Yellow Sea to the west of Jeolla
const SNOWY = new Set(('가평 양평 포천 연천 제천 단양 괴산 충주 봉화 영양 울진 영주 문경 울릉 거창 함양 정읍 고창 부안 무주 진안 장수 임실 순창 남원 완주'
  + ' 장성 담양 영광 함평').split(' '));
const HIGH = 320;

/** Whether grit boxes stand beside the hill roads of a county at this height */
export function snowy(region, height) {
  if (height > HIGH) return true;
  if (!region) return false;
  return region.sido === '강원' || SNOWY.has(region.county.replace(/[시군]$/, ''));
}

/** Rapeseed is sown along the roads of Jeju and the south coast */
const WARM = new Set('제주시 서귀포시 남해군 완도군 해남군 진도군 고흥군 여수시 거제시 통영시 신안군 부산'.split(' '));
export const warm = region => !!region && (WARM.has(region.county) || region.sido === '제주');
