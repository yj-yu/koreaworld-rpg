import { canStop, sameLevel } from './citizen-ties.js';

// 보행의 거리, 시간은 게임 추정값이다. 한 프레임의 시작 위치를 모두 저장한 뒤
// 같은 표본으로 서로의 최단 접근을 계산한다. 먼저 움직인 시민에게 유리하지 않게 한다.
const { abs, min, max, floor, sqrt, ceil } = Math;
// Wrap 4 m cells into a fixed grid. The 4 m distance check in steer removes
// aliases, including pedestrians on opposite sides of the wrapped grid.
const cell = (x, z) => ((x & 63) << 6) | (z & 63);

// vi is the point ahead. The kerb normal is stored in chain order even
// when someone walks from vi+1 to vi. At a bend the next segment differs.
export const kerbEnd = a => min(a.vi + (a.d < 0 ? 1 : 0), (a.pts.length >> 1) - 1) * 2;

// On a long pavement a direct line to the next vertex made people drift
// across the flow for a whole block. Fit a short approach to their own
// place, only if both legs are open. Distances are estimates in metres.
export function pavementApproach(a, ux, uz, length, tx, tz, coll, openWay) {
  const c = a.ch, i = a.vi * 2;
  if (!c || !(c.c <= 4) || c.p !== a.pts || c.trail || c.deck || c.bridge || c.sky || c.wy ||
      a._np || a._crossWalk || a.xg || a._rd || a.st || !coll.kindAt || i < 0 || i >= c.p.length) return;
  // Only a known dead end has room here. At a junction the exit and
  // the traffic light own the approach, even for a pair walking abreast.
  if (i === 0 && c.n0?.length !== 0 || i === c.p.length - 2 && c.n1?.length !== 0) return;
  const dx = tx - a.x, dz = tz - a.z, side = abs(dz * ux - dx * uz);
  if (side <= .45) return;
  const ahead = dx * ux + dz * uz, reach = a._cp ? max(6, side * 4) : max(5, side / .33);
  if (ahead <= reach + 3 || ahead > length + 1 || coll.kindAt(c.p[i], c.p[i + 1]) !== 2) return;
  const x = tx - ux * (ahead - reach), z = tz - uz * (ahead - reach);
  if (coll.kindAt(x, z) === 2 && openWay(a.x, a.z, x, z) && openWay(x, z, tx, tz))
    return { x, z, ux, uz };
}

// The marker belongs to one approach only. A new path discards it.
// Don't stop short in traffic or interrupt a companion or a phone call.
export function pauseAtSide(a,lead,coll) {
  if (a._cp || a._np || a._nq || a._rd || a._g || a.st || a.cmp || a.sit || a.wsPh ||
      a.gesture === 'phone' || a.talkT > 0 || a.fell || !canStop(a) ||
      !((a.x-lead.x)**2 + (a.z-lead.z)**2 <= 1.75**2) ||
      coll.kindAt?.(a.x,a.z,true) !== 2 || coll.inTrafficLane?.(a.x,a.z,a.y)) return;
  a.wt = max(a.wt || 0,lead.pause);
}

// A group can occupy the last metre of a park visit for minutes. A*
// may finish far from the original walk. Backtrack on its own waypoints
// instead of cutting straight through the park. Signal gates point in
// the outward direction, so only a route without crossings may reverse.
export function retracePark(a, remaining) {
  const nav = a._np;
  if (nav?.ch?.c !== 7 || nav.via || nav.gates?.length !== 0 || a.d !== 1 ||
      a.vi < 1 || 2*a.vi+2 !== a.pts.length) return;
  if (remaining != null && (remaining > 2.4 || !(a._walk?.scale < .08))) return;
  nav.back = true;
  a.d = -1;
  a.vi--;
  a._tv = -1;
  a._su = 0;
  return true;
}

