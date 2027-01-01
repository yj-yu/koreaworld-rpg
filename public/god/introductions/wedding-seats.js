// Two four-seat tables. Seats 1 and 2 face the ceremony, 1 and 4
// open onto the aisle. Keep the scoring visible in the host's checklist.
export const seatCount = 8;
export const front = seat => seat % 4 < 2;
export const aisle = seat => seat % 4 === 0 || seat % 4 === 3;

export function preferences(guests, seats) {
  const seen = new Set();
  let family = 0, access = 0, friends = 0, welcome = 0;
  const pairs = [];
  for (const [seat, id] of seats.entries()) {
    if (id == null) continue;
    if (!Number.isInteger(id) || !guests[id] || seen.has(id) || seat >= seatCount) return null;
    seen.add(id);
    const guest = guests[id];
    if (guest.family && front(seat)) family++;
    if (guest.elderly && aisle(seat)) access++;
    const next = seats[seat - seat % 4 + (seat + 1) % 4];
    if (next != null && guest.friends.includes(next)) {
      pairs.push([id, next]);
      friends++;
    }
    if (guest.met) {
      const start = seat - seat % 4;
      if (seats.slice(start, start + 4).some(other => other != null && other !== id &&
        !guests[other]?.met && !guests[other]?.family)) welcome++;
    }
  }
  return { family, access, friends, welcome, pairs, points: family * 2 + access * 3 + friends * 2 + welcome };
}

// Solve the two tables separately for each subset. The second table
// receives its complement, so there is no cross-table double booking.
export function arrange(guests, attending, pinned = Array(seatCount).fill(null)) {
  if (pinned.length !== seatCount || attending.length > seatCount ||
      new Set(attending).size !== attending.length || !preferences(guests, pinned) ||
      attending.some(id => !Number.isInteger(id) || !guests[id]) ||
      pinned.some(id => id != null && !attending.includes(id))) return null;
  const tables = [new Map(), new Map()];
  for (const [table, choices] of tables.entries()) {
    const seats = pinned.slice(table * 4, table * 4 + 4);
    function visit(i, mask) {
      if (i === 4) {
        const count = seats.filter(id => id != null).length;
        if (Math.abs(2 * count - attending.length) > 1) return;
        const { points } = preferences(guests, seats);
        if (!choices.has(mask) || choices.get(mask).points < points) {
          choices.set(mask, { seats: seats.slice(), points });
        }
        return;
      }
      if (seats[i] != null) {
        visit(i + 1, mask | (1 << attending.indexOf(seats[i])));
        return;
      }
      visit(i + 1, mask);
      for (const [bit, id] of attending.entries()) {
        if (mask & (1 << bit) || pinned.includes(id)) continue;
        seats[i] = id;
        visit(i + 1, mask | (1 << bit));
        seats[i] = null;
      }
    }
    visit(0, 0);
  }
  let best = null;
  const all = (1 << attending.length) - 1;
  for (const [mask, left] of tables[0]) {
    const right = tables[1].get(all ^ mask);
    if (!right) continue;
    const points = left.points + right.points;
    if (!best || best.points < points) best = { seats: [...left.seats, ...right.seats], points };
  }
  return best;
}
