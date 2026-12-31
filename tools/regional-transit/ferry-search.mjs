// Build the local bus search vocabulary from island journey calls. The
// names below are search terms, not additional routes or berth positions.
import { readFileSync, writeFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
import { piers } from '../../public/journey/islands/piers.js';
import { edges } from '../../public/journey/islands/network.js';

const labels = {
  yeoseok: '개도 여석 gaedo yeoseok', dsongdo: '돌산송도 songdo', wolho: '월호도 wolhodo',
  janggo: '장고도 janggodo', gaui: '가의도 gauido', sadong: '울릉도 사동항 ulleungdo sadong',
  jeo: '울릉도 저동항 ulleungdo jeodong', deok: '덕적도 deokjeokdo',
  jangbong: '장봉도 jangbongdo', somae: '소매물도 somaemuldo', dang: '매물도 당금항 maemuldo',
  dumi: '두미도 dumido', saryang: '사량도 금평항 saryangdo', yokji: '욕지도 yokjido',
  mokpo: '목포 mokpo', wando: '완도 wando', chuja: '추자도 신양항 chujado',
  nok: '녹동항 nokdong', jeju: '제주 제주도 jeju jejudo', udo: '우도 천진항 udo cheonjin',
  udo2: '우도 하우목동항 udo haumokdong', mara: '마라도 marado', chang: '조도 창유항 jodo',
  docho: '도초도 dochodo', hong: '홍도 hongdo', cheong: '청산도 도청항 cheongsando',
  songi: '송이도 songido', nak: '하낙월도 hanagwoldo', geo: '거문도 geomundo',
  jedo: '제도 jedo', sonjuk: '손죽도 sonjukdo', yeocheon: '금오도 여천항 geumodo',
  mukho: '묵호항 mukho', pohang: '포항 pohang', gang: '강릉 gangneung'
};

// Only these surveyed terminals correspond to a differently named meeting
// point. Proximity alone is insufficient for ports with multiple operators.
const terminals = new Map([
  ['동해 묵호항 여객선선착장', 'mukho'], ['강릉항 여객선 유람선선착장', 'gang'],
  ['통영항 여객유람선터미널', 'tong'], ['제주항 연안여객터미널', 'jeju'],
  ['목포항 연안여객터미널', 'mokpo'], ['완도항 연안여객터미널', 'wando'],
  ['울릉항여객선터미널', 'sadong']
]);
for (const [key, pier] of Object.entries(piers)) terminals.set(pier.name, key);

export function pierFor([kind, name, lat, lon]) {
  if (kind !== 'port') return;
  const key = terminals.get(name);
  const p = piers[key];
  if (p && Math.hypot((lat - p.lat) * 110950, (lon - p.lon) * 88237.38064104556) <= 350) return key;
}

export function terms(key) {
  const names = new Set();
  for (const { to, land } of edges(key)) {
    if (land) continue;
    names.add(piers[to].name.replaceAll(' ', ''));
    if (labels[to]) for (const term of labels[to].split(' ')) names.add(term);
  }
  return [...names];
}

export function compile(regions) {
  const rows = new Map();
  for (const pack of regions) for (const hub of pack.hubs || []) {
    const key = pierFor(hub);
    if (!key) continue;
    const id = hub[4];
    const values = terms(key);
    if (!values.length || !Number.isSafeInteger(id)) throw Error('Invalid ferry hub ' + key);
    if (values.some(value => !/^[가-힣a-z]+$/.test(value))) throw Error('Invalid search term ' + key);
    const line = `    case ${id}: return /^(?:${values.join('|')})$/.test(token);`;
    if (rows.has(id) && rows.get(id) !== line) throw Error('Ambiguous ferry hub ' + id);
    rows.set(id, line);
  }
  return [...rows.values()].sort().join('\n');
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const load = id => JSON.parse(readFileSync(new URL('../../public/data/regional-transit/' + id + '.json', import.meta.url)));
  const file = new URL('../../public/phone/transit/directory.js', import.meta.url);
  const text = readFileSync(file, 'utf8');
  const rows = compile(load('index').regions.map(r => load(r.id)));
  const block = /(switch \(id\) \{\n)[\s\S]*?(\n    default: return false;)/;
  if (!block.test(text)) throw Error('Missing ferry search switch');
  writeFileSync(file, text.replace(block, '$1' + rows + '$2'));
}
