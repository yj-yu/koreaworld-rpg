// How fast a vehicle can go round a track: at each station the speed that its tyres hold in the bend, less what it still has to brake for and what the engine has not reached yet.
// The vehicles are invented classes, no real make. Their figures are ESTIMATED from the ranges usual for such cars:
//   lat, brake: m/s² that the tyres hold in a bend and under braking. power: kW per tonne at the wheels. pull: m/s² the tyres can put down. top: m/s. drag: 1/m
import { createLoop, placeAt } from './loop.js';

const { abs, max, min, sqrt } = Math;

export const CLASSES = {
  race: { lat: 14.5, brake: 15, power: 290, pull: 7.5, top: 74, drag: .00055, half: .95, long: 4.7 },   // closed racing coupe on slicks
  club: { lat: 9.6, brake: 9.4, power: 115, pull: 4.6, top: 60, drag: .00048, half: .92, long: 4.4 },   // road car of a licence holder
  kart: { lat: 17, brake: 9.5, power: 95, pull: 5.2, top: 31, drag: .0019, half: .68, long: 1.9 },      // racing kart, brakes on the rear axle only
  hire: { lat: 9.5, brake: 5.5, power: 26, pull: 2.6, top: 15.5, drag: .0022, half: .72, long: 1.95 },  // hire kart with its bumper all round
};
/** Share of its dry grip that a vehicle keeps on a wet track. ESTIMATED */
export const WET = .72;

/** Speeds in m/s by station for a driver who uses `skill` (0 to 1) of what the class can do. line: closed loop along the racing line, see loop.js */
export function paceOf(line, of, skill = 1, wet = false) {
  const { n, K, S } = line;
  const grip = skill * (wet ? WET : 1);
  const [lat, brake, pull] = [of.lat, of.brake, of.pull].map(v => v * grip);
  const V = Float64Array.from(K, k => min(of.top * (.85 + .15 * skill), sqrt(lat / max(1e-4, abs(k)))));
  const spare = (v, k) => sqrt(max(.06, 1 - min(1, v * v * abs(k) / lat) ** 2)); // what a bend leaves of the tyres for pedal or brake
  // twice round, so that the start line is no beginning
  for (let q = 2 * n; q--;) {
    const [i, j] = [q % n, (q + 1) % n];
    V[i] = min(V[i], sqrt(V[j] ** 2 + 2 * brake * spare(V[j], K[j]) * (S[i + 1] - S[i])));
  }
  for (let q = 1; q <= 2 * n; q++) {
    const [i, j] = [q % n, (q - 1) % n];
    V[i] = min(V[i], sqrt(V[j] ** 2 + 2 * max(.1, push(of, V[j], pull * spare(V[j], K[j]), skill)) * (S[j + 1] - S[j])));
  }
  return V;
}

/** What the engine and the tyres add to a speed, m/s² */
export const push = (of, v, pull, skill) => min(pull, of.power * skill / max(3, v)) - of.drag * v * v - .12;

export function lapTime(line, V) {
  let t = 0;
  for (let i = 0; i < line.n; i++) t += (line.S[i + 1] - line.S[i]) * 2 / (V[i] + V[(i + 1) % line.n]);
  return t;
}

/** The racing line as a loop of its own, station by station beside the middle of the track */
export function lineOf(T, way) {
  const o = {};
  return createLoop(Array.from({ length: T.n }, (_, i) => { placeAt(T, T.S[i], way[i], o); return [o.x, o.z]; }));
}
