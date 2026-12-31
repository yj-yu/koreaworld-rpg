import { addBox, slab, tube } from '../leveled-kit.mjs';
import { glazing } from './glass.mjs';
import { mix, point, wings, wall } from './wings.mjs';

const SILVER = 0xb2c2c9, STEEL = 0x8098a3, SILL = 0x647880, DARK = 0x283a45;
const GRANITE = 0x817f78, STONE = 0xb8aea1, LOBBY = 0x385564, CHAMPAGNE = 0xbda681;

function entrance({ b, d, light, pane, foyer }, site, group, i, span) {
  const { strip, ledge, w, p, rect } = span;
  const hyatt = site.kind === 'hyatt', zenith = site.kind === 'zenith';
  const depth = hyatt ? .54 : .42;
  const windows = Math.max(1, Math.round(w / (hyatt ? 2.3 : 2.85)));
  const index = group.index * 13 + i;
  const entrance = hyatt ? group.start === 5 || group.start === 2 && i === 2
    : zenith ? i === 8 : group.index === 0 && i === 6 || w > 7 && i === 1;
  const h = hyatt ? 6.2 : zenith ? 5.5 : 5.96;
  strip(b, -9, 0, .05, GRANITE);
  strip(b, -.6, 8, 0, DARK);
  strip(b, .02, .35, depth, STONE);
  strip(b, h, h + .37, depth, hyatt ? CHAMPAGNE : STEEL);
  strip(b, h + .37, 7.8, .09, LOBBY);
  strip(b, 7.8, 8, depth, SILVER);
  ledge(d, 8, 0, depth, SILL);
  ledge(d, h, .01, depth, GRANITE);
  for (let j = 0; j < windows; j++) {
    const x = j / windows, u = (j + 1) / windows;
    const left = x + .068 / w, right = u - .068 / w;
    const lit = (index + j * 3) % 7 < (hyatt ? 5 : 3);
    // The upper transoms reflect the sky. The lobby below retains a
    // warm back wall and dark mullions at night.
    const bay = (j + index * 3) % 60;
    foyer(b, rect(.35, 3.73, .13, left, right), (lit ? 2 : 5) + bay % 3, 0xe9e3d9);
    strip(b, .14, 7.8, depth, hyatt ? CHAMPAGNE : SILL, x, x + .136 / w);
    if (lit) light(b, rect(3.92, h - .07, .14, left, right), 'lobby', 0x887865);
    else strip(b, 3.92, h - .07, .14, LOBBY, left, right);
    strip(d, 3.72, 3.92, .29, STEEL, left, right);
    strip(d, .2, h, .32, DARK, (x + u) / 2 - .032 / w, (x + u) / 2 + .032 / w);
    if (lit) {
      light(d, rect(2.88, 3.06, .17, left, right), 'amber', 0xd4bf9a);
      strip(d, 1.6, 1.69, .19, CHAMPAGNE, left, right);
    }
  }
  if (entrance && w > 3.5) {
    const a = .5 - 1.62 / w, z = .5 + 1.62 / w;
    foyer(b, rect(-.66, 3.54, .48, a, z), index % 2);
    strip(d, 1.186, 1.235, .525, SILVER, a, z);
    if (!zenith) {
      strip(d, 1.095, 1.122, .525, CHAMPAGNE, a, z);
      strip(d, .042, .172, .535, SILL, a, z);
      for (const side of [.5 - .24 / w, .5 + .24 / w]) {
        const left = side - .25 / w, right = side + .25 / w;
        light(d, rect(3.24, 3.34, .524, left, right), 'white', 0x998765);
      }
    }
    for (const t of [a, z])
      pane(d, [p(t, -.54, .15), p(t, 3.54, .15), p(t, 3.54, .47), p(t, -.54, .47)], 4, 4.5, 0, 1, 0x7c897e);
    for (const t of [a, .5, z]) {
      strip(d, -.56, 3.59, .6, SILVER, t - .055 / w, t + .055 / w);
      d.pushQuad(0, p(t, -.56, .48), p(t, 3.58, .48), p(t, 3.58, .61), p(t, -.56, .61), DARK);
    }
    for (const t of [.5 - .16 / w, .5 + .16 / w]) strip(d, .86, 1.88, .62, CHAMPAGNE, t, t + .044 / w);
    strip(d, 3.54, 3.75, .6, STEEL, a, z);
    const eave = hyatt ? 1.1 : zenith ? 3.04 : 2.17;
    ledge(b, 3.98, 0, eave, GRANITE);
    strip(b, 3.98, 4.25, eave, SILVER);
    ledge(d, 4.25, 0, eave, STEEL);
    light(d, rect(4.02, 4.11, eave + .04, .06, .94), 'white', 0xf6e7c1);
    for (const t of [0, 1]) d.pushQuad(0, p(t, 3.98, 0), p(t, 3.98, eave), p(t, 4.25, eave), p(t, 4.25, 0), SILL);
  }
}

