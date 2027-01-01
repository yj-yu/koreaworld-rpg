// 지방 말씨 인사 (DOM 없음, node 테스트 가능): 경상,전라,충청 지방 도시에서 시민 인사에 가벼운 그 고장 말씨 한 줄과 영어 풀이.
// 손으로 쓴 짧은 존댓말 인사만(환영, 반가움, 날씨, 구경, 배웅). 놀림,흉내,비하 없음, 말씨는 대략(실제 말은 동네,사람마다 다름).
// 지역: korea-stream detectRegion 의 sido(korea-atlas.json regions 첫 칸: 부산, 경남, 전북 ...). 서울,경기,인천,강원,제주는 말씨 줄 없음
export const DIALECT_OF = { 부산: 'gs', 대구: 'gs', 울산: 'gs', 경북: 'gs', 경남: 'gs', 광주: 'jl', 전북: 'jl', 전남: 'jl', 대전: 'cc', 세종: 'cc', 충북: 'cc', 충남: 'cc' };
// [말씨 한 줄, 영어 풀이]. 줄마다 쉼표 없이(영어 화면 i18n 이 ', ' 로 나누어 찾음)
export const DIALECTS = {
  gs: { ko: '경상 말씨', en: 'Gyeongsang', lines: [
    ['어서 오이소', 'Welcome, come on in'],
    ['반갑습니데이', 'Nice to meet you'],
    ['오늘 날씨 좋지예?', 'Lovely weather today, isn\'t it?'],
    ['천천히 둘러보이소', 'Take your time and look around'],
    ['조심히 가이소', 'Take care on your way'],
  ] },
  jl: { ko: '전라 말씨', en: 'Jeolla', lines: [
    ['어서 오씨요', 'Welcome, come on in'],
    ['반가워라우', 'Nice to see you'],
    ['날이 참 좋지라?', 'Lovely day, isn\'t it?'],
    ['천천히 구경하씨요', 'Take your time and look around'],
    ['살펴 가씨요', 'Take care on your way'],
  ] },
  cc: { ko: '충청 말씨', en: 'Chungcheong', lines: [
    ['어서 오세유', 'Welcome, come on in'],
    ['반가워유', 'Nice to meet you'],
    ['날씨 좋쥬?', 'Nice weather, isn\'t it?'],
    ['천천히 둘러보세유', 'Take your time and look around'],
    ['살펴 가세유', 'Take care on your way'],
  ] },
};
export const dialectFor = sido => (sido && DIALECTS[DIALECT_OF[sido]]) || null;
// 시민마다 늘 같은 한 줄(seed: 시민 해시 정수)
export const lineFor = (dia, seed) => dia.lines[((seed | 0) % dia.lines.length + dia.lines.length) % dia.lines.length];
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
// 대화창 인사 위 한 줄: 말씨(번역 안 함, translate="no")와 영어 풀이(늘 보임)
export function dialectHtml(dia, seed) {
  const [ko, en] = lineFor(dia, seed);
  return `<div class="npc-dia"><span class="npc-dia-ko" translate="no" lang="ko">🗣️ ${esc(ko)}</span> <small class="npc-dia-en" lang="en">${esc(dia.en)} flavour: "${esc(en)}"</small></div>`;
}
export const DIALECT_CSS = '.npc-dia{margin:0 0 3px;line-height:1.35}.npc-dia-ko{font-weight:700}.npc-dia-en{display:block;opacity:.75;font-size:11.5px}';
