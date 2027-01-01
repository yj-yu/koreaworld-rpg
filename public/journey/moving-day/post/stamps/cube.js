// Face slots are north, east, south, west, top, bottom. The side
// facing the direction of a roll becomes the next printing surface.
export const compass = 'NESW';
export const arrows = ['↑', '→', '↓', '←'];
export const opposite = direction => (direction + 2) % 4;

function rotate(faces, direction) {
  const back = opposite(direction);
  const next = [...faces];
  next[direction] = faces[4];
  next[4] = faces[back];
  next[back] = faces[5];
  next[5] = faces[direction];
  return next;
}

// Only twenty-four physical orientations are possible. Build one
// shared transition table for the board, previews, replay and search.
export const faces = [[0, 1, 2, 3, 4, 5]];
const ids = new Map([[faces[0].join(''), 0]]);
const transitions = [];
for (let i = 0; i < faces.length; i++) {
  transitions.push(Array.from({ length: 4 }, (_, direction) => {
    const next = rotate(faces[i], direction);
    const key = next.join('');
    if (!ids.has(key)) {
      ids.set(key, faces.length);
      faces.push(next);
    }
    return ids.get(key);
  }));
}

export function roll(pose, direction) {
  return transitions[pose][direction];
}

export function orient(sequence) {
  let pose = 0;
  for (const command of sequence) {
    const direction = compass.indexOf(command);
    if (direction < 0) throw new RangeError('Invalid cube rotation');
    pose = roll(pose, direction);
  }
  return pose;
}
