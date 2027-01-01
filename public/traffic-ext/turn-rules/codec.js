// Small, dependency-free decoder for regional turn packs.
// Production loaders may pass JSON, ArrayBuffer, Uint8Array, or a response-like object.
export const TILE = 16000;
function textOf(data) {
  if (typeof data === 'string') return data;
  if (data instanceof Uint8Array) return new TextDecoder().decode(data);
  if (data instanceof ArrayBuffer) return new TextDecoder().decode(new Uint8Array(data));
  return null;
}
export function decodeTurns(id, data) {
  const text = textOf(data);
  if (text != null) {
    const parsed = JSON.parse(text);
    return Array.isArray(parsed) ? parsed : parsed?.turns || [];
  }
  if (Array.isArray(data)) return data;
  if (data && Array.isArray(data.turns)) return data.turns;
  throw new TypeError('Unsupported turn pack for ' + id);
}
