// 슈트 비행의 느낌 (번들 밖, flight-fx.js 가 만든다): 몸자세, 카메라의 무게, 건물 스침, 분사 바람과 부딪힘.
// 움직임의 값(기울기, 가속, 닿음)은 src/autofly.js 의 st.flight 에서 온다. 여기서는 그리기만 하고 위치나 속도는 바꾸지 않는다.
// 흔들림의 크기, 스침 거리, 분사가 땅에 닿는 높이는 추정.
const { min, max, abs, sin, cos, exp, hypot, sign, tan, PI } = Math, clamp = (v, a = 0, b = 1) => (v < a ? a : v > b ? b : v);
export const NEAR = { reach: 15, close: 5.5, speed: 38, streak: 6, eye: 1.3 }; // m, m, m/s, 초, m(카메라와 벽)
const ZOOM = tan(65 * PI / 360); // 기본 시야각
const RAYS = [2.5, 5, 9, 15];
export const LEVEL = .25; // src/autofly.js 의 LEVEL 과 같은 값: 이 각까지는 내려다봐도 수평으로 난다(tests/flight-feel.mjs)

// 매끄러운 흔들림: 주기가 서로 맞지 않는 세 파
export const wobble = (t, k) => (sin(t * 7.3 + k * 5.1) + .6 * sin(t * 13.7 + k * 2.3) + .35 * sin(t * 23.9 + k * 9.7)) / 1.95;
// 공기가 몸을 흔드는 세기: 빠를수록, 바닥에 가까울수록. 음속을 넘으면 조금 잔잔해진다
export const buffet = (speed, h) => clamp((speed - 45) / 230) ** 1.5 * (1 + .8 * clamp(1 - h / 40)) * (speed > 345 ? .7 : 1);
// 옆 벽의 가까움 0 ~ 1. top(x, z) 은 그 자리의 건물 꼭대기 높이
export function sides(top, P, dx, dz, out) {
  for (const s of [-1, 1]) {
    let k = 0;
    for (const r of RAYS) if (top(P.x - dz * s * r, P.z + dx * s * r) > P.y + .5) { k = 1 - (r - RAYS[0]) / NEAR.reach; break; }
    out[s < 0 ? 0 : 1] = k; // 0 왼쪽, 1 오른쪽
  }
  return out;
}

