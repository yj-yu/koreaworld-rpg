// Each slip adds three independent marks. Colour adds feedback to the
// numerical clues but never has to be distinguished to solve an order.
export const slips = [
  [3, 0, 0],
  [0, 3, 0],
  [0, 0, 3],
  [2, 1, 0],
  [0, 2, 1],
  [1, 0, 2],
];

export function mix(cups) {
  const result = [0, 0, 0];
  for (const cup of cups) {
    for (let j = 0; j < result.length; j++) result[j] += slips[cup][j];
  }
  return result;
}

function combinations(count, remaining, min = 0, cups = []) {
  if (!remaining) return [cups];
  const result = [];
  for (let i = min; i < count; i++) {
    result.push(...combinations(count, remaining - 1, i, [...cups, i]));
  }
  return result;
}

export function sample(seed, level, type) {
  const count = level + 3;
  const capacity = level + 2;
  const orders = combinations(count, capacity);
  const swatches = new Map();
  for (const cups of orders) {
    if (new Set(cups).size < level + 1) continue;
    const marks = mix(cups);
    swatches.set(marks.join(','), marks);
  }
  const choices = [...swatches.values()];
  const key = (Math.imul(seed ^ 0xa5eb013d, 1664525) + 31 * type) >>> 0;
  const goal = choices[key % choices.length];
  // A second recipe may produce the same swatch. Accept it even when
  // the number of different ingredients is smaller.
  const recipes = orders.filter(order => matches({capacity, goal}, order));
  return {capacity, count, goal, recipes};
}

export function matches(request, cups) {
  return cups.length === request.capacity && mix(cups).every((x, i) => x === request.goal[i]);
}

export function pigment(marks) {
  const [green, blue, cream] = marks;
  const total = green + blue + cream;
  if (!total) return '#bd8161';
  const values = [[65, 157, 122], [47, 94, 168], [249, 227, 180]];
  const channels = [0, 1, 2].map(i =>
    Math.round((values[0][i] * green + values[1][i] * blue + values[2][i] * cream) / total));
  return 'rgb(' + channels.join(',') + ')';
}

export function ladle(request, cups) {
  if (matches(request, cups)) return null;
  for (const recipe of request.recipes) {
    const left = recipe.slice();
    for (const cup of cups) {
      const index = left.indexOf(cup);
      if (index === -1) break;
      left.splice(index, 1);
    }
    if (left.length + cups.length === request.capacity) return {type:'add', id:left[0]};
  }
  return {type:'undo'};
}
