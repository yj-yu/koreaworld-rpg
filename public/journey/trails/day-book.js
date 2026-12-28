import { activeTrip } from './active.js';
import { readJournal, saveSchedule } from './journal.js';
import { validSettings } from './day-split.js';
import { maxStages } from './day-route.js';

// Pin only the generation inputs. New progress never moves yesterday's cut.
// Geometry revisions or a different planner version require a fresh preview.
export function bookmark(rows, settings) {
  const { pace, budget, climb, pause, priority } = settings;
  return { version: 1, key: rows[0].key, revisions: rows.map(r => r.revision),
    pace, budget, climb, pause, priority };
}

export function restore(pin, rows) {
  if (pin?.version !== 1 || rows[0]?.key !== pin.key || rows.length > maxStages ||
      !Array.isArray(pin.revisions) || pin.revisions.length !== rows.length ||
      rows.some((r, i) => pin.revisions[i] !== r.revision) ||
      !validSettings(pin, rows[0].group === 'cycle')) return null;
  const { pace, budget, climb, pause, priority } = pin;
  return { pace, budget, climb, pause, priority };
}

// Each open view owns a snapshot. Writing only the pin preserves concurrent
// journal updates and refuses to replace a plan changed in a second tab.
export function planBook(ctx, storage) {
  const actor = ctx.active();
  const first = readJournal(actor, storage);
  let pin = first?.schedule ?? null;
  function save(next) {
    if (!first || actor !== ctx.active() || ctx.current?.() === false ||
        !saveSchedule(actor, next, pin, storage)) return false;
    // A day tracker holds the old target and handoff chain even when the
    // phone is closed. Flush it only after the schedule write succeeds.
    const changed = JSON.stringify(pin) !== JSON.stringify(next);
    pin = next;
    if (changed) {
      const trip = activeTrip(ctx);
      if (trip?.goal) trip.stop();
    }
    return true;
  }
  return {
    get pin() { return pin; },
    keep(rows, settings) {
      if (!rows.length || rows.length > maxStages || !validSettings(settings, rows[0].group === 'cycle')) return false;
      return save(bookmark(rows, settings));
    },
    forget: () => save(null),
  };
}