function apartments(L, site, g, i, s) {
  const { b, d, pane, light } = L;
  const { p, rect, strip, ledge, w } = s;
  const { levels, last, kind, service } = site;
  const a = g.points[i], c = g.points[i + 1];
  const n = levels - 2, pitch = (last - 8) / n;
  const zenith = kind === 'zenith', hotel = kind === 'hyatt';
  const end = g.points.length - 2;
  const reveal = zenith ? i === 0 || i === end : g.index === 1 || g.index === 4;
  const tone = reveal ? 0xb3c3d0 : g.tag === 'tip' ? 0xffffff : zenith ? 0xf0f4ff : 0xf0f8ff;
  pane(b, rect(8, last, 0), a.u, c.u, 0, n, tone, [a.normal, c.normal]);
  // Give the lowest window heads a sharp edge even at a few metres.
  // There is one canopy per Zenith lobe, at the recessed end of its arc.
  if (!zenith || i > 0 && i < end) {
    for (const f of [1, 2]) {
      const y = 8 + f * pitch;
      strip(d, y - .098, y + .044, .152, STEEL);
    }
  }
  if (!zenith) {
    const middle = .5 - .042 / w;
    strip(d, 8, 8 + 3 * pitch, .143, STEEL, middle, 1 - middle);
  }
  // Solid edges at the glass returns. Intermediate fins are reserved for
  // the near level. The floor divisions in the atlas remain in both.
  const rib = zenith ? i === 0 || i === 2 || i === 8 : !i || g.tag === 'tip' && (i === 3 || i === 10);
  const t = Math.min(.34, (rib ? zenith ? .8 : .66 : .13) / w);
  strip(rib ? b : d, 8, last, .18, rib ? STEEL : SILL, 0, t);
  if (rib) {
    strip(b, 8, last, .24, SILVER, 0, t * .38);
    d.pushQuad(0, p(t, 8), p(t, last), p(t, last, .2), p(t, 8, .2), DARK);
  }
  for (const f of service) {
    const y = 8 + (f - 3) * pitch;
    strip(b, y, y + (zenith ? .37 : .87), .14, DARK);
    strip(d, y + .87, y + 1.07, .16, STEEL);
    strip(d, y + pitch - .38, y + pitch, .17, SILL);
    if (f !== 25 && (i + f + g.index) % 4 === 1)
      light(d, rect(y + .83, y + 1.37, .1, .17, .82), hotel ? 'pearl' : 'white', 0x9d947d);
  }
  if (!zenith && g.tag === 'tip' && i % 4 === 1) {
    // Recessed ventilation columns interrupt the lighter unitised glass.
    const x = .54;
    strip(b, 8, last, .12, 0x324e5c, x - .13, x + .13);
    strip(d, 8, last, .23, SILVER, x - .15, x - .08);
    strip(d, 8, last, .23, SILL, x + .13, x + .18);
    for (const f of service) {
      const y = 8 + (f - 3) * pitch;
      strip(d, y - .22, y + pitch + .22, .26, DARK, .1, .94);
    }
  }
  if (hotel) {
    for (const f of [4, 28, 31]) {
      const y = 8 + f * pitch;
      strip(b, y - .3, y + .2, .18, SILVER);
      ledge(d, y - .3, 0, .23, DARK);
    }
  } else if (zenith && i >= 2 && i <= 7) {
    // Warm bands wrap the curved upper apartments. The recessed spines
    // between leaves stay dark.
    for (const f of [n - 2, n - 5]) {
      const y = 8 + f * pitch;
      light(b, rect(y + .52, y + 2.66, .09, .044, .926), 'amber', 0xbb915d);
      strip(d, y + .4, y + .58, .18, STEEL);
    }
  }
}