export function pedestrianFlow(canStep) {
  const heads = new Array(64 * 64).fill(null), used = [];
  let prevDt = 0, cells = 0, tick = 0;
  const visitor = {}, leads = new Set();
  function insert(a, pair, limit, rate) {
    const { x, z } = a;
    const w = a._walk ??= { x, z, y: a.y, vx: 0, vz: 0, pair, cell: 0, next: null,
      intentX: undefined, intentZ: undefined, headingX: undefined, headingZ: undefined,
      avQ: null, passX: null, passZ: null, passSide: 0, passCheck: 0, passRoom: false,
      avS: 0, lean: 0, room: 1, by: null, blocked: 0, yielding: false,
      fx: undefined, fz: undefined, scale: undefined, tick: 0 };
    // Linked once a frame. A record linked twice makes its cell's list run back into itself, and steer never leaves that list.
    if (w.tick === tick) return;
    w.tick = tick;
    const dx = x - w.x, dz = z - w.z, k = cell(floor(x / 4), floor(z / 4));
    const inv = dx * dx + dz * dz <= limit ? rate : 0;
    w.vx = dx * inv; w.vz = dz * inv;
    w.x = x; w.z = z; w.y = a.y; w.pair = pair; w.cell = k;
    w.headingX = w.intentX; w.headingZ = w.intentZ;
    w.intentX = w.intentZ = 0;
    if (!heads[k]) used[cells++] = k;
    w.next = heads[k]; heads[k] = w;
  }
  function frame(people, dt, player, dx, dz, ambient, props) {
    // Most cells are empty even on a busy street. Retain the scratch storage.
    for (let i = 0; i < cells; ++i) heads[used[i]] = null;
    cells = 0; tick++;
    const limit = 36 * prevDt * prevDt, rate = prevDt > 0 ? 1 / prevDt : 0;
    // Who walks with company: companions name their leader in a.cmp.
    if (leads.size) leads.clear();
    for (const a of people) if (a.cmp && !a.ab) leads.add(a.cmp);
    for (const a of people) {
      if (a.ab) continue;
      insert(a, !!(a.cmp || leads.size && a.npc && leads.has(a.npc.uuid) || a._pairNow), limit, rate);
    }
    // Proxies never have companions. Preserve the old insertion order without
    // copying the entire crowd into another array on every frame.
    if (ambient) for (const a of ambient) insert(a, false, limit, rate);
    if (props) for (const a of props) insert(a, false, limit, rate);
    // 기존 근접 탐색에 장을 보는 플레이어 한 사람의 보폭을 함께 기록한다.
    // 텔레포트와 빠른 이동은 제외한다. 별도의 군중이나 스캔을 추가하지 않는다.
    visitor.next = null; visitor.headingX = visitor.headingZ = 0;
    if (player && dt > 0 && dt <= .15 && dx*dx + dz*dz <= (5.5*dt)**2) {
      const {x,y,z} = player, k = cell(floor(x/4), floor(z/4));
      visitor.x = x; visitor.y = y; visitor.z = z;
      const stride = sqrt(dx*dx + dz*dz) || 1;
      visitor.vx = dx/dt; visitor.vz = dz/dt;
      visitor.headingX = dx/stride; visitor.headingZ = dz/stride;
      if (!heads[k]) used[cells++] = k;
      visitor.next = heads[k]; heads[k] = visitor;
    }
    prevDt = dt;
  }

  // 정면에서는 우측 통행, 이미 엇갈렸으면 가까운 쪽으로 통과한다.
  // 보도 밖으로 밀리거나 걸음을 멈춘 사람에게 다가가면 속도를 줄인다.
  function steer(a, fx, fz, speed, dt, shoulder = 0, p, dx, dz) {
    // Use the cell of the same frame snapshot as the neighbour links.
    const me = a._walk, x = me.cell >> 6, z = me.cell & 63;
    me.intentX = fx; me.intentZ = fz;
    const oncoming = a.marketWalk && visitor.headingX*fx + visitor.headingZ*fz < -.88;
    if (!(me.lean <= 9)) { me.lean = 0; me.room = 1; me.avS ||= 0; } // a record made elsewhere, without these
    let encounter = false, close = null, space = .95 * .95, following = 0, turnGap = 0;
    let meet = 0, queueAt = 0, queueSide = 1.65;
    let turn = 0, brake = 1, offset = 0, facing = false, stopped = null, tq = null, left = 0, right = 0, still = false;
    const ext = a.strl ? .7 : 0; // 유모차를 미는 사람은 유모차 앞에서부터 앞사람과의 거리를 잰다
    const solo = !me.pair && !shoulder && !a._escort && !ext && !a.xg && !a._crossWalk && !a._np && !a._rd;
    for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) {
      for (let q = heads[cell(x + i, z + j)]; q; q = q.next) {
        if (q === me || q.own === me || q.y != null && me.y != null && abs(q.y - me.y) > 1.5) continue; // own: 내 유모차, 끌개
        if (q === visitor && (!a.ch?.sky && (!a.marketWalk || a.ch?.c !== 6) || !canStop(a) || a._rd || a._np || a._g ||
            a._escort || a.cmp || shoulder || a.afterMeet?.room || !sameLevel(a,q))) continue;
        const dx = q.x - me.x - fx * ext, dz = q.z - me.z - fz * ext;
        const gap = dx * dx + dz * dz;
        if (gap > 16) continue;
        if (q === me.by && gap < 2.25) still = true;
        if (gap < space && solo && !q.pair && q !== visitor && (q.headingX || q.headingZ)) {
          close = q;
          space = gap;
        }
        const ahead = dx * fx + dz * fz;
        if (ahead <= 0) continue;
        if (oncoming && q !== visitor && !q.vx && !q.vz) {
          const gap = (q.x-visitor.x)*visitor.headingZ - (q.z-visitor.z)*visitor.headingX;
          if (abs(gap) < abs(queueSide)) { queueSide = gap; queueAt = ahead; }
        }
        const vx = fx * speed - q.vx, vz = fz * speed - q.vz;
        const approach = vx * dx + vz * dz;
        if (approach <= 0) continue;
        const t = min(1.25, approach / (vx * vx + vz * vz));
        const mx = dx - vx * t, mz = dz - vz * t;
        const miss = sqrt(mx * mx + mz * mz);
        // A lone walker gives way to two walking abreast: it starts its
        // sidestep wider and earlier, while the pair keeps most of its line
        // (groups rarely split for one person; Moussaid et al. 2010).
        const yieldTo = q.pair && !me.pair, keep = me.pair && !q.pair;
        const side = dz * fx - dx * fz;
        // Let a slower walker in our lane set the pace over the entire
        // braking interval (.62 + .95 m). Switching the brake on and off
        // at the prediction cutoff gave a short step then a long one.
        // Stay on the chosen side until there is room for both shoulders.
        const along = q.headingX * fx + q.headingZ * fz;
        const free = solo && q !== visitor && !q.pair;
        if (along < -.6 && abs(side) < 1.22) encounter = true;
        const behind = ahead > .62 && ahead < 1.57 && free && along > .95 &&
          abs(side) < (me.avQ === q ? .86 : .7);
        const gain = behind ? vx * fx + vz * fz : 0;
        const follow = gain > .11 && gain < speed - .25;
        if (!follow && miss >= (yieldTo ? 1.3 : .95)) continue;
        if (oncoming && q === visitor) meet = t;
        let strength = min(1, ((yieldTo ? 1.3 : .95) - miss) * 1.5) / (.45 + t) * (keep ? .4 : 1);
        if (follow) strength = max(.18, strength);
        // While there is still room to choose, two oncoming walkers
        // keep right. At arm's length take the shorter way past.
        const threshold = free && ahead > 1.25 && along < -.75 ? .62 : .1;
        if (q.vx || q.vz) { if (side > threshold) right = max(right, strength); else left = max(left, strength); }
        if (strength > abs(turn) || strength === abs(turn) && gap < turnGap) {
          turn = side > threshold ? -strength : strength;
          offset = abs(side); tq = q; turnGap = gap; following = follow ? gain : 0;
          facing = along < -.6;
          stopped = q.headingX === 0 && q.headingZ === 0 && !q.vx && !q.vz ? q : null;
        }
        // At an alley merge both walkers can see the other slightly ahead.
        // Only one may file out, clear of the stationary .62 m envelope.
        if (abs(side) < .7 && !(side > .64 && !q.vx && !q.vz &&
            q.headingX * fx + q.headingZ * fz > .95 && dx * q.headingX + dz * q.headingZ < 0 &&
            a.ch?.c === 5 && !a._np && !a.xg && !a._crossWalk))
          brake = min(brake, max(0, (ahead - .62) / .95));
      }
    }
    // Two people coming by on both sides: dodging each in turn is a tremble. Keep to one side of a pair
    // walking together, and let two strangers pass by going straight and slowing down for them.
    if (min(left, right) > .5 * max(left, right) && !stopped && tq !== visitor && !shoulder)
      turn = tq.pair && !me.pair && me.avQ ? me.avS * abs(turn) : 0;
    // Already squeezed past somebody at arm's length: stand rather than turn round to dodge the next one.
    else if (still && tq && tq !== me.by && brake < .3 && !stopped && tq !== visitor && !shoulder && turn * me.avS < 0) { turn = 0; tq = me.by; }
    if (tq) me.by = tq; else if (!still) me.by = null;
    // People slow at once but pick up their pace over about .4 s (estimated). Somebody on the edge of
    // being in the way would otherwise stop and start this walker every other frame.
    me.room = brake = me.by && !shoulder ? min(brake, me.room + 2.5 * dt) : brake;
    // The same for the sidestep: ease into it and out of it (about .12 s, estimated), at once for the player.
    const ease = shoulder || tq === visitor ? 1 : min(1, 8 * dt);
    if (!close && !turn && brake === 1 && !shoulder && abs(me.lean) < .1) {
      me.lean = 0;
      me.avQ = me.passX = null;
      me.blocked = 0; me.yielding = false;
      me.fx = fx; me.fz = fz; me.scale = 1;
      return me;
    }
    // 유모차 앞이 서 있는 사람에 닿으면 멈춰 버리지 않고 천천히 틀어 돌아간다 (밀던 사람이 핸들을 꺾어 비켜 가듯)
    if (ext && stopped && turn) brake = max(brake, .3);
    // 마주칠 지점 곁에 손님이 서 있다면 둘 사이의 좁은 틈을 피한다.
    if (meet && queueAt && abs(queueAt - meet*speed) < 1.25)
      turn = queueSide > 0 ? -abs(turn) : abs(turn);
    // Keep the side first chosen to pass a moving walker. Re-deciding from
    // the new positions each frame let both sidestep the same way and stall
    // face to face for seconds (the sidewalk shuffle).
    if (turn && tq && !stopped) {
      if (me.avQ === tq) {
        // Release that side once someone else has forced us across it.
        if (facing && solo && !tq.pair && tq !== visitor && brake < .45 && offset > .2) me.avS = turn > 0 ? 1 : -1;
        turn = abs(turn) * me.avS;
      } else { me.avQ = tq; me.avS = turn > 0 ? 1 : -1; me.passCheck = 0; }
      // A slow walker in our lane can stay ahead for many steps. Look
      // for space beside them before starting to edge past. Still check
      // every actual step against the kerb as usual.
      if (following) {
        if (following <= .4) turn = 0;
        else {
          if (!(me.passCheck > 0)) {
            const d = .78 * me.avS;
            me.passRoom = canStep(tq.x - fz * d, tq.z + fx * d, a);
            // Try the open side at the kerb, unless that would cut
            // across an oncoming walker or a neighbour already beside us.
            if (!me.passRoom && !encounter && !close && offset < .31 &&
                canStep(tq.x + fz * d, tq.z - fx * d, a)) {
              me.avS = -me.avS;
              turn = -turn;
              me.passRoom = true;
            }
            me.passCheck = .6;
          }
          me.passCheck -= dt;
          if (!me.passRoom) turn = 0;
        }
      }
    } else if (!turn) me.avQ = null;
    // Round a standing person too, unless they are clearly on that side.
    else if (me.avQ === tq && offset < .35) turn = abs(turn) * me.avS;
    else { me.avQ = tq; me.avS = turn > 0 ? 1 : -1; }
    let side = 0;
    if (!stopped || !me.headingX && !me.headingZ) me.passX = null;
    const minTurn = .12;
    if (turn || me.lean) {
      // 보도 끝에 멈춰 있는 사람은 바로 옆 한 걸음이 열려 있어도 지나갈 폭이
      // 부족할 수 있다. 아직 거리가 있을 때 그 사람 옆의 통과 공간을 확인한다.
      if (stopped && me.passX === stopped.x && me.passZ === stopped.z) {
        turn = abs(turn) * me.passSide;
      } else if (stopped && offset < .7 && (stopped.x - me.x) * fx + (stopped.z - me.z) * fz > 1.3) {
        const d = turn > 0 ? .8 : -.8;
        if (!canStep(stopped.x - fz * d, stopped.z + fx * d, a) &&
            canStep(stopped.x + fz * d, stopped.z - fx * d, a)) {
          // 같은 사람을 통과하는 중에는 회피 방향을 바꾸지 않는다.
          me.passX = stopped.x; me.passZ = stopped.z;
          me.passSide = d > 0 ? -1 : 1;
          turn = -turn;
        }
      }
      turn = me.lean += (turn - me.lean) * ease;
      // 보도 가장자리에서는 옆걸음을 줄인다. 이미 비켜선 사람 쪽으로 방향을 뒤집지 않는다.
      const look = max(.15, speed * dt), forward = max(.25, brake);
      for (let s = turn; abs(s) > minTurn; s *= .5) {
        const d = look / sqrt(forward * forward + s * s);
        const x = me.x + fx * forward * d, z = me.z + fz * forward * d;
        if (canStep(x - fz * s * d, z + fx * s * d, a)) { side = s; break; }
        if (offset < .1 && canStep(x + fz * s * d, z - fx * s * d, a)) {
          side = me.lean = -s; me.avS = -me.avS;
          // On a skew crossing the normal passing side can face a red
          // signal. Keep the safe side until past the person at the kerb.
          if (stopped && a.xg === 1) {
            me.passX = stopped.x; me.passZ = stopped.z;
            me.passSide = side > 0 ? 1 : -1;
          }
          break;
        }
      }
    }
    // Yield a little shoulder room to a friend, only on free pavement.
    // Avoidance always takes priority and can still make this walker stop.
    // Below the steering cutoff a neighbour can suggest the same sidestep
    // without actually moving us. Don't let that close the player's lane.
    const sameSide = turn*shoulder > 0 && abs(turn) <= minTurn && brake === 1 && a.afterMeet?.room*shoulder > 0;
    if (shoulder && (!turn || sameSide) && canStep(me.x + (fx - fz*shoulder)*.4, me.z + (fz + fx*shoulder)*.4, a))
      side = shoulder;
    // A stopped neighbour can make the usual sidestep cut across the
    // player's lane. Only use the middle of a measured gap when walking
    // parallel, with room for both shoulders and no need to brake.
    if (stopped && p && brake === 1 && turn*shoulder < 0 && a.afterMeet?.room*shoulder > 0) {
      const lane = a.afterMeet.room, stride = Math.hypot(dx,dz) || 1;
      const ux = dx/stride, uz = dz/stride;
      const playerGap = lane*((p.x-me.x)*uz - (p.z-me.z)*ux);
      const otherGap = lane*((me.x-stopped.x)*uz - (me.z-stopped.z)*ux);
      const alignment = ux*fx+uz*fz, drift = ux*fz-uz*fx;
      if (alignment > .985 && playerGap > .55 && otherGap > .64 && playerGap+otherGap >= 1.44) {
        const slope = lane*min(.38,max(-.38,(otherGap-playerGap)*1.7));
        const mid = (slope*alignment-drift)/(alignment+slope*drift);
        if (canStep(me.x+(fx-fz*mid)*.4, me.z+(fz+fx*mid)*.4, a)) {
          side = mid;
          a.afterMeet.sharedLane = true;
        }
      }
    }
    const forward = side ? max(.25, brake) : brake;
    const inv = 1 / (sqrt(forward * forward + side * side) || 1);
    me.fx = (fx * forward - fz * side) * inv;
    me.fz = (fz * forward + fx * side) * inv;
    // Pace grows with the sidestep, so that a slight one never switches between standing and .72.
    me.scale = brake + .72 * (1 - brake) * min(1, abs(side) * 2);
    // A second walker can block the selected passing side. Share the
    // remaining space with the nearest pedestrian, even on a sidestep.
    if (close) {
      const toward = ((close.x - me.x) * me.fx + (close.z - me.z) * me.fz) * speed * dt;
      // Split the available squared distance between two moving people.
      // If the neighbour is behind us, keep going without the sidestep.
      if (toward > 0 && space - .62 * .62 < 4 * toward * me.scale) {
        if (brake > .08 && (close.x - me.x) * fx + (close.z - me.z) * fz <= 0) {
          me.fx = fx; me.fz = fz; me.scale = brake;
        } else me.scale = max(0, (space - .62 * .62) / (4 * toward));
      }
    }
    // 나란히 설 수도 없는 좁은 길에서 서로 마주 보고 멈췄을 때만 한 사람이 돌아선다.
    me.blocked = facing && me.scale < .08 ? (me.blocked || 0) + dt : 0;
    me.yielding = me.blocked > 2 && (abs(fx) > abs(fz) ? fx : fz) < 0;
    return me;
  }
  return { frame, steer };
}

