// Which towers and parasols are really there: what the themes have built is noted here, so that nobody sits or stands on something that is not drawn. The theme that
// sets a piece notes it with the name of its site; the note counts only while the nature system keeps that site.
const tables = new WeakMap(); // beach -> Map: 'kind,stretch' -> { site, g, set }

const table = b => tables.get(b) || tables.set(b, new Map()).get(b);

export const forget = b => tables.delete(b);

/** The finished pieces of a site of a theme (id:k). set: their numbers, g: the measured ground they were set on. Until then the note of the site before it holds */
export const note = (b, kind, i, site, g, set) => { table(b).set(`${kind},${i}`, { site, g, set }); };

/** built: the sites the nature system draws (scene.userData.nature.built). The ground that a piece was set on, or null while it does not stand */
export function standing(b, kind, i, number, built) {
  const n = table(b).get(`${kind},${i}`);
  return n?.set.has(number) && built?.has(n.site) ? n.g : null;
}

/** Changes when something was built or taken away on the stretches from..to */
export function state(b, from, to, built) {
  let out = '';
  for (const kind of ['tower', 'shade']) {
    for (let i = from; i <= to; i++) {
      const n = table(b).get(`${kind},${i}`);
      out += n?.set.size && built?.has(n.site) ? '1' : '0';
    }
  }
  return out;
}
