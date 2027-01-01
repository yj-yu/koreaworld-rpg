import { assess, blank, CELL_COUNT, problem } from './blueprint.js';

// Fixed-width base-36 fields: one rules byte, two digits per cell,
// then two check digits for typos. Codes carry no usernames or progress.
const PREFIX = 'CAT1-', CASE = 'CAT2-', FLOOD = 'CAT3-', POST = 'CAT4-';
const LENGTH = PREFIX.length + 1 + 2 * CELL_COUNT + 2;
const number = (n, length = 1) => n.toString(36).toUpperCase().padStart(length, '0');

function check(text) {
  let sum = 0;
  for (const char of text) sum = (sum * 37 + parseInt(char, 36)) % (36 * 36);
  return number(sum, 2);
}

export function describe(plan) {
  if (problem(plan)) return null;
  const settings = plan.limit + plan.weather * 4 + (plan.night ? 16 : 0);
  const extra = plan.post ? number(plan.tower) + number(plan.span) + number(plan.pace) + number(plan.offset) :
    plan.flood ? number(plan.tide) + number(plan.pump) + number(plan.release) : '';
  const body = number(settings) + extra + plan.cells.map(([tile, flag]) => number(tile) + number(flag)).join('');
  return (plan.post ? POST : plan.flood ? FLOOD : plan.search ? CASE : PREFIX) + body + check(body);
}

export function share(plan) {
  const result = assess(plan);
  if (result.error) return result;
  return { code: describe(plan), ...result };
}

export function readPlan(value) {
  const invalid = { error: 'badBlueprint' };
  if (typeof value !== 'string' || value.length > LENGTH + 12) return invalid;
  const code = value.trim().toUpperCase();
  const search = code.startsWith(CASE);
  const flood = code.startsWith(FLOOD);
  const post = code.startsWith(POST);
  const extra = post ? 4 : flood ? 3 : 0;
  if (code.length !== LENGTH + extra || (!post && !flood && !search && !code.startsWith(PREFIX))) return invalid;
  const body = code.slice(PREFIX.length, -2);
  if (!/^[A-Z0-9]+$/.test(body) || check(body) !== code.slice(-2)) return invalid;
  const settings = parseInt(body[0], 36);
  if (settings >= (post || search || flood ? 16 : 32)) return invalid;
  const plan = blank(post ? 'post' : flood ? 'flood' : search ? 'search' : settings >= 16);
  if (post) {
    plan.tower = parseInt(body[1], 36);
    plan.span = parseInt(body[2], 36);
    plan.pace = parseInt(body[3], 36);
    plan.offset = parseInt(body[4], 36);
  }
  if (flood) {
    plan.tide = parseInt(body[1], 36);
    plan.pump = parseInt(body[2], 36);
    plan.release = parseInt(body[3], 36);
  }
  plan.limit = settings % 4;
  plan.weather = Math.floor(settings / 4) % 4;
  for (let i = 0; i < CELL_COUNT; i++) {
    const at = 1 + extra + i * 2;
    plan.cells[i] = [parseInt(body[at], 36), parseInt(body[at + 1], 36)];
  }
  if (describe(plan) !== code) return invalid;
  const result = assess(plan);
  if (result.error) return result;
  return { plan, code, ...result };
}
