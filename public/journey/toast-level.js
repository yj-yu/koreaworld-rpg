// 여정 알림 정도 (DOM 없음, node 테스트 가능): 'all' 모두 | 'quiet' 도장,보상 알림만 | 'off' 저절로 뜨는 여정 알림 모두 끔.
// 저절로 뜨는 것(0.5 s 폴, 도시 판정 tick, 그 안에서 걸어 둔 타이머)만 거름. 내가 누른 버튼의 대답(복사했어요, 지도에 표시 등)은 늘 보임.
// 보상은 그대로 받음(알림만 숨김). 저장: localStorage 'koreaJourneyToasts'(여정 기록과 따로, 저장 코드에 안 들어감)
export const TOAST_KEY = 'koreaJourneyToasts', LEVELS = ['all', 'quiet', 'off'];
// 도장,보상 알림: '+15 XP' 같은 보상 표시가 있거나 완성 표(🏆 🏅 🥇)로 시작, 또는 보상 표시 없는 진행 도장 세 가지(역 수집, 시티 투어 정류장 도착, 광역시 기차 순례 오늘 진행)
export const isReward = m => /\+\d[\d,]* XP/.test(m) || /^(🏆|🏅|🥇)/u.test(m) || /^🚇 역 수집: /u.test(m) || /^🚄 광역시 기차 순례: /u.test(m) || /^🚌 .+ 시티 투어 \d+\/\d+: /u.test(m) || /^🎁 (기념품|Souvenir): /u.test(m); // 22차: 순간이동 뒤 미뤄 받은 첫 도착 기념품
export function allow(level, msg, ambient) {
  if (!ambient || level === 'all') return true;
  if (level === 'quiet') return isReward(String(msg));
  return false;
}
export function readLevel(store = globalThis.localStorage) {
  let v = null; try { v = store?.getItem(TOAST_KEY); } catch {}
  return LEVELS.includes(v) ? v : globalThis.__koopMsg?.journey || 'all'; // 따로 고르지 않았으면 설정의 메시지 받는 정도(ui/messages.js)
}
export function writeLevel(v, store = globalThis.localStorage) {
  if (!LEVELS.includes(v)) return false;
  try { store?.setItem(TOAST_KEY, v); } catch {}
  return true;
}
// 도시 첫 도착 장면(cine-core.js)은 도시마다 한 번이라 메시지 받는 정도가 보통이어도 보인다. 최소이거나 여정에서 따로 줄였으면 쉰다
export function sceneLevel(store = globalThis.localStorage) {
  const v = readLevel(store); let own = null; try { own = store?.getItem(TOAST_KEY); } catch {}
  return v === 'quiet' && !LEVELS.includes(own) ? 'all' : v;
}
