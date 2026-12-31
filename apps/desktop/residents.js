// The street already animates the resident, fits clothes and writes the
// joints once for the main view, shadows and mirrors. Add the PC reaction
// after the authored pose and before the same joint upload. No actor writes.
function residentDetail(layer, allow, tier, makeSteps, makeTurns) {
  const limit = [0,4,8,12][tier];
  const bound = new Map();
  const info = { attached:0, reactions:0, marks:0 };
  let sample = 0;
  let turns, frame = 0, lastLine = -Infinity, localTurns = false;
  let game, stage, levels, finish, end, steps, rotation, angles, failed = false;

  function release() {
    for (const ref of bound.values()) if (ref.p.onPose === ref.wrap) ref.p.onPose = ref.pose;
    bound.clear();
    if (stage && stage.finish === end) stage.finish = finish;
    steps?.release();
    turns = null;
    localTurns = false;
    lastLine = -Infinity;
    game = stage = levels = finish = end = steps = rotation = angles = null;
    info.attached = info.marks = 0;
  }
  function stop() { failed = true; release(); }
  function available(a, p) {
    if (!game || !allow(game) || game.npc?.nearAv !== stage || levels.people.get(p.id) !== p ||
        !p.visible || !p.seen || !(p.row >= 0 && p.distance < 16) || !p.grounded ||
        p.lent || a.ab || a.fell || a.kdT > 0 || a.inside || a.guestScene || a.sit || a.transfer ||
        a.npc?.uuid !== p.id || !layer.minds.has(p.id)) return false;
    const owner = game.residentBody?.person?.uuid ?? game.npc.life?.n?.uuid;
    return p.id !== owner && (p.position.x-a.x)**2 + (p.position.z-a.z)**2 < 1;
  }
  function turn(joint, pitch, yaw, share) {
    angles.set(pitch * share, yaw * share, 0, 'YXZ');
    joint.quaternion.multiply(rotation.setFromEuler(angles));
  }
  // Witnesses, standing groups and street scenes have clocks of their own.
  // The turn reader also works when the street hides its bubbles.
  function conversation() {
    frame++;
    const social = globalThis.__seoulsim?.so;
    if (Number.isFinite(social?.t) && social.say?.length) lastLine = social.t;
    const group = Number.isFinite(social?.t) && social.t >= lastLine && social.t <= lastLine + .6;
    const scenes = game.npc.scenes;
    const live = scenes?.speechAge && scenes.live?.length;
    if (!localTurns && !group && !live) return;
    const t = Number.isFinite(social?.t) ? social.t : levels.clock.value;
    if (!Number.isFinite(t)) return;
    const owner = game.residentBody?.person?.uuid ?? game.npc.life?.n?.uuid;
    let cast;
    for (const ref of bound.values()) {
      const {a,p} = ref;
      const paired = a.re?.ph === 'talk' && a.re.mate;
      if (!(paired || a.circle?.peer || live && a.st?.scene || group && (a._cp || a.st?.peer || !a.st && ref.parted>t)) || !available(a,p) ||
          a.hih || a.snack > 0 || !Number.isFinite(a.yaw)) continue;
      // Keep the same two participants through the short release of
      // their gaze. The reader checks identity, level and separation.
      if (a.st?.peer && !a.st.scene) ref.parted = t + .6;
      cast ||= turns(game.st.pos,owner,game.worldFrames,scenes);
      const pose = ref.poseRow ||= [0,0,.5,0,0];
      pose[1] = ref.head = (a.hdY || 0) + .3 * (a.eyeYaw || 0);
      pose[2] = .5;
      pose[3] = ref.smile = p.info?.slots?.[0]?.uMood?.[0] || 0;
      pose[4] = t;
      ref.reaction = a.re;
      ref.frame = frame;
      cast.observe(a,pose,ref);
    }
    cast?.finish();
  }
  function expression(ref, bones) {
    const { a, p } = ref;
    // Mouth and hand contact, looking at the player, checking traffic,
    // a held prop and first aid all have priority over an ambient thought.
    if (p.onPose !== ref.wrap || !available(a,p) || a.act && !a.st?.scene || a.chatGaze || a.snack > 0 || a.hih ||
        a.gesture && a.gesture !== 'none' || a._crossWalk || a.lauW > 0 ||
        !bones?.Head?.quaternion?.multiply || !bones.Neck?.quaternion?.multiply) return;
    const face = p.info?.slots?.[0], mood = face?.uMood, extra = face?.uMood2;
    if (!mood || !extra || typeof p.tell !== 'function' || !Number.isFinite(mood[0] + extra[0])) return;
    const head = (a.hdY || 0) + .3 * (a.eyeYaw || 0), smile = mood[0];
    const time = levels.clock.value, owner = game.residentBody?.person?.uuid ?? game.npc.life?.n?.uuid;
    // Neutral posture is .5 in the existing bridge's two-part encoding.
    const row = ref.frame === frame && ref.reaction === a.re && ref.poseRow;
    const mark = row && ref.mark;
    const circle = !a.st && !a.re && a.circle?.peer && a.circle;
    if (a.nodWeight > 0 && (!circle || circle.nod !== a.nodWeight)) return;
    if (circle) {
      // Preserve the original nod, gaze and speaking mouth, including
      // in the gap between turns and when a partner leaves the frame.
      if (mark !== circle || !(ref.brow > .002) || extra[1] !== 0 || layer.alert?.(a)) return;
      try { extra[1] = ref.brow; p.tell(0); } finally { extra[1] = 0; }
      info.reactions++;
      return;
    }
    // Keep the street's gesture, head, smile, gaze and any authored
    // mouth motion. Only a free face on the same mark can take this line.
    if (mark || a.st?.scene) {
      if (!mark || mark !== a.st || a.re || a.talkT > 0 || a.grT > 0 || a.murmur ||
          mood[1] !== 0 || mood[2] !== 0 || extra[3] !== 0 || layer.alert?.(a)) return;
      const brow = extra[1], lift = brow === 0 && ref.brow > .002, open = ref.jaw > .002;
      // The original eye turn tends to zero gradually. Fade into the
      // last few degrees of it without replacing a deliberate look.
      const life = face.uLife, eye = life?.[0];
      const glance = a.act?.name === 'point' && Math.abs(eye) < .04 ? ref.glance * (1-Math.abs(eye)/.04) : 0;
      if (!lift && !open && !(Math.abs(glance) > .002)) return;
      try {
        if (open) mood[1] = ref.jaw;
        if (lift) extra[1] = ref.brow;
        if (glance) life[0] = eye + glance;
        p.tell(0);
      } finally {
        if (open) mood[1] = 0;
        if (lift) extra[1] = brow;
        if (glance) life[0] = eye;
      }
      info.reactions++;
      return;
    }
    const free = row && !layer.alert?.(a);
    const jaw = free && ref.jaw > .002 && !a.re && !a.say && !a.murmur && !(a.talkT > 0 || a.grT > 0) &&
      mood[1] === 0 && mood[2] === 0 && extra[3] === 0;
    const responding = free &&
      (jaw || row[1] !== ref.head || row[2] !== .5 || row[3] !== ref.smile || ref.brow > .002);
    // The reader requires the same incident, reciprocal partners and a
    // free pose. Never replace a call, first aid or flight with an idle cue.
    if (a.re && (!responding || a.re.ph !== 'talk' || !a.re.mate || a.re.phone || a.re.pose || a.re.out)) return;
    const result = responding ? row : layer.react(a,time,head,.5,smile,game.st.pos,owner);
    if (!result) return;
    // The native face row starts with its actor index. The three values
    // from react start at head yaw. Read either layout without a slice.
    const target = responding ? row[1]-ref.head : result[0]-head;
    const yaw = Math.max(-.24,Math.min(.24,target));
    const posture = responding ? row[2] : result[1];
    const pitch = posture < .5 ? -posture*.14 : (posture-.5)*.44;
    const joy = responding ? row[3]-ref.smile : result[2]-smile;
    // For a speaker beside us, let the eyes cover a little of the turn
    // left over after the neck stops. Yield to an authored look or brow.
    const life = face.uLife, eye = life?.[0], brow = extra[1];
    const glance = responding && Math.abs(eye) < .18 ?
      Math.max(-.18,Math.min(.18,target-yaw)) * (1-Math.abs(eye)/.18) : 0;
    const lift = responding && brow >= 0 && ref.brow > brow ? ref.brow-brow : 0;
    const rotate = Math.abs(yaw) + Math.abs(pitch) > .002;
    const paint = jaw || Math.abs(joy) + Math.abs(glance) + lift > .002;
    if (!rotate && !paint) return;
    if (rotate) {
      turn(bones.Neck,pitch,yaw,.4);
      turn(bones.Head,pitch,yaw,.6);
    }
    if (paint) {
      const sad = extra[0];
      // The same fatigue cue already eases the head down over 3.6 s.
      // Lower relaxed lids with it, without starting another clock or
      // touching the existing blink, the speaking face or a crossing.
      const thought = tier >= 2 && !responding && joy < -.002 && posture > .5 &&
        extra[2] === 0 && mood[1] === 0 && extra[3] === 0 && !a.xg && !a._rush &&
        layer.minds.get(p.id);
      const tired = thought && thought.cue === 'tired' && thought.facts?.need === 'tired';
      try {
        // tell copies into this frame's GPU row. Don't leave the expression
        // on a borrowed outfit or accumulate it when an idle pose is held.
        mood[0] = Math.min(1,Math.max(0,smile+joy));
        if (jaw) mood[1] = ref.jaw;
        extra[0] = Math.min(1,Math.max(sad,-joy*.82));
        if (tired) extra[2] = Math.min(.22, -joy * 1.2);
        if (lift) extra[1] = brow+lift;
        if (glance) life[0] = eye+glance;
        p.tell(0);
      } finally {
        mood[0] = smile; extra[0] = sad;
        if (jaw) mood[1] = 0;
        if (tired) extra[2] = 0;
        if (lift) extra[1] = brow;
        if (glance) life[0] = eye;
      }
    }
    info.reactions++;
  }
  function attach(g, av) {
    game = g; stage = av; levels = av.levels;
    rotation = new g.THREE.Quaternion();
    angles = new g.THREE.Euler();
    const original = finish = stage.finish;
    steps = makeSteps?.(g, tier);
    turns = makeTurns?.({budget:layer.budget});
    // Read the completed per-foot locks once. Never advance the clock or
    // repeat this work on a mirror, map or shadow pass.
    end = function() {
      if (turns && stage === av && end === stage.finish) try { conversation(); }
      catch { turns = null; frame++; }
      const result = original.call(this);
      if (stage === av && end === stage.finish) try {
        if (!allow(g)) release();
        else if (steps) info.marks = steps.frame(levels.clock.value,bound);
      } catch { stop(); }
      return result;
    };
    stage.finish = end;
    if (g.desktopView) g.desktopView.residents = info;
  }
  function update(g, actors) {
    const av = g.npc?.nearAv;
    if (failed || !allow(g) || !av?.levels?.people?.get || !av.levels.clock ||
        !g.THREE?.Quaternion || !g.THREE.Euler || typeof av.finish !== 'function') return release();
    if (game !== g || stage !== av || levels !== av.levels || av.finish !== end) {
      release();
      attach(g,av);
    }
    // Reuse the existing callbacks in priority order. A full set of
    // passers-by must not shut out a new conversation or a closer walker.
    sample++;
    localTurns = false;
    let picked = 0;
    for (const [id,a] of actors) {
      if (picked === limit) break;
      const p = levels.people.get(id);
      if (typeof p?.onPose !== 'function' || !available(a,p)) continue;
      if (a.circle?.peer || a.re?.ph === 'talk' && a.re.mate) localTurns = true;
      const previous = bound.get(id);
      if (previous) {
        if (p === previous.p && a === previous.a && p.onPose === previous.wrap) {
          // Release the old pair even if the next frame has no speakers.
          if (previous.reaction !== a.re) previous.reaction = undefined;
          if (previous.mark !== a.st && previous.mark !== a.circle) previous.mark = undefined;
          previous.sample = sample;
          picked++;
          continue;
        }
        if (previous.p.onPose === previous.wrap) previous.p.onPose = previous.pose;
      }
      const ref = { p, a, sample, pose:p.onPose };
      ref.wrap = function(bones, body) {
        const result = ref.pose.call(this,bones,body);
        try { expression(ref,bones); } catch { stop(); }
        return result;
      };
      p.onPose = ref.wrap;
      bound.set(id,ref);
      picked++;
    }
    for (const [id,ref] of bound) if (ref.sample !== sample) {
      if (ref.p.onPose === ref.wrap) ref.p.onPose = ref.pose;
      bound.delete(id);
    }
    info.attached = bound.size;
  }
  return { update, release, info };
}
module.exports = { residentDetail };
