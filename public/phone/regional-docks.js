// Loaded only when opening the bike app outside the Seoul station envelope.
// A flat latitude-ordered table avoids creating a point and distance pair
// for every dock on every screen refresh. The map and list share one query.
export function dockDirectory(data) {
  const rows = data?.points;
  if (data?.version !== 1 || !Array.isArray(rows) || !rows.length ||
      rows.length % 3 || rows.length > 6000) throw Error('Invalid regional bike directory');
  for (let i = 0; i < rows.length; i += 3) {
    const x = rows[i], z = rows[i+1], name = rows[i+2];
    if (!Number.isSafeInteger(x) || x < -250000 || x > 440000 ||
        !Number.isSafeInteger(z) || z < -190000 || z > 515000 ||
        (i && z < rows[i-2]) || typeof name !== 'string' || !name || name.length > 48 ||
        /[<>\p{Cc}\p{Cf}]/u.test(name)) throw Error('Invalid regional bike station');
  }

  function nearby({x,z}) {
    let lo = 0, hi = rows.length / 3;
    while (lo < hi) {
      const mid = (lo + hi) >>> 1;
      if (rows[mid*3+1] < z - 2000) lo = mid + 1;
      else hi = mid;
    }
    const best = [];
    for (let i = lo * 3; i < rows.length && rows[i+1] < z + 2000; i += 3) {
      const dx = rows[i] - x;
      if (Math.abs(dx) >= 2000) continue;
      const distance = Math.hypot(dx, rows[i+1] - z);
      if (distance >= 2000 || (best.length === 16 && best[15][0] <= distance)) continue;
      if (best.length === 16) best.pop();
      let j = best.length;
      while (j > 0 && best[j-1][0] > distance) {
        best[j] = best[j-1];
        j--;
      }
      best[j] = [distance, { x:rows[i], z:rows[i+1], name:rows[i+2] }];
    }
    return best;
  }
  // Reuse the current table. The usual 2 km and rental queries stay unchanged.
  nearby.openTrips = async options => {
    const { openTrips } = await import('./dock-trips.js');
    if (!options.signal.aborted) openTrips(rows, options);
  };
  return nearby;
}

// The HTTP length may refer to compressed bytes. Bound the decoded body too.
export async function readPage(response, limit) {
  if (!response.ok || !response.body || Number(response.headers.get('content-length')) > limit) {
    await response.body?.cancel();
    throw Error('Bike stations unavailable');
  }
  const reader = response.body.getReader();
  let size = 0;
  const bytes = new Uint8Array(limit);
  for (;;) {
    const {done,value} = await reader.read();
    if (done) break;
    if (value.length > limit - size) {
      await reader.cancel();
      throw Error('Oversize rental data');
    }
    bytes.set(value,size);
    size += value.length;
  }
  return JSON.parse(new TextDecoder('utf-8',{ fatal:true }).decode(bytes.subarray(0,size)));
}

export async function readDocks(response) {
  const data = await readPage(response, 65536);
  if (data?.version !== 1) globalThis.dispatchEvent?.(new Event('koop:skew'));
  return dockDirectory(data);
}
