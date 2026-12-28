// Guideposts and boards: what the map writes on them, and for a guidepost where its arms point. The map does not say which place lies on which way, so neither does this.
//   MEASURED: the words and the arms (OpenStreetMap, ODbL). A board without a name in the map has nothing to read and no prompt.
const POINTS = ['북', '북동', '동', '남동', '남', '남서', '서', '북서'];
const TITLE = { guide: '이정표', board: '안내판', map: '안내도', heritage: '문화유산 안내판', nature: '생태 안내판', trail: '등산로 안내판', marker: '둘레길 표지' };

/** Compass bearing of an arm: the map gives degrees from the east towards the south */
export const bearing = degrees => ((degrees + 90) % 360 + 360) % 360;
export const pointOf = b => POINTS[Math.round(b / 45) % 8];

/** The words of a sign, one place to a line */
export const wordsOf = name => (name || '').split(/ ?[/;] ?|\n/).map(s => s.trim()).filter(Boolean);

export function create(K) {
  const named = text => globalThis.__i18n?.name?.(text) ?? text;

  function read(site) {
    const words = wordsOf(site.name);
    const arms = (site.arms || []).map(bearing).sort((a, b) => a - b);
    const rows = [
      ...words.slice(1).map(w => [named(w), '']),
      ...arms.map((b, i) => [K.L('{n}번째 팔', { n: i + 1 }), K.L('{way}쪽 {d}도', { way: K.L(POINTS[Math.round(b / 45) % 8]), d: Math.round(b) })]),
    ];
    const note = arms.length ? K.L('팔이 가리키는 방향은 지도에 그려진 길의 방향입니다. 어느 팔이 어느 곳으로 가는지는 지도에 없습니다.') : '';
    K.cue('switch', .2);
    K.hud.card(words.length ? named(words[0]) : K.L(TITLE[site.kind]), rows, note, K.L('닫기'));
  }

  return {
    near(x, z, items, offer) {
      if (K.hud.open) return;
      for (const site of items) if (site.name || site.arms?.length) offer(site.x, site.z, 2.4, '🪧', '{what} 읽기', () => read(site), { what: K.L(TITLE[site.kind]) });
    },
    dispose: () => K.hud.shut(),
  };
}
