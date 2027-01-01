import { lessons } from './lessons.js';
import { practice } from './practice.js';

// The practice book belongs to one open dialog. A guided finish is
// useful progress but never erases an earlier unaided result.
export function school() {
  const records = new Map();
  const sessions = new Map();
  function note({ id, turns, guided }) {
    const prior = records.get(id);
    records.set(id, {
      best: Math.min(prior?.best ?? Infinity, turns),
      unaided: guided ? prior?.unaided ?? null : Math.min(prior?.unaided ?? Infinity, turns),
    });
  }
  function start(lesson) {
    if (!lessons.includes(lesson)) return null;
    if (!sessions.has(lesson)) sessions.set(lesson, practice(lesson, note));
    return sessions.get(lesson);
  }
  function result(lesson) {
    const record = records.get(lesson.id);
    return record && { ...record };
  }
  function list(mode) {
    if (mode === 'schoolPending') return lessons.filter(l => !records.has(l.id));
    if (mode === 'schoolReview') return lessons.filter(l => records.get(l.id)?.unaided === null);
    return lessons.slice();
  }
  function next(current) {
    const index = lessons.indexOf(current);
    return [...lessons.slice(index + 1), ...lessons.slice(0, Math.max(0, index))]
      .find(l => !records.has(l.id)) ?? null;
  }
  return {
    start, result, list, next,
    get count() { return records.size; },
    get unaided() { return [...records.values()].filter(r => r.unaided !== null).length; },
  };
}