// One approaching pedestrian can negotiate passage with the player. Distances
// (metres) and reaction times (seconds) are gameplay estimates. Only change
// the stride along the safe route, never choose a new direction or waypoint.
export function sidewalkCourtesy(onPavement) {
  let encounter = null, next = 0;
  function reset() { encounter = null; }
  // Drop the reference on the first missed walking step, even if the player
  // has left the street and there are no more nearby candidates.
  function frame(now, dt, enabled) {
    if (encounter && (!enabled || now - dt - encounter.last > .001)) reset();
  }

  function scale(a, fx, fz, speed, p, vx, vz, now, dt) {
    if (now < next || !a.npc?.uuid || !(a.npc.age >= 19) || !canStop(a) ||
        a._escort || a.cmp || a._cp || a._rd || a.hl || a.st || a.sit || a.wt > 0 || a.wv > 0 ||
        a.grT > 0 || a.talkT > 0 || a.specT > 0 || a.bkT > now - 7 || !sameLevel(a,p)) return 1;

    if (encounter && encounter.actor !== a) return 1;
    const dx = p.x - a.x, dz = p.z - a.z, ahead = dx * fx + dz * fz;
    const side = dz * fx - dx * fz, v2 = vx * vx + vz * vz;
    if (!encounter) {
      if (a.gm > now || speed < .6 || speed > 2.2 || ahead < .9 || v2 < .64 || v2 > 6.25 ||
          dx * vx + dz * vz >= 0) return 1;
      // Would both reach the same patch of pavement within the next few steps?
      const rx = speed * fx - vx, rz = speed * fz - vz;
      const t = (dx * rx + dz * rz) / (rx * rx + rz * rz);
      if (!(t >= .65 && t <= 1.45) || (dx - rx * t) ** 2 + (dz - rz * t) ** 2 > .52 ** 2) return 1;
      const crossing = abs(side) > .95 && abs(vx * fz - vz * fx) > .75 * sqrt(v2);
      if (!crossing && (abs(side) > .55 || vx * fx + vz * fz > -.8 * sqrt(v2))) return 1;
      if (!onPavement(a.x,a.z) || !onPavement(p.x,p.z)) return 1;
      encounter = {actor:a, start:now, fx, fz, side, crossing, pause:0, offered:false};
    }
    const e = encounter, elapsed = now - e.start;
    e.last = now;
    const across = side * Math.sign(e.side);
    if (elapsed > 2.2 || ahead < .15 || fx * e.fx + fz * e.fz < .96 || v2 > 6.25 ||
        (e.crossing && (across < -.85 || across > abs(e.side) + .3))) {
      reset();
      return 1;
    }
    // Stopping short of their path at a junction, or stepping aside head-on.
    e.pause = v2 < .09 ? e.pause + dt : 0;
    const clear = e.crossing ? across > .9 && e.pause >= .22 :
      abs(side) > .9 && abs(side - e.side) > .65;
    if (!e.offered && clear && elapsed > .18 && ahead < 2.8 && !(a.gm > now)) {
      a.gl = '아, 비켜 주셔서 고마워요.';
      a.courtesyUntil = a.gm = now + 2.1;
      a.nodAt = now;
      next = now + 8;
      reset();
      return 1;
    }
    if (!e.crossing) return 1;
    if (!e.offered && across < .85 && !(a.gm > now)) {
      a.gl = '먼저 가세요.';
      a.courtesyUntil = a.gm = now + 1.8;
      e.offered = true;
    }
    return max(0, 1 - elapsed * 2.6);
  }
  return { frame, scale, reset };
}

