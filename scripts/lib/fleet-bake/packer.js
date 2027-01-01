// FMB1 묶음 쓰기: 위치 int16(0.5 mm), 법선 int8, 색 2.2 감마 바이트. bake-fleet-models.mjs와 bake-work-vehicles.mjs가 함께 쓴다.
const POS_SCALE = 2000; // 0.5 mm quantization, covers ±16.38 m
const clamp = (v, lo, hi) => (v < lo ? lo : v > hi ? hi : v);

export function createPacker() {
  const geoByRef = new Map();
  const geosMeta = [];
  const binChunks = [];
  let binOffset = 0;

  function addGeo(geo) {
    if (geoByRef.has(geo)) return geoByRef.get(geo);
    const pos = geo.attributes.position;
    const norm = geo.attributes.normal;
    const col = geo.attributes.color;
    const uv = geo.attributes.uv;
    const n = geo.index ? geo.index.count : pos.count;
    const hasCol = !!col;
    const hasUv = !!uv;

    const map = new Map();
    const px = [], py = [], pz = [];
    const nx = [], ny = [], nz = [];
    const cr = [], cg = [], cb = [];
    const uArr = [], vArr = [];
    const idxs = new Uint16Array(n);

    for (let k = 0; k < n; k++) {
      const i = geo.index ? geo.index.getX(k) : k;
      const x = Math.round(pos.getX(i) * POS_SCALE);
      const y = Math.round(pos.getY(i) * POS_SCALE);
      const z = Math.round(pos.getZ(i) * POS_SCALE);
      if (Math.abs(x) > 32767 || Math.abs(y) > 32767 || Math.abs(z) > 32767) {
        throw new RangeError(`Position overflow in fleet bake: ${x},${y},${z}`);
      }
      const nX = Math.round(clamp(norm.getX(i), -1, 1) * 127);
      const nY = Math.round(clamp(norm.getY(i), -1, 1) * 127);
      const nZ = Math.round(clamp(norm.getZ(i), -1, 1) * 127);
      const r = hasCol ? Math.round(clamp(col.getX(i), 0, 1) ** (1 / 2.2) * 255) : 0;
      const g = hasCol ? Math.round(clamp(col.getY(i), 0, 1) ** (1 / 2.2) * 255) : 0;
      const b = hasCol ? Math.round(clamp(col.getZ(i), 0, 1) ** (1 / 2.2) * 255) : 0;
      const u = hasUv ? Math.round(clamp(uv.getX(i), 0, 1) * 65535) : 0;
      const v = hasUv ? Math.round(clamp(uv.getY(i), 0, 1) * 65535) : 0;

      const key = `${x},${y},${z},${nX},${nY},${nZ}` +
        (hasCol ? `,${r},${g},${b}` : '') +
        (hasUv ? `,${u},${v}` : '');
      let idx = map.get(key);
      if (idx === undefined) {
        idx = px.length;
        if (idx > 65535) throw new RangeError(`Vertex count > 65535 (${idx})`);
        map.set(key, idx);
        px.push(x); py.push(y); pz.push(z);
        nx.push(nX); ny.push(nY); nz.push(nZ);
        if (hasCol) { cr.push(r); cg.push(g); cb.push(b); }
        if (hasUv) { uArr.push(u); vArr.push(v); }
      }
      idxs[k] = idx;
    }

    const vCount = px.length;
    const posBuf = new Int16Array(vCount * 3);
    const normBuf = new Int8Array(vCount * 3);
    const colBuf = hasCol ? new Uint8Array(vCount * 3) : null;
    const uvBuf = hasUv ? new Uint16Array(vCount * 2) : null;
    for (let i = 0; i < vCount; i++) {
      posBuf[i * 3] = px[i]; posBuf[i * 3 + 1] = py[i]; posBuf[i * 3 + 2] = pz[i];
      normBuf[i * 3] = nx[i]; normBuf[i * 3 + 1] = ny[i]; normBuf[i * 3 + 2] = nz[i];
      if (hasCol) { colBuf[i * 3] = cr[i]; colBuf[i * 3 + 1] = cg[i]; colBuf[i * 3 + 2] = cb[i]; }
      if (hasUv) { uvBuf[i * 2] = uArr[i]; uvBuf[i * 2 + 1] = vArr[i]; }
    }

    // Layout: pos(Int16) -> uv?(Uint16) -> idx(Uint16) -> norm(Int8) -> col?(Uint8) -> pad4
    const parts = [Buffer.from(posBuf.buffer)];
    if (uvBuf) parts.push(Buffer.from(uvBuf.buffer));
    parts.push(Buffer.from(idxs.buffer));
    parts.push(Buffer.from(normBuf.buffer));
    if (colBuf) parts.push(Buffer.from(colBuf.buffer));

    const raw = Buffer.concat(parts);
    const pad = (4 - (raw.length & 3)) & 3;
    const block = pad ? Buffer.concat([raw, Buffer.alloc(pad)]) : raw;

    const geoId = geosMeta.length;
    const flags = (hasCol ? 1 : 0) | (hasUv ? 2 : 0);
    geosMeta.push([vCount, n, flags, binOffset]);
    binChunks.push(block);
    binOffset += block.length;
    geoByRef.set(geo, geoId);
    return geoId;
  }

  function serialize(models) {
    let jsonBuf = Buffer.from(JSON.stringify({ geos: geosMeta, models }), 'utf8');
    const pad = (4 - (jsonBuf.length & 3)) & 3;
    if (pad) jsonBuf = Buffer.concat([jsonBuf, Buffer.alloc(pad, 0x20)]);
    const header = Buffer.alloc(8);
    header.write('FMB1', 0, 'ascii');
    header.writeUInt32LE(jsonBuf.length, 4);
    return Buffer.concat([header, jsonBuf, ...binChunks]);
  }

  return { addGeo, serialize };
}
