// Tiles of real enforcement cameras, public/data/enforcement/<gx>_<gz>.bin (16 km squares). Built by scripts/bake-enforcement-cameras.mjs.
// Source: national standard data of fixed enforcement cameras (data.go.kr 15028200, no restriction on use).
// 'E', version, u16 count, then 8 bytes each: u16 x, u16 z (quarter metres from the corner of the tile, on the middle line of the road),
// u8 direction of the road (half turn / 256, the data does not say which way the camera looks), u8 posted limit (0 unknown),
// u8 flags (1 speed, 2 signal, 4 | 8 protected area 0 to 3, 16 expressway, 32 bridge or viaduct), u8 half width of the road (quarter metres).
export const TILE = 16000, VERSION = 1, HEAD = 4, SIZE = 8, Q = 4;
export const ZONES = ['', 'older people', 'children', 'disabled people'];

export function encodeCameras(gx, gz, cams) {
  const b = new DataView(new ArrayBuffer(HEAD + cams.length * SIZE));
  b.setUint8(0, 69); b.setUint8(1, VERSION); b.setUint16(2, cams.length, true);
  cams.forEach((c, i) => {
    const o = HEAD + i * SIZE;
    b.setUint16(o, Math.round((c.x - gx * TILE) * Q), true);
    b.setUint16(o + 2, Math.round((c.z - gz * TILE) * Q), true);
    b.setUint8(o + 4, Math.round(((c.yaw % Math.PI + Math.PI) % Math.PI) / Math.PI * 256) & 255);
    b.setUint8(o + 5, c.limit);
    b.setUint8(o + 6, (c.speed ? 1 : 0) | (c.signal ? 2 : 0) | c.zone << 2 | (c.fast ? 16 : 0) | (c.deck ? 32 : 0));
    b.setUint8(o + 7, Math.min(255, Math.round(c.half * Q)));
  });
  return new Uint8Array(b.buffer);
}

export function decodeCameras(id, buffer) {
  const b = new DataView(buffer), [gx, gz] = id.split('_').map(Number);
  if (b.byteLength < HEAD || b.getUint8(0) !== 69 || b.getUint8(1) !== VERSION) throw new Error(`Not a camera tile: ${id}`);
  const n = b.getUint16(2, true);
  if (b.byteLength !== HEAD + n * SIZE) throw new Error(`Camera tile ${id} is cut short`);
  return Array.from({ length: n }, (_, i) => {
    const o = HEAD + i * SIZE, f = b.getUint8(o + 6), yaw = b.getUint8(o + 4) / 256 * Math.PI;
    return {
      x: gx * TILE + b.getUint16(o, true) / Q, z: gz * TILE + b.getUint16(o + 2, true) / Q, yaw, ux: Math.sin(yaw), uz: Math.cos(yaw),
      limit: b.getUint8(o + 5), speed: !!(f & 1), signal: !!(f & 2), zone: f >> 2 & 3, fast: !!(f & 16), deck: !!(f & 32), half: b.getUint8(o + 7) / Q,
    };
  });
}
