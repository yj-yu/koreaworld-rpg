// Deterministic, local-only audit records for a power-station practice shift.
// The record contains commands and frozen inputs, never live telemetry or a reward.
// A signature lets restore reject a stale or hand-edited handoff before replaying it.

export const AUDIT_VERSION = 1;
const ACTIONS = new Set(['inspect', 'service', 'check', 'wait']);
const MODES = new Set(['follow', 'reserve', 'economy']);

export function canonicalCommands(commands) {
  if (!Array.isArray(commands)) return null;
  const out = [];
  for (const pair of commands) {
    if (!Array.isArray(pair) || pair.length !== 2 ||
        !MODES.has(pair[0]) || !ACTIONS.has(pair[1])) return null;
    out.push([pair[0], pair[1]]);
  }
  return out;
}

function textOf(value) {
  return JSON.stringify(value, (_, v) => Number.isFinite(v) ? v : null);
}

export function auditSignature({ id, day, forecast, units, commands }) {
  const clean = canonicalCommands(commands);
  if (!id || !Number.isFinite(day) || !Array.isArray(forecast) ||
      !Array.isArray(units) || !clean) return null;
  const text = textOf([id, day, forecast, units, clean]);
  let h = 2166136261;
  for (let i = 0; i < text.length; i++) {
    h ^= text.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return (h >>> 0).toString(16).padStart(8, '0');
}

export function auditOf(state) {
  const plan = state?.plan;
  const commands = state?.log?.map(({ mode, action }) => [mode, action]);
  if (!plan || !Array.isArray(commands) || !commands.length) return null;
  const clean = canonicalCommands(commands);
  const signature = auditSignature({
    id: plan.id, day: plan.day, forecast: plan.forecast, units: plan.units, commands: clean,
  });
  if (!signature) return null;
  return {
    version: AUDIT_VERSION, id: plan.id, day: plan.day,
    forecast: [...plan.forecast], units: [...plan.units],
    commands: clean, signature,
  };
}

export function verifyAudit(plan, audit) {
  if (!plan || !audit || audit.version !== AUDIT_VERSION ||
      audit.id !== plan.id || audit.day !== plan.day ||
      !Array.isArray(audit.forecast) || !Array.isArray(audit.units)) return false;
  if (audit.forecast.length !== plan.forecast.length ||
      audit.units.length !== plan.units.length ||
      audit.forecast.some((n, i) => n !== plan.forecast[i]) ||
      audit.units.some((n, i) => n !== plan.units[i])) return false;
  const commands = canonicalCommands(audit.commands);
  return !!commands && audit.signature === auditSignature({
    id: audit.id, day: audit.day, forecast: audit.forecast,
    units: audit.units, commands,
  });
}

export function appendAudit(book, audit, max = 8) {
  if (!(book instanceof Map) || !audit?.id || !verifyAudit(
    { id: audit.id, day: audit.day, forecast: audit.forecast, units: audit.units }, audit)) return false;
  const list = Array.isArray(book.get(audit.id)) ? book.get(audit.id).filter(a => a.signature !== audit.signature) : [];
  list.push(audit);
  while (list.length > Math.max(1, max)) list.shift();
  book.set(audit.id, list);
  return true;
}

export function latestAudit(book, id, day) {
  const list = book instanceof Map ? book.get(id) : null;
  if (!Array.isArray(list)) return null;
  return [...list].reverse().find(a => a.day === day) || null;
}
