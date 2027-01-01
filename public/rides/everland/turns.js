// Turning in space and smooth starts and stops, without three.js, so that the tests and the generator can use them too.
const { sin, cos, min, max, PI, hypot } = Math;
export const ease = k => (k = max(0, min(1, k)), k * k * (3 - 2 * k));
export const ramp = (t, up, T, down) => (t <= 0 || t >= T ? 0 : ease(t / up) * ease((T - t) / down));
/** n whole turns in T seconds: runs up, turns evenly, runs down and ends where it began */
export const turns = (t, T, n, on = 9) => { const w = 2 * PI * n / (T - on), u = max(0, min(T, t)); return w * (u < on ? u * u / on / 2 : u < T - on ? u - on / 2 : T - on - (T - u) ** 2 / on / 2); };

// quaternions [x, y, z, w]
export const axisTurn = ([x, y, z], a) => { const l = hypot(x, y, z), s = sin(a / 2) / l; return [x * s, y * s, z * s, cos(a / 2)]; };
export const mul = ([a, b, c, d], [e, f, g, h]) => [d * e + a * h + b * g - c * f, d * f - a * g + b * h + c * e, d * g + a * f - b * e + c * h, d * h - a * e - b * f - c * g];
export const spin = ([x, y, z, w], [a, b, c]) => { const u = 2 * (y * c - z * b), v = 2 * (z * a - x * c), t = 2 * (x * b - y * a); return [a + w * u + y * t - z * v, b + w * v + z * u - x * t, c + w * t + x * v - y * u]; };
export const UP = [0, 1, 0], STILL = [0, 0, 0, 1], add = (a, b) => a.map((v, i) => v + b[i]);
export const about = a => axisTurn(UP, a);
