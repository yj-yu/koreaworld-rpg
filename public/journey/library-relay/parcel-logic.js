// A manifest has two independent columns. The slots hold the index
// of a reader and of a parcel, respectively. Ids 0..n-1 in clues refer
// to readers, n..2n-1 to parcels. No names or translations enter a save.
export function validDraft(n,draft) {
  if (!Number.isInteger(n) || n<3 || n>5 || typeof draft!=='string' || draft.length!==2*n) return false;
  for (const column of [draft.slice(0,n),draft.slice(n)]) {
    const codes = [...column].filter(c=>c!=='.');
    if (codes.some(c=>!/[0-4]/.test(c) || Number(c)>=n) || new Set(codes).size!==codes.length) return false;
  }
  return true;
}

export function place(n,draft,slot,value) {
  if (!validDraft(n,draft) || !Number.isInteger(slot) || slot<0 || slot>=2*n ||
    !Number.isInteger(value) || value < -1 || value>=n) return null;
  const cells = [...draft];
  const start = slot<n ? 0 : n;
  const id = value===-1 ? '.' : String(value);
  const old = cells.slice(start,start+n).indexOf(id);
  // Selecting an assigned object swaps it with the current entry. A
  // blank must clear only the requested slot, even if other gaps exist.
  if (old>=0 && id!=='.') cells[start+old] = cells[slot];
  cells[slot] = id;
  return cells.join('');
}

function location(n,draft,id) {
  const start = id<n ? 0 : n;
  return draft.slice(start,start+n).indexOf(String(id%n));
}

export function examine(n,draft,[kind,a,b]) {
  const left = location(n,draft,a);
  if (left<0) return null;
  if (kind==='at') return left===b;
  if (kind==='away') return left!==b;
  const right = location(n,draft,b);
  if (right<0) return null;
  switch (kind) {
    case 'pair': return left===right;
    case 'apart': return left!==right;
    case 'before': return left<right;
    case 'next': return left+1===right;
    case 'beside': return Math.abs(left-right)===1;
    case 'gap': return Math.abs(left-right)===2;
    default: throw new RangeError('Unknown parcel relation');
  }
}

// Fill only unknown entries. The largest board has 120 x 120 solutions
// before clues. Reject a branch as soon as both ends of a clue are known.
export function possibilities(n,draft,clues) {
  if (!validDraft(n,draft)) return [];
  const results = [];
  function visit(text) {
    if (clues.some(clue=>examine(n,text,clue)===false)) return;
    const blank = text.indexOf('.');
    if (blank===-1) {
      results.push(text);
      return;
    }
    const start = blank<n ? 0 : n;
    const used = text.slice(start,start+n);
    for (let i=0;i<n;i++) {
      if (used.includes(String(i))) continue;
      visit(text.slice(0,blank)+i+text.slice(blank+1));
    }
  }
  visit(draft);
  return results;
}

export function deductions(n,draft,clues) {
  if (!validDraft(n,draft)) return null;
  const matches = possibilities(n,draft,clues);
  if (!matches.length) {
    // Isolate a minimal conflicting set of entries using only clues the
    // player has found. A conflict need not be visible in any single row.
    let core = draft;
    for (let slot=0;slot<draft.length;slot++) {
      if (core[slot]==='.') continue;
      const trial = place(n,core,slot,-1);
      if (!possibilities(n,trial,clues).length) core = trial;
    }
    const conflict = [...core].flatMap((value,i)=>value==='.' ? [] : [i]);
    return {count:0,conflict,forced:[]};
  }
  const forced = [];
  for (let slot=0;slot<draft.length;slot++) {
    if (draft[slot]!=='.') continue;
    const id = matches[0][slot];
    if (matches.every(row=>row[slot]===id)) forced.push({slot,value:Number(id)});
  }
  return {count:matches.length,conflict:[],forced};
}