// A folded edge hides the thickness of the services behind each sail.
// Its top is a return into the blade, its foot rests on the podium of
// the equipment room. The rest of the space behind the sail stays open.
function fold({ b, d }, q, last, lean, end, hotel) {
  const [nx, , nz] = q.normal;
  const at = (y, depth, shift) => {
    const [x, , z] = point(q, y, .08 - lean * (y - last));
    return [x - nx * depth - nz * end * shift, y, z - nz * depth + nx * end * shift];
  };
  const thick = hotel ? .44 : .64;
  const u = q.roof, span = u - last;
  const inner = hotel ? 1.38 : Math.min(6.4, span * .154);
  const web = (f, t = .04) => at(last + span * f, inner * (1.38 - f), t);
  b.pushQuad(0, at(last, 0, 0), at(u, 0, 0), web(1), web(0), STEEL);
  b.pushQuad(0, web(0), web(1), web(1, thick), web(0, thick), SILVER);
  d.pushQuad(0, web(1), web(1, thick), at(u, -.11, thick), at(u, -.11, 0), STEEL);
  for (let i = 1; i < 11; i++) {
    const t = i / 11;
    d.pushQuad(0, web(t, -.04), web(t + .006, -.04),
      at(last + span * (t + .006), -.03, -.04), at(last + span * t, -.03, -.04), SILL);
  }
}

// The sail is a curved screen above the last inhabited floor. The
// equipment room sits below it, so a side view shows sky through the
// space between the glass blade and its shorter neighbours.
function crown(L, site, g, i, span) {
  const { b, d, light, screen } = L;
  const a = g.points[i], c = g.points[i + 1];
  const { last, kind } = site;
  const zenith = kind === 'zenith', blade = g.tag === 'tip';
  const lean = blade ? .042 : .018;
  const tilt = (q, y, o = 0) => point(q, y, o - lean * (y - last));
  const crest = (q, v, o = 0) => tilt(q, q.roof - v, o);
  const lip = (upper, lower, o) => [crest(a, lower, o), crest(a, upper, o), crest(c, upper, o), crest(c, lower, o)];
  const ha = a.roof - last, hc = c.roof - last;
  screen(b, [point(a, last), crest(a, 0), crest(c, 0), point(c, last)],
    a.u, c.u, ha, hc, blade ? 0xfafcff : 0xd5e2e9, [a.normal, c.normal]);
  b.pushQuad(0, ...lip(0, .28, .13), SILVER);
  d.pushQuad(0, crest(a, 0, -.39), crest(a, 0, .14), crest(c, 0, .14), crest(c, 0, -.39), STEEL);
  const rail = (k, t, o, w, color) => {
    const line = v => [tilt(a, last + ha * v, o), tilt(c, last + hc * v, o)];
    const [u, v] = line(t), [r, s] = line(t + w);
    k.pushQuad(0, u, r, s, v, color);
  };
  if (blade && !i) fold(L, a, last, lean, 1, kind === 'hyatt');
  if (blade && i === g.points.length - 2) fold(L, c, last, lean, -1, kind === 'hyatt');
  if (blade || zenith) {
    for (let j = 1; j <= (blade ? 3 : 1); j++) rail(d, j / (blade ? 4 : 2), .09, .014, SILL);
  }
  for (const t of [0, .5]) {
    const left = mix(point(a, last, .18), point(c, last, .18), t);
    const right = mix(crest(a, 0, .18), crest(c, 0, .18), t);
    const u = t + (t ? .11 : .185) / span.w;
    const k = t === 0 && (blade || zenith) ? b : d;
    k.pushQuad(0, left, right, mix(crest(a, 0, .18), crest(c, 0, .18), u),
      mix(point(a, last, .18), point(c, last, .18), u), t === 0 ? SILVER : STEEL);
  }
  if (zenith) {
    // Separated points across the four high arcs. The dark centre and
    // lower spandrels prevent the crown reading as a continuous halo.
    if (i > 0 && i < 9) {
      const [p, q, r, s] = lip(.74, 2.98, .25);
      for (const start of [.02, .54]) {
        light(b, [mix(p, s, start), mix(q, r, start), mix(q, r, start + .345), mix(p, s, start + .345)],
          'cobalt', 0x3a92fb);
      }
      if (i > 2 && i < 7) {
        const [p, q, r, s] = lip(3.7, 5.05, .21);
        light(d, [p, q, mix(q, r, .45), mix(p, s, .45)], 'cobalt', 0x65a6fa);
      }
    }
  } else if (kind === 'hyatt' && blade) {
    light(b, lip(.32, .83, .2), 'blue', 0x80a2b4);
  } else if (blade) {
    const rise = site.top - last;
    // The illuminated panel at the high end of each sail is deliberately
    // unlettered. A narrow row of dark vents runs underneath it.
    if (Math.min(ha, hc) > .817 * rise) {
      const field = (left, right, h1, h2, gap) => {
        const p = v => [tilt(a, last + v * rise, gap), tilt(c, last + v * rise, gap)];
        return [mix(...p(h1), left), mix(...p(h2), left), mix(...p(h2), right), mix(...p(h1), right)];
      };
      b.pushQuad(0, ...field(0, 1, .621, .7, .21), STEEL);
      for (let k = 0; k < 4; k++) {
        const t = k / 4;
        d.pushQuad(0, ...field(t + .02, t + .23, .629, .695, .25), DARK);
      }
      if (Math.min(ha, hc) > .928 * rise) {
        light(b, field(.088, .71, .732, .774, .26), 'pearl', 0x9faeb4);
        light(d, field(.12, .87, .792, .804, .27), 'white', 0xede2be);
      }
    }
    // The obstruction light is on the uppermost return.
    if (Math.max(ha, hc) >= rise - .001) {
      const [p, q, r, s] = lip(.24, .76, .32);
      const t = ha > hc ? .025 : .86;
      light(b, [mix(p, s, t), mix(q, r, t), mix(q, r, t + .115), mix(p, s, t + .115)], 'red');
    }
  }
}

