// All puzzle arithmetic is performed on three linear channels.
// Display transfer does not change the numbers used for matching.
export const channels = ['R', 'G', 'B'];
export const primary = ['#ff8e87', '#76e3ac', '#95b7ff'];
export const channelNames = [
  ['빨강', 'Red'], ['초록', 'Green'], ['파랑', 'Blue']
];

export function equals(a, b) {
  return a.length === b.length && a.every((value, i) => value === b[i]);
}

export function sum(values) {
  return values.reduce((total, n) => total + n, 0);
}

export function displayLevel(linear) {
  const u = Math.min(1, Math.max(0, linear));
  return Math.round(255 * (u <= .0031308 ? 12.92 * u : 1.055 * u ** (1 / 2.4) - .055));
}

export function paint(rgb, fullScale) {
  return 'rgb(' + rgb.map(value => displayLevel(value / fullScale)).join(',') + ')';
}

export function ink(rgb, fullScale) {
  const luminance = (.2126 * rgb[0] + .7152 * rgb[1] + .0722 * rgb[2]) / fullScale;
  return luminance > .18 ? '#081222' : '#fffdf5';
}

export function report(rgb) {
  return channels.map((key, i) => key + rgb[i]).join(' ');
}

export function validVector(vector, length) {
  if (!Array.isArray(vector) || vector.length !== length) return false;
  for (let i = 0; i < length; i++) if (!Number.isInteger(vector[i])) return false;
  return true;
}
