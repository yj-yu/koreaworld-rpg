// Everything that can be heard: how long its buffer is, how it is played and how loud it is.
//   draw      the function that writes the buffer         rate      samples a second, some four times the loudest pitch, so that little is heard of its mirror image
//   seconds   length                                      bed       true: runs round as long as its place is near; otherwise a call that is given now and then
//   again     [least, most] rounds of a call in a row     every     seconds from one call to the next where the animal is at its keenest
//   band      [Hz, Hz] where nearly all its power lies    db        level at 1 m, for a chorus or a flock that of all together
//   wide      metres over which the source is spread      most      how many places of the kind sound at a time
// ESTIMATED: every db, every, again and wide. The order of the levels follows what is known: a cuckoo carries 2 to 3 km in calm weather (PMC5650150).
import * as birds from './synth/birds.js';
import * as frogs from './synth/frogs.js';
import * as insects from './synth/insects.js';
import * as works from './synth/works.js';
import * as yard from './synth/yard.js';

const bed = v => ({ bed: true, most: 1, wide: 4, ...v });
const call = v => ({ bed: false, most: 1, wide: 1, again: [1, 1], ...v });

export const VOICES = {
  treefrog: bed({ draw: frogs.treeFrogs, rate: 16000, seconds: 4.4, band: [2500, 3500], db: 89, wide: 12, most: 2 }),
  pondfrog: bed({ draw: frogs.pondFrogs, rate: 11025, seconds: 4, band: [1450, 2600], db: 82, wide: 12 }),
  narrowmouth: bed({ draw: frogs.narrowMouths, rate: 8000, seconds: 3.6, band: [300, 1500], db: 88, wide: 8 }),

  minmin: call({ draw: insects.minMin, rate: 22050, seconds: 4, band: [3500, 4800], db: 88, again: [1, 3], every: 9, most: 2 }),
  opalifera: call({ draw: insects.opalifera, rate: 22050, seconds: 3.6, band: [3400, 6000], db: 85, again: [1, 2], every: 14 }),
  mongolica: bed({ draw: insects.mongolica, rate: 22050, seconds: 2.1, band: [2400, 7500], db: 84 }),
  platypleura: bed({ draw: insects.platypleura, rate: 22050, seconds: 2.6, band: [4000, 8500], db: 78 }),
  bellcricket: bed({ draw: insects.bellCricket, rate: 22050, seconds: 3, band: [3900, 4600], db: 72 }),
  treecricket: bed({ draw: insects.treeCricket, rate: 11025, seconds: 2, band: [2200, 2750], db: 74 }),
  bushcricket: call({ draw: insects.bushCricket, rate: 22050, seconds: 1.9, band: [5000, 10800], db: 80, again: [2, 5], every: 9 }),

  cuckoo: call({ draw: birds.cuckoo, rate: 8000, seconds: 1.3, band: [400, 900], db: 99, again: [6, 18], every: 50 }),
  lessercuckoo: call({ draw: birds.lesserCuckoo, rate: 11025, seconds: 1.6, band: [900, 2100], db: 93, again: [3, 7], every: 60 }),
  scopsowl: call({ draw: birds.scopsOwl, rate: 8000, seconds: 2.7, band: [800, 1300], db: 88, again: [8, 24], every: 40 }),
  hawkowl: call({ draw: birds.hawkOwl, rate: 8000, seconds: 1.15, band: [500, 850], db: 88, again: [6, 20], every: 45 }),
  dove: call({ draw: birds.turtleDove, rate: 8000, seconds: 1.75, band: [350, 900], db: 82, again: [3, 9], every: 45 }),
  pheasant: call({ draw: birds.pheasant, rate: 16000, seconds: .9, band: [400, 3400], db: 96, every: 100 }),
  skylark: call({ draw: birds.skylark, rate: 22050, seconds: 3, band: [1800, 6300], db: 88, again: [4, 12], every: 25 }),
  geese: bed({ draw: birds.geese, rate: 12000, seconds: 3.4, band: [350, 2700], db: 98, wide: 40 }),

  rooster: call({ draw: yard.rooster, rate: 16000, seconds: 2, band: [400, 4200], db: 100, every: 28, most: 2 }),
  cow: call({ draw: yard.cow, rate: 8000, seconds: 2.1, band: [80, 1100], db: 97, every: 75 }),
  dog: call({ shared: 'dog', seconds: 2, band: [300, 3000], db: 95, every: 80 }), // the recording that public/sfx keeps

  tiller: bed({ draw: works.tiller, rate: 8000, seconds: 2, band: [70, 1700], db: 102 }),
  combine: bed({ draw: works.combine, rate: 11025, seconds: 1.5, band: [80, 3200], db: 107 }),
  grasscutter: bed({ draw: works.grassCutter, rate: 16000, seconds: 3, band: [200, 3400], db: 104 }),
  chime: call({ draw: works.chime, rate: 16000, seconds: 3.6, band: [450, 4000], db: 110, once: true }),
  windbell: call({ draw: works.windBell, rate: 22050, seconds: 2.4, band: [1900, 5200], db: 74, every: 9 }),
  bamboo: bed({ draw: works.bamboo, rate: 22050, seconds: 2.6, band: [900, 8000], db: 82, wide: 30 }),
};
for (const [id, v] of Object.entries(VOICES)) v.id = id;

/** Bytes of the buffer of a voice */
export const bytesOf = v => (v.shared ? 0 : Math.round(v.seconds * v.rate) * 4);
