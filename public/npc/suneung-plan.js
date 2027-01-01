// 수능일 시민 하루(npc.js restSync): 관공서와 많은 기업이 10시 출근(교육부, 인사혁신처 협조 요청)이라 직장인의 아침을 한 시간 늦춘다.
// 일터(work) 칸이 10시 반 전에 시작하는 평일 계획만, 6.5~9.5시는 한 시간 뒤로, 5~6.5시는 5~7.5시로 늘이고 9.5~12시는 10.5~12시로
// 줄인다(경계만 옮겨 순서, 길이 0 안 생김). 일터 없는 계획은 그대로. 추정(수능일 출근 시각 분포 자료 없음).
export const SUNEUNG_PLAN = [[5, 5], [6.5, 7.5], [9.5, 10.5], [12, 12]];
export const suneungT = t => {
  const P = SUNEUNG_PLAN; if (t <= P[0][0] || t >= P[3][0]) return t;
  for (let i = 1; i < P.length; i++) if (t <= P[i][0]) { const [a, A] = P[i - 1], [b, B] = P[i]; return A + (t - a) * (B - A) / (b - a); }
  return t;
};
export function suneungPlan(plan) {
  if (!Array.isArray(plan) || !plan.some(s => s[3] === 'work' && s[0] < 10.5)) return plan;
  return plan.map(s => { const o = s.slice(); o[0] = Math.round(suneungT(s[0]) * 100) / 100; o[1] = Math.round(suneungT(s[1]) * 100) / 100; return o; });
}
