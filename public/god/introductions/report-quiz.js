import { startSession } from '../../journey/local-quiz/expedition/session.js';

// A repeated round with every answer wrong leads to exactly the same
// questions. Keep the first attempt and only rounds that narrowed the
// review set, so a long practice session always fits in the notebook.
export function interview(story) {
  const quiz = startSession([story]);
  const rounds = [];
  let answers = [], pending = false;
  function answer(n) {
    if (!quiz.answer(n)) return false;
    answers.push(n);
    pending = true;
    return true;
  }
  function advance() {
    if (!quiz.advance()) return false;
    pending = false;
    return true;
  }
  function review() {
    const summary = quiz.summary();
    if (!quiz.review()) return false;
    if (summary.phase === 'trip' || summary.missed < answers.length) rounds.push(answers);
    answers = [];
    pending = false;
    return true;
  }
  function save() {
    return [rounds.map(row => row.slice()), answers.slice(), pending];
  }
  return { ...quiz, answer, advance, review, save };
}

export function resumeInterview(story, saved) {
  if (!Array.isArray(saved) || saved.length !== 3) return null;
  const [rounds, answers, pending] = saved;
  if (!Array.isArray(rounds) || rounds.length > story.cards.length || typeof pending !== 'boolean') return null;
  const quiz = interview(story);
  function apply(row, wait) {
    if (!Array.isArray(row) || row.length > story.cards.length || (wait && !row.length)) return false;
    for (const [i, option] of row.entries()) {
      if (!quiz.answer(option)) return false;
      if ((!wait || i + 1 < row.length) && !quiz.advance()) return false;
    }
    return true;
  }
  for (const round of rounds) {
    if (!apply(round, false) || !quiz.review()) return null;
  }
  if (!apply(answers, pending)) return null;
  return JSON.stringify(quiz.save()) === JSON.stringify(saved) ? quiz : null;
}
