import { ROUTES } from './tour-data.js';
import { PHOTO_MASKS } from './photo-tour-data.js';

// Distinguish homonymous parks in the album without changing saved IDs.
export function tourPhotoName(city, name) {
  return name === '남산공원' || name === '서부공원' ? city + ' ' + name : name;
}

// Use the existing microdegree pair as an album key so a spelling
// correction or a change of route order preserves the first-photo reward.
export function* tourPhotoRows(routes = ROUTES, masks = PHOTO_MASKS) {
  for (let i = 0; i < masks.length; i++) {
    const row = routes[i];
    for (let mask = masks[i], j = 1; mask; mask >>>= 1, j += 4) {
      if (!(mask & 1)) continue;
      const lat = row[j], lon = row[j + 1];
      const id = 't' + lat.toString(36) + '-' + lon.toString(36);
      yield [row[0], id, tourPhotoName(row[0], row[j + 3]), row[j + 2] === 'g' ? 'p' : 'l', lat / 1e6, lon / 1e6];
    }
  }
}
