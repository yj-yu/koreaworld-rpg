// A shared place can be off center. Read the selected point before the viewport.
export function mapPin(input) {
  if (!/^(?:https?:\/\/)?(?:(?:(?:maps|www)\.)?google\.(?:com|co\.kr)|(?:m\.)?map\.naver\.com)\//i.test(input)) return;
  const url = new URL(/^https?:/i.test(input) ? input : 'https://' + input);
  const params = url.searchParams;
  if (url.hostname.endsWith('.naver.com')) {
    if (!params.has('lat') && !params.has('lng')) return;
    const pair = [params.get('lat'), params.get('lng')];
    return checkedPin(pair);
  }
  if (url.pathname.startsWith('/maps/place/')) {
    const data = url.pathname.split('/data=')[1] || params.get('data') || '';
    const marker = data.replace(/%21/gi, '!').match(/!3d([^!]*)!4d([^!/]*)/);
    if (marker) {
      const pair = marker.slice(1);
      return checkedPin(pair);
    }
  }
  for (const key of ['query', 'q']) {
    const pair = params.get(key)?.split(',').map(s => s.trim());
    if (pair?.length === 2 && pair.every(validDegree)) return pair;
  }
}

// undefined means no pin, null means a broken marker that must not use the camera.
function checkedPin(pair) {
  return pair.every(validDegree) && Math.abs(pair[0]) <= 90 && Math.abs(pair[1]) <= 180 ? pair : null;
}

const validDegree = value => /^-?\d+(?:\.\d+)?$/.test(value);
