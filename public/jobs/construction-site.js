// Contract state for a playable regional construction shift.
// The plan is game data; the save stores only progress. Live poses and controls are
// supplied by the caller on every action, so leaving/reconnecting cannot teleport
// a machine, truck or load into a completed state.
const near = (a, b) => !!a && !!b && Math.hypot(a.x - b.x, a.z - b.z) <= b.radius;
const count = n => Number.isSafeInteger(n) && n >= 0;
const point = p => p && Number.isFinite(p.x) && Number.isFinite(p.z) && Number.isFinite(p.radius) && p.radius > 0;

function validatePlan(plan) {
  const { id, stages, capacity } = plan || {};
  if (!id || !Array.isArray(stages) || !stages.length || !count(capacity) || !capacity) throw Error('Invalid work order');
  for (const stage of stages) {
    if (!count(stage.units) || !stage.units || !stage.material || !point(stage.source) || !point(stage.target) || Math.hypot(stage.source.x - stage.target.x, stage.source.z - stage.target.z) <= stage.source.radius + stage.target.radius) throw Error('Invalid haul');
  }
  return { id: String(id), stages, capacity };
}

export function siteShift(plan, saved = null) {
  const { id, stages, capacity } = validatePlan(plan);
  let state = { id, step: 0, delivered: 0, bed: 0, bucket: 0, revision: 0 };
  if (saved != null) {
    const { step, delivered, bed, bucket, revision } = saved;
    const stage = stages[step];
    if (saved.id !== id || ![step, delivered, bed, bucket, revision].every(count) || step > stages.length || bucket > 1 || bed + bucket > capacity || (stage ? delivered >= stage.units || delivered + bed + bucket > stage.units : delivered + bed + bucket !== 0)) throw Error('Invalid shift snapshot');
    state = { id, step, delivered, bed, bucket, revision };
  }
  function finish(action, expected, world) {
    const { step, bed, bucket, delivered, revision } = state, stage = stages[step];
    if (!stage || expected !== revision || !world || world.order !== id || !world.stopped || !world.clear || !Number.isSafeInteger(revision + 1)) return false;
    const next = { ...state, revision: revision + 1 };
    switch (action) {
      case 'scoop':
        if (world.control !== stage.loader || bucket || bed >= capacity || delivered + bed >= stage.units || !near(world.tool, stage.source)) return false;
        next.bucket = 1; break;
      case 'load':
        if (world.control !== stage.loader || !bucket || !near(world.truck, stage.source) || !near(world.tool, world.bedZone)) return false;
        next.bucket = 0; next.bed++; break;
      case 'unload':
        if (world.control !== 'truck' || bucket || !bed || !near(world.truck, stage.target)) return false;
        next.delivered += bed; next.bed = 0;
        if (next.delivered === stage.units) { next.step++; next.delivered = 0; }
        break;
      default: return false;
    }
    state = next; return true;
  }
  return {
    finish, snapshot: () => ({ ...state }),
    get stage() { return stages[state.step] ?? null; },
    get complete() { return state.step === stages.length; },
    get nextAction() { return state.bucket ? 'load' : state.bed ? 'unload' : 'scoop'; },
  };
}

export const liveConstructionWorld = (G, me) => G?.construction?.workState?.(me) || null;