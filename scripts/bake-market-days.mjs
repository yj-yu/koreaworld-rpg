// 오일장(닷새마다 서는 장) 데이터 굽기 (public/journey/market-data.js)
// 원본: public/data/news/korea.json 의 o5(장소, 시도, 위경도, 장날 끝자리)와 mkt.h(장 서는 시각). 뉴스 앱(public/news/news.js)이 쓰는 같은 목록.
// korea.json about: 장소와 장날 끝자리는 실제(헤럴드K 2025-01-24 장날별 목록). 위치와 시각은 근사(추정)라 estimated: true 로 표시.
// 사용: node scripts/bake-market-days.mjs [--check]
import { readFileSync, writeFileSync } from 'node:fs';

const root = new URL('../', import.meta.url);
const KR = JSON.parse(readFileSync(new URL('public/data/news/korea.json', root), 'utf8'));
const OUT = new URL('public/journey/market-data.js', root);
if (!Array.isArray(KR.o5) || !KR.o5.length || !Array.isArray(KR.mkt?.h)) throw Error('korea.json o5 / mkt.h missing');
const markets = KR.o5.map(([name, sd, la, lo, ds]) => {
  if (typeof name !== 'string' || !(ds.length === 2 && (ds[1] - ds[0] + 10) % 10 === 5)) throw Error('bad o5 row ' + name);
  return [name, sd, la, lo, ds];
});

const body = `// 자동 생성: node scripts/bake-market-days.mjs (손으로 고치지 말 것)
// 원본: public/data/news/korea.json o5, mkt.h. 장소와 장날 끝자리는 실제(헤럴드K 2025-01-24 장날별 목록), 위치와 시각은 근사(추정)
// markets: [이름, 시도, 위도, 경도, [장날 끝자리 둘]], hours: [여는 시, 닫는 시]
export const MARKET_DATA = ${JSON.stringify({ version: 1, estimated: true, source: 'public/data/news/korea.json o5 (Herald K 2025-01-24 list)', hours: KR.mkt.h, markets })};
`;
if (process.argv.includes('--check')) {
  let cur = ''; try { cur = readFileSync(OUT, 'utf8'); } catch {}
  if (cur !== body) { console.error('market-data.js 가 굽기 결과와 다름: node scripts/bake-market-days.mjs'); process.exit(1); }
  console.log(`market-data.js OK (${markets.length} markets)`);
} else {
  writeFileSync(OUT, body);
  console.log(markets.map(m => `${m[0]} ${m[4].join(',')}`).join(', '));
}
