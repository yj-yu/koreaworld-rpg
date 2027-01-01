export function blockOf({plan}) {
  if (plan.length!==5 || plan.some(line=>line.length!==5 || /[^SB.#12ab*~+]/.test(line)))
    throw Error('Invalid alley');
  const tiles = plan.join('');
  const find = letters=>Array.from([...tiles].keys()).filter(i=>letters.includes(tiles[i]));
  const sunny = find('ab*');
  if (sunny.length!==3 || find('S').length!==1 || find('B').length!==1) throw Error('Missing landmark');
  return {tiles,sunny,start:tiles.indexOf('S'),bowl:tiles.indexOf('B')};
}

export function spawn(block) {
  return {at:block.start, beats:0, found:0, folded:0};
}

export function won(block,state) {
  return state.found===7 && state.at===block.bowl;
}

export function light(block,index,beats) {
  const tile = block.tiles[index];
  return tile==='*' || tile===(beats%2 ? 'b' : 'a');
}

export function collected(block,state,index) {
  const n = block.sunny.indexOf(index);
  return n>=0 && Boolean(state.found & (1<<n));
}

export function height(tile) {
  return tile==='2' ? 2 : tile==='1' ? 1 : 0;
}

export function moves(block,state) {
  if (won(block,state)) return [];
  const {at,folded} = state;
  const candidates = [at-5,at+5];
  if (at%5>0) candidates.push(at-1);
  if (at%5<4) candidates.push(at+1);
  const max = height(block.tiles[at])+1;
  const legal = candidates.filter(i=>i>=0 && i<25 && block.tiles[i]!=='#' &&
    !(folded & (1<<i)) && height(block.tiles[i])<=max);
  // Waiting only changes the board when an unvisited sun patch can switch.
  if (block.sunny.some(i=>'ab'.includes(block.tiles[i]) && !collected(block,state,i))) legal.push(at);
  return legal;
}

export function step(block,state,to) {
  if (!moves(block,state).includes(to)) return null;
  const {at} = state;
  const beats = state.beats+(at!==to && block.tiles[to]==='~' ? 2 : 1);
  const folded = at!==to && block.tiles[at]==='+' ? state.folded | (1<<at) : state.folded;
  const found = light(block,to,beats) ? state.found | (1<<block.sunny.indexOf(to)) : state.found;
  return {at:to,beats,folded,found};
}

export function replay(block,steps) {
  if (!Array.isArray(steps)) return null;
  let state = spawn(block);
  for (const to of steps) {
    state = step(block,state,to);
    if (!state) return null;
  }
  return state;
}
