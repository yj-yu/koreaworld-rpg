// 이어하기 칸(cont.v1)과 이전 인물(past.v1)에 적을 자리 하나 (npc-ui.js saveCont, keepLife)
// 26차 비평: 깃든 몸을 일과 자리로 옮기는 18 ~ 45초 동안 아무것도 적지 않아, 그 사이 새로 고치면 앞사람이 이어하기에 남았다.
//   옮기는 중에는 가는 자리(life.moving = { lat, lon })를, 아니면 지금 발밑을 적는다. 가는 자리를 모르는 옮김은 적지 않는다.
export function resumeSpot(life, pos, toLL) {
  if (!life?.n?.uuid || life.online) return null;
  const m = life.moving;
  if (m) return Number.isFinite(m.lat) && Number.isFinite(m.lon) ? { lat: +m.lat, lon: +m.lon, moving: true } : null;
  if (!pos || !Number.isFinite(pos.x) || !Number.isFinite(pos.z)) return null;
  const [lat, lon] = toLL(pos.x, pos.z, 6);
  return Number.isFinite(+lat) && Number.isFinite(+lon) ? { lat: +lat, lon: +lon, moving: false } : null;
}

/** 이어하기 한 칸. gu: 지금 동네 이름(옮기는 중이면 앞 자리 이름이라 쓰지 않는다), h: 그 사람의 시계 */
export function resumeRecord(life, pos, { toLL, gu = '', h, now = Date.now() }) {
  const at = resumeSpot(life, pos, toLL);
  if (!at) return null;
  const n = life.n;
  const row = { u: n.uuid, cell: life.cell, nm: n.displayName, pl: (at.moving ? '' : gu) || n.districtShort || '', h, t: now, lat: +at.lat.toFixed(6), lon: +at.lon.toFixed(6) };
  // Remember which identity was used without storing the server's profile.
  if (n.sim?.nsim && !n.sim.replica) row.nsCard = !!n.sim.server?.ko_persona;
  return row;
}
