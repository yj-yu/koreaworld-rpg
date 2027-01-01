// The glass doors of the COEX exhibition hall (scripts/blender/station_coex.py, shopfront and entrance): one can walk in to a fair.
//   The room is fetched and built only when a door is opened and freed when one leaves. Hours and fair are estimates.
const OPEN = 10, SHUT = 21;
/** World x, z, 1.3 m in front of each pair of doors that shopfront() in the script draws. Work them out again when its list changes */
export const DOORS = [[7155.5, 6240.0], [7177.6, 6231.2], [7199.6, 6222.3], [7243.8, 6204.6], [7288.0, 6186.8], [7310.1, 6177.9], [7313.4, 6158.8], [7277.2, 6068.6], [7086.7, 6112.4], [7095.8, 6134.9], [7104.9, 6157.5], [7113.9, 6180.0], [7132.0, 6225.1]];
/** The wide entrances under the big canopies: south and east */
export const GATES = [[7225.4, 6212.7], [7319.8, 6110.1]];
/** Doors at the foot of the Trade Tower lead to offices */
export const OFFICE = [[7335.8, 6207.3], [7318.4, 6209.6], [7295.1, 6219.0]];

export function create(K) {
  let busy = false; const open = () => { const h = K.hour(); return h >= OPEN && h < SHUT; };
  const enter = async () => {
    if (busy) return; busy = true; const st = K.g.st;
    try { K.g.hands?.react?.('open_door', { seconds: .8 }); const m = await import('./coex-hall-fair.js'); if (K.closed || st.mode !== 'walk') return; if (!await m.enter(K, { onExit: () => { busy = false; } })) busy = false; }
    catch (e) { console.warn('[places] coex-hall', e); K.toast('문이 열리지 않아요. 잠시 뒤에 다시 와 주세요'); } finally { if (!K.g.st.home?.active) busy = false; }
  };
  const door = (list, r) => list.flatMap(([x, z]) => [{ x, z, r, icon: '🚪', label: '코엑스 전시장 들어가기', ok: () => !busy && open() && K.onFoot(), run: enter }, { x, z, r, icon: '🌙', label: '전시장 문 닫힘', ok: () => !open(), run: () => K.toast('전시장은 아침 10시부터 밤 9시까지 열어요') }]);
  const all = [...door(DOORS, 2.6), ...door(GATES, 7), ...OFFICE.map(([x, z]) => ({ x, z, r: 2.4, icon: '🏢', label: '트레이드타워 로비 문', run: () => K.toast('사무실 층이라 출입증이 있어야 들어갈 수 있어요') }))];
  return { near(x, z, out) { for (const q of all) K.prompt(out, q); }, dispose() {} };
}
