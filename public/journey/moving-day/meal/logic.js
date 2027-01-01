export function check([rule,a,b], seats) {
  const i = seats.indexOf(a);
  if (rule === 'seat' || rule === 'not') {
    if (i < 0 && seats[b-1] === null) return null;
    return rule === 'seat' ? i === b-1 : i !== b-1;
  }
  const j = seats.indexOf(b);
  if (i < 0 || j < 0) return null;
  if (rule === 'before') return i < j;
  if (rule === 'gap') return Math.abs(i-j) === 2;
  if (rule === 'beside') return Math.abs(i-j) === 1;
  return false;
}

export function solutions(table, setup = []) {
  const n = table.guests.length;
  const seats = Array.from({length:n},(_,i) => setup[i] ?? null);
  const possibilities = [];
  function place() {
    if (table.clues.some(clue => check(clue,seats) === false)) return;
    const i = seats.indexOf(null);
    if (i === -1) {
      possibilities.push(seats.slice());
      return;
    }
    for (let dish = 0; dish < n; dish++) {
      if (seats.includes(dish)) continue;
      seats[i] = dish;
      place();
      seats[i] = null;
    }
  }
  place();
  return possibilities;
}

export function supper(table, data) {
  const n = table.guests.length;
  const seats = Array(n).fill(null);
  const history = [];
  const valid = value => Number.isInteger(value) && value >= 0 && value < n;
  if (Array.isArray(data?.seats)) {
    seats.forEach((_,i) => {
      const d = data.seats[i];
      if (valid(d) && !seats.includes(d)) seats[i] = d;
    });
  }
  let moves = seats.filter(valid).length;
  if (Number.isInteger(data?.moves)) moves = Math.max(moves,Math.min(99999,data.moves));
  function serve(index,dish) {
    if (!valid(index) || !(dish === null || valid(dish)) || seats[index] === dish) return false;
    history.push(seats.slice());
    if (history.length > 64) history.shift();
    const previous = seats.indexOf(dish);
    if (dish !== null && previous >= 0) seats[previous] = seats[index];
    seats[index] = dish;
    moves++;
    return true;
  }
  return {
    seats,
    serve,
    get moves() { return moves; },
    get canUndo() { return history.length > 0; },
    undo() {
      if (!history.length) return;
      seats.splice(0,n,...history.pop());
      moves--;
    },
    snapshot: () => ({seats:[...seats],moves}),
    get result() {
      if (seats.includes(null) || !table.clues.every(c => check(c,seats))) return null;
      return {score:Math.max(20,100-5*(moves-n)),moves};
    },
    hint() {
      const [answer] = solutions(table);
      const wrong = seats.findIndex((dish,i) => dish !== null && dish !== answer[i]);
      const i = wrong >= 0 ? wrong : seats.indexOf(null);
      if (i < 0) return null;
      return {index:i,dish:answer[i]};
    }
  };
}
