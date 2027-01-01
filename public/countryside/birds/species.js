// The migratory birds of public/countryside/birds: size, colours, speed in the air, how they keep together.
// Metres and seconds. trunk: the body without neck and tail feathers, half: half the wing span, chord: depth of the wing at the shoulder.
//   v: mean air speeds of Pennycuick, Akesson and Hedenstrom 2013 (J. R. Soc. Interface 10: 20130419): white-fronted goose 17.8, common teal 17.4 (here for the
//   Baikal teal), dunlin 16.1, red knot 16.1 (here for the great knot), mute swan 17.5 (here for the whooper swan). Wing spans of the first four from there too.
//   ESTIMATED: bean goose, cranes and spoonbill in the air, all wing beats, heights, spacing, colours and body shapes; other lengths follow field guide figures.
// Colours are sRGB 0 to 1: back, belly, neck and head, wing, wing tip (in the crane family also the tail of a standing bird), leg and tip of the bill. crown: top of the head where it differs.

/** v: speed on the way, h: height of a flight, circle: radius in which a cloud turns, hold: seconds it stays up at least, gap: metres between neighbours or families on the
 *  ground, wary: metres at which a flock takes off for a person */
export const KINDS = {
  teal: {
    trunk: .27, half: .33, chord: .1, neck: .12, leg: .04, v: 17.4, hz: 8, amp: .7, glide: 0, h: 110, circle: 150, hold: 90, gap: 5, air: 'cloud', swims: true, wary: 90,
    colours: [[.42, .36, .3], [.62, .58, .52], [.5, .43, .26], [.4, .36, .32], [.16, .15, .15], [.4, .38, .3]],
  },
  whitefront: {
    trunk: .5, half: .69, chord: .24, neck: .26, leg: .1, v: 17.8, hz: 4.2, amp: .5, glide: 0, h: 85, gap: 3.2, air: 'skein', swims: true, wary: 80,
    colours: [[.38, .33, .28], [.48, .43, .38], [.36, .29, .23], [.4, .37, .34], [.15, .14, .14], [.8, .45, .15]],
  },
  bean: {
    trunk: .58, half: .8, chord: .27, neck: .32, leg: .11, v: 17.8, hz: 3.8, amp: .5, glide: 0, h: 95, gap: 3.6, air: 'skein', swims: true, wary: 80,
    colours: [[.35, .3, .25], [.56, .5, .43], [.27, .21, .16], [.35, .32, .29], [.13, .12, .12], [.82, .47, .12]],
  },
  swan: {
    trunk: .95, half: 1.15, chord: .36, neck: .72, leg: .16, v: 17.5, hz: 3.1, amp: .45, glide: 0, h: 45, gap: 6, air: 'line', swims: true, wary: 60,
    colours: [[.93, .93, .9], [.88, .88, .85], [.92, .91, .86], [.93, .93, .91], [.9, .9, .88], [.08, .08, .08]],
  },
  whitenaped: {
    trunk: .62, half: 1.02, chord: .33, neck: .56, leg: .56, v: 15, hz: 2.4, amp: .5, glide: .15, h: 75, gap: 12, air: 'line', family: 4, wary: 110, crown: [.7, .2, .16],
    colours: [[.52, .55, .58], [.34, .36, .39], [.82, .82, .8], [.66, .68, .69], [.14, .14, .15], [.6, .42, .4]],
  },
  redcrowned: {
    trunk: .68, half: 1.2, chord: .36, neck: .62, leg: .62, v: 15, hz: 2.2, amp: .5, glide: .15, h: 75, gap: 16, air: 'line', family: 3, wary: 120, crown: [.75, .12, .1],
    colours: [[.95, .95, .93], [.92, .92, .9], [.16, .15, .15], [.95, .95, .93], [.1, .1, .1], [.14, .14, .14]],
  },
  spoonbill: {
    trunk: .36, half: .66, chord: .24, neck: .4, leg: .26, v: 13, hz: 3.2, amp: .5, glide: .2, h: 35, gap: 4, air: 'line', wary: 60,
    colours: [[.94, .94, .92], [.92, .92, .9], [.9, .89, .82], [.94, .94, .92], [.92, .92, .9], [.08, .08, .08]],
  },
  dunlin: {
    trunk: .13, half: .173, chord: .06, neck: .07, leg: .04, v: 16.1, hz: 11, amp: .7, glide: 0, h: 38, circle: 70, hold: 45, gap: 1.6, air: 'cloud', wary: 45,
    colours: [[.42, .34, .27], [.85, .84, .8], [.5, .45, .4], [.45, .41, .37], [.22, .21, .2], [.1, .1, .1]],
  },
  knot: {
    trunk: .19, half: .3, chord: .085, neck: .1, leg: .06, v: 16.1, hz: 8, amp: .65, glide: 0, h: 46, circle: 80, hold: 45, gap: 2, air: 'cloud', wary: 50,
    colours: [[.4, .37, .34], [.8, .79, .76], [.52, .5, .47], [.46, .43, .4], [.2, .2, .2], [.25, .27, .22]],
  },
};

/** How a kind divides its day, see calendar.js */
export const ROUTINE = {
  teal: 'dusk', whitefront: 'geese', bean: 'geese', swan: 'swans', whitenaped: 'cranes', redcrowned: 'cranes', spoonbill: 'tide', dunlin: 'tide', knot: 'tide',
};

/** How many are drawn for a real count, 1.7 times its square root: 1,075 for 400,000 teal, 152 for 8,000 cranes, 24 for 200 */
export const drawnOf = count => Math.max(6, Math.round(1.7 * Math.sqrt(count)));

/** Birds that leave together */
export const COMPANY = { teal: 1200, whitefront: 30, bean: 26, swan: 14, whitenaped: 24, redcrowned: 12, spoonbill: 12, dunlin: 260, knot: 200 };
