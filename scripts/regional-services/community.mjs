// SEMAS nationwide business directory, September 2026. The SKRB sign
// compiler (scripts/upgrade-korea-signs.mjs) retains a coarse industry code
// and a short name. Types are inferred, with no claim about opening hours,
// emergency care, or whether a business is still in operation.
import { regionalSigns } from './signs.mjs';

function serviceKind(name, category) {
  if (category === 2) {
    if (/동물|식물|가축|나무|수산용|농약|애견/.test(name)) return;
    if (/^.+약국$/.test(name)) return 'pharmacy';
    if (/^.+의원$/.test(name)) return 'clinic';
  }
  if (category !== 1) return;
  if (/^.+(?:로컬푸드(?:직매장)?|농산물직[판매]장|(?:농협|축협)하나로마트)$/.test(name)) {
    return 'market';
  }

  // The ending 서점 can also be a branch in 성서, 강서, etc. Only
  // accept short retail labels or names with a book-specific qualifier.
  if (/^.+(?:어린이|전문|중고|문구)서점$/.test(name)) return 'bookstore';
  if (/^(?:씨유|지에스|세븐일레븐|이마트)|(?:강서|성서|화서|내서|달서|경서|명서|운서|고서|구서)점$/.test(name)) return;
  if (/^[가-힣]{1,3}(?:문고|서점)$/.test(name)) return 'bookstore';
}

export async function* community(signs = regionalSigns()) {
  const emitted = new Map();
  for (const { name, x, z, category } of signs) {
    if (!Number.isFinite(x) || !Number.isFinite(z) || typeof name !== 'string') continue;
    const label = name.normalize('NFC').trim().replace(/ +/g, ' ');
    if (!/^[가-힣a-zA-Z0-9 ]{3,11}$/.test(label)) continue;
    const key = label.replaceAll(' ', '');
    const kind = serviceKind(key, category);
    if (!kind) continue;

    // The same shop can occur on both sides of a slot boundary. Repeated
    // names like 중앙약국 in different towns must remain independent.
    const locations = emitted.get(key) ?? [];
    if (locations.some(([a, b]) => Math.hypot(x - a, z - b) <= 30)) continue;
    locations.push([x, z]);
    emitted.set(key, locations);
    yield { name: label, x, z, kind, source: 'semas' };
  }
}
