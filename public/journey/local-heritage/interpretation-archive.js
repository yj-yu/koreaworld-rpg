const canonical = value => {
  if (Array.isArray(value)) return '[' + value.map(canonical).join(',') + ']';
  if (value && typeof value === 'object') return '{' + Object.keys(value).sort().map(key => JSON.stringify(key) + ':' + canonical(value[key])).join(',') + '}';
  return JSON.stringify(value);
};
const hash = text => [...text].reduce((sum, ch) => (sum * 33 + ch.codePointAt(0)) >>> 0, 5381).toString(16);
export function createInterpretationArchive(state, score) {
  if (!state || !score?.complete) return null;
  const payload = { v: 1, id: state.id, topic: state.topic, siteIds: state.siteIds, audience: state.audience, format: state.format,
    consent: state.consent, panels: state.panels, feedback: state.feedback, sourceBoundary: 'registry-and-virtual' };
  return { ...payload, digest: hash(canonical(payload)) };
}
export function verifyInterpretationArchive(archive) {
  if (!archive || archive.v !== 1 || archive.sourceBoundary !== 'registry-and-virtual' || !archive.digest) return false;
  const { digest, ...payload } = archive;
  return hash(canonical(payload)) === digest;
}
export function restoreInterpretationArchive(archive, migrate) {
  if (!verifyInterpretationArchive(archive)) return null;
  return migrate(archive);
}
