// One season is a three-shot series. Stamps are kept with the player's
// explorations, never the wallet of the citizen they currently control.
import { VISIT_SITES } from './visit-sites.js';
import { observe } from './visit-season.js';
import { gameDay } from '../../lib/game-day.js';

export const WALK = 'orchard-walk';
export const RANGE = 16;
const seasons = [['겨울', '봄', '여름', '가을'], ['Winter', 'Spring', 'Summer', 'Autumn']];
const count = VISIT_SITES.length;
const seasonOf = day => day < 59 || day >= 334 ? 0 : day < 151 ? 1 : day < 243 ? 2 : 3;
const label = (s, en) => seasons[Number(en)][s];

export function today() {
  const key = gameDay();
  return (Date.parse(key + 'T00:00:00Z') - Date.parse(key.slice(0, 4) + '-01-01T00:00:00Z')) / 86400000;
}

// Never accept places, rewards or prose from the save. Only reconstruct
// a prefix of the fixed walk per season. A corrupt entry cannot skip a stop.
export function album(rows) {
  const book = [[], [], [], []];
  if (!Array.isArray(rows)) return book;
  for (let i = 0; i < Math.min(rows.length, 4 * count); i++) {
    const row = rows[i];
    if (!Array.isArray(row) || row.length !== 2) continue;
    const [id, day] = row;
    if (!Number.isInteger(day) || day < 0 || day > 365) continue;
    const page = book[seasonOf(day)];
    if (page.length < count && VISIT_SITES[page.length].id === id) page.push([id, day]);
  }
  return book;
}

const albumSize = book => book.filter(page => page.length === count).length;

export function summary(rows, day, en) {
  const book = album(rows), season = seasonOf(day), page = book[season];
  const got = page.length === count;
  const name = en ? 'Seogwipo citrus walk' : '서귀포 감귤밭 산책';
  const title = name + ', ' + label(season, en) + ' ' + page.length + '/' + count;
  const stamps = labelList(book, en);
  let tip = en ? 'On the road, photograph three stops within 16 m. 250 XP each season.'
    : '길 위 세 곳에서 16m 안으로 다가가 촬영하세요. 계절마다 250 XP.';
  if (got) tip = en ? 'Series complete. Revisit for photos or return in a new season.'
    : '사진 세 장을 모았습니다. 다시 촬영하거나 다른 계절에 돌아오세요.';
  else if (page.length) tip = (en ? 'Next stop within 16 m: ' : '다음 촬영지 16m 이내에서 촬영, ') +
    (en ? VISIT_SITES[page.length].en : VISIT_SITES[page.length].name);
  const last = page.length && observe(VISIT_SITES[page.length - 1], page[page.length - 1][1], en);
  return { title, tip: [tip, last && last.title, stamps].filter(Boolean).join(', '), got };
}

function labelList(book, en) {
  if (!albumSize(book)) return '';
  const done = book.map((page, i) => page.length === count && label(i, en)).filter(Boolean);
  return (en ? 'Album ' : '계절 도장 ') + done.join(' / ');
}

function target(season, index, en) {
  const site = VISIT_SITES[index];
  const name = en ? site.en : site.name;
  return {
    id: WALK, season, index, x: site.x, z: site.z,
    targetName: name + ' ' + (index + 1) + '/' + count,
  };
}

export function begin(rows, day, en) {
  const season = seasonOf(day);
  const index = album(rows)[season].length % count;
  return target(season, index, en);
}

export function shoot(rows, mission, position, day, en) {
  const season = seasonOf(day), book = album(rows), page = book[season];
  const replay = page.length === count;
  const index = mission.index;
  if (mission.id !== WALK || !Number.isInteger(index) || index < 0 || index >= count ||
      season !== mission.season || (!replay && index !== page.length)) {
    return { resume: begin(rows, day, en), message: en ? 'Album changed. Follow the current marker.' : '앨범이 바뀌었습니다. 새 표시를 따라가세요.' };
  }
  const site = VISIT_SITES[index];
  const distance = Math.hypot(position.x - site.x, position.z - site.z);
  if (!(distance <= RANGE)) return { message: en ? 'Move within 16 m of the roadside marker.' : '길 위 촬영 지점에서 16m 안으로 다가가세요.' };
  const note = observe(site, day, en);
  if (!replay) page.push([site.id, day]);
  const done = index + 1 === count;
  const xp = done && !replay ? 250 : 0;
  const message = done ? [
    label(season, en) + (en ? ' series complete' : ' 사진 완성'),
    albumSize(book) + '/4', xp && '+' + xp + ' XP', note.detail,
  ].filter(Boolean).join(', ') : note.title + ', ' + note.detail;
  return { rows: book.flat(), xp, message, next: done ? null : target(season, index + 1, en) };
}