// Stored coordinates are rounded to four decimal places. A 30 m radius
// represents a short stretch of pavement, not an exact shop or doorway.
function recentWalk(entries, now, tag, duration) {
  if (!Array.isArray(entries)) return;
  for (let i = entries.length - 1; i >= 0; i--) {
    const e = entries[i];
    if (Number.isFinite(e?.[1]) && now >= e[1] && now - e[1] < duration &&
        Array.isArray(e[5]) && e[5].includes(tag)) return e;
  }
}

export const recentRain = (entries, now) => recentWalk(entries, now, 'umbrella', 864e5);
export const recentStroll = (entries, now) => recentWalk(entries, now, 'stroll', 7 * 864e5);

// A familiar face offers one more walk on a different street. The seven
// days and 150 m separation are game rules, independent of district borders.
export const OTHER_STREET = 8, SHARED_STREET = 16, FRIEND_STREET = 32, MEET_STREET = 64;
export const isWalkOffer = bit => bit === 4 || bit === OTHER_STREET || bit === SHARED_STREET || bit === FRIEND_STREET || bit === MEET_STREET;
export function walkGreeting(record, now, rainy, clear, a, toX, toZ) {
  if (!record) return 0;
  const rain = recentRain(record.m,now);
  if (clear && !rainy) {
    const walk = recentStroll(record.m,now);
    // Leave an hour before another chance after a missed turn or a red
    // light. Only four metres together can spend the original memory.
    const rest = record.walkOffer > now - 36e5 && record.walkOffer <= now;
    // Only a completed second walk leaves a place memory. Let the encounter
    // settle for an hour, even after a reload. Newer outings take priority.
    const shared = recentWalk(record.m,now,'sharedStreet',7 * 864e5);
    if (shared && (!walk || shared[1] >= walk[1]) && (!rain || shared[1] >= rain[1])) {
      if (now - shared[1] < 36e5 || record.sharedSeen >= shared[1] || rest && record.walkOffer >= shared[1] ||
          !Number.isFinite(shared[3]) || !Number.isFinite(shared[4])) return 0;
      return Math.hypot(a.x - toX(shared[4]), a.z - toZ(shared[3])) <= 30 ? SHARED_STREET : 0;
    }
    if (walk && (!rain || walk[1] >= rain[1])) {
      if (record.strollSeen >= walk[1] || rest && record.walkOffer >= walk[1] || !Number.isFinite(walk[3]) || !Number.isFinite(walk[4])) return 0;
      return Math.hypot(a.x - toX(walk[4]), a.z - toZ(walk[3])) >= 150 ? OTHER_STREET : 0;
    }
  }
  return rainGreetingBit(rain,rainy,clear,a,toX,toZ);
}

export function rainGreetingBit(memory, rainy, clear, a, toX, toZ) {
  if (!memory) return 0;
  if (rainy) return 1;
  if (clear && Number.isFinite(memory[3]) && Number.isFinite(memory[4]) &&
      Math.hypot(a.x - toX(memory[4]), a.z - toZ(memory[3])) <= 30) return 4;
  return 2;
}

function canPair(a,p,now) {
  if (!a?._walk || !a.npc?.uuid || !(a.npc.age >= 19) || !sameLevel(a,p) || !canStop(a)) return false;
  return !(a.sit || a.st || a._escort || a.cmp || a._cp || a._rd || a.hl || a.wv > 0 ||
    a.grT > 0 || a.talkT > 0 || a.specT > 0 || a.bkT > now - 7 || a.activity === 'dog_walk');
}

// Keep optional solo stops out of walks with the player or another citizen.
// A one-sided link left over after parting is not a shared walk.
function sharingWalk(a, partner, now) {
  return a.afterMeet || a.strollUntil > now || partner === a ||
    a._wt && a._cp?._cp === a && a._cp._wt === a._wt;
}

export function canPauseAlone(a, partner, now) {
  return !a.cmp && !a.sit && !a.st && !a.strl && !(a.wt > 0) && canStop(a) &&
    !sharingWalk(a, partner, now);
}

