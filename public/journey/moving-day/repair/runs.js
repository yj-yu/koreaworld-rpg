// A line is a vector of -1 (paper), 0 (unknown), 1 (ink).
export function runs(line) {
  const groups = [];
  let count = 0;
  for (const item of line) {
    if (item === 1) count++;
    else if (count) {
      groups.push(count);
      count = 0;
    }
  }
  if (count) groups.push(count);
  return groups;
}

export function patterns(size, groups) {
  const output = [];
  const line = Array(size).fill(-1);
  function search(start, index) {
    if (index >= groups.length) {
      output.push(line.slice());
      return;
    }
    const length = groups[index];
    const rest = groups.slice(index+1).reduce((sum,n) => sum + n + 1,0);
    for (let i = start; i + length + rest <= size; i++) {
      line.fill(1,i,i+length);
      search(i+length+1,index+1);
      line.fill(-1,i,i+length);
    }
  }
  search(0,0);
  return output;
}

export function design(rows) {
  const width = rows[0].length;
  const height = rows.length;
  const answer = [...rows.join('')].map(c => c === '#' ? 1 : -1);
  function constraint(indices, ordinal, axis) {
    const groups = runs(indices.map(i => answer[i]));
    return {indices, groups, axis, ordinal, choices:patterns(indices.length,groups)};
  }
  const across = rows.map((_,r) => constraint(
    Array.from({length:width},(_,x) => r*width+x),r,'row'));
  const down = Array.from({length:width},(_,x) => constraint(
    rows.map((_,r) => r*width+x),x,'column'));
  return {width,height,answer,across,down,lines:[...across,...down]};
}

export function inspect(line, cells) {
  const possible = line.choices.filter(choice =>
    line.indices.every((i,k) => !cells[i] || cells[i] === choice[k]));
  if (!possible.length) return {status:'error', possible, forced:[]};
  const forced = [];
  let matched = true;
  line.indices.forEach((i,k) => {
    if (cells[i]) return;
    if (possible.some(row => row[k] === 1)) matched = false;
    if (possible.every(row => row[k] === possible[0][k])) {
      forced.push({index:i, value:possible[0][k]});
    }
  });
  return {status:matched ? 'done' : 'open',possible,forced};
}

// No guessing during play. Explain a forced square from one clue, or
// point back to a mistaken mark when the puzzle no longer has a solution.
export function advice(spec, cells) {
  const wrong = cells.findIndex((c,i) => c !== 0 && c !== spec.answer[i]);
  if (wrong >= 0) return {index:wrong,value:0,reason:'mistake'};
  let paper = null;
  for (const line of spec.lines) {
    const {forced,possible} = inspect(line,cells);
    for (const square of forced) {
      const move = {...square,line,reason:'shared',count:possible.length};
      if (move.value === 1) return move;
      paper ??= move;
    }
  }
  return paper;
}

export function solved(spec,cells) {
  return cells.length === spec.answer.length &&
    spec.answer.every((n,i) => (cells[i] === 1) === (n === 1));
}

export function play(spec, data) {
  const cells = spec.answer.map(() => 0);
  const history = [];
  let moves = 0;
  function mark(i,value) {
    if (!Number.isInteger(i) || i < 0 || i >= cells.length ||
        ![-1,0,1].includes(value) || cells[i] === value) return false;
    history.push([i,cells[i]]);
    if (history.length > 100) history.shift();
    cells[i] = value;
    moves++;
    return true;
  }
  if (Array.isArray(data?.cells) && data.cells.length === cells.length) {
    data.cells.forEach((v,i) => mark(i,v));
    history.length = 0;
    if (Number.isInteger(data.moves)) moves = Math.max(moves,Math.min(99999,data.moves));
  }
  return {
    cells,
    mark,
    get moves() { return moves; },
    get canUndo() { return history.length > 0; },
    undo() {
      if (!history.length) return;
      const [i,v] = history.pop();
      cells[i] = v;
      moves--;
    },
    get result() {
      if (!solved(spec,cells)) return null;
      const excess = Math.max(0,moves-cells.length);
      return {score:Math.max(20,100-2*excess),moves};
    },
    snapshot: () => ({cells:cells.slice(),moves})
  };
}
