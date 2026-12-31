// Reproducible scenario choices. Callers supply a random source in [0,1).
export function int(min, max, random) {
  if (!Number.isSafeInteger(min) || !Number.isSafeInteger(max) || min > max)
    throw new RangeError('Invalid expedition bounds');
  return min + Math.floor(random() * (max - min + 1));
}

export function pick(array, random) {
  return array[int(0, array.length - 1, random)];
}

export function fmt(number) {
  return number.toLocaleString('en-US', {maximumFractionDigits: 6});
}

export function step(question, correct, wrong, why) {
  return {question, correct, wrong, why};
}
