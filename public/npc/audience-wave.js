import { chime, parkArtist, phrase } from './step-song.js';

// One local show, driven by the simulation clock in seconds. The audience is
// ordered along the semicircle, from the performer's right to their left.
export function createAudienceWave(journal, clock = Date.now, sound = chime) {
  let game, opening;
  let stage, grounded = 0, takeoff, start, again, invite, encore;
  function reset() {
    opening = null;
    game?.cancel();
    game = null;
    grounded = 0;
    takeoff = null;
    start = -Infinity;
    again = invite = 0;
    encore = false;
    if (stage) {
      for (const a of stage.fans) a.buskLift = 0;
      const host = stage.host;
      if (host?.buskLine && host.gm === host.buskLine) host.gm = 0;
    }
  }
  function cast(next) {
    if (stage?.id !== next?.id || stage?.host !== next?.host || next?.fans.length < 2) reset();
    stage = next;
  }
  function say(host, text, now, duration) {
    host.gl = text;
    host.buskLine = host.gm = now + duration;
  }
  function step(now, dt, pos, player, onFoot) {
    const { host, fans } = stage;
    const dx = pos.x - host.x, dz = pos.z - host.z;
    if (!onFoot || dx*dx + dz*dz > 12*12 || !Number.isFinite(host.y) ||
        Math.abs(pos.y - host.y) > 2.4 || host.ab || host.kdT > 0) {
      if (invite || grounded) reset();
      return;
    }
    const across = dx * stage.cos - dz * stage.sin;
    const front = dx * stage.sin + dz * stage.cos;
    const close = front >= .5 && dx*dx + dz*dz <= 9*9;
    const standing = close && player.onGround && Math.abs(pos.y - host.y) < 1.4;
    // A real takeoff, after both feet were down. Walking off a ledge,
    // approaching while airborne and holding jump cannot trigger a run.
    const jump = grounded >= .2 && close && player.onGround === false && player.vy > 1;
    grounded = standing ? grounded + dt : 0;
    // Don't take over the normal jump. Walking towards the invitation opts in.
    if (game) {
      if (game.step(now, dt, pos, player, front, jump, fans)) return;
      game.cancel();
      game = null;
    }
    if (opening) {
      if (jump || !close || host.gm !== host.buskLine || now > opening.end) opening = null;
      else if (now >= opening.next && now - host.buskSeen < .4) {
        const song = opening;
        // Conduct on the downbeats. A listener answers from the low to
        // the high end of the arc, using the same poses on both LODs.
        const degree = song.notes[song.index++];
        if (song.index % 2) host.nodAt = now;
        const fan = fans[Math.round(degree * (fans.length - 1) / 4)];
        if (!fan.ab && !fan.st && !fan.sit && !(fan.kdT > 0 || fan.talkT > 0)) {
          fan.nodAt = now;
          fan.wv = Math.max(fan.wv || 0, .75);
        }
        sound(degree);
        song.next = now + .48;
        say(host, phrase(song.notes.slice(0, song.index)), now, 1.35);
        if (song.index === 4) opening = null;
      }
    }
    if (now >= again && jump) {
      // Cross the midpoint and travel at least a stride in total. A jump
      // from dead centre can be answered from either end.
      encore = takeoff != null && now - start < 18 && takeoff * across <= 0 &&
        Math.abs(across - takeoff) >= 1.2;
      takeoff = encore ? null : across;
      start = now;
      again = now + (encore ? 4 : 2.4);
      invite = now + 60;
      say(host, encore ? '이번엔 다 같이!' : '파도 끝나면 반대편에서 한 번 더!', now, encore ? 2 : 6);
    } else if (standing && grounded >= .25 && !(host.gm > now) &&
               (now >= invite || (encore && now - start >= 3.1))) {
      const firstVisit = !invite;
      invite = now + 60;
      const at = clock(), win = journal?.().recall(host.npc?.uuid)?.freeze;
      const rematch = !encore && win?.place === stage.id && at >= win.at && at - win.at < 7 * DAY;
      if (firstVisit && rematch && win.tune) {
        host.buskSeen = -Infinity;
        opening = {notes:win.tune, index:0, next:now + 1.8, end:now + 7};
        say(host, '오늘 첫 곡은 우리 발걸음이에요!', now, 6);
        invite = now + 4.5;
      } else if (encore || rematch) {
        game = freezeGame(stage, now, at, rematch, say, journal, clock);
        encore = false;
      } else say(host, '여기서 뛰면 파도가 시작돼요!', now, 6);
    }
    const t = now - start;
    if (t > 2.4 + dt) return;
    for (let i = 0; i < fans.length; i++) {
      const a = fans[i], rank = takeoff < 0 ? i : fans.length - 1 - i;
      a.buskLift = 0;
      if (a.ab || a.kdT > 0 || a.sit || a.st || a.talkT > 0) continue;
      const beat = t - (encore ? 0 : rank * 1.45 / (fans.length - 1));
      if (beat < 0 || beat > .8) continue;
      a.wv = Math.max(a.wv || 0, .8 - beat);
      // A small hop with a staggered takeoff. Keep the collision foot on
      // the ground. Older listeners join with their arms alone.
      const air = beat - .12, flight = .34 + (a.hs0 % 5) * .02;
      if (air > 0 && air < flight && !(a.npc?.age >= 60))
        a.buskLift = 4.905 * air * (flight - air);
    }
  }
  return { cast, reset, step, get active() { return !!stage?.host && stage.fans.length >= 2; } };
}

