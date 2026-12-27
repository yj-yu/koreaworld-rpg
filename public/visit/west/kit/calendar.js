// What public/lib/kr-holidays.js does not have: the n-th weekday of a month, and a lot drawn for a day. Pure.

/** day of the month of the n-th weekday (dow 0: Sunday). n -1: the last one */
export function nthWeekday(year, month, dow, n) {
  if (n > 0) return 1 + (dow - new Date(Date.UTC(year, month - 1, 1)).getUTCDay() + 7) % 7 + (n - 1) * 7;
  const end = new Date(Date.UTC(year, month, 0)); return end.getUTCDate() - (end.getUTCDay() - dow + 7) % 7;
}

/** a number 0..1 that belongs to this text, the same on every device */
export function lot(text) {
  let h = 2166136261; for (let i = 0; i < text.length; i++) h = Math.imul(h ^ text.charCodeAt(i), 16777619);
  h = Math.imul(h ^ h >>> 15, 0x2c1b3c6d); h = Math.imul(h ^ h >>> 12, 0x297a2d39); return ((h ^ h >>> 15) >>> 0) / 4294967296;
}
