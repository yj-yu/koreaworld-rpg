// Seoul Children's Grand Park, metres east and south in the game's Seoul frame.
// OSM contributors, ODbL: zoo 976858879, Little Animals 1020822310, monkeys 629007077,
// elephant and predator yards 629126209/193, grazing area 629126175/176, seals 629324591.
// Estimated outdoor pads fitted around the existing building walls and visitor paths.
// Species and winter limits: sisul.or.kr/open_content/childrenpark/guidance/animal/guide.jsp
// These are examples of animals visible outside, not a census or live keeper schedule.
export const yards = [
  // kind, board, x, z, half width/depth, yaw towards visitors, least outdoor temperature, number
  ['meerkat', '미어캣', 9150, 1933, 5, 3.5, 1.35, 5, 3],
  ['otter', '작은발톱수달', 9134, 1956, 6, 4, 1.45, 0, 2],
  ['gibbon', '은색기번', 9196, 1940, 7, 5, -0.75, 10, 2],
  ['elephant', '아시아코끼리', 9247, 1940, 10, 7, -1.28, 5, 1],
  ['bear', '반달가슴곰', 9254, 1964, 7.5, 5.4, -1.28, null, 1],
  ['fox', '붉은여우', 9261, 1987, 4, 3.4, -1.28, null, 1],
  ['pony', '미니말', 9167, 2015, 8, 5, 1.13, null, 2],
  ['alpaca', '알파카', 9200, 2025, 10, 6, -0.42, null, 2],
  ['kangaroo', '붉은캥거루', 9205, 2073, 10, 6.5, -0.35, 0, 2],
  ['seal', '점박이물범', 9258, 2135, 10, 7, -1.12, null, 2],
].map(([kind, name, x, z, a, b, yaw, cold, count]) => {
  const c = Math.cos(yaw),
    s = Math.sin(yaw);
  const at = (u, v) => [x + c * u + s * v, z - s * u + c * v];
  return { kind, name, x, z, a, b, yaw, cold, count, at, sign: at(-a * 0.48, b + 0.75) };
});

export const open = (hour) => hour >= 10 && hour < 17;
export const outside = (yard, hour, temp) => open(hour) && (yard.cold == null || temp >= yard.cold);

// Each animal has its own lane. The turnaround fits inside the narrow ends.
// A walking animal slows at the ends, then turns before taking another step.
export function track(yard, i, time) {
  const { kind, count, a, b } = yard;
  const swim = kind === 'seal' || kind === 'otter';
  const r = a * (kind === 'elephant' ? 0.53 : 0.63);
  const v = (i - (count - 1) / 2) * b * 0.51;
  const speed = swim ? 1.25 : kind === 'meerkat' ? 0.36 : 0.72;
  const t = (time * speed) / r + i * 2.7 + yard.x;
  const u = r * Math.sin(t),
    go = Math.cos(t);
  const turn = Math.max(-1, Math.min(1, go * 4));
  return { u, v: v + b * 0.09 * go, angle: (turn * Math.PI) / 2, speed: Math.abs(go), travel: u * Math.sign(go) };
}