export function createFlightFeel(THREE, craftFx) {
  const calm = !!globalThis.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches;
  const lag = new THREE.Vector3(), eye = new THREE.Vector3(), shove = new THREE.Vector3(), up = new THREE.Vector3(), wall = [0, 0], limb = { la: [0, 0], ra: [0, 0], ll: [0, 0], rl: [0, 0] };
  let body = null, t = 0, kick = 0, roll = 0, pull = 1, near = 0, side = 0, held = false, streak = 0, last = -99, probe = 0, sway = 0, was = false, grit = 0, down = 0, held0 = 1, past = -9, sight = 0, near0 = 0, inK = 0, visor = null, asked = false;
  const own = new THREE.Vector3(), look = new THREE.Vector3(), first = () => !!globalThis.__game?.cj?.fp;
  const cue = (...a) => globalThis.__koopSfx?.cue?.(...a);
  const buzz = ms => { try { if (globalThis.document?.body?.classList.contains('mb-touch')) globalThis.navigator?.vibrate?.(ms); } catch {} };

  // 거리 사람들에게 알림(public/npc/street-events.js, 있을 때만): 센 착지, 낮고 빠른 통과, 충격파. y는 발밑 땅의 높이
  const tell = (kind, P, power, v, h) => { if (power >= .1) try { globalThis.__koopStreetEvents?.post?.(kind, P.x, P.z, { y: P.y - h, power, vx: v?.x || 0, vz: v?.z || 0, who: 'suit' }); } catch {} };

  // 1인칭: 눈은 몸의 머리에 있고, 날아가는 쪽을 그대로 본다. 드나들 때는 0.3초쯤 헬멧 속으로 미끄러져 들어간다
  let eyes = null;
  function inner(camera, at, st, dt, coll) {
    if (!asked && globalThis.document) { asked = true; import('./suit-view.js').then(m => { visor = m.createSuitView(THREE); }).catch(err => { console.warn('Suit view', err); setTimeout(() => { asked = false; }, 8000); }); }
    eyes = coll; inK = first() ? min(1, inK + dt * 3.4) : max(0, inK - dt * 3.4);
    if (body) body.visible = inK < .5;
    if (!inK) return visor?.hide();
    const v = st.flyVel, hv = hypot(v.x, v.z), p = st.camPitch, a = p > 0 ? max(0, p - LEVEL) * 1.24 : p, k = inK * inK * (3 - 2 * inK);
    // 자동 비행처럼 손을 놓고 빠르게 갈 때는 고개가 가는 쪽으로 돌아온다
    if (hv > 15 && globalThis.performance.now() - (st.lastMouse || 0) > 1500) { const d = Math.atan2(-v.x, -v.z) - st.camYaw; st.camYaw += Math.atan2(sin(d), cos(d)) * (1 - exp(-dt * 1.6)); }
    if (body) own.set(0, 1.66, 0).applyQuaternion(body.quaternion).add(body.position); else own.copy(st.pos).y += 1.66;
    if (coll?.push) { const keep = coll.lastRoof; coll.push(own, .45, own.y); coll.lastRoof = keep; }
    look.set(-sin(st.camYaw) * cos(a), -sin(a), -cos(st.camYaw) * cos(a)).multiplyScalar(20).add(own);
    camera.position.lerp(own, k); at.lerp(look, k);
  }

  return {
    tell,
    // 소리(sfx.js)가 읽는 값: 스침 세기와 방향(-1 왼쪽, 1 오른쪽)
    get body() { return body; }, // 지금 자세를 잡아 준 몸, PC판이 읽는다
    get near() { return near; }, get side() { return side; }, get kick() { return kick; }, get roll() { return roll; },
    get inside() { return inK; }, get visor() { return visor; }, // 1인칭으로 들어온 정도 0 ~ 1, 보조 화면(suit-view.js)
    // 비행 한 단계 뒤. 스침 연속이 끝나 알릴 것이 있으면 그 횟수를 돌려준다
    step(dt, st, coll, W) {
      const wind = +(W?.windSpeedMs ?? W) || 0, from = (+W?.windDirDeg || 0) * PI / 180;
      const f = st.flight, P = st.pos, v = st.flyVel, s = v.length(), hv = hypot(v.x, v.z);
      f.wind.x = -sin(from) * wind; f.wind.z = cos(from) * wind; // 풍향은 불어오는 쪽
      t += dt; let told = 0;
      if (!was) { was = true; lag.set(0, 0, 0); shove.set(0, 0, 0); roll = near = side = kick = streak = 0; pull = 1; sight = near0 = 0; last = -99; held = true; }
      // 스침: 1초에 25번, 낮게 빠르게 날 때만 옆 건물을 본다
      let want = near; probe -= dt;
      if (probe <= 0) {
        probe = .04; want = 0;
        if (hv > 14 && coll?.roofAt && P.y < 700 + max(0, P.y - f.h)) {
          const keep = coll.lastRoof;
          sides((x, z) => coll.roofAt(x, z, 1e5), P, v.x / hv, v.z / hv, wall);
          coll.lastRoof = keep;
          want = max(wall[0], wall[1]); if (want) side = wall[1] - wall[0] || side;
        }
        near += (want - near) * (want > near ? .75 : .35);
      }
      const brush = near > 1 - (NEAR.close - RAYS[0]) / NEAR.reach - .02 && hv > NEAR.speed;
      if (brush && !held) {
        const k = clamp(hv / 200, .25, 1);
        kick = max(kick, .3 * k); streak = t - last < NEAR.streak ? streak + 1 : 1; last = t; buzz(12);
        cue('suit_air', .5 + .4 * k, undefined, undefined, { own: true, rate: 1.5 + k * .4, pan: sign(side) * .8, dur: .55 });
      }
      held = brush || held && near > .45;
      if (streak && t - last > NEAR.streak) { if (streak > 2) told = streak; streak = 0; }
      // 부딪힘: 잃은 속도만큼 흔들리고 소리가 난다
      const hit = max(f.hit, f.touch * 1.2);
      if (hit > 9 && t - grit > .25) {
        grit = t; kick = max(kick, clamp(hit / 90, .15, 1)); buzz(min(60, 10 + hit / 3 | 0));
        if (f.wet && f.touch > f.hit) cue('splash', clamp(hit / 60, .3, .9), undefined, undefined, { own: true });
        else cue(hit > 60 ? 'crash_big' : 'crash_small', clamp(hit / 110, .2, .7), undefined, undefined, { own: true });
        craftFx?.thump?.(P, P.y - f.h, clamp(hit / 70, .25, 1), f.hit > f.touch && f);
      }
      if (f.wet) { if (f.skim != null) craftFx?.skim?.(P, f.skim, f.h, v, dt); }
      else if (f.h < 9) craftFx?.wash?.(P, P.y - f.h, f.thrust * (1 - f.h / 9), hv, v, dt);
      craftFx?.tips?.(P, v, f, dt);
      if (hv > 25 && f.h < 40 && t - past > .4) { past = t; tell('pass', P, clamp((40 - f.h) / 35) * clamp(hv / 60), v, f.h); }
      kick = max(0, kick - dt * 2.2);
      sway = clamp(wind / 12) * clamp(f.h / 30, .15, 1) * (1 - clamp(s / 30));
      return told;
    },
    // 닿는 순간: 내려온 속도와 달리던 속도가 착지의 종류를 정한다. 돌려주는 값은 일어설 때까지의 시간(초), 0이면 바로 걷는다
    land(st) {
      const f = st.flight, P = st.pos, k = clamp(f.touch / 14, .15, 1), hard = clamp((f.touch - 9) / 40);
      was = false; down = 0;
      if (f.wet) { craftFx?.skim?.(P, P.y, 1, up.set(16, 0, 0), .1); craftFx?.thump?.(P, P.y, .6, false); cue('splash', .6, undefined, undefined, { own: true }); buzz(20); return 0; }
      craftFx?.thump?.(P, P.y, k, false); cue('step_land', .35 + .5 * k); kick = max(kick, k * .35); buzz(15);
      if (hard > 0) {
        // 세게: 한 무릎을 꿇고 받아 낸다. 먼지가 둘레로 밀려나고 화면이 눌린다
        craftFx?.thump?.(P, P.y, 1 + hard, false); cue(hard > .5 ? 'crash_big' : 'crash_small', .35 + .5 * hard, undefined, undefined, { own: true });
        kick = max(kick, .45 + .55 * hard); buzz(30 + 40 * hard | 0); tell('land', P, max(.25, hard), null, 0);
        down = held0 = .55 + .45 * hard; return down;
      }
      return 0;
    },
    // 무릎 꿇은 자세에서 일어서기. 남은 시간을 돌려준다
    rise(person, st, dt) {
      body = person; t += dt; down = max(0, down - dt); kick = max(0, kick - dt * 2.2);
      const a = 1 - down / held0, k = min(1, a * 14) * (1 - clamp((a - .55) / .45) ** 2 * (3 - 2 * clamp((a - .55) / .45))), u = person.userData;
      st.flight.kneel = down ? k : 0; person.rotation.set(0, st.yaw, 0); person.rotateX(.5 * k);
      person.position.copy(st.pos); person.position.y -= .34 * k;
      const go = { la: [-1.05 * k, .12], ra: [1.25 * k, .5 * k], ll: [-1.25 * k, .05], rl: [.55 * k, .12 * k] };
      if (u.la) for (const n in go) { const l = limb[n]; l[0] = go[n][0]; l[1] = go[n][1]; u[n].rotation.set(l[0], 0, n === 'la' || n === 'll' ? -l[1] : l[1]); }
      return down;
    },
    stop() { was = false; if (body) body.visible = true; body = null; inK = 0; visor?.hide(); },
    // 몸: 배꼽을 중심으로 돌리고, 팔다리는 하는 일에 따라 움직인다
    pose(person, st, dt) {
      body = person;
      const f = st.flight, s = st.flyVel.length(), hv = hypot(st.flyVel.x, st.flyVel.z), shake = calm ? 0 : buffet(s, f.h);
      const swing = sway * .09;
      person.rotation.set(0, st.yaw, 0);
      person.rotateZ(f.bank + wobble(t * .16, 1) * swing + wobble(t, 2) * shake * .02);
      person.rotateX(f.tilt + wobble(t * .13, 3) * swing + wobble(t, 4) * shake * .015);
      up.set(0, 1, 0).applyQuaternion(person.quaternion);
      const k = 1 - f.clear * .1; // 서 있는 자세에 가까우면 발이 기준
      person.position.set(st.pos.x - up.x * k + wobble(t * .11, 5) * sway * .22, st.pos.y + k - up.y * k + wobble(t * .14, 6) * sway * .16, st.pos.z - up.z * k + wobble(t * .12, 7) * sway * .22);
      const u = person.userData; if (!u.la) return;
      const v = st.flyVel, along = hv > 1 ? (f.acc.x * v.x + f.acc.z * v.z) / hv : 0;
      const fast = clamp(hv / 30), brake = max(f.shock || 0, clamp(-along / 45) * clamp(hv / 14 + .2)), settle = clamp(1 - f.h / 5) * (1 - fast) * (v.y < -.3 ? 1 : .35), slow = 1 - fast;
      const idle = wobble(t * .1, 8) * slow, b = clamp(f.bank, -1, 1), tr = shake * .035;
      // 앞뒤(+ 뒤로), 벌림. la 는 몸의 오른쪽, ra 는 왼쪽
      const back = fast * (.16 + .1 * clamp(s / 200)) - brake * 1.25 - settle * .25 + slow * .1, out = fast * .1 + slow * (.42 + .05 * idle) + brake * .5 + settle * .3;
      const go = {
        la: [back + min(0, -b) * .25 + wobble(t, 11) * tr, out + max(0, b) * .55], ra: [back + min(0, b) * .25 + wobble(t, 12) * tr, out + max(0, -b) * .55],
        ll: [slow * -.16 - brake * .5 - settle * .4 + idle * .05 + wobble(t, 13) * tr, .02 + slow * .07 + max(0, b) * .1], rl: [slow * .16 - brake * .3 + settle * .1 - idle * .05 + wobble(t, 14) * tr, .02 + slow * .05 + max(0, -b) * .1],
      }, e = 1 - exp(-dt * 8);
      for (const n in go) {
        const l = limb[n]; l[0] += (go[n][0] - l[0]) * e; l[1] += (go[n][1] - l[1]) * e;
        u[n].rotation.set(l[0], 0, n === 'la' || n === 'll' ? -l[1] : l[1]);
      }
    },
    // 카메라: 몸보다 늦게 따라오고, 벽 앞에서는 다가오고, 선회하면 함께 기운다. lookAt 앞에서 view, 뒤에서 lean
    view(camera, at, st, dt, coll) {
      const f = st.flight; if (!f) return;
      const e = 1 - exp(-dt * 3.2), far = clamp(st.camDist / 12, .4, 1.6);
      up.copy(f.acc).multiplyScalar(-.045 * far).clampLength(0, 3.4 * far);
      if (calm) up.multiplyScalar(.3);
      lag.addScaledVector(up.sub(lag), e);
      // 시야각이 넓어지는 만큼 다가가 몸의 크기를 지킨다
      camera.position.sub(at).multiplyScalar(ZOOM / tan(camera.fov * PI / 360)).add(at);
      // 빠를 때 몸은 엎드려 뒤에서 보면 발바닥만 보인다. 카메라가 다가가 올라타듯 위로 돌아 등과 다리가 보이게
      near0 += (clamp((st.flyVel.length() - 18) / 50) - near0) * (1 - exp(-dt * 1.8));
      if (near0 > .001) {
        eye.copy(camera.position).sub(at); const d = eye.length(), up0 = clamp(eye.y / d, -.95, .95), rise = min(up0 + .36 * near0, max(up0, .8)), flat = hypot(eye.x, eye.z) || 1, k = d * (1 - .36 * near0), h = Math.sqrt(1 - rise * rise) / flat;
        camera.position.set(at.x + eye.x * h * k, at.y + rise * k, at.z + eye.z * h * k);
      }
      camera.position.add(lag); at.addScaledVector(lag, .4);
      // 몸을 화면 가운데보다 조금 아래에 두어 앞길이 보이게. 빠를수록 더
      sight += (clamp(st.flyVel.length() / 30, .3) * .14 * st.camDist - sight) * e;
      if (coll?.roofAt && camera.position.y < 700 + max(0, st.pos.y - f.h)) {
        let free = 1; const keep = coll.lastRoof, dx = camera.position.x - at.x, dy = camera.position.y - at.y, dz = camera.position.z - at.z;
        for (let k = .3; k <= 1.05; k += .1) if (coll.roofAt(at.x + dx * k, at.z + dz * k, 1e5) > at.y + dy * k - .3) { free = max(.25, k - .15); break; }
        coll.lastRoof = keep;
        pull += (free - pull) * (1 - exp(-dt * (free < pull ? 30 : 2.5)));
        if (pull < .995) camera.position.set(at.x + dx * pull, at.y + dy * pull, at.z + dz * pull);
        // 벽을 따라 날 때 화면이 건물 속에 들어가지 않게 벽에서 떼어 놓는다. 떨어질 때는 바로, 돌아올 때는 천천히
        if (coll.push) {
          eye.copy(camera.position); coll.push(eye, NEAR.eye, eye.y); eye.sub(camera.position); eye.y = 0;
          if (eye.lengthSq() >= shove.lengthSq()) shove.copy(eye); else shove.addScaledVector(eye.sub(shove), 1 - exp(-dt * 5));
          camera.position.add(shove);
        }
      } else pull += (1 - pull) * e;
      at.y += sight;
      if (first() || inK) inner(camera, at, st, dt, coll);
    },
    lean(camera, st, dt) {
      const f = st.flight; if (!f) return;
      roll += ((calm ? 0 : f.bank * (.22 + .3 * inK)) - roll) * (1 - exp(-dt * 5));
      const a = calm ? 0 : buffet(st.flyVel.length(), f.h) * .0035 + kick * kick * .035;
      camera.rotateZ(-roll + wobble(t, 21) * a);
      if (a) { camera.rotateX(wobble(t * 1.1, 22) * a); camera.rotateY(wobble(t * .9, 23) * a * .7); }
      visor?.draw(camera, st, dt, inK, eyes);
    },
  };
}
