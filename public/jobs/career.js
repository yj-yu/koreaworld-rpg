// 직업이 열리는 길(번들 밖, DOM 없음, tests/job-career.mjs): 배달과 택시에서 시작해 직접 마친 일의 수(경력)를 채우고 자격 시험에 붙으면 다음 직업이 열린다.
// 순서와 자격 이름은 실제 면허와 채용 요건에서 왔다. 경력 횟수는 몇 년을 몇 시간으로 줄인 추정이고, 학교와 수련, 체력 시험은 뺐다(단순화).
//   구난차와 대형 면허는 보통면허를 딴 지 1년 뒤(도로교통법), 고속철도차량 면허는 다른 철도차량 운전 3년 뒤(철도안전법 시행규칙), 구급 경력채용은 응급구조사 1급이나 간호사로 2년,
//   사업용 조종사(헬리콥터) 150시간, 운송용 조종사(비행기) 1,500시간(항공안전법 시행규칙 별표 4), 전문의는 인턴 1년과 레지던트 4년(전문의 수련 규정).
//   실제로는 헬리콥터를 거쳐 여객기 기장이 되는 사람은 드물다. 게임에 비행 경력을 쌓을 다른 직업이 없어 이렇게 이었다.
// 보수는 여기서 정하지 않는다.
//
//   career = { bus: 붙은 시각(ms), police: 1 }   일 횟수처럼 신의 것(quests.v1). 1은 이 규칙이 생기기 전부터 하던 직업
import { ROLES, roleOf } from './roles.js';

const DRIVE = ['taxi', 'street', 'delivery'];
/** n 채울 횟수, of 세는 일(없으면 모든 일), what 그 일의 이름, go 그 일을 시작하는 직업, after 먼저 열려 있어야 하는 직업, lic 시험, real 실제 요건 */
export const RULES = {
  football: { n: 0, what: '아무 일', lic: '프로축구 입단 테스트', real: '축구 규칙 4문제 중 3문제를 맞히면 입단할 수 있어요. 게임용 테스트예요.' },
  baseball: { n: 0, what: '아무 일', lic: '프로야구 입단 테스트', real: '야구 규칙 4문제 중 3문제를 맞히면 입단할 수 있어요. 게임용 테스트예요.' },
  fish: { n: 5, what: '아무 일', go: 'taxi', lic: '어선 안전조업 시험', real: '어선 선장은 해마다 안전조업교육을 4시간 받아요' },
  snow: { n: 6, of: DRIVE, what: '택시나 배달', go: 'taxi', lic: '제설 작업 실무 시험', real: '차도에서는 제설차를 몰고 보도에서는 눈삽을 밀어요' },
  aquaculture: { n: 6, of: ['fish'], what: '어부', go: 'fish', after: 'fish', lic: '양식장 안전관리 시험', real: '양식장 작업자는 수질과 사료를 확인하고 안전수칙을 지켜요' },
  sanitation: { n: 6, of: DRIVE, what: '택시나 배달', go: 'taxi', lic: '야간 수거 실무 시험', real: '수거차를 세우고 내려서 길가의 봉투를 뒤쪽 적재대에 실어요' },
  tow: { n: 8, of: DRIVE, what: '택시나 배달', go: 'taxi', lic: '구난차 면허 시험', real: '구난차 면허는 보통면허를 딴 지 1년이 지나야 딸 수 있어요' },
  bus: { n: 10, of: ['taxi', 'street'], what: '택시', go: 'taxi', lic: '버스운전 자격시험', real: '1종 대형면허와 버스운전 자격이 있어야 해요' },
  amb: { n: 15, what: '아무 일', go: 'taxi', lic: '응급구조사 시험', real: '구급 경력채용은 응급구조사 1급이나 간호사로 2년 넘게 일한 사람을 뽑아요' },
  police: { n: 20, what: '아무 일', go: 'taxi', lic: '순경 채용시험', real: '1종 보통면허가 있어야 하고 헌법, 형사법, 경찰학과 체력 시험을 봐요' },
  fire: { n: 20, what: '아무 일', go: 'taxi', lic: '소방공무원 채용시험', real: '소방학개론, 소방관계법규, 행정법과 체력 시험을 봐요' },
  metro: { n: 10, of: ['bus'], what: '버스 운행', go: 'bus', after: 'bus', lic: '제2종 전기차량 면허 시험', real: '전동차는 제2종 전기차량 운전면허로 몰아요' },
  doctor: { n: 40, of: ['amb'], what: '구급 출동', go: 'amb', after: 'amb', lic: '전문의 자격시험', real: '의사 면허를 딴 뒤 인턴 1년과 레지던트 4년을 거쳐요' },
  ktx: { n: 25, of: ['metro'], what: '지하철 운행', go: 'metro', after: 'metro', lic: '고속철도차량 면허 시험', real: '다른 열차를 3년 넘게 몬 사람만 시험을 볼 수 있어요' },
  air: { n: 40, what: '아무 일', go: 'taxi', lic: '사업용 조종사(헬리콥터) 시험', real: '사업용 조종사는 헬리콥터를 150시간 넘게 몰아야 해요' },
  pilot: { n: 15, of: ['air'], what: '응급헬기 비행', go: 'air', after: 'air', lic: '운송용 조종사 시험', real: '여객기 기장은 비행 경력이 1,500시간을 넘어야 해요' },
};
/** 화면에 놓는 차례: 처음부터 열린 일, 그다음 먼저 닿는 직업 */
export const ORDER = ['taxi', 'delivery', ...Object.keys(RULES)];
export const nameOf = k => ROLES[k]?.name || k;

/** 저장에서 읽은 자격. 이 규칙이 생기기 전의 저장이면 한 번이라도 마친 직업을 모두 열어 둔다 */
export function read(saved, jobsDone) {
  const out = {}; if (saved && typeof saved === 'object') { for (const k in RULES) if (saved[k] > 0) out[k] = saved[k]; return out; }
  for (const k in RULES) if (jobsDone?.[k] > 0) out[k] = 1;
  return out;
}
/**
 * 직업 하나의 형편. me: { career, count(kind) 직접 마친 횟수, kinds 모든 일의 종류, job 깃든 시민의 직업 이름 }
 * -> { open, own 그 시민의 직업이라 열림, have, n, left, ready 시험을 볼 수 있음, wait 먼저 열어야 하는 직업 }
 */
export function look(k, me) {
  const R = RULES[k]; if (!R) return { open: true, left: 0 };
  const have = Math.min(R.n, (R.of || me.kinds).reduce((a, x) => a + me.count(x), 0)), left = R.n - have;
  const own = !!me.job && roleOf(me.job) === k, wait = R.after && !me.career[R.after] ? R.after : '';
  return { open: own || !!me.career[k], own, have, n: R.n, left, wait, ready: !left && !wait };
}
/** 일 하나를 마친 뒤 알릴 것: 이 일로 채우는 직업 가운데 가장 가까운 하나. ready면 시험을 볼 수 있다 */
export function near(kind, me) {
  let best = null; for (const k in RULES) {
    const R = RULES[k]; if (!R.n || R.of && !R.of.includes(kind)) continue;
    const s = look(k, me); if (s.open || s.wait) continue;
    if (!best || s.left < best.left) best = { k, ...s };
  }
  return best;
}
