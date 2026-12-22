// 차량,항공 플릿 제원 (원본: yj-yu/gwanak-rpg fleet-specs.js @ f1ef1c12, 데이터는 public/data/world-static.json으로 분리)
export const FleetSpecs = {};
export const FLEET_ORDER = [];

export function setFleetSpecs(rows) {
  if (!Array.isArray(rows) || FLEET_ORDER.length) return FleetSpecs;
  for (const [id, name, length, width, height, seats, mass, kind = 'car', perf = {}] of rows) {
    FleetSpecs[id] = Object.freeze({
      id, name, length, width, height, seats, mass, kind,
      body: perf.body ?? width, // 날개를 뺀 동체 폭
      maxSpeed: perf.maxSpeed ?? 36,
      boostSpeed: perf.boostSpeed ?? 48,
      accel: perf.accel ?? 10,
      brake: perf.brake ?? 16,
      steer: perf.steer ?? 0.52,
      icon: perf.icon ?? '🚗',
      desc: perf.desc ?? `${seats}인승`,
    });
    FLEET_ORDER.push(id);
  }
  return FleetSpecs;
}
export default FleetSpecs;
