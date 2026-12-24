// Hanbok for the afternoon. The clothes are really worn (st.costume, people/player.js) until they are brought back or the player goes
// far away. People who pass look, wave and say something nice. Colours and the price are estimates of a common hire.
import { HANBOK, SETS, hanbokWear } from './core.js';
const { sin, cos, PI, hypot, random } = Math, pick = a => a[random() * a.length | 0];
const NICE = ['한복 정말 잘 어울려요!', '와, 색이 곱다', '어디서 빌렸어요?', '사극에서 나온 줄 알았어요', '사진 한 장 찍어 드릴까요?', '예쁘다, 우리도 입을까?'];

export function createHanbok(kit, site, ll) {
  const { G, P, st } = kit, at = { x: 0, z: 0 }; [at.x, at.z] = kit.toXZ(ll[0], ll[1]); let nice = 6, told = new Set();
  const sex = () => kit.body()?.userData.look.sex === 'm' ? 'm' : 'f';
  function step() {
    if (at.y == null) { const q = kit.place(at.x, at.z, 1.9); if (q) { Object.assign(at, q); let yaw = 0, best = -1; for (let i = 0; i < 12; i++) { const a = i / 12 * 2 * PI; let f = 0; for (let r = 1.5; r < 12; r += 1.5) { if (G.streamer.collider.hits?.({ x: q.x + sin(a) * r, z: q.z + cos(a) * r }, .3)) break; f = r; } if (f > best) { best = f; yaw = a; } } at.yaw = yaw; at.prop = kit.props.add({ id: 'hanbok-' + site.id, kind: 'hanbok', redo() { kit.props.remove(this); at.y = null; }, x: q.x, y: q.y, z: q.z, yaw, sets: SETS, text: ['한복 대여', '갈아입고 산책'], back: '#7a2436', ink: '#fbeedb' }); } }
    greet();
  }
  function open() {
    const c = st.costume, free = !kit.has('hanbok-first'), cost = free ? 0 : HANBOK.price, rows = SETS.map(s => [s.name[sex()], free ? '첫 대여 무료' : cost, async () => { if (cost && !await kit.pay(cost)) return false; kit.done('hanbok-first', 0, 0); wear(s); }]); if (c) rows.unshift(['내 옷으로 갈아입기', '반납', () => { off(); }]);
    G.interact.show('한복 대여', c ? '입고 있는 한복을 돌려주거나 다른 색으로 갈아입어요' : ['고른 한복을 바로 입어요. 멀리 떠나면 저절로 반납돼요', site.id === 'suwon' ? '한복을 입으면 화성행궁 입장이 무료예요' : '사람들이 알아보고 말을 걸어요'], rows);
  }
  function wear(s) {
    st.costume = { id: 'hanbok-' + s.id, from: { x: at.x, z: at.z }, shoes: '#f2efe8', wear: sex => hanbokWear(s, sex) }; kit.cue('home_door', .25); const first = kit.done('hanbok:' + site.id, 25, 0); nice = 7; told.clear();
    kit.say(`👘 ${s.name[sex()]}로 갈아입었어요${first ? '. +25 XP' : ''}`); setTimeout(() => G.hands?.react?.('look', { seconds: 2 }), 2500);
  }
  function off(far) { if (!st.costume) return; st.costume = null; kit.say(far ? '👘 멀리 나와서 한복을 반납했어요' : '👘 한복을 반납하고 내 옷으로 갈아입었어요'); }
  function greet() {
    const c = st.costume; if (!c) return; if (hypot(P.x - c.from.x, P.z - c.from.z) > HANBOK.away) return off(true); if ((nice -= .5) > 0 || !kit.afoot()) return;
    const N = typeof G.npc === 'function' ? G.npc() : G.npc; let b = null, bd = 7; for (const a of [...(N?.active || []), ...(N?.crowd || [])]) { const id = a.npc?.uuid || a.id; if (!Number.isFinite(a.x) || told.has(id) || a.ab) continue; const d = hypot(a.x - P.x, a.z - P.z); if (d < bd) { bd = d; b = a; } }
    if (!b) { nice = 1; return; } told.add(b.npc?.uuid || b.id); nice = 14 + random() * 16; const face = { get x() { return b.x; }, get z() { return b.z; }, get y() { return Number.isFinite(b.y) ? b.y : G.surfaceAt(b.x, b.z, P.y + 2, 2.8); }, height: 1.62 }; kit.speak(face, pick(NICE), 4); let t = 4.5; kit.loop(dt => { kit.bubble(face, dt); return (t -= dt) > 0 || !!face.el; });
    if (random() < .5) setTimeout(() => G.hands?.react?.('wave', { seconds: 1.6 }), 900); if (told.size === 5 && kit.done('hanbok-star:' + site.id, 20, 1000)) kit.say('👘 다섯 사람이 한복을 알아봤어요! +20 XP, 1,000원');
  }
  return {
    id: 'hanbok', icon: '👘', name: '한복 빌려 입기', get hint() { return kit.has('hanbok-first') ? `${HANBOK.price.toLocaleString()}원 (추정)` : '첫 대여 무료'; }, at, step, wear, off, start: open,
    near(out) { if (at.y == null) return; const d = kit.away(at); if (d < 4) out.push({ kind: 'visit', x: at.x, z: at.z, d, r: 4, icon: '👘', label: st.costume ? '한복 반납, 갈아입기' : '한복 빌려 입기', run: open }); },
    info: () => ({ on: st.costume?.id || null, met: told.size }), dispose() { },          // the clothes stay on for the way through the town (index.js takes them back far away)
  };
}
