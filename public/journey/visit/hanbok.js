// Hanbok for the afternoon. The clothes are really worn (st.costume, people/player.js) until they are brought back or the player goes
// far away. People who pass look, wave and say something nice. Colours and the price are estimates of a common hire.
import { HANBOK, SETS, hanbokWear } from './core.js';
import { visitor } from '../../lib/visitor.js';
import { current } from '../../god/body.js';
import { worn } from '../../visit/hanbok-core.js';
const { sin, cos, PI, hypot, random } = Math, pick = a => a[random() * a.length | 0];
const NICE = ['한복 정말 잘 어울려요!', '와, 색이 곱다', '어디서 빌렸어요?', '사극에서 나온 줄 알았어요', '사진 한 장 찍어 드릴까요?', '예쁘다, 우리도 입을까?'];

const regional = c => SETS.some(set => c.id === 'hanbok-' + set.id);

// As in people/player.js, a costume covers even a paid Seoul rental.
export function visibleHanbok(st) {
  if (st.costume) return regional(st.costume) ? st.costume : null;
  const rental = globalThis.__god?.s?.visit?.hanbok;
  return rental?.on && worn(rental, current()) ? rental : null;
}

// Duty uniforms and training gear share st.costume. Only a local hire has a return point.
export function localHanbok(c) {
  return Number.isFinite(c?.from?.x) && Number.isFinite(c.from.z) && regional(c);
}

export function createHanbok(kit, site, ll) {
  const { G, P, st } = kit, at = { x: 0, z: 0 }; [at.x, at.z] = kit.toXZ(ll[0], ll[1]); let nice = 6, told = new Set();
  let closed = false;
  const available = () => !closed && (!st.costume || localHanbok(st.costume));
  const sex = () => kit.body()?.userData.look.sex === 'm' ? 'm' : 'f';
  function step() {
    if (at.y == null) { const q = kit.place(at.x, at.z, 1.9); if (q) { Object.assign(at, q); let yaw = 0, best = -1; for (let i = 0; i < 12; i++) { const a = i / 12 * 2 * PI; let f = 0; for (let r = 1.5; r < 12; r += 1.5) { if (G.streamer.collider.hits?.({ x: q.x + sin(a) * r, z: q.z + cos(a) * r }, .3)) break; f = r; } if (f > best) { best = f; yaw = a; } } at.yaw = yaw; at.prop = kit.props.add({ id: 'hanbok-' + site.id, kind: 'hanbok', redo() { kit.props.remove(this); at.y = null; }, x: q.x, y: q.y, z: q.z, yaw, sets: SETS, text: ['한복 대여', '갈아입고 산책'], back: '#7a2436', ink: '#fbeedb' }); } }
    greet();
  }
  function open() {
    if (!available()) return;
    const c = st.costume, here = visitor({ G: () => G });
    const valid = () => here() && available() && st.costume === c && kit.afoot() && !st.seat && !st.airView && kit.away(at) < 9;
    const free = !kit.has('hanbok-first'), cost = free ? 0 : HANBOK.price;
    // Another charge for the same outfit would also erase the passers-by already met.
    const choices = c ? SETS.filter(s => c.id !== 'hanbok-' + s.id) : SETS;
    const rows = choices.map(s => [s.name[sex()], free ? '첫 대여 무료' : cost, () => {
      if (!valid() || free && kit.has('hanbok-first')) return;
      const take = () => { kit.done('hanbok-first', 0, 0); wear(s); };
      return cost ? kit.pay(cost, valid, take) : take();
    }]);
    if (c) rows.unshift(['내 옷으로 갈아입기', '반납', () => { if (valid()) off(); }]);
    G.interact.show('한복 대여', c ? '입고 있는 한복을 돌려주거나 다른 색으로 갈아입어요' : ['고른 한복을 바로 입어요. 멀리 떠나면 저절로 반납돼요', site.id === 'suwon' ? '한복을 입으면 화성행궁 입장이 무료예요' : '사람들이 알아보고 말을 걸어요'], rows);
  }
  function wear(s) {
    if (!available()) return;
    const outfit = st.costume = { id: 'hanbok-' + s.id, from: { x: at.x, z: at.z }, shoes: '#f2efe8', wear: sex => hanbokWear(s, sex) }; kit.cue('home_door', .25);
    kit.fun();
    const first = kit.done('hanbok:' + site.id, 25, 0); nice = 7; told.clear();
    kit.say(`👘 ${s.name[sex()]}로 갈아입었어요${first ? '. +25 XP' : ''}`); setTimeout(() => st.costume === outfit && G.hands?.react?.('look', { seconds: 2 }), 2500);
  }
  function off(far) { if (closed || !localHanbok(st.costume)) return; st.costume = null; kit.say(far ? '👘 멀리 나와서 한복을 반납했어요' : '👘 한복을 반납하고 내 옷으로 갈아입었어요'); }
  let outfit, hire;
  function greet() {
    const c = visibleHanbok(st);
    if (!c) return;
    const local = localHanbok(c);
    if (local && hypot(P.x - c.from.x, P.z - c.from.z) > HANBOK.away) return off(true);
    // Seoul reuses the same rental object. Its hire counter changes when the next wearer rents.
    if (outfit !== c || hire !== c.n) { outfit = c; hire = c.n; told.clear(); }
    if ((nice -= .5) > 0 || !kit.afoot()) return;
    const N = typeof G.npc === 'function' ? G.npc() : G.npc; let b = null, bd = 7; for (const a of [...(N?.active || []), ...(N?.crowd || [])]) { const id = a.npc?.uuid || a.id; if (id == null || !Number.isFinite(a.x) || told.has(id) || a.ab) continue; const d = hypot(a.x - P.x, a.z - P.z); if (d < bd) { bd = d; b = a; } }
    if (!b) { nice = 1; return; } told.add(b.npc?.uuid || b.id); nice = 14 + random() * 16; const face = { get x() { return b.x; }, get z() { return b.z; }, get y() { return Number.isFinite(b.y) ? b.y : G.surfaceAt(b.x, b.z, P.y + 2, 2.8); }, height: 1.62 }; kit.speak(face, pick(NICE), 4); let t = 4.5; kit.loop(dt => { kit.bubble(face, dt); return (t -= dt) > 0 || !!face.el; });
    if (random() < .5) {
      const here = visitor({ G: () => G }), n = c.n;
      setTimeout(() => {
        if (!closed && here() && kit.afoot() && c.n === n && visibleHanbok(st) === c) G.hands?.react?.('wave', { seconds: 1.6 });
      }, 900);
    }
    const key = 'hanbok-star:' + site.id;
    if (told.size === 5 && (local || c !== st.costume) && !kit.has(key) && kit.done(key, 20, 1000)) kit.say('👘 다섯 사람이 한복을 알아봤어요! +20 XP, 1,000원');
  }
  return {
    id: 'hanbok', icon: '👘', name: '한복 빌려 입기', get hint() { return kit.has('hanbok-first') ? `${HANBOK.price.toLocaleString()}원 (추정)` : '첫 대여 무료'; }, at, step, wear, off, start: open,
    get available() { return available(); },
    near(out) { if (at.y == null || !available()) return; const d = kit.away(at); if (d < 4) out.push({ kind: 'visit', x: at.x, z: at.z, d, r: 4, icon: '👘', label: st.costume ? '한복 반납, 갈아입기' : '한복 빌려 입기', run: open }); },
    info: () => ({ on: localHanbok(st.costume) ? st.costume.id : null, met: told.size }), dispose() { closed = true; },          // the clothes stay on for the way through the town (index.js takes them back far away)
  };
}
