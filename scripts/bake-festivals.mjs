// 지역 축제 달력 데이터 굽기 (public/journey/festival-data.js)
// 원본: public/data/news/korea.json 의 fest(장소 위경도, 기간 d [MMDD, MMDD] 또는 dow+nth 규칙). 뉴스 앱(public/news/news.js)이 쓰는 같은 목록.
// korea.json about: 축제 기간은 해마다 열리는 대략의 시기(추정). 여기서는 행사 고유 이름 대신 '장소 + 주제' 일반 이름으로 보여 줌(아래 GENERIC).
// 사용: node scripts/bake-festivals.mjs [--check]
import { readFileSync, writeFileSync } from 'node:fs';

const root = new URL('../', import.meta.url);
const KR = JSON.parse(readFileSync(new URL('public/data/news/korea.json', root), 'utf8'));
const OUT = new URL('public/journey/festival-data.js', root);
// id → 일반 이름(장소 + 주제). 철자, 상표, 후원 이름 없음
const GENERIC = {
  'hwacheon-ice': '화천 얼음 낚시 축제', 'taebaek-snow': '태백 눈 축제', 'jinhae-blossom': '진해 벚꽃 축제', 'hampyeong-butterfly': '함평 나비 축제',
  'jeonju-film': '전주 영화 축제', 'pohang-light': '포항 불빛 축제', 'gangneung-dano': '강릉 단오 축제', 'daegu-chimaek': '대구 여름 먹거리 축제',
  'boryeong-mud': '보령 갯벌 진흙 축제', 'daejeon-0si': '대전 여름 밤 거리 축제', 'andong-mask': '안동 탈춤 축제', 'jinju-lantern': '진주 유등 축제',
  'busan-film': '부산 영화 축제', 'suwon-hwaseong': '수원 성곽 문화 축제', 'busan-fireworks': '부산 바다 불꽃 축제',
  'sunrise-gyeongpo': '강릉 경포 해맞이 축제', 'sunrise-jeongdongjin': '강릉 정동진 해맞이 축제', 'sunrise-homigot': '포항 호미곶 해맞이 축제',
  'sunrise-ganjeolgot': '울산 간절곶 해맞이 축제', 'sunrise-haeundae': '부산 해운대 해맞이 축제', 'sunrise-seongsan': '제주 성산 해맞이 축제',
  'sunrise-achasan': '서울 아차산 해맞이 축제', 'bell-busan': '부산 제야 타종 축제', 'bell-daegu': '대구 제야 타종 축제', 'bell-gwangju': '광주 제야 타종 축제',
  'gyeongju-blossom': '경주 보문호 벚꽃 축제', 'hadong-blossom': '하동 화개 벚꽃 축제',
};
if (!Array.isArray(KR.fest) || !KR.fest.length) throw Error('korea.json fest missing');
const fests = KR.fest.map(f => {
  const name = GENERIC[f.id];
  if (!name) throw Error('no generic name for ' + f.id);
  if (!f.d && !(f.dow && f.nth)) throw Error('no window for ' + f.id);
  return [f.id, name, f.e, f.at[0], f.at[1], f.d || null, f.dow && f.nth ? [f.dow, f.nth] : null, ...(f.byYear ? [f.byYear] : [])];
});
for (const id of Object.keys(GENERIC)) if (!KR.fest.some(f => f.id === id)) throw Error('stale generic name ' + id);

const body = `// 자동 생성: node scripts/bake-festivals.mjs (손으로 고치지 말 것)
// 원본: public/data/news/korea.json fest (축제 기간은 해마다 열리는 대략의 시기, 추정). 이름은 장소 + 주제 일반 이름
// fests: [id, 일반 이름, 아이콘, 위도, 경도, 기간 [MMDD 시작, MMDD 끝] 또는 null, [요일 목록, [몇째 주, 'MM']] 또는 null]
export const FEST_DATA = ${JSON.stringify({ version: 1, estimated: true, source: 'public/data/news/korea.json fest', fests })};
`;
if (process.argv.includes('--check')) {
  let cur = ''; try { cur = readFileSync(OUT, 'utf8'); } catch {}
  if (cur !== body) { console.error('festival-data.js 가 굽기 결과와 다름: node scripts/bake-festivals.mjs'); process.exit(1); }
  console.log(`festival-data.js OK (${fests.length} festivals)`);
} else {
  writeFileSync(OUT, body);
  console.log(fests.map(f => f[1]).join(', '));
}
