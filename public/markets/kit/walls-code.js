// Distances of walls as letters: '-' nothing within 12 m, otherwise steps of 20 cm from '0' (scripts/markets/lane-walls.mjs writes them, row.js reads them).
export const STEP = .5;
export const wallCode = d => (d >= 12 ? '-' : String.fromCharCode(48 + Math.round(d * 5)).replace('\\', '['));
export const wallAt = c => (!c || c === '-' ? Infinity : (c.charCodeAt(0) - 48) / 5);
