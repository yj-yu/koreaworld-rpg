import { bed, bounds, firstRing, secondRing, tankPath } from './tank.js';
import { bestRoute, solutions, valid } from './engine.js';

// Code fields are hoop X, hoop X, pearl X, seam depth, bottom medium
// and tolerance. Zero switches off a hoop. The solution is not encoded.
export const seed = [265,327,367,254,0,4];
export const limits = [[0,606],[0,606],[34,606],[184,262],[0,1],[2,12]];
export const start = [10,0,0];
export const demo = [3,10,2];

export function validDesign(data) {
  return Array.isArray(data) && data.length === 6 && limits.every(([lo,hi],i) =>
    Number.isInteger(data[i]) && data[i]>=lo && data[i]<=hi &&
    !(i<2 && data[i]!==0 && data[i]<34));
}

export function toCode(design) {
  return validDesign(design) ? 'AQ1-'+design.join('-') : null;
}

export function parseCode(value) {
  if (typeof value !== 'string' || value.length>27 || !/^AQ1(-[0-9]{1,3}){6}$/.test(value)) return null;
  const numbers = value.split('-').slice(1).map(Number);
  return toCode(numbers) === value ? numbers : null;
}

export function fromDesign(design) {
  if (!validDesign(design)) return null;
  const [top,bottom,pearl,seam,fluid,tolerance] = design;
  return {
    mode:0, level:8, ranges:bounds, start, seam, lower:fluid ? 1.38 : 1.33,
    name:['나만의 수족관','Your aquarium'],
    targets:[[firstRing,top,tolerance],[secondRing,bottom,tolerance],[bed,pearl,tolerance]].filter(p=>p[1]>0)
  };
}

export function stencil(design,probe) {
  const board = fromDesign(design);
  if (!board || !valid(board,probe)) return null;
  const sample = tankPath(board,probe);
  const updated = design.slice();
  for (const hit of sample.hits) {
    const index = [firstRing,secondRing,bed].indexOf(hit.y);
    const x = Math.round(hit.x + hit.offset);
    if (x<34 || x>606) return null;
    updated[index] = x;
  }
  return updated;
}

export function testDesign(design) {
  const board = fromDesign(design);
  if (!board) return {error:'invalid'};
  if (tankPath(board,start).complete) return {error:'ready'};
  const answers = solutions(board);
  if (!answers.length) return {error:'blocked'};
  const best = bestRoute(start,answers);
  return {board,total:answers.length,distance:best.cost,answer:best.answer};
}

export function restoreDesign(data) {
  if (data?.v !== 1 || !Array.isArray(data.states) || !data.states.length || data.states.length>48 ||
      Object.keys(data).some(k=>!['v','states'].includes(k))) return null;
  const states = [];
  for (const row of data.states) {
    if (!Array.isArray(row) || row.length !== 2 || !validDesign(row[0]) || !valid({ranges:bounds},row[1])) return null;
    states.push([row[0].slice(),row[1].slice()]);
  }
  return states;
}
