import { codes, plate, output, shift, valid } from './projector.js';
import { validVector } from './spectra.js';

const home = Array(9).fill(0);
const rails = {fixed:[],links:home.map((_,i)=>[i])};
const alphabet = '0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz-_';
export const historyLimit = 80;
export const sets = [
  ['밤의 극장','Night theatre'],
  ['옥상 간판','Rooftop sign'],
  ['바닷속 창','Undersea window']
];

const examples = [
  ['R.....R','RY...YR','RYYYYYR','Y.WYW.Y','Y..M..Y','.Y...Y.','..YYY..'],
  ['...W...','..WWW..','..WCW..','.BWWWB.','BBRRRBB','..Y.Y..','...R...'],
  ['...C...','..CCC..','.CCCCC.','CCCCCCC','WWWWWWW','.M.M.M.','M.M.M.M']
];

export function example(theme) {
  return { theme, grid:[...examples[theme].join('')].map(symbol=>codes.indexOf(symbol)), poses:home.slice() };
}

export function legal(frame) {
  return frame && Number.isInteger(frame.theme) && !!sets[frame.theme] &&
    validVector(frame.grid,49) && frame.grid.every(n=>n>=0 && n<8) && valid(rails,frame.poses);
}

// Two RGB bit masks fit in one base64 digit. The last digit leaves
// three unused bits. Require the canonical form when reading a code.
export function encode(frame) {
  if (!legal(frame)) throw new TypeError('Invalid slide set');
  let pixels = '';
  for (let i=0;i<49;i+=2) pixels += alphabet[8*frame.grid[i]+(frame.grid[i+1]??0)];
  let pos = '';
  for (let i=0;i<9;i+=3) {
    const pair = frame.poses[i]*25 + (frame.poses[i+1]+2)*5 + frame.poses[i+2]+2;
    pos += String(pair).padStart(2,'0');
  }
  const body = 'LP1.'+frame.theme+'.'+pixels+'.'+pos;
  return body+'.'+checkDigits(body);
}

// A short typo check for manually transcribed pictures.
function checkDigits(body) {
  let total=0;
  for (let i=0;i<body.length;i++) total += (i+1)*body.charCodeAt(i);
  return String(total%97).padStart(2,'0');
}

export function decode(value) {
  if (typeof value!=='string' || !/^LP1\.[012]\.[\w-]{25}\.\d{6}\.\d{2}$/.test(value)) return null;
  const [,theme,pixels,pos] = value.split('.');
  const grid = [];
  for (const digit of pixels) {
    const masks = alphabet.indexOf(digit);
    grid.push(Math.floor(masks/8),masks%8);
  }
  grid.pop();
  const poses = [];
  for (let i=0;i<6;i+=2) {
    const n = Number(pos.slice(i,i+2));
    poses.push(Math.floor(n/25),Math.floor(n%25/5)-2,n%5-2);
  }
  const frame = {theme:Number(theme),grid,poses};
  return encode(frame)===value ? frame : null;
}

export function rack(frame) {
  return {...rails,plates:[0,1,2].map(c=>plate(frame.grid,c,[0,0,0]))};
}

export function project(frame) {
  return output(rack(frame),frame.poses);
}

export function start() {
  return {v:1, codes:[encode(example(0))], cursor:0};
}

export function restoreBook(value) {
  if (value==null) return start();
  const { v,codes:entries,cursor }=value;
  if (v!==1 || !Array.isArray(entries) || !Number.isInteger(cursor) ||
      entries.length>historyLimit || cursor<0 || cursor>=entries.length) return null;
  for (let i=0;i<entries.length;i++) if (!decode(entries[i])) return null;
  return {v,codes:entries.slice(),cursor};
}

export function record(book,frame) {
  const code = encode(frame);
  if (code===book.codes[book.cursor]) return book;
  const next = book.codes.slice(0,book.cursor+1);
  next.push(code);
  if (next.length>historyLimit) next.shift();
  return {v:1,codes:next,cursor:next.length-1};
}

export function edit(frame,channel,key) {
  if (!Number.isInteger(channel) || channel<0 || channel>2 || typeof key!=='string') return frame;
  let {grid,theme,poses}=frame;
  const bit = 1<<channel;
  if (/^pixel-\d{1,2}$/.test(key)) {
    const i = Number(key.slice(6));
    if (i>=49) return frame;
    grid = grid.slice();
    grid[i] ^= bit;
  } else if (key==='clear') {
    grid = grid.map(n=>n & ~bit);
  } else if (key==='invert') {
    grid = grid.map(n=>n ^ bit);
  } else if (key==='mirror') {
    grid = grid.map((n,i)=>(n & ~bit) | (grid[i+6-2*(i%7)] & bit));
  } else if (key==='centre') {
    poses = poses.slice();
    poses.splice(3*channel,3,0,0,0);
  } else if (key==='flatten') {
    // Recut the current visible composite into three centred plates.
    grid = project(frame);
    poses = home.slice();
  } else if (key==='blank') {
    grid = Array(49).fill(0);
    poses = home.slice();
  } else if (/^theme-[0-2]$/.test(key)) {
    theme = Number(key.slice(6));
  } else if (/^move-[0-8][+-]$/.test(key)) {
    poses = shift(rails,poses,key.slice(5)) || poses;
  } else if (key==='sample') {
    return example(theme);
  } else return frame;
  return {grid,poses,theme};
}
