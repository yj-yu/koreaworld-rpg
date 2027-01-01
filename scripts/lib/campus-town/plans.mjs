// The fronts of the two blocks are rotated together relative to the
// metre grid. The six smaller apartment towers have their own azimuths.
const turn = .648, c = Math.cos(turn), s = Math.sin(turn);
export const cm = n => Math.round(n * 100) / 100;
export const frame = (x, z) => [cm(c * x - s * z), cm(s * x + c * z)];
export const rectangle = (x, z, u, v) => [frame(x,z), frame(u,z), frame(u,v), frame(x,v)];
export const shift = (ring, x, z) => ring.map(([u,v]) => [cm(u+x), cm(v+z)]);

export function office(key) {
  // The U shapes are solid in the source map. The back tower, the
  // shorter front wing and the elevated link leave a walk through each.
  if (key === 201) return {
    tower: rectangle(-25.81, -32.61, 2.53, -8.92), low: rectangle(-14, 7.34, 36.74, 22.62),
    bridge: rectangle(-13.73, -8.90, 2.52, 7.32),
    centre: [-11.64, -20.76],
  };
  return {
    tower: rectangle(2.12, -32.07, 31.93, -10.34), low: rectangle(-37.22, 9.12, 20.21, 23.26),
    bridge: rectangle(3.54, -10.32, 19.8, 9.1),
    centre: [17.03, -21.2],
  };
}

// Each entry in the skyline has its own origin relative to the pin.
export function skyline(key, top, centre) {
  const [x,z] = frame(...centre);
  const [a,b] = key < 200 ? [11,12] : key < 300 ? [14,11] :
    key === 301 ? [18,21] : key === 302 ? [21,12] : [14,18];
  const azimuth = key < 200 ? .1 : turn;
  return [
    ['f',x,-7,z,a,b,a,b,top - 3,8,azimuth,0xc5ccd2],
    ['f',x,top - 10,z,8,7,8,7,6,6,azimuth,0x828d99],
    ['f',x,top - 4,z,7,6,7,6,4,5,azimuth,0xd9dddf],
  ];
}

export function mass(rect, low, top, shade) {
  const [[x,z], [u,v], [a,b]] = rect;
  const w = Math.hypot(x-u,z-v)/2, d = Math.hypot(u-a,v-b)/2;
  return ['f',cm((x+a)/2),low,cm((z+b)/2),cm(w),cm(d),cm(w),cm(d),cm(top-low),4,turn,shade];
}