function plant({ b, d, light }, { last, kind, top }) {
  const base = last;
  const height = Math.min(top - 1.8, base + (kind === 'hyatt' ? 3.5 : 5.6));
  addBox(b, -4.4, 4.4, base, height, -5, 4.2, DARK);
  for (const x of [-7.3, 7.3]) {
    addBox(b, x - 1.39, x + 1.39, base, height - 1, -6.3, 6.3, SILL);
    for (let j = -5; j <= 5; j += 2)
      d.pushQuad(0, [x - 1.03, height - .93, j - .73], [x - 1.03, height - .93, j + .73],
        [x + 1.03, height - .93, j + .73], [x + 1.03, height - .93, j - .73], DARK);
  }
  for (const side of [-1, 1]) {
    const pt = (x, y) => [x, y, side === 1 ? 4.28 : -5.08];
    for (let y = base + .32; y < height - .23; y += .48)
      d.pushQuad(0, pt(-4, y), pt(-4, y + .12), pt(4, y + .12), pt(4, y), SILVER);
    light(b, [pt(-.31, height), pt(-.31, height + .66), pt(.31, height + .66), pt(.31, height)], 'red', 0xff6452);
  }
}

function driveway({ b, d, light }, coll) {
  // The two piers and clear passage retain the previous drop-off route.
  const at = (u, v, h) => [-1.1 - u * .63 - v * .78, h, 23.7 - u * .78 + v * .63];
  for (const y of [4.95, 5.32])
    b.pushQuad(0, at(0, -.5, y), at(0, 5, y), at(11, 5, y), at(11, -.5, y), 0x584937);
  for (const u of [0, 11]) {
    const [x, , z] = at(u, 4.5, 0);
    coll.push([x - .2, x + .2, z - .2, z + .2, 5]);
    tube(b, [at(u, 4.5, -3), at(u, 4.5, 5)], .19, 0x685843, { sides: 8 });
    b.pushQuad(0, at(u, -.5, 4.95), at(u, -.5, 5.32), at(u, 5, 5.32), at(u, 5, 4.95), CHAMPAGNE);
  }
  b.pushQuad(0, at(0, 5, 4.95), at(0, 5, 5.32), at(11, 5, 5.32), at(11, 5, 4.95), CHAMPAGNE);
  for (let i = .4; i < 11; i += .6)
    d.pushQuad(0, at(i, .1, 4.9), at(i, 4.9, 4.9), at(i + .19, 4.9, 4.9), at(i + .19, .1, 4.9), 0x977850);
  for (const u of [1, 3, 5, 7, 9]) for (const v of [1.1, 3.9]) {
    const spot = (x, z) => at(u + x, v + z, 4.87);
    light(b, [spot(0, 0), spot(.25, 0), spot(.25, .25), spot(0, .25)], 'white');
  }
}

export function tower(site) {
  const L = glazing(site), arcs = wings(site);
  const pts = arcs.flatMap(g => g.points.slice(0, -1).map(({ x, z }) => [+x.toFixed(3), +z.toFixed(3)]));
  const coll = [{ pts, h: site.top }];
  for (const g of arcs) {
    for (let i = 0; i < g.points.length - 1; i++) {
      const span = wall(g.points[i], g.points[i + 1]);
      entrance(L, site, g, i, span);
      apartments(L, site, g, i, span);
      crown(L, site, g, i, span);
    }
  }
  slab(L.b, pts, site.last, 0x53636a);
  plant(L, site);
  if (site.kind === 'hyatt') driveway(L, coll);
  return { ...L, coll };
}
