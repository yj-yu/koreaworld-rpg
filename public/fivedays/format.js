// How the stalls of a market are written in public/data/country/fivedays-pitches.json: for every market two lists, the pitches and the places where the lorries
// wait. A place is three whole numbers: decimetres east and south of the middle of the market, and the way it looks (256 steps, as sculpt() turns +z).
const STEPS = 256;
const TURN = Math.PI * 2;

/** places: [{ x, z, yaw }], nearest to the place of the market first */
export function packPitches(x, z, places) {
  return places.flatMap(p => [
    Math.round((p.x - x) * 10),
    Math.round((p.z - z) * 10),
    Math.round((p.yaw % TURN + TURN) % TURN / TURN * STEPS) % STEPS,
  ]);
}

export function unpackPitches(x, z, numbers) {
  const out = [];
  for (let i = 0; i < numbers.length; i += 3) out.push({ no: i / 3, x: x + numbers[i] / 10, z: z + numbers[i + 1] / 10, yaw: numbers[i + 2] / STEPS * TURN });
  return out;
}