// Optional stops at a path vertex are separate from signals and scheduled arrivals.
// Keep the original roll for the direction and duration of a stop.
export function pauseAtWaypoint(a, partner, now, chance, scale, random = Math.random) {
  if (sharingWalk(a, partner, now)) return;
  const r = random();
  if (chance && r < chance[1] * scale) {
    a.wt = chance[2] + random() * (chance[3] - chance[2]);
    a.ph = a.wt >= 5.3 && r < chance[1] * .25;
    return r;
  }
}

// A real conversation can lead directly to a walk, even without earlier rain.
// Leave routes, right of way and the player's walking speed untouched.
export function canJoinWalk(a,p,now,paved) {
  return canPair(a,p,now) && !(a.wt > 0) && paved(a.x,a.z) && paved(p.x,p.z);
}

// Both people can end up on precisely the same line after approaching
// from behind. Check space for one shoulder on this leg only, before
// suggesting a sidestep. Never move the player or change the destination.
export function offerRoom(a,p,dx,dz,coll) {
  const x = a._tx-a.x, z = a._tz-a.z, d = Math.hypot(x,z);
  if (!(d > 5.4) || a._np || !canStop(a) || !coll?.kindAt) return 0;
  const fx = x/d, fz = z/d, forward = fx*dx + fz*dz;
  const along = fx*(p.x-a.x) + fz*(p.z-a.z), across = fz*(p.x-a.x) - fx*(p.z-a.z);
  if (!(along < -.7 && forward > 0 && abs(across) < .55 &&
      abs(across - along*(fz*dx-fx*dz)/forward) < .55)) return 0;
  const pass = across + (3-along)*(fz*dx-fx*dz)/forward;
  const q = {x:0,z:0};
  for (const side of [pass < 0 ? -1 : 1,pass < 0 ? 1 : -1]) {
    if (across*side < -.5) continue;
    let clear = true;
    for (let j=0;j<=11;j++) {
      const u = a.x+fx*j*.45, v = a.z+fz*j*.45;
      q.x = u-fz*side; q.z = v+fx*side;
      if (coll.kindAt(q.x,q.z,true) !== 2 || coll.kindAt(u-fz*side*1.4,v+fx*side*1.4,true) === 1 ||
          coll.hits?.(q,.4) || coll.inTrafficLane?.(q.x,q.z,a.y)) { clear = false; break; }
    }
    if (clear) return side;
  }
  return 0;
}

// Match the steps of one neighbour on the same pavement. Distances and
// response times are game estimates. Steering always owns the route.
export function rainWalk(paved, remembers = () => false, dry = false) {
  let asked = false, waited = false;
  let familiar = false, waitUntil = 0, ease = 0;
  let actor, metres = 0, cover = 0, lastStep = 0, nextInvite = 0;
  const canopy = {};
  // Count only consecutive visible walking frames. A passing glimpse must
  // not spend a one-time invitation, even when the player later reloads.
  let invited = null, reader = null, readTime = 0, lastRead = -1;
  function readOffer(a, now, dt) {
    if (a !== reader || Math.abs(now - lastRead - dt) > 1e-5) readTime = 0;
    reader = a;
    lastRead = now;
    readTime += dt;
    if (readTime < .45 || (a.rainHeard & a.rainBit)) return false;
    invited = a;
    a.strollUntil = now + 6;
    a.rainHeard |= a.rainBit;
    return true;
  }
  function reset() {
    if (actor) actor.sharedCanopy = null;
    actor = null; asked = waited = familiar = false; metres = cover = ease = 0;
  }
  // A neighbour can stay loaded while the player changes bodies. A rain
  // greeting from the previous relationship must not follow the new one.
  function changeBody(nearby) {
    reset();
    nextInvite = 0;
    invited = reader = null;
    for (const a of nearby) {
      if (a.walkBack) {
        if (a.gm === a.walkBack.bubble) a.gm = 0;
        if (a.walkBack.look) a.meetTurn = undefined;
        a.walkBack = undefined;
      }
      a.afterMeet = undefined;
      a.strollUntil = a.rainBit = a.rainHeard = a.rainGreeting = 0;
      if (!a.rainUntil || a.gm !== a.rainUntil) continue;
      a.gl = '';
      a.gw = a.gm = a.courtesyUntil = a.rainUntil = 0;
    }
  }
  // The hand and canopy use the same world-space anchor. Keep the shaft
  // vertical, with room over both heads as the walkers come together.
  function place(p) {
    if (dry || !cover) return;
    const x = actor.x + Math.cos(actor.yaw) * .12, z = actor.z - Math.sin(actor.yaw) * .12;
    const y = actor.y + (actor.hM || 1.6) + .3;
    canopy.x = x + ((actor.x + p.x) * .5 - x) * cover;
    canopy.z = z + ((actor.z + p.z) * .5 - z) * cover;
    canopy.y = y + (max(y,p.y + 2.08) + .08 - y) * cover;
    canopy.weight = cover;
    actor.sharedCanopy = canopy;
  }
  function pace(a, speed, forward) {
    if (actor !== a || forward < .7 || forward > 2 || !canStop(a)) return speed;
    // A familiar neighbour briefly yields room for a walker half a step back.
    if (ease < 0) return max(speed, min(speed * 1.25, 2, forward - ease));
    if (ease) return min(speed, max(speed * .65, forward - ease));
    return speed + (max(speed * .65, min(speed * 1.25, forward)) - speed) * cover;
  }

  // A friend can slow down while the player reads the invitation, then
  // close a small gap at a normal walking pace. Use the start of the frame
  // for both positions. The ordinary avoidance and signal rules run next.
  let shoulder = 0;
  function match(a,speed,p,dx,dz,fx,fz,now,dt) {
    shoulder = 0;
    if (!canJoinWalk(a,p,now,paved)) return speed;
    const x = p.x - dx - a.x, z = p.z - dz - a.z;
    const ahead = x*fx + z*fz, across = abs(x*fz - z*fx);
    const forward = (dx*fx + dz*fz)/dt;
    // Match a slight angle between the guest's approach and this leg.
    // Stay inside the checked strip and keep the normal yielding rules.
    const date = a.afterMeet, side = date?.room;
    if (side && forward > .45 && forward <= 2 && a.vi === date.leg && abs(ahead) < 1.6) {
      const gap = (x*fz - z*fx)*side;
      const lateral = (dx*fz - dz*fx)*side / (dt*forward);
      const off = ((a._tx-a.x)*date.fz - (a._tz-a.z)*date.fx)*side;
      if (gap > -.55 && gap < 1.32 && abs(lateral)<.5) {
        // Ease back into step once we pass the person waiting by the kerb.
        const limit = date.sharedLane && gap > .62 ? .42-lateral : 1.8;
        const turn = min(limit, max(-.46, (.9-gap)*4-lateral));
        if (turn>0 ? off < .97 : off > -.95) shoulder = side*turn;
        if (gap < .72) return min(speed,1.04);
      }
    }
    // A friend who fell a few steps behind (stepping round an oncoming
    // walker) hurries to catch up rather than giving up on the walk.
    if (across > 1.35 || ahead > 3.4 || ahead < -1.6) return speed;
    // Someone passing on the far side can squeeze the friend in toward the
    // player. Keep matching steps and drift back out to shoulder room
    // instead of letting the pair fall apart (game estimate).
    if (across < .56) shoulder = (x*fz > z*fx ? 1 : -1) * .22;
    // During a sidestep the along-path component can be much smaller
    // than the actual stride. Braking by that fraction each frame stalls
    // high refresh displays before the two walkers have come alongside.
    const last = max(0,min(2,side ? Math.hypot(a._walk.vx,a._walk.vz) : a._walk.vx*fx + a._walk.vz*fz));
    if (forward < .45) {
      if (dx*dx + dz*dz > .15*.15*dt*dt || ahead > .45 || !(a.bondUntil - now > 2 || actor === a && cover)) return speed;
      return min(speed,max(.12,last - 2.8*dt));
    }
    if (forward > 2 || forward*forward*dt*dt < .82*.82*(dx*dx + dz*dz)) return speed;
    if (!shoulder && across < .84 && abs(ahead) < .65)
      shoulder = (x*fz > z*fx ? 1 : -1) * min(.22, (.84 - across)*2);
    // A player holding formation may follow the previous rendered frame.
    // Correcting that tiny lag every step made both walkers slow to a crawl.
    const lag = Math.sign(ahead) * max(0,abs(ahead)-.10);
    const target = max(.5,min(1.9, forward + .95*lag));
    return max(last - 2.8*dt, min(last + 2.8*dt, target));
  }

  function step(a, p, dx, dz, now, dt) {
    if (actor !== a) reset();
    if (dry && !cover && !(a?.strollUntil > now)) return reset();
    if (!canPair(a,p,now)) return reset();
    const x = p.x - a.x, z = p.z - a.z;
    const ax = a.x - a._walk.x, az = a.z - a._walk.z;
    const stride = sqrt(ax * ax + az * az), move = sqrt(dx * dx + dz * dz);
    const gap2 = x * x + z * z;
    if (gap2 > 2.4 ** 2 || !paved(a.x,a.z) || !paved(p.x,p.z) || move > 2.3 * dt || stride > 2.3 * dt) return reset();
    // No distance for pausing, bumping into someone, following behind, or
    // walking the other way. Allow a brief hesitation at a path vertex.
    if (stride < .45 * dt || move < .45 * dt) {
      // A returning companion can catch up during a brief voluntary stop.
      // Never count the stop as part of the four metres together.
      if (asked && !cover && now < waitUntil && move < .15 * dt && stride >= .45 * dt &&
          gap2 <= 1.55 ** 2 && now - lastStep <= 1) {
        if (now - lastStep >= .2) waited = true;
      } else if (now - lastStep > .3 || gap2 > 1.35 ** 2) reset();
      return;
    }
    const forward = (ax * dx + az * dz) / stride;
    if (forward < .82 * move) return reset();
    if (!actor) {
      if (a.gm > now && a.gm !== a.rainUntil) return;
      familiar = remembers(a.npc.uuid);
      waitUntil = now + 2;
      actor = a;
    }
    lastStep = now;
    const across = abs(x * az - z * ax) / stride;
    const behind = -(x * ax + z * az) / stride;
    ease = familiar && now < waitUntil && across >= .56 && across <= 1.1 &&
      behind > .35 && behind < 1.35 && cover < 1 ? min(.3, behind - .35) : 0;
    // This friend can also catch up half a step, without running or
    // leaving their own route. Ignore anyone ahead in single file.
    if (dry && isWalkOffer(a.rainBit) && a.rainBit !== 4 && now < waitUntil && cover < 1 &&
        across >= .56 && across <= 1.1 && behind < -.35 && behind > -1.35)
      ease = max(-.3, behind + .35);
    const beside = across >= .56 && gap2 <= 1.28 ** 2 && abs(x * ax + z * az) <= .72 * stride;
    const before = metres;
    if (beside) {
      metres += min(stride, forward);
      cover = min(1, metres / .55);
      if (before < 4 && metres >= 4) {
        if (dry) a.strollUntil = 0;
        return dry ? 'stroll' : 'together';
      }
    } else if (cover) return reset();
    if (dry) return;
    if (!before && familiar && now < waitUntil && now >= nextInvite &&
        behind < -.72 && behind >= -1.35 && across >= .56 && across <= 1.1 &&
        (!(a.gm > now) || a.gm === a.rainUntil)) {
      asked = true;
      nextInvite = now + 14;
      return 'wait';
    }
    if (!before && now >= nextInvite && !(a.gm > now)) {
      nextInvite = now + 14;
      return 'invite';
    }
  }
  function partner(nearest, people, now) {
    if (dry) {
      if (cover && people.includes(actor)) return actor;
      // A closer passer-by can still be the talk target.
      if (!(invited?.strollUntil > now) || !people.includes(invited)) invited = null;
      return invited;
    }
    return (cover || asked && lastStep < waitUntil) && people.includes(actor) ? actor : nearest;
  }
  return { step, pace, match, place, reset, changeBody, partner, readOffer, get shoulder() { return shoulder; }, get pending() { return invited || actor; }, get waited() { return waited; }, get actor() { return actor; }, get cover() { return cover; } };
}

