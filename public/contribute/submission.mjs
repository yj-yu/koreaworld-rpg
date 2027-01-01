// Standalone contribution page. A selected pin takes priority over the camera.
export function parseLoc(input) {
  const s = String(input || '').trim();
  const point = (a, b) => {
    if (![a, b].every(v => /^\d+(?:\.\d+)?$/.test(v))) return null;
    return +a > 33 && +a < 39 && +b > 124 && +b < 132 ? [+a, +b] : null;
  };
  const pair = s.match(/^([\d.]+)(?:\s*,\s*|\s+)([\d.]+)$/);
  if (pair) return point(pair[1], pair[2]);
  try {
    const url = new URL(s.includes('://') ? s : 'https://' + s);
    if (!/^https?:$/.test(url.protocol)) return null;
    const path = decodeURIComponent(url.pathname), p = url.searchParams;
    const data = path.split('/data=')[1] || p.get('data') || '';
    if (/!3d|!4d/.test(data)) {
      const pins = [...data.matchAll(/!3d([\d.]+)!4d([\d.]+)(?=!|\/|$)/g)];
      return pins.length === 1 ? point(pins[0][1], pins[0][2]) : null;
    }
    for (const [a, b] of [['lat','lng'], ['lat','lon'], ['y','x'], ['mlat','mlon']]) {
      if (p.has(a) && p.has(b)) return point(p.get(a), p.get(b));
    }
    for (const key of ['query','q']) {
      if (p.has(key)) {
        const parts = p.get(key).split(',').map(v => v.trim());
        return parts.length === 2 ? point(...parts) : null;
      }
    }
    const link = path.match(/\/link\/(?:map|to)\/(?:.*?,)?([\d.]+),([\d.]+)\/?$/);
    if (link) return point(link[1], link[2]);
    if (/\/maps\/place\/|\/place\/\d+/.test(path) || p.has('lat') || p.has('lng')) return null;
    const view = path.match(/@([\d.]+),([\d.]+)(?:,|\/|$)/);
    return view ? point(view[1], view[2]) : null;
  } catch { return null; }
}

export function releaseModel(root) {
  const resources = new Set(), images = new Set();
  root?.traverse(node => {
    if (node.geometry) resources.add(node.geometry);
    if (node.skeleton) resources.add(node.skeleton);
    for (const material of [].concat(node.material || [])) {
      resources.add(material);
      for (const value of Object.values(material)) if (value?.isTexture) {
        resources.add(value);
        if (value.image?.close) images.add(value.image);
      }
    }
  });
  for (const resource of resources) resource.dispose();
  for (const image of images) image.close();
}

// Explicit saves only. Never persist files, consent or authorship claims.
export function bindDraft(get) {
  const fields = ['id', 'name', 'author', 'source', 'loc', 'attribution', 'notes', 'kind', 'license'];
  const key = 'koop:asset-details:v1';
  const say = text => { get('draftStatus').textContent = text; };
  function action(id, fn) {
    get(id).onclick = () => {
      try { fn(localStorage); }
      catch { say('Draft storage unavailable. Check browser settings or storage space.'); }
    };
  }
  action('saveDraft', store => {
    const data = Object.fromEntries(fields.map(id => [id, get(id).value]));
    store.setItem(key, JSON.stringify(data));
    say('Details saved on this device. Files and consent are excluded.');
  });
  action('loadDraft', store => {
    const data = JSON.parse(store.getItem(key));
    if (!data) return say('No saved draft on this device.');
    if (!fields.every(id => typeof data[id] === 'string' &&
        (!get(id).options || Array.from(get(id).options).some(o => o.value === data[id]))))
      return say('Cannot restore this draft. Your current fields were kept.');
    for (const id of fields) get(id).value = data[id];
    for (const id of ['rights', 'nobrand', 'ai']) get(id).checked = false;
    get('kind').dispatchEvent(new Event('change'));
    say('Restored details. Check the file, authorship, AI use and rights before submitting.');
  });
  action('clearDraft', store => {
    store.removeItem(key);
    say('Saved draft deleted. Current fields kept.');
  });
}
