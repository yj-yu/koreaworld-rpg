import { interview } from './report-quiz.js';
import { startSession } from '../../journey/local-quiz/expedition/session.js';
import { done, next, plans, start } from './report-route.js';

export function history(db, job, rows) {
  if (!Array.isArray(rows) || rows.length > job.legs + job.tasks.length) return null;
  const states = [start(job)];
  let correct = 0, questions = 0;
  const reports = [];
  for (const row of rows) {
    if (!Array.isArray(row) || row.length !== 2) return null;
    const [action, answers] = row;
    const state = next(db, job, states.at(-1), action);
    if (!state) return null;
    if (typeof action === 'string') {
      if (answers !== null) return null;
    } else {
      const story = job.stories[action[0]][action[1]];
      if (!Array.isArray(answers) || answers.length !== story.cards.length) return null;
      const quiz = startSession([story]);
      for (const choice of answers) if (!quiz.answer(choice) || !quiz.advance()) return null;
      const score = quiz.summary();
      reports.push({ story, answers, score, minute: state.minute });
      correct += score.correct;
      questions += score.total;
    }
    states.push(state);
  }
  const current = states.at(-1);
  return { states, current, reports, correct, questions, complete: done(job, current) };
}

export function guide(db, job, run) {
  for (let cursor = run.states.length - 1; cursor >= 0; cursor--) {
    const choices = plans(db, job, run.states[cursor]);
    if (choices.length) return { cursor, choices };
  }
  return null;
}

export const blank = () => ({ rows: [], cursor: 0, best: null, pending: null });
export function stronger(a, b) {
  if (!b) return true;
  const accuracy = a.correct * b.questions - b.correct * a.questions;
  return accuracy > 0 || (!accuracy && (a.current.minute < b.current.minute ||
    (a.current.minute === b.current.minute && a.current.spent < b.current.spent)));
}

export function newsroom(db, job, memory) {
  let run = history(db, job, memory.rows.slice(0, memory.cursor));
  if (!run || !history(db, job, memory.rows) || memory.cursor < 0 || memory.cursor > memory.rows.length ||
      !Number.isInteger(memory.cursor)) throw Error('Invalid reporting route');
  let best = memory.best && history(db, job, memory.best);
  if (best && !best.complete) best = null;

  function seek(cursor) {
    if (memory.pending || !Number.isInteger(cursor) || cursor < 0 || cursor > memory.rows.length) return false;
    memory.cursor = cursor;
    run = history(db, job, memory.rows.slice(0, cursor));
    return true;
  }
  function record(action, answers) {
    const rows = [...memory.rows.slice(0, memory.cursor), [action, answers]];
    const saved = history(db, job, rows);
    if (!saved) return false;
    memory.rows = rows;
    memory.cursor = rows.length;
    run = saved;
    if (run.complete && stronger(run, best)) {
      best = run;
      memory.best = structuredClone(rows);
    }
    return true;
  }
  function select(action) {
    if (memory.pending || !next(db, job, run.current, action)) return false;
    if (typeof action === 'string') return record(action, null);
    const story = job.stories[action[0]][action[1]];
    memory.pending = { action: action.slice(), story, quiz: interview(story) };
    return true;
  }
  function submit() {
    const item = memory.pending;
    if (!item || item.quiz.current()) return false;
    const saved = record(item.action, item.quiz.snapshot().answers);
    if (saved) memory.pending = null;
    return saved;
  }
  function snapshot() {
    return { run, best, pending: memory.pending, cursor: memory.cursor, redo: memory.cursor < memory.rows.length };
  }
  return { snapshot, select, submit, seek, cancel() { memory.pending = null; } };
}
