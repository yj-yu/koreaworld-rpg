// Straight pieces that follow the ground from one place to the next: rails, low walls, ropes.

/**
 * A beam of constant section between the ground points a and b ([x, y, z] in the frame of S): low and high are metres over them, thick is its width.
 * Closed all round; ends: whether a and b get an end face
 */
export function beam(S, a, b, { low, high, thick }, col, ends = [true, true]) {
  const l = Math.hypot(b[0] - a[0], b[2] - a[2]) || 1;
  const nx = -(b[2] - a[2]) / l * thick / 2; // to the right of a -> b
  const nz = (b[0] - a[0]) / l * thick / 2;
  const at = (p, side, h) => [p[0] + nx * side, p[1] + h, p[2] + nz * side];
  const [ar, br, al, bl] = [at(a, 1, low), at(b, 1, low), at(a, -1, low), at(b, -1, low)];
  const [AR, BR, AL, BL] = [at(a, 1, high), at(b, 1, high), at(a, -1, high), at(b, -1, high)];
  S.quad(ar, br, BR, AR, col);
  S.quad(bl, al, AL, BL, col);
  S.quad(AR, BR, BL, AL, col);
  S.quad(al, bl, br, ar, col);
  if (ends[0]) S.quad(al, ar, AR, AL, col);
  if (ends[1]) S.quad(br, bl, BL, BR, col);
  return S;
}

/** Ground points [x, y, z, whether free] of a list of places */
export const grounded = (env, places, r) => places.map(q => [q.x, env.H(q.x, q.z), q.z, env.free(q.x, q.z, r)]);
