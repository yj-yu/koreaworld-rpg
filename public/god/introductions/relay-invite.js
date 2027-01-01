import { buildStage } from './relay-design.js';
import { replayRelay } from './relay.js';
import { relayBoard } from './relay-board.js';

const alphabet = '23456789ABCDEFGHJKLMNPQRSTUVWXYZ';
const char = n => alphabet[n];
const value = c => alphabet.indexOf(c);
const prefix = 'TEAM1-';

// One code identifies the board, irrespective of the sender's route.
// The proof following the separator only certifies that it is solvable.
export function boardKey(data) {
  if (!buildStage(data)) return null;
  const [stops, paths, bikes, goods] = data;
  const sorted = bikes.slice().sort((a, b) => a - b);
  return [paths.length, sorted.length, ...stops, ...paths, ...sorted, ...goods.flat()].map(char).join('');
}

function unpack(key) {
  const [count, bikes, ...body] = Array.from(key, value);
  if (![2, 3].includes(count) || ![0, 1, 2].includes(bikes)) return null;
  const stops = body.splice(0, count + 1);
  const paths = body.splice(0, count);
  const stock = body.splice(0, bikes);
  if (body.length !== 5 && body.length !== 10) return null;
  const goods = [body.splice(0, 5)];
  if (body.length) goods.push(body);
  const data = [stops, paths, stock, goods];
  return boardKey(data) === key ? data : null;
}

function check(key, proof) {
  let a = 0, b = 0;
  for (const c of key + proof) {
    a = (a + value(c)) % alphabet.length;
    b = (b + a) % alphabet.length;
  }
  return char(a) + char(b);
}

export function invite(data, rows) {
  const stage = buildStage(data);
  if (!stage || replayRelay(stage, rows)?.status !== 'done') return null;
  const key = boardKey(data);
  const proof = rows.flat().map(char).join('');
  return prefix + key + '-' + proof + '-' + check(key, proof);
}

export function readInvite(text) {
  if (typeof text !== 'string' || text.length > 64) return null;
  const code = text.trim().toUpperCase();
  if (!code.startsWith(prefix)) return null;
  const fields = code.slice(prefix.length).split('-');
  if (fields.length !== 3 || fields.some(field => !/^[2-9A-HJ-NP-Z]+$/.test(field))) return null;
  const [key, proof, digits] = fields;
  if (check(key, proof) !== digits) return null;
  const data = unpack(key);
  if (!data) return null;
  const width = data[1].length;
  if (proof.length % width || proof.length > width * 7) return null;
  const rows = [];
  for (let i = 0; i < proof.length; i += width) {
    rows.push(Array.from(proof.slice(i, i + width), value));
  }
  if (invite(data, rows) !== code) return null;
  return { key, code, data, finish: rows.length };
}

export const shelfSize = 4;
export function teamShelf() {
  const list = [];
  function receive(text) {
    const guest = readInvite(text);
    if (!guest) return { error: 'invalid' };
    const duplicate = list.findIndex(entry => entry.key === guest.key);
    if (duplicate >= 0) return { index: duplicate, duplicate: true };
    if (list.length >= shelfSize) return { error: 'full' };
    const stage = buildStage(guest.data);
    list.push({ ...guest, stage, board: relayBoard(stage), solved: false });
    return { index: list.length - 1, duplicate: false };
  }
  function remove(key) {
    const index = list.findIndex(item => item.key === key);
    if (index < 0) return false;
    list.splice(index, 1);
    return true;
  }
  return { receive, remove, list: () => list.slice() };
}
