// A pitch or track in the tiles pitches_*.bin. After its middle a row holds whole numbers:
//   kind, flags, yaw (thousandths), long, wide (dm), surface, colour variant, sides with a fence, then what only its kind has (MORE below, dm).
//   Long lies along u of its frame, wide along v. Flags: 1 the sport is ESTIMATED, 2 floodlit, 4 lies on a larger pitch.
export const KINDS = ['plain', 'yard', 'soccer', 'futsal', 'handball', 'hockey', 'tennis', 'basketball', 'badminton', 'volleyball', 'beach', 'jokgu', 'gateball', 'baseball', 'archery', 'skate', 'track', 'sprint'];
export const SURFACES = ['none', 'dirt', 'turf', 'grass', 'sand', 'hard', 'urethane'];

const COURT = ['cols', 'rows', 'turned', 'courtLong', 'courtWide', 'stepLong', 'stepWide']; // cols along u; turned: courts lie across; steps from middle to middle
const FIELD = ['lineLong', 'lineWide'];
const MORE = {
  yard: FIELD, soccer: FIELD, futsal: FIELD, handball: FIELD, hockey: FIELD,
  tennis: COURT, basketball: COURT, badminton: COURT, volleyball: COURT, beach: COURT, jokgu: COURT, gateball: COURT,
  baseball: ['radius'], archery: ['range'], track: ['straight', 'radius', 'lanes', 'infield', 'lap'], sprint: ['lanes'],
};
const COUNTS = new Set(['cols', 'rows', 'turned', 'lanes', 'infield', 'lap']);

export function encodePitch(p) {
  const flags = +!!p.estimated + 2 * !!p.lit + 4 * !!p.raised;
  const more = (MORE[p.kind] || []).map(k => (COUNTS.has(k) ? +p[k] : Math.round(p[k] * 10)));
  return [KINDS.indexOf(p.kind), flags, Math.round(p.yaw * 1000), Math.round(p.long * 10), Math.round(p.wide * 10), SURFACES.indexOf(p.surface), p.variant || 0, p.fence || 0, ...more];
}

/** The pitch of a row whose middle is x, z in metres */
export function decodePitch(row, x, z) {
  const [, , kind, flags, yaw, long, wide, surface, variant, fence, ...more] = row;
  const p = {
    kind: KINDS[kind], x, z, yaw: yaw / 1000, long: long / 10, wide: wide / 10, surface: SURFACES[surface], variant, fence,
    estimated: !!(flags & 1), lit: !!(flags & 2), raised: !!(flags & 4),
  };
  (MORE[p.kind] || []).forEach((k, i) => { p[k] = COUNTS.has(k) ? more[i] : more[i] / 10; });
  p.r = Math.hypot(p.long, p.wide) / 2;
  return p;
}
