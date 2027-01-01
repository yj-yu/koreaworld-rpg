import { filter } from './search.js';

export const source = new URL('../../../data/desk-services.json', import.meta.url);
const limit = 16384;

// Preserve the bit order of desk_support.py.
const labels = [
  ['휠체어 대여', 'Wheelchair loan'],
  ['유모차 대여', 'Stroller loan'],
  ['수유실', 'Nursing room'],
  ['전동휠체어 충전', 'Powered wheelchair charging'],
  ['점자 안내 자료', 'Braille materials'],
  ['돋보기안경', 'Reading glasses'],
  ['개방화장실', 'Public toilet'],
  ['물품보관함', 'Lockers'],
  ['짐 보관', 'Luggage storage'],
  ['휴대기기 충전', 'Device charging'],
  ['와이파이', 'Wi-Fi'],
  ['문화관광 해설 안내', 'Cultural guide information'],
  ['통역 서비스', 'Interpreting'],
  ['관광통역 예약', 'Tourist interpreting by reservation'],
  ['동행해설 예약', 'Guided visits by reservation'],
  ['목발 대여', 'Crutch loan'],
];
const clean = s => s.normalize('NFC').toLowerCase().replace(/\s/g, '');
const street = /^(?:[가-힣]{1,9}[읍면] )?[가-힣0-9.]{1,30}(?:로|길) [1-9]\d{0,4}(?:-\d{1,4})?$/;

export function attach(data, extra) {
  if (!/^[a-f0-9]{20}$/.test(data.services) || extra?.revision !== data.services ||
      !Array.isArray(extra.items) || extra.items.length > data.rows.length) {
    throw Error('Desk edition mismatch');
  }
  const map = new Map();
  let previous = -1;
  for (const item of extra.items) {
    if (!Array.isArray(item) || item.length !== 3) throw Error('Unexpected desk attachment');
    const [index, address, mask] = item;
    const row = data.rows[index];
    if (!Number.isSafeInteger(index) || index <= previous || !row || row[4] < '2025-01-01' ||
        typeof address !== 'string' || address.length > 64 || (address && !street.test(address)) ||
        !Number.isInteger(mask) || mask < 0 || mask >= 1 << labels.length || (!address && !mask)) {
      throw Error('Invalid desk services');
    }
    map.set(row, item);
    previous = index;
  }
  return map;
}

export async function loadServices(data, signal) {
  const res = await fetch(source, { signal });
  if (res.status !== 200 || !res.body || Number(res.headers.get('content-length')) > limit) {
    await res.body?.cancel();
    throw Error('Unavailable');
  }
  const reader = res.body.getReader(), buffer = new Uint8Array(limit);
  let n = 0;
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    if (value.byteLength > limit - n) {
      await reader.cancel();
      throw Error('Limit');
    }
    buffer.set(value, n);
    n += value.byteLength;
  }
  if (signal.aborted) throw Error('Aborted');
  const text = new TextDecoder('utf-8', { fatal: true }).decode(buffer.subarray(0, n));
  return attach(data, JSON.parse(text));
}

export function results(data, ranked, search, translate, map) {
  const choose = hit => !search.service || !!(map.get(hit.row)?.[2] & search.service);
  const existing = filter(data, ranked, search, translate);
  if (existing.length || !search.query) return search.service ? existing.filter(choose) : existing;
  const text = clean(search.query);
  const latin = /[a-z]/.test(text);
  const building = text.match(/[0-9]+(?:-[0-9]+)?$/)?.[0];
  if (!building && !latin && !/[길로]$/.test(text)) return [];
  // Match complete roads or complete building numbers. Keep 1-1 distinct from 11.
  return filter(data, ranked, { ...search, query: '' }, translate).filter(hit => {
    if (!choose(hit)) return false;
    const address = map.get(hit.row)?.[1];
    if (!address) return false;
    if (building && !address.endsWith(' ' + building)) return false;
    const road = address.split(' ').slice(-2);
    if (!building) return clean(road[0]) === text || (latin && clean(translate(road[0])) === text);
    const district = data.districts[hit.row[0]];
    const forms = [address, road.join(' '), district + ' ' + address,
      district.split(' ').slice(1).join(' ') + ' ' + address];
    return forms.some(v => clean(v) === text || (latin && clean(translate(v)) === text));
  });
}

export function controls(ui, field, search, draw) {
  const { el, t, body } = ui;
  const selector = el('select', '', field, body);
  selector.setAttribute('aria-label', t('안내소 부가서비스', 'Centre services'));
  el('option', t('서비스 전체', 'Any service'), '', selector).value = '0';
  labels.forEach(([ko, en], i) => { el('option', t(ko, en), '', selector).value = String(1 << i); });
  selector.value = String(search.service || 0);
  selector.onchange = () => {
    if (!body.contains(selector)) return;
    search.service = Number(selector.value);
    draw(0);
  };
}

export function describe(ui, hit, map, place) {
  const { note, t } = ui;
  const item = map.get(hit.row);
  if (!item) return;
  const [, address, mask] = item;
  if (address) note(t('등록 도로명 주소 ', 'Registered street address ') + place(address));
  if (mask) note(labels.filter((_, i) => mask & (1 << i)).map(pair => t(...pair)).join(' / '));
  note(t('기준일 당시의 등록 정보입니다. 현재 이용 가능 여부와 접근 경로는 확인되지 않았습니다.',
    'As registered on the date shown. Current availability and accessible routes are unconfirmed.'));
}
