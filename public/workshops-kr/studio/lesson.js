// A compressed practice firing. Shapes and scoring are game targets, not museum specifications.
// Keep the real hours and temperatures in one place with the outdoor kilns.
import { KILNS } from '../fire/firing.js';

export const halls = [
  { name: '경기도자박물관', ware: 'white', title: '백자 찻잔', shape: [34, 44, 51, 45], colour: '#e4e6df', ink: '#28486e' },
  { name: '고려청자박물관', ware: 'celadon', title: '청자 매병', shape: [23, 35, 13, 87], colour: '#83b7a3', ink: '#254e4d' },
  { name: '양구백자박물관', ware: 'white', title: '백자 달항아리', shape: [25, 49, 23, 78], colour: '#faf1d8', ink: '#827966' },
  { name: '김해분청도자박물관', ware: 'buncheong', title: '분청사기 사발', shape: [21, 46, 57, 38], colour: '#978d78', ink: '#fff3d8' },
  { name: '울산옹기박물관', ware: 'onggi', title: '옹기 항아리', shape: [32, 53, 39, 72], colour: '#8e5438', ink: '#edc799' },
];

export const tools = ['굽 너비', '몸통 너비', '입구 너비', '그릇 높이'];
export const patterns = ['무늬 없이', '두 줄 띠', '물결무늬', '꽃무늬'];
export const limits = [[15, 40], [30, 60], [10, 60], [30, 90]];
export const initial = () => [30, 40, 35, 60];
export const hallFor = place => halls.find(h => h.name === place.name && h.ware === place.ware);
export const schedule = hall => KILNS[hall.ware === 'onggi' ? 'onggi' : 'kiln'].steps;

export function fit(hall, shape) {
  const gaps = shape.map((n, i) => n - hall.shape[i]);
  const worst = gaps.reduce((a, d, i) => Math.abs(d) > Math.abs(gaps[a]) ? i : a, 0);
  return { worst, high: gaps[worst] > 0, ready: Math.abs(gaps[worst]) <= 4 };
}

// Each turn represents the time to the next mark. The three fuel choices vary
// with the interval. A mistake can be corrected before beginning the next one.
export function turn(hall, step) {
  const marks = schedule(hall);
  const [hour, start] = marks[step];
  const [end, goal] = marks[step + 1];
  const delta = goal - start;
  const offset = Math.max(10, Math.round(delta / 30) * 10);
  const rank = (step + halls.indexOf(hall)) % 3;
  return { hour, start, end, goal, options: [0, 1, 2].map(i => delta + (i - rank) * offset) };
}

export function pieceAt(kept, hall) {
  const piece = kept[hall.name]?.vessel;
  if (!piece || !Array.isArray(piece.shape) || piece.shape.length !== limits.length) return null;
  if (!limits.every(([lo, hi], i) => Number.isInteger(piece.shape[i]) && piece.shape[i] >= lo && piece.shape[i] <= hi)) return null;
  if (!Number.isInteger(piece.pattern) || piece.pattern < 0 || piece.pattern >= patterns.length) return null;
  return piece;
}

export function collect(kept, hall, shape, pattern, clean) {
  if (!fit(hall, shape).ready) return false;
  const old = pieceAt(kept, hall);
  const next = { shape: [...shape], pattern, clean: clean || old?.clean === true };
  if (!pieceAt({ [hall.name]: { vessel: next } }, hall)) return false;
  (kept[hall.name] ||= {}).vessel = next;
  return true;
}
