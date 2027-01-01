// Both review commands use the same first-checkout evidence. Keep this parser offline.
export const oid = v => /^[0-9a-f]{40}$/.test(v);

export function linesOf(log) {
  return log.split(/\r?\n/).map(line => line.replace(/^\d{4}-\d\d-\d\dT[\d:.]+Z /, '').trim());
}

// A later echo of a SHA is not proof of the first checkout.
export function checkout(log) {
  const lines = linesOf(log);
  const i = lines.findIndex(line => /^\[command\](?:.*\/)?git log -1 --format=%H$/.test(line));
  return i >= 0 && oid(lines[i + 1]) ? lines[i + 1] : null;
}
