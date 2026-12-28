// The sport and surface of a mapped pitch from its tags. A value can be a list ("soccer;futsal"), misspelt or Korean.
const SAME = {
  soccer: 'soccer', football: 'soccer', footsal: 'futsal', futsal: 'futsal', baseball: 'baseball', softball: 'baseball', basketball: 'basketball',
  tennis: 'tennis', badminton: 'badminton', volleyball: 'volleyball', beachvolleyball: 'beach', handball: 'handball', team_handball: 'handball',
  jokgu: 'jokgu', 'jok-gu': 'jokgu', 족구: 'jokgu', 족구장: 'jokgu', foot_volleyball: 'jokgu', footvolley: 'jokgu', gateball: 'gateball', field_hockey: 'hockey', hockey: 'hockey',
  archery: 'archery', skateboard: 'skate', bmx: 'skate', multi: 'multi', running: 'running', athletics: 'running',
};
/** Laid as bare ground: what stands there has no fixed form, or is too rare here to be worth a shape */
const PLAIN = new Set(['equestrian', 'croquet', 'pickleball', 'american_football', 'rugby_union', 'cricket', 'bowls', 'lawn_bowling', 'netball', 'boules', 'dodgeball', 'roller_skating', 'fitness', 'yes', 'mixed', 'park_golf']);

/** Kinds in the order they are named; 'plain', 'none' (nothing named) or 'other' (no pitch of the ground: slopes, pools, ranges) */
export function sportsOf(tags) {
  const names = (tags.sport || (/족구/.test(tags.ref || '') ? 'jokgu' : '')).toLowerCase().split(/[;,]/).map(s => s.trim()).filter(Boolean);
  if (!names.length) return ['none'];
  const known = [...new Set(names.map(n => SAME[n]).filter(Boolean))];
  if (known.length) return known;
  return [names.some(n => PLAIN.has(n)) ? 'plain' : 'other'];
}

const SURFACE = [
  [/artificial|^turf$/i, 'turf'], [/grass/i, 'grass'], [/sand|snad/i, 'sand'], [/dirt|ground|earth|soil|unpaved|compacted|gravel|clay/i, 'dirt'],
  [/tartan|rubber|ur[ae]than|우레탄|acrylic|plastic/i, 'urethane'], [/paved|asphalt|concrete/i, 'hard'],
];

/** recreation_grass and recreation_paved are what Overture calls anything green or hard: kept apart as a hint */
export function surfaceOf(tags) {
  const s = tags.surface || '';
  if (s.startsWith('recreation_')) return null;
  if (s === 'grass_paver') return 'turf';
  return SURFACE.find(([re]) => re.test(s))?.[1] || null;
}

/** ESTIMATED surface of a kind when the map names none */
export const USUAL = {
  soccer: 'turf', futsal: 'turf', handball: 'urethane', hockey: 'turf', yard: 'dirt', plain: 'dirt', tennis: 'urethane', basketball: 'urethane', badminton: 'urethane',
  volleyball: 'urethane', beach: 'sand', jokgu: 'turf', gateball: 'turf', baseball: 'grass', archery: 'grass', skate: 'hard', track: 'urethane', sprint: 'urethane',
};
