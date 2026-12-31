// Preserve a three-run list only at the actual source origin. A matched
// route may start at a later stop when the first place was not resolved.
// Keep direction qualifiers such as 앞, 건너 and the text in parentheses.
export function exactOrigin(city, source, stop) {
  if (!source || !stop?.id || !stop.name) return false;
  if (source.replace(/\s+/gu, '') === stop.name.replace(/\s+/gu, '')) return true;
  if (city === 'gimcheon') {
    if (source === '터미널') return stop.id === 'GCB4720793' && stop.name === '시외버스터미널';
    if (/^ktx$/i.test(source)) return stop.id === 'GCB4707511' && stop.name === 'KTX김천구미역';
    return stop.name === source + '출발';
  }
  if (city === 'yeongyang') {
    return (source === '영양' && stop.id === 'GGB364500020' && stop.name === '영양터미널') ||
      (source === '진보' && stop.id === 'YDB4060' && stop.name === '진보터미널');
  }
  return false;
}
