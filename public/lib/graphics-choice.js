// 메뉴, 설정의 "새 그래픽 (시험)"과, 이 기기에서 새 그래픽이 더 느릴 때 다음부터 지금 그래픽으로 여는 장치.
// 지금 그래픽의 평소 속도는 이 기기에만 적는다. 어디로도 보내지 않는다. 고른 뜻은 scripts/webgpu-page.mjs가 페이지를 열 때 읽는다.
export const WISH = 'seoulworld-rpg.graphics.v1', USUAL = 'seoulworld-rpg.graphics.usual.v1';
const FAILED = 'seoulworld-rpg.renderer.v1', BACK = 'seoulworld-rpg.back.v1', TAB = 'seoulworld-rpg.gl', WEEK = 7 * 864e5;
const SETTLE = 40, WINDOW = 30, RUNS = 3, KEEP = 12; // 시작하고 기다리는 초, 한 번 재는 초, 잇따라 느려야 하는 횟수, 남기는 횟수
const read = (s, k) => { try { return JSON.parse(s.getItem(k)); } catch { return null; } };
const write = (s, k, v) => { try { v == null ? s.removeItem(k) : s.setItem(k, JSON.stringify(v)); return true; } catch { return false; } };
const mid = (a, at = .5) => [...a].sort((x, y) => x - y)[Math.min(a.length - 1, Math.floor(a.length * at))];

// 평소보다 뚜렷하게 느린가. 붐비는 곳과 한산한 곳이 섞이므로 평소 가운데 느린 편과 견준다. 60 fps 가까이면 느린 것이 아니다.
export const slower = (now, usual) => usual?.length >= 2 ? now > Math.max(19, mid(usual, .75) * 1.2) : now > 40;

export function graphicsChoice(W = window) {
  const here = W.localStorage, tab = W.sessionStorage, page = () => W.document.querySelector('meta[name="koop-next"]')?.content;
  let seconds = 0, gaps = [], runs = 0, told = false;
  const isNew = () => !!W.__koopRenderer;
  return {
    isNew,
    // 이 배포에 새 그래픽이 들어 있고 기기에 WebGPU가 있을 때만 고를 수 있다.
    offered: () => !!W.navigator.gpu && (isNew() || !!page()),
    change() {
      const next = !isNew(), G = W.__game, p = G?.st?.pos;
      if (!write(here, WISH, next ? 'new' : 'old')) return false;
      if (next) { write(here, FAILED, null); write(tab, TAB, null); }
      if (p && Number.isFinite(p.x + p.z)) write(tab, BACK, { x: p.x, z: p.z, yaw: G.st.yaw, camYaw: G.st.camYaw, camPitch: G.st.camPitch, at: Date.now(), why: next ? 'new' : 'old' });
      const q = new URLSearchParams(W.location.search);
      for (const k of ['gl', 'gpu', 'tier', 'time']) q.delete(k);
      W.__koopGo?.(); // the player chose this in the settings (index.html)
      W.location.assign((next ? page() : W.__koopClassic || './') + (q.size ? '?' + q : '') + W.location.hash);
      return true;
    },
    // 놀이 중 1초마다. gap은 그 1초의 보통 프레임 간격(ms)이고, 가려졌거나 일부러 늦춘 동안은 0이다.
    // 새 그래픽이 평소보다 느리다고 처음 판단한 때에만 true. 놀던 페이지는 저절로 다시 불러오지 않는다.
    second(gap) {
      if (!(gap > 0) || ++seconds <= SETTLE || gaps.push(gap) < WINDOW) return false;
      const ms = +mid(gaps).toFixed(1), usual = read(here, USUAL);
      gaps = [];
      if (!isNew()) { write(here, USUAL, [...(Array.isArray(usual) ? usual : []), ms].slice(-KEEP)); return false; }
      runs = slower(ms, usual) ? runs + 1 : 0;
      if (told || runs < RUNS) return false;
      told = true;
      write(here, WISH, null); write(here, FAILED, { reason: 'slow', until: Date.now() + WEEK });
      return true;
    },
  };
}
