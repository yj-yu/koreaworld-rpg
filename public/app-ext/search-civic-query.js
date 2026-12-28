// Match the whole query so typing part of a name never starts a tile read.
const nearby = /^(?:nearest|closest|nearby|near me|near)\s+|\s+(?:near me|nearby|near here|around here)$|^(?:근처|주변|가까운)\s*|\s*(?:근처|주변|가까운\s*곳)$/;

export function civicKinds(q) {
  if (typeof q !== 'string' || q.length > 64) return [];
  let text = q.normalize('NFC').trim().toLowerCase().replace(/\s+/g, ' ');
  for (let i = 0; i < 2; i++) text = text.replace(nearby, '').trim();
  text = text.replace(/^(?:a|an|the) /, '');
  if (/^(?:주민 ?센터|행정 ?복지 ?센터|[읍면동] ?사무소|community cent(?:er|re)|township office|village office)$/.test(text)) return ['dong_office'];
  if (/^(?:[시군구]청|시군구청|city hall|county office|district office)$/.test(text)) return ['gu_office'];
  if (/^(?:관공서|행정기관|government office|local government office)$/.test(text)) return ['dong_office', 'gu_office'];
  if (/^(?:경찰서|police station)$/.test(text)) return ['police_hq', 'police'];
  if (/^(?:파출소|지구대|치안 ?센터|police box|police post)$/.test(text)) return ['police'];
  if (/^(?:경찰|경찰관서|police)$/.test(text)) return ['police', 'police_hq'];
  if (/^(?:소방(?:서|기관)?|119 ?(?:안전센터|지역대)|fire station|fire department)$/.test(text)) return ['fire'];
  if (/^(?:보건(?:소|지소|진료소|기관)|(?:public )?health cent(?:er|re)|public health clinic)$/.test(text)) return ['health_center'];
  return [];
}
