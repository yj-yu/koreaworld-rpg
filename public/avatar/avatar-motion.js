// 플레이어가 지금 무엇을 하는지 정한다: 점프, 낙하, 착지, 앉기, 헤엄, 걷기와 달리기, 가만히 있을 때 잔동작.
// 그 결과(mo)를 public/people/player.js가 녹화한 클립과 몸짓으로 보여 준다. 브라우저 없이 tests/avatar-motion.mjs가 같은 코드를 시험한다.
const { max: Mx, min: Mn, abs: Ma, floor: Mf, random, sin: Ms, cos: Mc } = Math;
const FADE = .16; // 초: 멈추던 걸음을 다시 떼는 데 걸리는 시간

export function createMotion({ random: Mrnd = random } = {}) {
  // mo: air 공중 시간, vy 수직 속도, jv 점프 종류(0 힘껏, 1 달리며 한 발 앞, 2 만세), lead 앞발, landS 착지 세기, still 가만히 선 시간, fid 지금 하는 잔동작
  const mo = { air: 0, vy: 0, fallW: 0, jumpW: 0, landT: 0, landD: .32, landS: 1, hitT: 0, t: 0, force: null, seatRequested: false, seatPhase: 0, sitW: 0, jv: 0, lead: 0,
    still: 0, idleW: 0, swW: 0, swB: 0, swC: 0, swPh: 0, fid: null, fidN: 5, fid0: '', look: [0, 0], lookC: [0, 0], lookN: 2, moveW: 0, runW: 0, yaw: null, turn: 0 };
  const ease = (a, b, k) => a + (b - a) * Mn(1, k), sm = x => (x = Mn(1, Mx(0, x)), x * x * (3 - 2 * x)), cl1 = x => Mn(1, Mx(-1, x));
  // 가만히 서 있을 때 가끔 하는 잔동작과 그 길이(초). 몸짓은 public/people/gestures.js의 FROM.idle
  const FIDS = {
    phone: 5.2,
    shade: 3.1,
    sleeve: 2.6,
    breathe: 3.5,
    watch: 2.6,
    scratch: 2.3,
    stretch: 2.8,
    look: 3.2,
    neck: 2.6,
    rub: 2.2,
    warm: 2.6,
    yawn: 3.4,
    cough: 1.9,
    hips: 2.8,
    bounce: 1.9,
    shrug: 1.6,
  };
  const FIDK = Object.keys(FIDS);
  const startJump = (spd, v) => { mo.lead ^= 1; mo.jv = v != null ? v : spd > 2.9 ? 1 : Mrnd() < .3 && mo.jv !== 2 ? 2 : 0; };
  const startFid = (k, s) => {
    if (!k) {
      const game = globalThis.__game;
      const sun = !['night', 'sunset'].includes(game?.env?.tod) && !['rain', 'snow'].includes(game?.weather?.mode);
      const pool = FIDK.filter(x => x !== mo.fid0 && (sun || x !== 'shade'));
      k = pool[Mf(Mrnd() * pool.length)];
    }
    mo.fid = { k, t: 0, s: s || (Mrnd() < .5 ? -1 : 1) }; mo.fid0 = k; };

  // 상태 갱신: 공중, 착지, 앉기, 돌기, 가만히 선 시간과 잔동작. 반환 hold는 제자리 동작을 깔아야 하는지
  function step(dt, state, fleet, spd, busy) {
    dt = Number.isFinite(dt) && dt > 0 ? Mn(dt, .25) : 0;
    spd = Number.isFinite(spd) && spd >= 0 ? spd : 0;
    state ||= {};
    const f = mo.force;
    // 시험용 강제 모션: 'jump' 'jump:2' 'fall' 'land' 'sit' 'hit' 'fidget:watch' 'swim:0'(입영) 'swim:1'(평영) 'swim:2'(자유형)
    const [fm, fa] = typeof f === 'string' ? f.split(':') : [];
    mo.t += dt;
    // 헤엄(public/swim이 st.swimP를 채운다): k 0 입영, 1 평영, 2 자유형, ph 젓기 진행 0~1
    const sw = fm === 'swim' ? { on: true, k: +fa || 0, ph: (mo.t * [.45, .714, .625][+fa || 0]) % 1 } : state.swimP, inW = !!sw?.on;
    mo.swW = ease(mo.swW, inW ? 1 : 0, dt * 4); mo.swB = ease(mo.swB, inW && sw.k === 1 ? 1 : 0, dt * 2.5); mo.swC = ease(mo.swC, inW && sw.k === 2 ? 1 : 0, dt * 2.5);
    if (sw && Number.isFinite(sw.ph)) mo.swPh = sw.ph;
    const walkAir = state.mode === 'walk' && !state.onGround && !fleet?.paraOpen && !inW;
    if (walkAir) { if (mo.air === 0) startJump(spd); mo.air += dt; mo.vy = Number.isFinite(state.vy) ? state.vy : 0; }
    else if (mo.air > 0) {
      // 짧게 뛰면 살짝, 오래 떨어질수록 깊게 웅크린다
      if (mo.air > .15 && mo.vy < -2.5) { mo.landS = Mn(1.15, .4 + mo.air * .5); mo.landD = mo.landT = .22 + Mn(.2, mo.air * .12); }
      if (mo.vy < -17) mo.hitT = .7; mo.air = 0;
    }
    if (fm === 'jump' && fa != null && mo.jv !== +fa) startJump(0, +fa);
    if (fm === 'land') { mo.landS = 1; mo.landD = .32; mo.landT = .16; }
    mo.landT = Mx(0, mo.landT - (fm === 'land' ? 0 : dt)); mo.hitT = fm === 'hit' ? .3 : Mx(0, mo.hitT - dt);
    const falling = fm === 'fall' || (walkAir && mo.air > .3 && mo.vy < -3), jumping = fm === 'jump' || (walkAir && !falling && mo.vy > 0);
    const sitting = fm === 'sit' || mo.seatRequested;
    mo.seatRequested = false;
    if (sitting || mo.sitW || mo.seatPhase) {
      mo.seatPhase = Mn(1, Mx(0, mo.seatPhase + (sitting ? dt : -dt) / .38));
      mo.sitW = sm(mo.seatPhase);
    }
    mo.fallW = ease(mo.fallW, falling ? 1 : 0, dt * 8); mo.jumpW = ease(mo.jumpW, jumping ? 1 : 0, dt * 10);
    // 돌기: 몸 방향 변화량(라디안/초)
    const yw = Number.isFinite(state.yaw) ? state.yaw : (mo.yaw ?? 0); let dy = mo.yaw == null ? 0 : yw - mo.yaw; mo.yaw = yw;
    dy = Math.atan2(Ms(dy), Mc(dy)) / Mx(dt, 1e-3);
    const grounded = state.mode === 'walk' && !walkAir && !fleet?.paraOpen && !inW && mo.swW < .5;
    const walked = mo.moving;
    mo.moving = spd > (mo.moving ? .22 : .35);
    mo.running = spd > (mo.running ? 2.5 : 2.9); // 걷기 1.4, 달리기 5 m/s 사이(Run 클립 제 속도 약 3 m/s)
    mo.moveW = ease(mo.moveW, grounded && mo.moving ? 1 : 0, dt * 5); mo.runW = ease(mo.runW, grounded && mo.running ? 1 : 0, dt * 4);
    mo.turn = ease(mo.turn, grounded ? cl1(dy * .25) * (.35 + .65 * mo.moveW) : 0, dt * 6);
    // Let the phone lower first. Ease out of a nod if movement cuts in.
    if (state.lifeChat || mo.arrive || mo.listenPitch || mo.listenYaw || mo.listenNod) {
      const cue = grounded && !mo.moving && !sitting && !mo.hitT && !mo.landT && state.lifeChat;
      const blocked = !grounded || sitting || mo.sitW > 0 || mo.landT || mo.hitT;
      if (walked && cue?.arc != null && !cue.standing && !blocked && !mo.arrive) {
        cue.stop = .4;
        mo.arrive = { cue, time: 0, release: 0 };
      }
      const a = mo.arrive;
      if (a) {
        if (mo.moving || a.release) a.release += dt / FADE; else a.time += dt;
        if (blocked || (a.release ? a.release >= 1 : a.time >= a.cue.stop)) mo.arrive = null;
      }
      mo.listenPitch = ease(mo.listenPitch || 0, cue?.pitch || 0, Mn(dt, .06) * 6);
      if (!cue && Ma(mo.listenPitch) < .001) mo.listenPitch = 0;
      mo.listenYaw = ease(mo.listenYaw || 0, cue?.yaw || 0, Mn(dt, .06) * 9);
      mo.listenNod = cue ? cue.nod || 0 : ease(mo.listenNod || 0, 0, dt * 12);
      if (!cue && Ma(mo.listenYaw) + mo.listenNod < .001) mo.listenYaw = mo.listenNod = 0;
    }
    // 가만히 선 시간이 쌓이면 잔동작을 고르고, 움직이면 바로 풀어 준다
    const reading = state.home?.room?.act;
    if (reading?.book || mo.readF) {
      mo.readF = reading?.book ? Mn(1, (mo.readF || 0) + dt*1.7, .46 + (reading.dur - reading.t)*1.4) : Mx(0, mo.readF - dt*3);
      if (reading?.book) { mo.fid = null; mo.idleW = 0; }
    }
    const idle = grounded && !busy && !mo.readF && !mo.moving && !sitting && !mo.landT && !mo.hitT && !jumping && !falling;
    mo.still = idle ? mo.still + dt : 0;
    if (state.gesture !== mo.hint) {
      mo.hint = state.gesture;
      if (idle && Object.hasOwn(FIDS, mo.hint)) {
        startFid(mo.hint);
        mo.still = 1;
        mo.idleW = 1;
      }
    }
    if (fm === 'fidget' && Object.hasOwn(FIDS, fa) && (!mo.fid || mo.fid.k !== fa)) { startFid(fa, 1); mo.still = Mx(mo.still, 1); mo.idleW = 1; }
    // Lower an outstretched phone hand at a bounded rate when walking
    // interrupts reading. Exponential decay put most of the reach in the
    // first two frames as the torso crossed into the walk clip.
    mo.idleW = !idle && mo.fid?.k === 'phone' ? Mx(0, mo.idleW - 3.3 * dt)
      : ease(mo.idleW, mo.still > .5 ? 1 : 0, dt * (idle ? 2.5 : 8));
    if (mo.idleW < (mo.fid?.k === 'phone' ? .01 : .05)) mo.fid = null;
    else if (mo.fid) { mo.fid.t += dt; if (mo.fid.t > FIDS[mo.fid.k]) mo.fid = fm === 'fidget' ? (mo.fid.t = 0, mo.fid) : null; }
    else if (!mo.hint && mo.idleW > .9 && (mo.fidN -= dt) <= 0) { startFid(); mo.fidN = 5 + Mrnd() * 8; }
    if ((mo.lookN -= dt) <= 0) { mo.lookN = 2.2 + Mrnd() * 4; mo.look = Mrnd() < .35 ? [0, 0] : [(Mrnd() - .5) * 1.1, (Mrnd() - .5) * .22]; }
    const lk = mo.fid ? 0 : 1; for (let i = 0; i < 2; i++) mo.lookC[i] = ease(mo.lookC[i], mo.look[i] * lk, dt * 2.2);
    return { hold: inW || mo.swW > .05 || walkAir || falling || jumping || mo.landT > 0 || sitting, fly: !!fleet?.paraOpen };
  }
  return { mo, step, fidgets: FIDK, set force(v) { mo.force = v || null; }, sit(height, yaw) { mo.seatHeight = height; mo.tableYaw = yaw; mo.seatRequested = true; } };
}
