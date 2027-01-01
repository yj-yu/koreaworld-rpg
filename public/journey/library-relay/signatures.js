// A stack uses one nibble per gathering (low nibble = top of stack).
// Bit 3 is the back of the sheet. Turning a stack reverses the order
// and the face of every gathering above the selected cut.
function turn(stack, depth) {
  let prefix = 0;
  const mask = (1 << (4*depth)) - 1;
  const tail = stack & ~mask;
  for (let i=0; i<depth; i++) {
    prefix = (prefix << 4) | ((stack & 15) ^ 8);
    stack >>>= 4;
  }
  return tail | prefix;
}

function bound(size) {
  let stack = 0;
  for (let i=size; i>0; i--) stack = (stack << 4) | i;
  return stack;
}

function unpack(stack) {
  const sheets = [];
  while (stack) {
    sheets.push((stack & 7) * (stack & 8 ? -1 : 1));
    stack >>>= 4;
  }
  return sheets;
}

// Every turn is its own inverse. Search from the finished book only on
// request, keeping a single size resident even after visiting all districts.
let cache;
function distances(size) {
  if (cache?.size === size) return cache.table;
  const table = new Map([[bound(size),0]]);
  for (const [stack,d] of table) {
    for (let depth=1; depth<=size; depth++) {
      const next = turn(stack,depth);
      if (!table.has(next)) table.set(next,d+1);
    }
  }
  cache = { size,table };
  return table;
}

export const TURN_LIMIT = 32;

export function pressJob(pattern) {
  if (typeof pattern !== 'string' || !/^[1-6]{3,12}$/.test(pattern)) return null;
  const size = Math.max(...pattern);
  if (size < 3) return null;
  const target = bound(size);
  function follow(stack,steps) {
    for (const depth of steps) stack = turn(stack,Number(depth));
    return stack;
  }
  const start = follow(target,pattern);
  if (start === target) return null;
  function replay(log) {
    if (typeof log !== 'string' || log.length > TURN_LIMIT || /[^1-6]/.test(log)) return null;
    let stack = start;
    for (const depth of log) {
      if (Number(depth)>size || stack === target) return null;
      stack = turn(stack,Number(depth));
    }
    return stack;
  }
  return {
    size,
    inspect(log) {
      const stack = replay(log);
      if (stack == null) return null;
      const sheets = unpack(stack);
      let fixed = 0;
      while (fixed < size && sheets[size-1-fixed] === size-fixed) fixed++;
      return { sheets, fixed, done:stack===target };
    },
    // Score the actual choices, including ties between different shortest
    // paths. Undo only as far as needed to finish within the remaining turns.
    review(log) {
      const end = replay(log);
      if (end == null) return null;
      const table = distances(size);
      let stack = start, keep = 0;
      const turns = [];
      for (const [i,depth] of Array.from(log,Number).entries()) {
        const next = turn(stack,depth);
        const remaining = table.get(next);
        const extra = 1 + remaining - table.get(stack);
        if (i + 1 + remaining <= TURN_LIMIT) keep = i + 1;
        turns.push({ depth, remaining, extra });
        stack = next;
      }
      return {
        turns, minimum:table.get(start), remaining:table.get(end),
        firstMiss:turns.findIndex(t=>t.extra>0),
        undo:log.length-keep
      };
    },
    hint(log) {
      const stack = replay(log);
      if (stack == null || stack === target) return null;
      const table = distances(size);
      const remaining = table.get(stack);
      for (let depth=1; depth<=size; depth++) {
        const next = turn(stack,depth);
        if (table.get(next) === remaining-1)
          return { depth, remaining, preview:unpack(next) };
      }
    }
  };
}