const DAY = 86400000;

// The caller turns away to chant and looks back to catch movement. All
// timings are in simulation seconds. The date only picks today's rhythm.
function freezeGame(stage, now, at, rematch, say, journal, clock) {
  const { host } = stage, yaw = host.yaw, id = host.npc?.uuid;
  const day = Math.floor((at + 9 * 3600000) / DAY);
  let phase = 'offer', until = now + 12, round = 0, mark = 0, away = 0;
  let x, z, moved = 0, approach = 0;
  const line = (text, t) => say(host, text, t, until - t + .2);
  host.buskSeen = -Infinity;
  const invitation = rematch ? '또 오셨네요! 한 걸음 앞으로 오면 재대결!' :
    '무궁화 놀이 할까요? 한 걸음 앞으로!';
  line(invitation, now);

  function cancel() {
    host.yaw = yaw;
    if (host.gm === host.buskLine && phase !== 'result') host.gm = 0;
  }
  function finish(t, text, cheering) {
    phase = 'result';
    host.yaw = yaw;
    say(host, text, t, 4);
    if (cheering) {
      const saved = journal?.().apply({type:'freezeWin', id, place:stage.id, at:clock()});
      if (saved && parkArtist(host.npc, saved, saved.at))
        say(host, '제가 졌어요! 아침 8시, 올림픽공원 세계평화의문에서 봐요.', t, 6);
      for (const a of cheering)
        if (!a.ab && !a.sit && !a.st && !(a.kdT > 0 || a.talkT > 0)) a.wv = 1.6;
    }
    return false;
  }
  function step(t, dt, pos, player, front, jump, fans) {
    const dx = pos.x - host.x, dz = pos.z - host.z;
    const d = Math.sqrt(dx*dx + dz*dz);
    if (front < .3 || d > 10 || dt > .2 || host.gm !== host.buskLine) return false;
    const seen = t - host.buskSeen < .4;
    if (phase === 'offer') {
      if (jump || t >= until) return false;
      if (!seen || !player.onGround || d > 9) { mark = 0; return true; }
      if (!mark && d < 5) {
        if (host.gl === invitation) line('먼저 관객 뒤로 물러서 주세요!', t);
        return true;
      }
      if (!mark) {
        mark = d;
        if (host.gl !== invitation) line(invitation, t);
      }
      mark = Math.max(mark, d);
      if (mark - d < .65) return true;
      phase = 'ready';
      until = t + 2.8;
      line('지금은 얼음! 등 돌릴 때만 다가와요.', t);
      x = pos.x; z = pos.z;
      return true;
    }
    if (!seen || !player.onGround || Math.abs(pos.y - host.y) > 1.4) return false;
    const travel = Math.hypot(pos.x - x, pos.z - z);
    x = pos.x; z = pos.z;
    if (travel > 6 * dt + .03) return false; // position discontinuity
    if (phase === 'watch') {
      moved += travel;
      if (moved > .2) return finish(t, '움직였다! 파도부터 다시 해 볼까요?');
      if (t < until) return true;
      if (d <= 2.2 && approach >= 1) return finish(t, '벌써 여기까지! 제가 졌어요!', fans);
      if (round >= 4) return finish(t, '오늘은 여기까지! 다음에 또 해요.');
    }
    if (phase === 'watch' || phase === 'ready') {
      if (t < until) return true;
      if (phase === 'ready' && d < 3.5) return finish(t, '앗, 출발이 너무 빨랐어요!');
      // Pace varies with the Seoul date and the verse, with a full warning
      // before every turn. Walking speed is enough to finish in a few turns.
      until = t + 1.65 + ((day + round * 2) % 5) * .24;
      round++;
      phase = 'chant';
      mark = d;
      line('무궁화 꽃이...', t);
    }
    if (phase === 'chant') {
      away = Math.min(1, away + dt / .42);
      if (t >= until) {
        phase = 'warn';
        until = t + .65;
        line('무궁화 꽃이 피었...', t);
      }
    } else if (phase === 'warn' && t >= until) {
      phase = 'turn';
      until = t + .5;
      line('피었습니다! 얼음!', t);
    } else if (phase === 'turn') {
      away = Math.max(0, away - dt / .42);
      if (t >= until) {
        approach += Math.max(0, mark - d);
        phase = 'watch';
        moved = away = 0;
        until = t + 1.1;
        line('얼음!', t);
      }
    }
    host.yaw = yaw + Math.PI * away * away * (3 - 2 * away);
    return true;
  }
  return {step, cancel};
}
