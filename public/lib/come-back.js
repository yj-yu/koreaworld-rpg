// WebGPU 화면이 멈춰 이 페이지로 넘어오거나 같은 페이지를 다시 연 사람을 있던 자리에서 이어 준다 (src/webgpu/guard.js가 자리를 남긴다).
const KEY = 'seoulworld-rpg.back.v1', LATE = 10 * 60e3;
export function take(store = sessionStorage, now = Date.now()) {
  let p = null;
  try { p = JSON.parse(store.getItem(KEY)); store.removeItem(KEY); } catch {}
  return p && Number.isFinite(p.x) && Number.isFinite(p.z) && now - p.at < LATE ? p : null;
}
const until = (ok, ms = 250) => new Promise(done => { const look = () => { const v = ok(); if (v) done(v); else setTimeout(look, ms); }; look(); });
export async function comeBack(place = take(), W = window) {
  if (!place) return false;
  W.__koopBack = place; // 시작 전에 다른 렌더러로 넘어가면 다시 남긴다 (src/webgpu/guard.js)
  const D = W.document, button = await until(() => { const b = D.getElementById('start'); return b && !b.disabled && W.__game?.st ? b : null; });
  button.click();
  // 시작 연출이 카메라를 잡고 있는 동안은 기다린다
  const G = await until(() => W.__game.worldFrames > 2 && D.getElementById('loading')?.style?.display === 'none' && W.__game);
  // 보던 방향부터 돌려놓는다. 땅을 받는 동안 사람이 돌린 시점은 건드리지 않는다
  for (const k of ['yaw', 'camYaw', 'camPitch']) if (Number.isFinite(place[k])) G.st[k] = place[k];
  if (await G.safeTeleport(place.x, place.z) === false) return false;
  G.toast(place.why === 'new' ? '🖥️ 새 그래픽으로 열었습니다. 메뉴, 설정에서 언제든 되돌릴 수 있습니다' : place.why === 'lite' ? '🪶 최저 화질로 열었습니다. 메뉴, 설정에서 언제든 바꿀 수 있습니다' : place.why === 'full' ? '🖥️ 고른 화질로 다시 열었습니다' : place.why === 'old' ? '🖥️ 지금 그래픽으로 열었습니다' : place.again ? '🖥️ 멈춘 화면을 되살려 있던 자리에서 이어서 합니다' : '🖥️ 새 그래픽이 멈춰서 기본 그래픽으로 이어서 합니다', true);
  return true;
}
