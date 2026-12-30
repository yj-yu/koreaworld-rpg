// The notice board of a work with its figures, as they stand at the viewpoints of dams and weirs: drawn once, in Korean like every sign, and read out line by line
//   with the E key. The board is a plain one of our own. A figure that no source gives is left out.
const TYPES = { ecrd: '중심코어형 석괴댐', cfrd: '콘크리트 표면차수벽형 석괴댐', gravity: '콘크리트 중력식댐', arch: '아치형 콘크리트댐', composite: '콘크리트와 석괴 복합댐', weir: '다기능보', barrage: '배수갑문' };
const KINDS = { tainter: '테인터게이트', radial: '레이디얼게이트', lift: '리프트게이트', flap: '전도식 수문', sector: '라이징섹터 게이트' };

const number = v => String(v).replace(/\B(?=(\d{3})+(?!\d))/g, ',');

/** [[sentence, values], ...]: a sentence is a key of public/i18n/en.json with places for the values */
export function facts(work) {
  const out = [];
  const add = (key, values) => { if (Object.values(values).every(v => v !== undefined)) out.push([key, values]); };
  const { type, len, high, year, vol, crest, flood, full, limit, low } = work;
  const body = TYPES[type];
  if (type === 'barrage') add('방조제 길이 {a} m', { a: work.total && number(work.total) });
  else if (high) add('{t}, 높이 {h} m, 길이 {l} m', { t: body, h: high, l: number(len) });
  else add('{t}, 길이 {l} m', { t: body, l: number(len) });
  add('{y}년 준공', { y: year });
  add('총저수용량 {v}백만 m³', { v: vol && number(vol) });
  add('댐마루 해발 {e} m', { e: crest });
  add('계획홍수위 해발 {e} m', { e: flood });
  add(type === 'weir' ? '관리수위 해발 {e} m' : '상시만수위 해발 {e} m', { e: full });
  add('홍수기 제한수위 해발 {e} m', { e: limit });
  add('하한수위 해발 {e} m', { e: low });
  for (const { n, w, h, kind } of work.gates || []) {
    if (w && h) add('{k} {n}문, 폭 {w} m, 높이 {h} m', { k: KINDS[kind], n, w, h });
    else add('수문 {n}문', { n });
  }
  if (work.mw) add('수력발전 {p} MW', { p: number(work.mw) });
  if (work.kw) add('소수력발전 {p} kW', { p: number(work.kw) });
  return out;
}
export const fill = (key, values, say = s => s) => Object.entries(values).reduce((s, [k, v]) => s.replaceAll(`{${k}}`, typeof v === 'string' ? say(v) : v), say(key));

/** Draws the board on a canvas of 512 x 384 */
export function drawBoard(work, canvas) {
  canvas.width = 512;
  canvas.height = 384;
  const c = canvas.getContext('2d');
  c.fillStyle = '#f3f1e8';
  c.fillRect(0, 0, 512, 384);
  c.fillStyle = '#1d4f73';
  c.fillRect(0, 0, 512, 78);
  c.fillStyle = '#ffffff';
  c.textBaseline = 'middle';
  c.font = '700 40px sans-serif';
  c.fillText(work.name, 22, 41, 330);
  c.font = '500 24px sans-serif';
  c.textAlign = 'right';
  c.fillText(work.river, 490, 43, 130);
  c.textAlign = 'left';
  c.fillStyle = '#23313a';
  c.font = '500 23px sans-serif';
  const lines = facts(work).slice(0, 9);
  lines.forEach(([key, values], i) => c.fillText(fill(key, values), 22, 106 + i * 30.5, 468));
  return canvas;
}
