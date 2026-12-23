// Sites that left a shared model for one of their own. The catalog keeps them
// under `own` (id to former variant), so a rebuild does not put them back.
import fs from 'node:fs';

export function withoutOwn(doc, file) {
  const own = fs.existsSync(file) ? JSON.parse(fs.readFileSync(file, 'utf8')).own : null;
  if (!own) return doc;
  const { landmarks, ...rest } = doc;
  return { ...rest, own, landmarks: landmarks.filter(e => !(e.hero.id in own)) };
}
