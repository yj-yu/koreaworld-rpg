// The file format of the villages (public/data/country/v_{gx}_{gz}.bin), shared by the bake (scripts/bake-villages.mjs) and the game (villages.js).
// A tile covers TILE metres. The middle of a village is counted in steps of STEP metres from its north west corner, its entrance and yards in signed steps
// from that middle, so they may lie beyond the edge of the tile. Angles are one byte for a full turn.
//   u16 number of villages, then for each:
//   u16 x, u16 z, u8 radius / 2 m, u8 houses (255: that many or more), u16 index of its town in country/index.json,
//   i16 x, i16 z of the entrance beside the road, u8 direction of the road there, u8 half width of the road / .25 m,
//   u8 number of yards, then for each: i16 x, i16 z of the middle, u8 direction towards the house, u8 half size / .25 m
export const TILE = 16000;
export const STEP = .25;
const TURN = Math.PI * 2;

const angle = a => Math.round((((a % TURN) + TURN) % TURN) / TURN * 256) & 255;
const byte = v => Math.max(0, Math.min(255, Math.round(v)));

/** Size of a tile in bytes */
const sizeOf = villages => villages.reduce((n, v) => n + 15 + v.yards.length * 6, 2);

export function encodeVillages(gx, gz, villages) {
  const bytes = new Uint8Array(sizeOf(villages));
  const view = new DataView(bytes.buffer);
  let o = 0;
  const u8 = v => { bytes[o++] = v; };
  const u16 = v => { view.setUint16(o, v, true); o += 2; };
  const middle = v => [Math.min(65535, Math.round((v.x - gx * TILE) / STEP)), Math.min(65535, Math.round((v.z - gz * TILE) / STEP))];
  u16(villages.length);
  for (const v of villages) {
    const [mx, mz] = middle(v);
    const place = p => {
      u16(Math.round((p.x - gx * TILE) / STEP) - mx & 65535);
      u16(Math.round((p.z - gz * TILE) / STEP) - mz & 65535);
    };
    u16(mx);
    u16(mz);
    u8(byte(v.r / 2));
    u8(byte(v.houses));
    u16(v.town);
    place(v.gate);
    u8(angle(v.gate.yaw));
    u8(byte(v.gate.half / STEP));
    u8(v.yards.length);
    for (const y of v.yards) {
      place(y);
      u8(angle(y.yaw));
      u8(byte(y.half / STEP));
    }
  }
  return bytes;
}

export function decodeVillages(gx, gz, bytes) {
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  let o = 0;
  const u8 = () => view.getUint8(o++);
  const u16 = () => { const v = view.getUint16(o, true); o += 2; return v; };
  const i16 = () => u16() << 16 >> 16;
  const turn = () => u8() / 256 * TURN;
  const out = [];
  for (let n = u16(); n > 0; n--) {
    const v = { x: gx * TILE + u16() * STEP, z: gz * TILE + u16() * STEP };
    const place = () => ({ x: v.x + i16() * STEP, z: v.z + i16() * STEP });
    v.r = u8() * 2;
    v.houses = u8();
    v.town = u16();
    v.gate = place();
    v.gate.yaw = turn();
    v.gate.half = u8() * STEP;
    v.yards = [];
    for (let k = u8(); k > 0; k--) {
      const y = place();
      y.yaw = turn();
      y.half = u8() * STEP;
      v.yards.push(y);
    }
    v.key = Math.round(v.x) + ',' + Math.round(v.z);
    out.push(v);
  }
  return out;
}