// A* 꼭짓점은 긴 직선 양끝에만 있을 수 있다. 진입 직전의 보도에서 대기하고,
// 횡단 중인 시민은 신호가 바뀌어도 길 한가운데에서 다시 서지 않는다.
// gates[i]는 꼭짓점 i로 향할 때 검사할 신호 중심과 횡단 방향이다.
export function pedestrianRoute(pts, grid, cellOf) {
  const path = [], gates = [];
  let start = -1;
  function push(x, z) {
    if (x !== path.at(-2) || z !== path.at(-1)) path.push(x, z);
  }
  function finish(x, z) {
    if (start >= 0) {
      const ax = path[start - 2], az = path[start - 1];
      gates[start / 2] = [(ax + x) / 2, (az + z) / 2, x - ax, z - az];
      start = -1;
    }
  }
  let [px, pz] = pts[0];
  const onRoad = (x, z) => {
    const c = cellOf(grid, x, z);
    return c >= 0 && (grid.kind[c] === 3 || grid.kind[c] === 1 && (grid.cost?.[c] ?? 90) !== 27);
  };
  push(px, pz);
  let crossing = onRoad(px, pz);
  for (let i = 1; i < pts.length; i++) {
    const [ax, az] = pts[i - 1], [bx, bz] = pts[i];
    const n = max(1, ceil(Math.hypot(bx - ax, bz - az) / .5));
    for (let j = 1; j <= n; j++) {
      const x = ax + (bx - ax) * j / n, z = az + (bz - az) * j / n;
      const road = onRoad(x, z);
      if (road && !crossing) {
        push(px, pz);
        start = path.length;
      }
      if (!road && crossing) finish(x, z);
      crossing = road;
      px = x; pz = z;
    }
    push(bx, bz);
  }
  finish(px, pz);
  return { path, gates };
}

// Alleys are shared space. Their source lines often run all the way to
// the centre of a much wider road. Cut the *walk* there without touching
// the vehicle graph. Keep both sides, and never bridge over the cut.
// Neighbouring pieces of pavement overlap at their ends by up to some metres. Somebody who steps over to the next piece heads for the first
// point that still lies before them, not back to its end. vi: the end they come in at, d: the way they go along it.
export function passed(p, vi, d, x, z, reach = 9) {
  const end = d > 0 ? (p.length >> 1) - 1 : 0;
  for (let gone = 0; vi !== end && gone < reach; vi += d) {
    const ax = p[2 * vi], az = p[2 * vi + 1], dx = p[2 * (vi + d)] - ax, dz = p[2 * (vi + d) + 1] - az, L = Math.hypot(dx, dz) || 1;
    // before this point, or on another line altogether
    if ((x - ax) * dx + (z - az) * dz <= 0 || Math.abs((x - ax) * dz - (z - az) * dx) > 5 * L) break;
    gone += L;
  }
  return vi;
}

