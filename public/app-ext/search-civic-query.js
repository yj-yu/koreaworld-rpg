// Match the whole query so typing part of a name never starts a tile read.
const nearby = /^(?:nearest|closest|nearby|near me|near)\s+|\s+(?:near me|nearby|near here|around here)$|^(?:근처|주변|가까운)\s*|\s*(?:근처|주변|가까운\s*곳)$/;

function serviceText(q) {
  if (typeof q !== 'string' || q.length > 64) return {};
  let text = q.normalize('NFC').trim().toLowerCase().replace(/\s+/g, ' ');
  const original = text;
  for (let i = 0; i < 2; i++) text = text.replace(nearby, '').trim();
  return { text: text.replace(/^(?:a|an|the) /, ''), scoped: text !== original };
}

export function parkingKind(q) {
  const { text } = serviceText(q);
  if (/^(?:무료 ?(?:공영 ?)?주차장|free (?:public )?(?:parking(?: lot)?|car park))$/.test(text)) return 'free';
  if (/^(?:(?:공영 ?)?주차장|(?:public )?(?:parking(?: lot)?|car park))$/.test(text)) return 'public';
  return null;
}

// Order follows the national urban park register projection. Keep the
// scope word mandatory so an ordinary named park still goes to name search.
export const parkTypes = ['어린이공원','근린공원','소공원','문화공원','수변공원','체육공원','역사공원','도시농업공원'];
const englishParks = ['children','neighborhood','pocket','cultural','waterfront','sports','historical','urban agriculture'];
function typedPark(text) {
  if (text.endsWith('공원')) {
    const name = text.replaceAll(' ', '');
    return parkTypes.includes(name) ? name : undefined;
  }
  const match = /^([a-z '’]+) parks?$/.exec(text);
  if (!match) return;
  const name = match[1].replace(/^children['’]s$/, 'children')
    .replace(/^neighbourhood$/, 'neighborhood').replace(/^historic$/, 'historical');
  return parkTypes[englishParks.indexOf(name)];
}

// These words describe recorded equipment, independent of park type.
export const playKinds = ['조합놀이대', '그네', '시소', '미끄럼틀', '흔들놀이기구', '놀이터'];
const englishPlay = ['play structure', 'swing', 'seesaw', 'playground slide', 'rocking play equipment', 'playground'];

function playKind(text) {
  const local = text.replaceAll(' ', '');
  if (local === '어린이놀이터') return playKinds[5];
  if (playKinds.includes(local)) return local;
  return playKinds[englishPlay.indexOf(text.replace(/s$/, ''))];
}

export function civicKinds(q) {
  const { text, scoped } = serviceText(q);
  // Keep ordinary name searches intact. Only an explicit nearby request
  // opts into the named regional pages.
  if (scoped) {
    if (/^(?:(?:농어촌 ?)?체험 ?마을|(?:farm|rural) experience villages?)$/.test(text)) return ['village'];
    if (/^(?:(?:공중 ?)?화장실|(?:public )?(?:toilets?|restrooms?|washrooms?))$/.test(text)) return ['restroom'];
    if (/^(?:공원|(?:public )?parks?)$/.test(text)) return ['park'];
    const play = playKind(text);
    if (play) return [play];
    const park = typedPark(text);
    if (park) return [park];
    if (/^(?:박물관|museums?)$/.test(text)) return ['museum'];
    if (/^(?:관광 ?안내소|tourist information (?:cent(?:er|re)|office)s?)$/.test(text)) return ['touristinfo'];
    if (/^(?:(?:자연 ?)?휴양림|(?:natural )?recreation(?:al)? forests?)$/.test(text)) return ['forest'];
    if (/^(?:관광지|tourist attractions?)$/.test(text)) return ['attraction'];
    if (/^(?:사찰|temples?)$/.test(text)) return ['temple'];
  }
  if (/^(?:주민 ?센터|행정 ?복지 ?센터|[읍면동] ?사무소|community cent(?:er|re)|township office|village office)$/.test(text)) return ['dong_office'];
  if (/^(?:[시군구]청|시군구청|city hall|county office|district office)$/.test(text)) return ['gu_office'];
  if (/^(?:관공서|행정기관|government office|local government office)$/.test(text)) return ['dong_office', 'gu_office'];
  if (/^(?:경찰서|police station)$/.test(text)) return ['police_hq', 'police'];
  if (/^(?:파출소|지구대|치안 ?센터|police box|police post)$/.test(text)) return ['police'];
  if (/^(?:경찰|경찰관서|police)$/.test(text)) return ['police', 'police_hq'];
  if (/^(?:소방(?:서|기관)?|119 ?(?:안전센터|지역대)|fire station|fire department)$/.test(text)) return ['fire'];
  if (/^(?:보건(?:소|지소|진료소|기관)|(?:public )?health cent(?:er|re)|public health clinic)$/.test(text)) return ['health_center'];
  // Only explicit categories. Keep place names and campus searches on
  // their existing paths, including e.g. 학교면 and 대학교.
  if (/^(?:학교|schools?)$/.test(text)) return ['school'];
  if (/^(?:초등학교|초교|(?:elementary|primary) schools?)$/.test(text)) return ['초등학교'];
  if (/^(?:중학교|middle schools?)$/.test(text)) return ['중학교'];
  if (/^(?:고등학교|고교|high schools?)$/.test(text)) return ['고등학교'];
  if (/^(?:도서관|library|libraries)$/.test(text)) return ['library'];
  return [];
}

// Keep the GPS label intact for travel and history. In English, separate a
// numbered lot from the town and translate its location hint independently.
export function parkingTitle(name, translate) {
  const part = text => translate(text, 'place').replace(/ \([^()]*[가-힣][^()]*\)$/, '');
  const hint = /^(.+?)\s*\(([^()]+)\)$/.exec(name);
  const main = (hint?.[1] || name).trim();
  const number = /^(.*?)\s*제\s*(\d+)\s*공영주차장$/.exec(main);
  const title = number
    ? [number[1] && part(number[1]), 'Public Parking No. ' + number[2]].filter(Boolean).join(' ')
    : part(main.replace(/(\S)공영주차장$/, '$1 공영주차장'));
  return hint ? title + ' (' + part(hint[2]) + ')' : title;
}
