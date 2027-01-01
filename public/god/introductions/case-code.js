import { requests } from './neighbours.js';
import { journeys, audit, measure, contradictions } from './evidence.js';

// Stable wire IDs. Adding a measurement to the UI must not renumber
// earlier cards. Values are measurements, never executable expressions.
const globalFields = ['finish', 'walking', 'cycling', 'riding', 'chatting', 'waiting',
  'moving', 'longest', 'help', 'listen', 'firstBike'];
const localFields = ['who', 'leave', 'arrive', 'talk', 'ride', 'duration', 'length'];
const exact = new Set(['who', 'ride', 'talk', 'firstBike']);
const ops = ['=', '<', '>'];
const ids = [...globalFields, ...localFields];
const version = 'FILE1-';

export function measurements(rows) {
  const cols = [];
  function add(field, step) {
    const values = rows.map(r => measure(r, field, step));
    const distinct = [...new Set(values)].sort((a, b) => a - b);
    if (distinct.length < 2) return;
    cols.push({ field, step, values, distinct, ops: exact.has(field) ? ['='] : ops });
  }
  for (const field of globalFields) add(field);
  for (const [step] of rows[0].path.entries()) {
    for (const field of localFields) {
      if (field === 'arrive' && step === rows[0].path.length - 1) continue;
      add(field, step);
    }
  }
  return cols;
}

export function columnFor(cols, claim) {
  return cols.find(c => c.field === claim?.field && c.step === claim.step);
}

export function validateDraft(work, claims, original = null) {
  if (!Array.isArray(claims) || claims.length < 3 || claims.length > 8) return { issue: 'count' };
  const seen = new Set();
  for (const c of claims) {
    const col = columnFor(work.cols, c);
    if (!col || !col.ops.includes(c.op) || !col.distinct.includes(c.value)) return { issue: 'unknown' };
    if (seen.has(col)) return { issue: 'duplicate' };
    seen.add(col);
  }
  const check = audit(work.rows, claims);
  const issues = { ...check, valid: false };
  if (original != null) {
    if (!work.rows[original] || contradictions(work.rows[original], claims).length !== 1) {
      return { ...issues, issue: 'source' };
    }
  }
  if (check.support.some(n => !n || n === work.rows.length)) return { ...issues, issue: 'constant' };
  if (check.perfect) return { ...issues, issue: 'perfect' };
  if (!check.candidates.length) return { ...issues, issue: 'none' };
  if (check.candidates.length > 1) return { ...issues, issue: 'many' };
  if (check.alternatives.includes(0)) return { ...issues, issue: 'redundant' };
  return { ...check, issue: null };
}

export function workspace(request) {
  if (!Number.isInteger(request) || !requests[request]) return null;
  const rows = journeys(requests[request]);
  return { request, rows, cols: measurements(rows) };
}

function digits(n, width) {
  return n.toString(36).toUpperCase().padStart(width, '0');
}

// Check for mistyped characters before enumerating routes. The receiver
// also verifies every report against all legal completions.
function envelope(body) {
  let a = 0, b = 0;
  for (const c of body) {
    a = (a + parseInt(c, 36)) % 36;
    b = (b + a) % 36;
  }
  return version + body + digits(a, 1) + digits(b, 1);
}

function encode(request, claims) {
  let body = digits(request, 1);
  for (const { field, step, op, value } of claims) {
    const slot = step == null ? 0 : step + 1;
    const index = (ids.indexOf(field) * 7 + slot) * 3 + ops.indexOf(op);
    body += digits(index, 2) + digits(value, 3);
  }
  return envelope(body);
}

export function publish(work, claims, original) {
  if (!work || !Number.isInteger(original) || !validateDraft(work, claims, original).valid) return null;
  return encode(work.request, claims);
}

export function readFileCode(input) {
  if (typeof input !== 'string' || input.length > 72) return null;
  const raw = input.trim();
  if (!/^[a-zA-Z0-9-]+$/.test(raw)) return null;
  const code = raw.toUpperCase();
  if (!code.startsWith(version)) return null;
  const body = code.slice(version.length, -2);
  if (!/^[0-9A-Z]+$/.test(body) || body.length < 16 || body.length > 41 ||
      (body.length - 1) % 5 || envelope(body) !== code) return null;
  const request = parseInt(body[0], 36);
  const claims = [];
  for (let i = 1; i < body.length; i += 5) {
    const index = parseInt(body.slice(i, i + 2), 36);
    const field = ids[Math.floor(index / 21)];
    const slot = Math.floor(index / 3) % 7;
    if (!field || localFields.includes(field) !== Boolean(slot)) return null;
    const op = ops[index % 3];
    if (op !== '=' && exact.has(field)) return null;
    const value = parseInt(body.slice(i + 2, i + 5), 36);
    claims.push({ field, step: slot ? slot - 1 : undefined, op, value });
  }
  const work = workspace(request);
  if (!work || !validateDraft(work, claims).valid) return null;
  // Do not ship or retain a solution, personal best or sender identity.
  return {
    code, request, claims, title: requests[request].title,
    source: ['이웃이 보낸 사건입니다. 완주 기록에서 잘못된 한 줄을 찾아주세요.',
      'A neighbour sent this case. Find the one incorrect entry in a completed trip.'],
  };
}
