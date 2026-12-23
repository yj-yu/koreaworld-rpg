// What a pilot sees and touches in the light plane and the helicopter, added to the model only for the view from inside:
// door linings, centre console, switch and radio panels, visors, compass, belts. Model frame: +z nose, +x left, metres.
// The seats, yokes and pedals belong to the model itself (scripts/lib/craft/aircraft-models.mjs). Layout is an estimate for the class.
import { kit, decals, span } from './interior-kit.js';
import { paintPanels, panelCell } from './cockpit-panels.js';

const BLACK = 0x15191d, DARK = 0x2b3036, GREY = 0x6d767e, STEEL = 0xaab2b8, LEATHER = 0x4a3a30, LINER = 0x8d8a83, CARPET = 0x3a3d42;
const both = f => { f(1); f(-1); };
/** Rectangle on a panel facing the pilots: centre x, bottom y, size, z, lean back per metre of height */
const plate = (q, x, y, w, h, z, lean, name) => q.add([[x + w / 2, y, z], [x - w / 2, y, z], [x - w / 2, y + h, z + lean * h], [x + w / 2, y + h, z + lean * h]], panelCell(name));
/** Rectangle lying on a console, read from behind */
const flat = (q, x, w, z0, z1, y0, y1, name) => q.add([[x + w / 2, y0, z0], [x - w / 2, y0, z0], [x - w / 2, y1, z1], [x + w / 2, y1, z1]], panelCell(name));
const belt = (k, x, y, z, w = .13) => {
  for (const s of [1, -1]) k.patch([[[x + s * w - .024, y + .145, z + .14], [x + s * w + .024, y + .145, z + .14]], [[x + s * w * .5 - .024, y + .16, z], [x + s * w * .5 + .024, y + .16, z]]], 0x24282d, () => [0, 1, .2]);
  k.soft(x, y + .15, z + .02, .06, .02, .05, .008, STEEL);
};
function plane(k, q) {
  // Lower panel: switches, throttle and mixture knobs, standby gauges above the pilot's knees
  k.soft(0, 1.135, 1.86, .98, .15, .06, .015, BLACK);
  plate(q, .3, 1.16, .34, .085, 1.826, 0, 'switches'); plate(q, -.26, 1.15, .28, .1, 1.826, 0, 'gauges'); plate(q, .28, 1.265, .16, .02, 1.79, 0, 'plate');
  for (const [x, c, l] of [[.06, BLACK, .07], [-.02, 0xa3271f, .05], [-.09, 0xe8e8e4, .03]]) { k.tube([[x, 1.21, 1.83], [x, 1.21, 1.83 - l]], .006, STEEL, 6); k.knob([x, 1.21, 1.83 - l], [0, 0, -1], .02, .03, c, 12); }
  k.knob([.49, 1.2, 1.83], [0, 0, -1], .02, .015, STEEL, 10); k.soft(.49, 1.165, 1.8, .008, .05, .012, .003, 0xd8b24a);
  // Radio stack hangs below the middle screen
  k.soft(0, .92, 1.84, .22, .22, .1, .012, BLACK); plate(q, 0, .93, .19, .2, 1.787, 0, 'radio');
  // Console between the seats: trim wheel, flap lever, fuel selector, cup holder
  k.soft(0, .765, 1.42, .15, .12, .62, .02, DARK); k.tube(Array.from({ length: 13 }, (_, i) => { const a = Math.PI * i / 12; return [.045, .87 + Math.sin(a) * .065, 1.6 + Math.cos(a) * .09]; }), .01, BLACK, 6);
  k.tube([[-.035, .88, 1.62], [-.035, .96, 1.6]], .006, STEEL, 6); k.soft(-.035, .95, 1.6, .035, .02, .04, .006, 0xdfe3e5);
  k.knob([0, .885, 1.3], [0, 1, 0], .04, .012, 0xa3271f, 14); k.soft(0, .895, 1.3, .015, .018, .075, .005, 0xa3271f);
  both(s => {
    // Door: padded lower half, arm rest, handle, window latch, map pocket
    const X = s * .53;
    k.soft(X, .82, .93, .03, .5, .96, .014, LINER); k.soft(s * .515, 1.05, .95, .055, .07, .5, .022, LEATHER);
    k.soft(s * .508, .84, 1.1, .03, .16, .42, .012, DARK); k.box(s * .5, .92, 1.12, .006, .13, .26, 0xe6e2d5);
    k.soft(s * .508, 1.2, 1.24, .02, .03, .13, .008, STEEL); k.soft(s * .515, 1.29, .92, .018, .022, .07, .006, BLACK);
    // Quarter panel, visor, ceiling light and vent
    k.soft(s * .27, 2.0, 1.42, .32, .012, .13, .005, 0x7c858b); k.knob([s * .44, 2.0, 1.36], [0, -1, 0], .03, .025, BLACK, 12);
    for (const x of [.4, .16]) k.soft(s * x, .82, 2.05, .075, .12, .02, .008, STEEL, p => [p[0], p[1], p[2] + (p[1] - .82) * .4]);
    belt(k, s * .26, .85, .72); k.patch([[[s * .47, 1.9, .5], [s * .5, 1.88, .5]], [[s * .4, 1.42, .57], [s * .44, 1.42, .57]], [[s * .3, .99, .62], [s * .34, .99, .62]]], 0x24282d, () => [0, .4, 1]);
  });
  k.patch([[-.5, 0, .5].map(x => [x, .8, .2]), [-.5, 0, .5].map(x => [x, .8, 2.1])], CARPET, () => [0, 1, 0]);
  // Glareshield edge, compass on the windscreen post, headset hook
  k.soft(0, 1.545, 1.86, .98, .03, .1, .014, BLACK);
  k.soft(0, 1.9, 1.58, .085, .075, .07, .016, BLACK); plate(q, 0, 1.91, .068, .056, 1.543, 0, 'compass');
}
function heli(k, q) {
  // Panel hood and standby gauges beside the live screens
  k.soft(0, 1.41, 1.8, 1.12, .03, .2, .014, BLACK);
  // Centre pedestal: radios in front, switches and quadrant behind
  k.soft(0, .7, 1.4, .26, .3, .6, .02, DARK, p => [p[0], p[1] + (p[1] > .8 ? (p[2] - 1.4) * .12 : 0), p[2]]);
  const y = z => 1.003 + (z - 1.4) * .12;
  flat(q, 0, .23, 1.4, 1.66, y(1.4), y(1.66), 'radio'); flat(q, 0, .23, 1.13, 1.38, y(1.13), y(1.38), 'side');
  // Overhead panel with engine controls and the rotor brake
  k.soft(0, 1.965, .98, .42, .06, .5, .02, DARK); q.add([[.19, 1.962, 1.2], [-.19, 1.962, 1.2], [-.19, 1.962, .8], [.19, 1.962, .8]], panelCell('heliover'));
  both(s => k.tube([[s * .12, 1.96, 1.15], [s * .12, 1.9, 1.17]], .009, s > 0 ? 0xd8b24a : 0xa3271f, 8));
  both(s => {
    // Collective lever at the left hand of each seat, with its twist grip and switch box
    const c = s * .4 + .285;
    k.tube([[c, .74, .72], [c, .86, 1.0], [c, .94, 1.16]], t => t > .4 ? .021 : .015, BLACK, 10); k.tube([[c, .9, 1.08], [c, .945, 1.17]], .026, DARK, 10); k.soft(c, .925, 1.17, .06, .05, .07, .014, BLACK); k.knob([c, .975, 1.18], [0, 1, 0], .008, .008, 0xa3271f, 8);
    // Grip on the cyclic stick of the model
    k.tube([[s * .4, 1.12, 1.47], [s * .4, 1.2, 1.445], [s * .4, 1.24, 1.42]], t => .02 + .006 * Math.sin(t * 3), BLACK, 10); k.knob([s * .4, 1.23, 1.4], [0, .3, -1], .008, .012, 0xa3271f, 8);
    // Doors: lining, arm rest, handle, pocket
    k.soft(s * .785, .68, 1.0, .03, .42, .72, .014, LINER); k.soft(s * .762, .94, 1.0, .05, .06, .42, .02, BLACK); k.soft(s * .762, .72, 1.05, .03, .15, .42, .012, DARK); k.box(s * .755, .8, 1.08, .006, .12, .24, 0xe6e2d5);
    k.soft(s * .766, 1.06, 1.22, .02, .03, .14, .008, STEEL);
    k.soft(s * .785, .66, -.1, .03, .44, .9, .014, LINER); k.soft(s * .766, 1.05, .2, .02, .03, .14, .008, STEEL);
    belt(k, s * .4, .81, .92, .14); for (const x of [-.09, .09]) k.patch([[[s * .4 + x - .022, 1.02, .8], [s * .4 + x + .022, 1.02, .8]], [[s * .4 + x * .7 - .022, 1.45, .72], [s * .4 + x * .7 + .022, 1.45, .72]]], 0x24282d, () => [0, .3, 1]);
    // Head sets on the hooks behind the front seats, reading lights
    k.tube(span(0, Math.PI, 8).map(a => [s * .2 + Math.cos(a) * .075, 1.76 + Math.sin(a) * .08, .5]), .009, BLACK, 6); for (const e of [-1, 1]) k.soft(s * .2 + e *   .07, 1.7, .5, .03, .07, .05, .015, 0x32463c);
    k.knob([s * .4, 1.99, .6], [0, -1, 0], .035, .03, BLACK, 12);
  });
  k.patch([[-.7, 0, .7].map(x => [x, .71, -1.4]), [-.7, 0, .7].map(x => [x, .71, 1.95])], CARPET, () => [0, 1, 0]);
  // Compass on the centre post, sick bags and cards in the rear net
  k.soft(0, 1.6, 1.86, .085, .075, .07, .016, BLACK); plate(q, 0, 1.61, .068, .056, 1.823, 0, 'compass');
}
/** Group to hang on the model; null where nothing can be drawn (node tests). */
export function smallCockpit(T, kind) {
  const map = paintPanels(T); if (!map) return null;
  const k = kit(), q = decals(); ({ plane, heli })[kind](k, q);
  const root = Object.assign(new T.Group(), { name: 'cockpit' });
  const shell = new T.Mesh(k.geometry(T), new T.MeshStandardMaterial({ vertexColors: true, roughness: .72, metalness: .05, side: T.DoubleSide }));
  // A little of its own colour, as if lit by the bounce inside the cabin
  shell.material.onBeforeCompile = s => { s.fragmentShader = s.fragmentShader.replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance += diffuseColor.rgb * .12;'); };
  shell.material.customProgramCacheKey = () => 'small-cockpit'; shell.receiveShadow = true;
  const panels = new T.Mesh(q.geometry(T), new T.MeshBasicMaterial({ map, color: 0xc4c4c4, side: T.DoubleSide }));
  root.add(shell, panels); root.userData.triangles = k.triangles; for (const o of root.children) o.userData.ownMat = true;
  return root;
}
