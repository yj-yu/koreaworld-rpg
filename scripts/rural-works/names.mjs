// Which bus stops are named after a working place, what kind of place it is, and which stops belong to one site.
const KINDS = [
  { kind: 'water', word: /정수장|정수사업소/, link: 450 },
  { kind: 'sewage', word: /하수(?:종말)?처리장|하수처리과종점/, link: 450 },
  { kind: 'concrete', word: /레미콘/, link: 300 },
  { kind: 'rpc', word: /미곡(?:종합)?처리장/, link: 250 },
  { kind: 'mill', word: /정미소|방앗간/, link: 250 },
];
/** A stop that only leads to the place, a former one, or a stop name in which the word is part of another (공도정류장, 정미소 of old) */
const NOT = /^구\)|^구정미소|다압|위$/;
/** Words round the name of the place that say where the stop lies */
const TRIM = /건너편?|입구|인근|후문|앞|\s*\(.*?\)|\[.*?\]/g;
const GENERIC = { water: '정수장', sewage: '하수처리장', concrete: '레미콘', rpc: '미곡처리장', mill: '정미소' };

export function kindOf(name) {
  if (NOT.test(name)) return null;
  return KINDS.find(k => k.word.test(name))?.kind || null;
}

/** The part of a stop name that names the place: 연산2리정미소앞 -> 연산2리정미소, 문형2통.오포하수처리장 -> 오포하수처리장 */
export function placeName(name) {
  const { word } = KINDS.find(k => k.word.test(name));
  const part = name.replace(TRIM, '').split(/[.,]/).find(p => word.test(p)) || '';
  // what follows the word is a second landmark; a 하수처리과종점 stays whole
  return part.replace(/\s+/g, '').replace(/(정미소|방앗간|처리장|정수장|사업소).+$/, '$1');
}

/**
 * The words on the sign. A public plant has its name. A mill has it only if it is called after its village: the word before 정미소 is a 리, or a village or
 * hamlet that another stop near it is named after too. Every other mill, and every concrete plant, is a company: it gets the plain word
 */
export function signOf(kind, name, others) {
  const own = placeName(name);
  if (kind === 'concrete') return GENERIC.concrete;
  if (kind === 'water' || kind === 'sewage') return /처리과/.test(own) ? GENERIC[kind] : own;
  const word = /방앗간/.test(name) ? '방앗간' : GENERIC[kind];
  const before = own.replace(/(?:정미소|방앗간|미곡(?:종합)?처리장).*$/, '');
  if (!before || /농협/.test(before)) return word;
  const village = before.replace(/\d*리$|동$|\d+$/, '');
  const known = /^[가-힣]{2,}\d*리$/.test(before) || village.length > 1 && others.some(o => kindOf(o) === null && o.startsWith(village));
  return known ? own : word;
}

/** Stops [{ name, x, z }] of one kind that lie within its link distance of each other are one site: [{ kind, stops }], in a fixed order */
export function cluster(stops) {
  const sorted = stops.map(s => ({ ...s, kind: kindOf(s.name) })).filter(s => s.kind).sort((a, b) => a.x - b.x || a.z - b.z || (a.name < b.name ? -1 : 1));
  const sites = [];
  const left = new Set(sorted);
  for (const first of sorted) {
    if (!left.delete(first)) continue;
    const { link } = KINDS.find(k => k.kind === first.kind);
    const group = [first];
    for (let i = 0; i < group.length; i++) {
      for (const s of left) {
        if (s.kind !== first.kind || Math.hypot(s.x - group[i].x, s.z - group[i].z) >= link) continue;
        group.push(s);
        left.delete(s);
      }
    }
    sites.push({ kind: first.kind, stops: group });
  }
  return sites;
}
