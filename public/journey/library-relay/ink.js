// A row of ink is described by the lengths of its separated runs.
// Rows and columns share a small catalogue, bounded by the 8-cell board.
const clues = line => (line.match(/1+/g) || []).map(s=>s.length).join(' ') || '0';
const catalogues = new Map();

export function candidates(line,clue) {
  const n = line.length;
  if (n<1 || n>8 || /[^01?]/.test(line)) return [];
  if (!catalogues.has(n)) {
    const index = new Map();
    for (let mask=0;mask<(1<<n);mask++) {
      const bits = mask.toString(2).padStart(n,'0');
      const key = clues(bits);
      if (!index.has(key)) index.set(key,[]);
      index.get(key).push(bits);
    }
    catalogues.set(n,index);
  }
  const available = catalogues.get(n).get(clue) || [];
  return available.filter(bits=>{
    for (let i=0;i<n;i++) if (line[i]!=='?' && line[i]!==bits[i]) return false;
    return true;
  });
}

export function engraving(rows) {
  if (!Array.isArray(rows) || ![6,8].includes(rows.length)) return null;
  const size = rows.length;
  const indices = Array.from({length:size},(_,i)=>i);
  if (!indices.every(i=>typeof rows[i]==='string' && rows[i].length===size && /^[.#]*$/.test(rows[i])))
    return null;
  const drawing = rows.join('').replaceAll('#','1').replaceAll('.','0');
  const blank = '?'.repeat(size*size);
  const lines = [];
  for (const axis of ['row','column']) {
    for (const index of indices) {
      const cells = indices.map(i=>axis==='row' ? index*size+i : i*size+index);
      const clue = clues(cells.map(i=>drawing[i]).join(''));
      lines.push({axis,index,cells,clue});
    }
  }
  function valid(board) {
    return typeof board==='string' && board.length===blank.length && !/[^01?]/.test(board);
  }
  function mark(board,index,ink) {
    if (!valid(board) || !Number.isInteger(index) || index<0 || index>=blank.length ||
        !['0','1','?'].includes(ink)) return null;
    return board.slice(0,index) + ink + board.slice(index+1);
  }
  function inspect(board) {
    if (!valid(board)) return null;
    const checks = lines.map(line=>{
      const values = line.cells.map(i=>board[i]).join('');
      const options = candidates(values,line.clue);
      const forced = [];
      if (options.length) {
        for (const i of indices) {
          if (values[i]!=='?') continue;
          const ink = options[0][i];
          if (options.every(bits=>bits[i]===ink)) forced.push({index:line.cells[i],ink});
        }
      }
      const ready = clues(values)===line.clue;
      return {...line,ready,possible:options.length,forced};
    });
    return { checks, done:checks.every(line=>line.ready) };
  }
  // Hints are deductions from a single numbered line. If a player has
  // already strayed, flag the first mistaken mark instead of propagating it.
  function hint(board) {
    const report = inspect(board);
    if (!report || report.done) return null;
    const mistake = [...board].findIndex((v,i)=>v!=='?' && v!==drawing[i]);
    if (mistake>=0) return { erase:mistake };
    let best = null;
    for (const line of report.checks) {
      if (!line.forced.length) continue;
      if (!best || line.forced.length>best.forced.length ||
          line.forced.length===best.forced.length && line.possible<best.possible) best=line;
    }
    return best;
  }
  function apply(board) {
    const step = hint(board);
    if (!step) return null;
    if (step.erase!=null) return mark(board,step.erase,'?');
    for (const {index,ink} of step.forced) board=mark(board,index,ink);
    return board;
  }
  return {size,blank,lines,valid,mark,inspect,hint,apply};
}
