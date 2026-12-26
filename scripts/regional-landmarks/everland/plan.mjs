// Plan points measured on one frame for the whole park: metres east and south of the looping coaster's anchor.
export const FRAME = [37.29318, 127.20135];
export const place = (x, z) => ({ lat: +(FRAME[0] - z / 110950).toFixed(6), lon: +(FRAME[1] + x / 88237).toFixed(6) });
export const circle = (r, n = 12, x = 0, z = 0) => Array.from({ length: n }, (_, i) => [x + r * Math.cos(i / n * 2 * Math.PI), z + r * Math.sin(i / n * 2 * Math.PI)]);