export function* trimAlleys(chains, coll, height, cover, buildings, grid) {
  if (!coll.inTrafficLane) return chains;
  const out = [];
  let probes = 0;
  for (const c of chains) {
    if (c.c <= 4) { out.push(c); continue; }
    const {p,u,l} = c;
    let from = 0;
    for (let i = 1; i < u.length; i++) {
      const a=2*i-2, x=p[a], z=p[a+1], dx=p[a+2]-x, dz=p[a+3]-z;
      const length=u[i]-u[i-1], n=ceil(length/.55);
      for (let j = i === 1 ? 0 : 1; j <= n; j++) {
        if (!(++probes & 63)) yield;
        const t=j/n, px=x+dx*t, pz=z+dz*t;
        if (coll.inTrafficLane(px,pz,height(px,pz))) {
          const at=u[i-1]+length*t;
          // Leave a quarter metre beyond the last potentially occupied sample.
          if (at-.8-from >= 10) out.push(section(c,from,at-.8,height));
          from=at+.8;
        }
      }
    }
    if (!from) out.push(c);
    else if (l-from >= 10) out.push(section(c,from,l,height));
  }
  return grid && coll.push ? yield* clearAlleys(out,coll,height,cover,buildings,grid) : out;
}

// Four-metre waypoints can straddle a shop corner. Reuse netSteps' 75 m
// building grid and test the actual wall spans, including narrow slivers
// between samples. Ignore overhead walls and other levels via the collider.
function alleyWall(p, k, buildings, grid, coll, height) {
  const x=p[k], z=p[k+1], u=p[k+2], w=p[k+3], dx=u-x, dz=w-z;
  const x0=min(x,u), x1=max(x,u), z0=min(z,w), z1=max(z,w);
  let lo=2, hi=-1;
  for (let i=floor(x0/75);i<=floor(x1/75);i++) for (let j=floor(z0/75);j<=floor(z1/75);j++) {
    for (const index of grid.get(i*65536+j)||[]) {
      const b=buildings[index];
      if (b.x0>x1 || b.x1<x0 || b.z0>z1 || b.z1<z0 || b.ledge || !b.pts) continue;
      const q=b.pts;
      for (let a=0,h=q.length-2;a<q.length;h=a,a+=2) {
        const ex=q[a]-q[h], ez=q[a+1]-q[h+1], det=dx*ez-dz*ex;
        if (!det) continue;
        const rx=q[h]-x, rz=q[h+1]-z, t=(rx*ez-rz*ex)/det, s=(rx*dz-rz*dx)/det;
        if (!(t>=0 && t<=1 && s>=0 && s<=1)) continue;
        const px=x+dx*t, pz=z+dz*t;
        if (!coll.push({x:px,z:pz},.03,height(px,pz))) continue;
        lo=min(lo,t); hi=max(hi,t);
      }
    }
  }
  if (hi>=0) return [lo,hi];
}

// Only bend the walking line. Blend back into the original lane over the
// adjoining segment. A shifted terminal must clear the wall itself. Never
// leave the mapped surface or turn a driveway into a new road crossing.
function* skirtWall(p,k,coll,height,cover) {
  const x=p[k],z=p[k+1],dx=p[k+2]-x,dz=p[k+3]-z,len=Math.hypot(dx,dz);
  const nx=-dz/len,nz=dx/len;
  let tests=0;
  function* clear(a,b) {
    const ux=b[0]-a[0], uz=b[1]-a[1], d=Math.hypot(ux,uz), n=ceil(d/.23);
    if (d<.48) return false;
    let y=height(...b);
    for (let j=n;j>=0;j--) {
      if (!(++tests&7)) yield;
      const t=j/n, u=a[0]+ux*t, w=a[1]+uz*t, h=height(u,w);
      if (abs(h-y)>.08 || coll.push({x:u,z:w},min(.4,t*d*.5),h) || coll.inTrafficLane(u,w,h) || !coll.kindAt(u,w) || cover(u,w)===3) return false;
      y=h;
    }
    return true;
  }
  for (const pad of [2,4,0]) {
    const left=max(0,k-pad), right=min(p.length-2,k+2+pad), trim=pad===2?0:.16;
    const a=pad && left===k?null:p.slice(left,left+2), b=pad && right===k+2?null:p.slice(right,right+2);
    for (const d of [.55,-.55,.85,-.85,1.15,-1.15,1.45,-1.45,1.8,-1.8,2.2,-2.2,2.6,-2.6]) {
      if ((!a || !b) && abs(d)>1.5) break;
      // Parallel and tapered offsets at a bend, in increasing lateral order.
      for (let j=0;j<3;j++) {
        const f=j===1?d*.35:d, g=j===2?d*.35:d;
        const l=[x+dx*trim+nx*f,z+dz*trim+nz*f], r=[p[k+2]-dx*trim+nx*g,p[k+3]-dz*trim+nz*g];
        if (!(yield* clear(l,r))) continue;
        if (a ? !(yield* clear(a,l)) : coll.push({x:l[0],z:l[1]},.4,height(...l))) continue;
        if (b && !(yield* clear(b,r))) continue;
        p.splice(left+(a?2:0),right-left-2+(a?0:2)+(b?0:2),...l,...r);
        return left;
      }
    }
  }
  return -1;
}

function* clearAlleys(chains,coll,height,cover,buildings,grid) {
  const out=[];
  let steps=0;
  for (const c of chains) {
    if (c.c<=4) { out.push(c); continue; }
    const {p,u}=c;
    let changed=false,blocked=false;
    for (let k=p.length-4;k>=0;k-=2) {
      if (!(++steps&15)) yield;
      if (!alleyWall(p,k,buildings,grid,coll,height)) continue;
      const left=yield* skirtWall(p,k,coll,height,cover);
      if (left<0) blocked=true;
      else { changed=true; k=left; }
    }
    if (changed) {
      u.length=1; c.l=0;
      for (let i=2;i<p.length;i+=2) u.push(c.l+=Math.hypot(p[i]-p[i-2],p[i+1]-p[i-1]));
      const m=(p.length>>2)*2;
      c.x=p[m]; c.z=p[m+1];
      c.y0=height(p[0],p[1]); c.y1=height(p.at(-2),p.at(-1));
    }
    if (!blocked) { out.push(c); continue; }
    // A pinch with no clear detour cannot join the two halves of a lane.
    let start=0;
    for (let i=1;i<u.length;i++) {
      const span=alleyWall(p,2*i-2,buildings,grid,coll,height);
      if (!span) continue;
      const len=u[i]-u[i-1], end=u[i-1]+span[0]*len-.65;
      if (end-start>=10) out.push(section(c,start,end,height));
      start=u[i-1]+span[1]*len+.65;
    }
    if (!start) out.push(c);
    else if (c.l-start>=10) out.push(section(c,start,c.l,height));
  }
  return out;
}

