// The seaward approach is checked by tests/haeundae-beach.mjs.
// The three stops are game waypoints on the existing promenade.
import { lodgingTime, status, visit } from './reservation.js';

const site = 'haeundae-grand-josun';
const trail = [
  [0, 51, 'shore', '해운대 산책 시작', '산책로를 따라 동쪽으로 90m 이동하세요'],
  [90, 51, 'east', '바다 전망 기록', '서쪽으로 돌아가 호텔 앞 산책로에 도착하세요'],
  [0, 51, 'back', '해운대 산책 마치기', '해운대 해변 왕복을 마쳤습니다'],
];
const allowed = new Set(trail.map(row => row[2]));

export function create(K) {
  const {x:cx, z:cz} = K.place;
  const wallet = () => globalThis.__god?.s?.visit?.lodging;
  const time = () => lodgingTime(wallet(), K.hour);
  function next() {
    const s = wallet()?.stay;
    if (s?.site !== site || status(s, time()) !== 'guest') return;
    return trail.find(row => !s.done.includes(row[2]));
  }
  return {
    near(x, z, out) {
      if (!K.onFoot()) return;
      function offer(dx, dz, r, label, run) {
        const px = cx + dx, pz = cz + dz;
        const dist = (a,b) => Math.hypot(a-px, b-pz);
        const d = dist(x,z);
        if (d >= r) return;
        out.push({kind:'visit', x:px, z:pz, d, r, low:-2, icon:'🏨', label:K.L(label),
          run() {
            const p = K.G().st.pos;
            if (!K.signal.aborted && K.onFoot() && dist(p.x,p.z)<r) run(px,pz);
          }});
      }
      offer(0, 34.4, 3, '그랜드 조선 부산 숙박 안내', (px,pz) =>
        K.G().interact?.run({kind:'shop', sk:'stay', lodgingId:site, name:'그랜드 조선 부산',
          icon:'🏨', x:px, z:pz, nx:0, nz:1, cat:5}));
      const stop = next();
      if (!stop) return;
      const [dx,dz,id,label,message] = stop;
      offer(dx, dz, 5, label, () => {
        if (next() !== stop || !visit(wallet(), time(), site, id, allowed)) return;
        K.save();
        K.say(message);
      });
    }
  };
}
