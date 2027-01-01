// Integer operating models for the journal's fictional practice bids.
// Each line of arithmetic can be checked against the displayed offer.
export function batches([setup, capacity, cycle], demand) {
  const runs = Math.ceil(demand / capacity);
  return {
    score: setup + runs * cycle,
    formula: `${setup} + ⌈${demand}/${capacity}⌉ × ${cycle}`,
  };
}

// A setup must finish before the first item can be made. Partial items
// have no value at the deadline, even if only one minute is missing.
export function deadline([setup, minutes, output], budget) {
  const cycles = Math.max(0, Math.floor((budget - setup) / minutes));
  return {
    score: cycles * output,
    formula: `max(0, ⌊(${budget} − ${setup})/${minutes}⌋) × ${output}`,
  };
}

export function contract([base, included, extra], count) {
  const excess = Math.max(0, count - included);
  return {
    score: base + excess * extra,
    formula: `${base} + max(0, ${count} − ${included}) × ${extra}`,
  };
}

export function buffer([rate, loss, capacity], hours) {
  const supply = Math.max(0, hours * rate - loss);
  return {
    score: Math.min(capacity, supply),
    formula: `min(${capacity}, max(0, ${hours} × ${rate} − ${loss}))`,
  };
}

// Only whole sets count. The fixed inventory of the second component
// can become the bottleneck as more of the first component arrives.
export function kits([perSet, stock, other], available) {
  const first = Math.floor(available / perSet);
  const second = Math.floor(stock / other);
  return {
    score: Math.min(first, second),
    formula: `min(⌊${available}/${perSet}⌋, ⌊${stock}/${other}⌋)`,
  };
}

// A route can use the first departure at or after the start time.
// The first departure may still be ahead when the passenger arrives.
export function departure([first, interval, ride], ready) {
  const skips = Math.max(0, Math.ceil((ready - first) / interval));
  const depart = first + interval * skips;
  return {
    score: depart + ride,
    formula: `${first} + ${interval} × ${skips} + ${ride}`,
  };
}

// With a pipeline, the first item uses both stations in series. The
// slower station sets the spacing of all remaining completions.
export function pipeline([setup, a, b], count) {
  const slow = Math.max(a, b);
  return {
    score: setup + a + b + (count - 1) * slow,
    formula: `${setup} + ${a} + ${b} + (${count} − 1) × ${slow}`,
  };
}

// Split loads between two crews. A crew only incurs setup if used.
// Check all integer splits because the algebraic crossover can be fractional.
export function crews([setup, solo, assist], demand) {
  let best = demand * solo;
  let split = 0;
  for (let n = 1; n <= demand; n++) {
    const finish = Math.max((demand - n) * solo, setup + n * assist);
    if (finish < best) {
      best = finish;
      split = n;
    }
  }
  return {
    score: best,
    formula: split ? `max(${demand - split} × ${solo}, ${setup} + ${split} × ${assist})` : `${demand} × ${solo}`,
  };
}

// Repeated tasks can be spread over parallel stations, each of which
// has its own break after a block of work. No break follows the last job.
export function shifts([stations, minutes, block, rest], tasks) {
  const longest = Math.ceil(tasks / stations);
  const breaks = Math.floor((longest - 1) / block);
  return {
    score: longest * minutes + breaks * rest,
    formula: `${longest} × ${minutes} + ${breaks} × ${rest}`,
  };
}

export function cut([width, scrap, price], demand) {
  const usable = width - scrap;
  const rolls = Math.ceil(demand / usable);
  return {
    score: rolls * price,
    formula: `⌈${demand}/(${width} − ${scrap})⌉ × ${price}`,
  };
}

// A fresh pack must cover a complete session. Any leftover charge
// below one session is unusable, even across two partly used packs.
export function packs([charge, drain, cost], sessions) {
  const complete = Math.floor(charge / drain);
  return {
    score: Math.ceil(sessions / complete) * cost,
    formula: `⌈${sessions}/⌊${charge}/${drain}⌋⌉ × ${cost}`,
  };
}
