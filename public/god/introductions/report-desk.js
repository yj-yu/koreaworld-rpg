import { load } from '../../journey/local-quiz/load.js';
import { indexPlaces, prepare } from '../../journey/local-quiz/expedition/itinerary.js';
import { build as market } from '../../journey/local-quiz/expedition/market.js';
import { build as museum } from '../../journey/local-quiz/expedition/museum.js';
import { build as library } from '../../journey/local-quiz/expedition/library.js';
import { build as park } from '../../journey/local-quiz/expedition/park.js';
import { build as forest } from '../../journey/local-quiz/expedition/forest.js';
import { build as attraction } from '../../journey/local-quiz/expedition/attraction.js';
import { build as heritage } from '../../journey/local-quiz/expedition/heritage.js';

const builders = { market, museum, library, park, forest, attraction, heritage };
export const districts = {
  jeonju: '전북 전주시', gunsan: '전북 군산시', jeongeup: '전북 정읍시',
  mokpo: '전남 목포시', naju: '전남 나주시', haenam: '전남 해남군',
  suncheon: '전남 순천시', wando: '전남 완도군', jindo: '전남 진도군',
  yeosu: '전남 여수시', yeonggwang: '전남 영광군',
};

export async function loadSources(signal, read = load) {
  const files = [];
  for (const id of ['jb', 'jn']) {
    for (const extra of [false, true]) {
      signal.throwIfAborted();
      const rows = await read(id, { extra, signal });
      files.push(...rows);
    }
  }
  signal.throwIfAborted();
  return { files, index: indexPlaces(files) };
}

export function leads(sources, town, seed, en) {
  const rows = sources.index.get(districts[town]) || [];
  const list = [];
  for (const place of rows) {
    if (!place.row) continue;
    const story = prepare(place, builders, sources.files, seed, en);
    if (!story) continue;
    const row = place.row;
    list.push({ key: story.key, reference: row, town, kind: story.kind, name: row[en ? 3 : 2], note: row[en ? 5 : 4],
      source: row[6], cards: story.cards, minutes: 10 + 5 * story.cards.length });
  }
  return list;
}
