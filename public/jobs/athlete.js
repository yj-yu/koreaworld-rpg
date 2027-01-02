// Both sports put the contract on the job sheet and pay the current
// citizen. Closing a shift or changing bodies also cancels an away trip.
import { arrive, requestActivity } from '../ui/activity-arrival.js';

export const tr = s => globalThis.__i18n?.on ? globalThis.__i18n.tr(s) : s;
export const won = n => '₩' + n.toLocaleString();

export function contractSheet(parent, title, signed, close) {
  function add(to, tag, text = '', cls = '') {
    const el = document.createElement(tag);
    el.className = cls; el.textContent = text; to.append(el); return el;
  }
  const box = add(parent, 'div', '', 'q-exam q-contract');
  add(box, 'b', tr(title));
  add(box, 'h3', tr(signed ? '계약과 기록' : '선수 계약'));
  const fields = add(box, 'div', '', 'q-club');
  const select = name => add(add(fields, 'label', tr(name)), 'select');
  const confirm = save => {
    const buttons = add(box, 'div', '', 'qbtn-row');
    add(buttons, 'button', tr(signed ? '계약 저장' : '계약하기')).onclick = () => { if (save()) close(); };
    add(buttons, 'button', tr('닫기')).onclick = close;
  };
  return { box, add, select, confirm };
}

export function athlete(g, D) {
  let travel, size, mission, stopped = false;
  const leave = () => { if (mission && g.st.duty?.m === mission) globalThis.__koopDuty?.stop('퇴근했습니다'); };
  function start() {
    mission = D.mission;
    globalThis.addEventListener?.('koop:body', leave);
    // The next portrait prompt sits below the expanded contract.
    const card = globalThis.document?.getElementById?.('quest-hud');
    if (card && globalThis.ResizeObserver) {
      size = new ResizeObserver(() => {
        if (!stopped) document.body.style.setProperty('--contract-height', Math.ceil(card.getBoundingClientRect().height + 16) + 'px');
      });
      size.observe(card);
    }
  }
  function stop() {
    stopped = true; travel?.abort();
    globalThis.removeEventListener?.('koop:body', leave);
    size?.disconnect();
    globalThis.document?.body?.style?.removeProperty?.('--contract-height');
  }
  function home(name, lat, lon, id) {
    const o = g.manifest.origin;
    return { name, lat, lon, id, x:(lon-o.lon)*o.kx, z:(o.lat-lat)*o.kz };
  }
  async function go(t) {
    const {st,quests:q} = g;
    if (stopped || q.dutyNow !== D.mission || travel && !travel.signal.aborted) return false;
    if (st.mode !== 'walk' || st.home || st.seat || st.metro || st.airView) return D.say('밖에서 걸을 때 이동할 수 있어요.');
    const request = requestActivity(g), move = travel = new AbortController();
    const current = () => !move.signal.aborted && request.latest() && q.dutyNow === D.mission;
    try {
      const done = await g.safeTeleport(t.x, t.z, t.name, t.lat, t.lon, {signal:move.signal});
      if (!current() || done === false || done?.ok === false) return false;
      // A walk-in stadium runs its own gate. Parks have an activity pin.
      return !t.id || !!arrive(g, t.id, t.name, t);
    } catch {
      if (current()) D.say('순간이동에 실패했어요. 다시 시도해 주세요.');
      return false;
    } finally {
      if (travel === move) travel = null;
    }
  }
  return { start, stop, home, go, cancel:()=>travel?.abort(), get stopped(){return stopped;} };
}
