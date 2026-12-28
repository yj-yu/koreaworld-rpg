// The street already animates the resident, fits clothes and writes the
// joints once for the main view, shadows and mirrors. Add the PC reaction
// after the authored pose and before the same joint upload. No actor writes.
function residentDetail(layer, allow, tier, makeSteps) {
  const limit = [0,4,8,12][tier];
  const bound = new Map();
  const info = { attached:0, reactions:0, marks:0 };
  let sample = 0;
  let game, stage, levels, finish, end, steps, rotation, angles, failed = false;

  function release() {
    for (const ref of bound.values()) if (ref.p.onPose === ref.wrap) ref.p.onPose = ref.pose;
    bound.clear();
    if (stage && stage.finish === end) stage.finish = finish;
    steps?.release();
    game = stage = levels = finish = end = steps = rotation = angles = null;
    info.attached = info.marks = 0;
  }
  function stop() { failed = true; release(); }
  function available(a, p) {
    if (!game || !allow(game) || game.npc?.nearAv !== stage || levels.people.get(p.id) !== p ||
        !p.visible || !p.seen || !(p.row >= 0 && p.distance < 16) || !p.grounded ||
        p.lent || a.ab || a.kdT > 0 || a.inside || a.guestScene || a.sit || a.transfer ||
        a.npc?.uuid !== p.id || !layer.minds.has(p.id)) return false;
    const owner = game.residentBody?.person?.uuid ?? game.npc.life?.n?.uuid;
    return p.id !== owner && (p.position.x-a.x)**2 + (p.position.z-a.z)**2 < 1;
  }
  function turn(joint, pitch, yaw, share) {
    angles.set(pitch * share, yaw * share, 0, 'YXZ');
    joint.quaternion.multiply(rotation.setFromEuler(angles));
  }
  function expression(ref, bones) {
    const { a, p } = ref;
    // Mouth and hand contact, looking at the player, checking traffic,
    // a held prop and first aid all have priority over an ambient thought.
    if (p.onPose !== ref.wrap || !available(a,p) || a.re || a.act || a.chatGaze || a.snack > 0 || a.hih ||
        a.gesture && a.gesture !== 'none' || a._crossWalk || a.nodWeight > 0 || a.lauW > 0 ||
        !bones?.Head?.quaternion?.multiply || !bones.Neck?.quaternion?.multiply) return;
    const face = p.info?.slots?.[0], mood = face?.uMood, extra = face?.uMood2;
    if (!mood || !extra || typeof p.tell !== 'function' || !Number.isFinite(mood[0] + extra[0])) return;
    const head = (a.hdY || 0) + .3 * (a.eyeYaw || 0), smile = mood[0];
    const time = levels.clock.value, owner = game.residentBody?.person?.uuid ?? game.npc.life?.n?.uuid;
    // Neutral posture is .5 in the existing bridge's two-part encoding.
    const result = layer.react(a,time,head,.5,smile,game.st.pos,owner);
    if (!result) return;
    const yaw = Math.max(-.24,Math.min(.24,result[0]-head));
    const pitch = result[1] < .5 ? -result[1]*.14 : (result[1]-.5)*.44;
    const joy = result[2] - smile;
    if (!(Math.abs(yaw) + Math.abs(pitch) + Math.abs(joy) > .002)) return;
    // Use the live neck and head axes, never turn the whole person or a
    // carried item. The clip player resets these two joints on each pose.
    turn(bones.Neck,pitch,yaw,.4);
    turn(bones.Head,pitch,yaw,.6);
    if (Math.abs(joy) > .002) {
      const sad = extra[0];
      try {
        // tell copies into this frame's GPU row. Don't leave the expression
        // on a borrowed outfit or accumulate it when an idle pose is held.
        mood[0] = Math.min(1,Math.max(0,smile+joy));
        extra[0] = Math.min(1,Math.max(sad,-joy*.82));
        p.tell(0);
      } finally { mood[0] = smile; extra[0] = sad; }
    }
    info.reactions++;
  }
  function attach(g, av) {
    game = g; stage = av; levels = av.levels;
    rotation = new g.THREE.Quaternion();
    angles = new g.THREE.Euler();
    const original = finish = stage.finish;
    steps = makeSteps?.(g, tier);
    // Read the completed per-foot locks once. Never advance the clock or
    // repeat this work on a mirror, map or shadow pass.
    end = function() {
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
    let picked = 0;
    for (const [id,a] of actors) {
      if (picked === limit) break;
      const p = levels.people.get(id);
      if (typeof p?.onPose !== 'function' || !available(a,p)) continue;
      const previous = bound.get(id);
      if (previous) {
        if (p === previous.p && a === previous.a && p.onPose === previous.wrap) {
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
