// Compare one pair with unequal counts in each column. A tie is never
// treated as a wrong answer. An empty column does not need a question.
export function questions(notes) {
  const result = [];
  for (const key of ['categories','revisions','examples','districts']) {
    const items = notes[key];
    if (items.length < 2) continue;
    const sorted = [...items].sort((a,b) => b.n-a.n);
    const first = sorted[0];
    const other = sorted.find(item => item.n !== first.n);
    if (!other) continue;
    const answer = (first.n + other.n + result.length + notes.count) % 2;
    result.push({ key, answer, choices:answer ? [other,first] : [first,other] });
  }
  return result;
}

export function attempt(rounds) {
  let index = 0, correct = 0;
  return {
    answer(question, choice) {
      if (!question || question !== rounds[index] || (choice !== 0 && choice !== 1)) return null;
      const ok = question.answer === choice;
      if (ok) correct++;
      index++;
      return { ok, index, correct, total:rounds.length };
    },
  };
}
