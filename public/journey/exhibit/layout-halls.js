import {hall} from './layout-rules.js';

// The three letters describe sockets for the three cases, in viewing order.
// A wildcard permits either lighting treatment or a standard floor socket.
const floors = [
  ['***', 6, [
    'I.o.',
    'o..o',
    '.#..',
    '.o.E',
  ]],
  ['***', 6, [
    'o..E',
    '..o.',
    'o..o',
    'I.o.',
  ]],
  ['***', 4, [
    '.o..',
    'I.#o',
    'o..E',
    '.oo.',
  ]],
  ['s**', 6, [
    'Iso.',
    '....',
    '.#os',
    'o..E',
  ]],
  ['*m*', 6, [
    'om.E',
    '..o.',
    '.m#.',
    'I..o',
  ]],
  ['s*m', 6, [
    'Is..',
    'o.#m',
    'm..o',
    '.s.E',
  ]],
  ['m*s', 8, [
    'I...s',
    'm.#.o',
    '.o.m.',
    '.#.s.',
    'o...E',
  ]],
  ['*sm', 6, [
    'o..m.',
    '..#..',
    'I.s.E',
    's...o',
    '..m.o',
  ]],
  ['ms*', 8, [
    '.s..E',
    '..#.m',
    'o.o..',
    'm.#.s',
    '..I.o',
  ]],
  ['s**', 6, [
    'o.>.s',
    '..#..',
    'I.o.E',
    '.o...',
    's.<.o',
  ]],
  ['*m*', 8, [
    'I.>..',
    '.o#m.',
    'o...o',
    '.m#..',
    '..<.E',
  ]],
  ['***', 8, [
    '.o..E',
    'o.^#.',
    '..o.o',
    '.#v..',
    'I.o.o',
  ]],
  ['s*m', 9, [
    'o.I.o',
    '.#v#.',
    's..m.',
    '.#.#s',
    'm.<..',
    '..E.o',
  ]],
  ['*ms', 15, [
    'I.o.s',
    '.#.#.',
    'm.<.o',
    'o.#.m',
    '.s>..',
    '..o.E',
  ]],
  ['m*s', 11, [
    'o..sE',
    '.^#..',
    'm.o#s',
    '.#..o',
    '.m<..',
    'I...o',
  ]],
  ['**m', 11, [
    'I..om',
    'o#v#.',
    '.o.o.',
    '.#^#o',
    'm.>.o',
    'o...E',
  ]],
  ['s**', 9, [
    's..o.',
    '.#^#o',
    'I.o..',
    'o.#.E',
    '..<.s',
    '.o.o.',
  ]],
  ['***', 13, [
    'o.I.o',
    '.#v#.',
    'o...o',
    'o#^#o',
    '..o..',
    '.oEo.',
  ]],
];

export const halls = floors.map(([needs, best, lines]) => ({...hall(lines, needs, best + 2), best}));

export function chooseHall(level, seed) {
  return halls[(level - 1) * 6 + seed % 6];
}