function section(c, start, end, height) {
  const p=[],u=[], l=end-start;
  let i=1;
  function at(s) {
    while (c.u[i] < s) i++;
    const t=(s-c.u[i-1])/(c.u[i]-c.u[i-1]), k=2*i-2;
    p.push(c.p[k]+(c.p[k+2]-c.p[k])*t,c.p[k+1]+(c.p[k+3]-c.p[k+1])*t);
    u.push(s-start);
  }
  at(start);
  for (; c.u[i] < end; i++) if (c.u[i] > start) {
    p.push(c.p[2*i],c.p[2*i+1]); u.push(c.u[i]-start);
  }
  at(end);
  const m=(p.length>>2)*2;
  return {...c,p,u,l,x:p[m],z:p[m+1],y0:height(p[0],p[1]),y1:height(p.at(-2),p.at(-1)),n0:[],n1:[]};
}

// 보도 끝점 사이의 연결. 0은 연결 불가, 1은 보도, 2는 신호를 확인할 횡단이다.
// 서울 일반도로에서 길이만 보면 4m 골목 입구를 그대로 건너고 긴 보도에서 신호를 기다렸다.
export function pedestrianLink(coll, roofAt, coverAt, ax, az, bx, bz, d, checkRoad, paint, heightAt, alley) {
  let sw = 0, pavement = true, crossing = false;
  for (let i = 1; i < 4; i++) {
    const x = ax + (bx - ax) * i / 4, z = az + (bz - az) * i / 4;
    if (roofAt(x, z) > -1e8 || coverAt(x, z) === 3) return 0;
    // kindAt은 보도를 2, 횡단보도와 차도를 1로 돌려준다. 보도면 삼각형을 다시 찾지 않는다.
    const kind = checkRoad ? coll.kindAt?.(x, z) : 0;
    if (kind === 2) sw++;
    else {
      pavement = false;
      if (kind === 1) crossing = true;
      if ((d > 4.8 || paint && kind === 1) && coll.sidewalkAt?.(x, z, 2) > -1e8) {
        if (checkRoad && paint && !paint(x,z)) return 0;
        sw++;
      }
    }
  }
  if (d > 4.8 && sw < 2) return 0;
  if (alley && coll.inTrafficLane) {
    const n = ceil(d/.25);
    for (let i=0;i<=n;i++) {
      const t = n ? i/n : 0, x=ax+(bx-ax)*t, z=az+(bz-az)*t;
      const h=heightAt(x,z);
      if (coll.inTrafficLane(x,z,h) || roofAt(x,z)>-1e8 && coll.push?.({x,z},0,h)) return 0;
    }
  }
  // A small, level gap between pavements need not wait for a nearby
  // junction. Check the width of a walking person, including at bridges.
  let corner = checkRoad && !crossing && sw < 3 && d > 5.2 && d <= 9 && !!heightAt;
  if (corner || checkRoad && paint && sw < 3 && d > 8) {
    const n = ceil(d / (corner ? .25 : .5)), ox = (bz-az)*.4/d, oz = (ax-bx)*.4/d;
    let gap = 0, y = corner && heightAt(ax,az);
    for (let i = 1; i < n; i++) {
      const x = ax + (bx - ax) * i / n, z = az + (bz - az) * i / n;
      if (roofAt(x,z) > -1e8 || coverAt(x,z) === 3) return 0;
      if (corner) {
        const kind = coll.kindAt?.(x,z,true), next = heightAt(x,z);
        if (kind === 0) gap++;
        // A flat DEM below two detached, elevated sidewalks is not a path.
        corner = (kind === 0 || kind === 2 && abs(coll.sidewalkAt(x,z,1)-next) <= .36) &&
          gap*d <= 3*n && abs(next-y) <= .18*d/n+.02 &&
          coll.kindAt(x+ox,z+oz,true) !== 1 && coll.kindAt(x-ox,z-oz,true) !== 1 &&
          roofAt(x+ox,z+oz) <= -1e8 && roofAt(x-ox,z-oz) <= -1e8 &&
          coverAt(x+ox,z+oz) !== 3 && coverAt(x-ox,z-oz) !== 3;
        y = next;
        if (corner) continue;
      }
      // A diagonal link can graze the corner of a stop bar between samples.
      if (paint && coll.sidewalkAt(x,z,2) > -1e8 && !paint(x,z) && !(coll.sidewalkAt(x,z,1) > -1e8)) return 0;
    }
    if (corner && abs(heightAt(bx,bz)-y) <= .18*d/n+.02) return 1;
  }
  return crossing || d > 5.2 && !pavement ? 2 : 1;
}

// A home lane accepts any surface underfoot. Only streets and links need the road grid.
export function createHomeProbes(coll, coverAt) {
  return {
    ok(x, z, lane) {
      if (coverAt(x, z) === 3) return -2;
      if (coll.roofAt(x, z, Infinity) > -1e8) return -1;
      return lane ? 0 : coll.kindAt(x, z);
    },
    warm: coll.warmAt ? (x, z, lane) => lane || coll.warmAt(x, z, .35) : null,
  };
}

// These goals belong to the current census trip, in world metres.
// Reorient an unshown walker on their existing safe segment. Never move
// the spawn or reverse an actor already walking through a junction.
export function faceCommute(a) {
  const g = a.npc?.walkTo, p = a.pts;
  if (!g || a.activity !== 'commute_transit' || !p || p !== a.ch?.p || a.ch.sky || a._np) return;
  const i = (a.vi - (a.d > 0 ? 1 : 0)) * 2;
  if (i < 0 || i + 3 >= p.length) return;
  const dx = p[i + 2] - p[i], dz = p[i + 3] - p[i + 1];
  if (a.d * ((g[0] - a.x) * dx + (g[1] - a.z) * dz) >= 0) return;
  a.vi -= a.d;
  a.d = -a.d;
  a.yaw = Math.atan2(a.d * dx, a.d * dz);
  a._tv = -1;
}

// Compare the first stretch of the actual offered paths, not the remote
// ends of differently sized streets. The 24 m lookahead is an estimate.
// Include kerb turns in the distance and leave gates, lights and the
// linked chains themselves alone. Never look for a way across a building.
export function commuteTurn(a, ways, fallback) {
  const g = a.npc?.walkTo;
  if (!g || a.activity !== 'commute_transit' || ways.length < 2) return fallback;
  const start = Math.hypot(g[0] - a.x, g[1] - a.z);
  if (start < 1) return fallback;
  let best = -Infinity, pick = fallback;
  for (const link of ways) {
    let x = a.x, z = a.z, left = min(24, start), walked = 0;
    for (let k = link[3] ? 0 : 1; k <= 1 && left > 0; k++) {
      const p = k ? link[0].p : link[3], step = k && link[1] ? -2 : 2;
      for (let i = step < 0 ? p.length - 2 : 0; i >= 0 && i < p.length && left > 0; i += step) {
        const dx = p[i] - x, dz = p[i + 1] - z, d = Math.hypot(dx, dz);
        if (!d) continue;
        const take = min(d, left);
        x += dx * take / d;
        z += dz * take / d;
        walked += take;
        left -= take;
      }
    }
    if (!walked) continue;
    const score = (start - Math.hypot(g[0] - x, g[1] - z)) / walked;
    if (score > best || score === best && link === fallback) { best = score; pick = link; }
  }
  return pick;
}
