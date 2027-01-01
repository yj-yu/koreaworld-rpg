// 119 근무(번들 밖, jobs/duty.js가 부른다): 구급대원은 구급차, 소방관은 소방차를 몰고 나간다.
// 신고는 차를 몰면 들어오던 119 출동(carjack/carjack.js stepEm) 그대로다. 여기서는 출근과 옷, 근무 칸의 안내와 건수를 맡는다. 두 번 만들지 않는다.
import { medic, firefighter } from './wear.js';
import { ROLES } from './roles.js';
const G = () => globalThis.__game;

export function create(c, D, role) {
  const { st } = c, R = ROLES[role], done = () => G()?.quests?.state?.jobsDone?.[role] || 0, won = () => G()?.quests?.state?.won || 0; let told = '', n = done(), purse = won();
  const call = () => { const e = st.em119; return e && e.kind === role ? e : null; };
  function rest() {
    const e = call(); if (e) { const to = e.onboard ? e.h : e; return { name: e.dest?.label || R.name, line: e.line || '', x: to.x, z: to.z }; }
    return { name: D.unit || R.name, line: st.mode === 'drive' && G()?.fleet?.currentId === R.car ? D.count ? `처리 ${D.count}건, 신고를 기다리는 중` : '신고를 기다리는 중' : role === 'amb' ? '구급차에 타면 신고를 받습니다' : '소방차에 타면 신고를 받습니다' };
  }
  return {
    wear: role === 'amb' ? medic : firefighter, rest,
    step() {
      const k = done(); if (k > n) { D.tally(k - n, Math.max(0, won() - purse)); n = k; } else n = k; purse = won();
      const m = rest(), s = [m.name, m.line, m.x | 0, m.z | 0].join('|'); if (s !== told) { told = s; D.show(m); }
    },
  };
}
