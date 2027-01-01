// Sizes of Korean greenhouses, shared by the bake and the game.
//   Single span houses (단동 비닐하우스): types of the disaster-resistant standard designs for horticultural facilities of the Ministry of Agriculture (농림축산식품부 고시,
//     원예특작시설 내재해형 규격 설계도, 시방서). Width, height of the eaves and rise of the roof over them, in metres:
//     10-단동-10, 10-단동-6 and 10-단동-4 from table 1 of JAKO201934340926111, 12-단동-1 from table 1 of JAKO201917659636710, 07-단동-18 from a notice of
//     Gunsan (7 m wide, eaves 1.3 m, ridge 2.8 m). The tables call the second height H2 without saying from where: it is read here as the rise over the eaves,
//     since for 12-단동-1 it is smaller than the eaves.
//   Houses of several spans (연동): 07-연동-1 and 10-연동-1 as surveyed in Jinju, spans of some 7.5 m, eaves 2.5 and 5 m, ridge 4.3 and 6.6 m, roof vents of about 1 m
//     (JAKO202006533661625).
//   Length: a house of 95 m by 6.2 m in Buyeo is a usual one (JAKO201509057414088).
// ESTIMATED: how common each type is, the gaps between houses, all of the glass houses (spans of 4 m, eaves of 5 m as houses of the Venlo type have).
export const SINGLE = [
  { name: '10-단동-10', w: 5.4, eaves: 1.2, rise: 1.4, quilt: true }, // the small old ones have their quilt outside, rolled up at the ridge by day
  { name: '07-단동-18', w: 7, eaves: 1.3, rise: 1.5 },
  { name: '12-단동-1', w: 7, eaves: 2, rise: 1.9 },
  { name: '10-단동-6', w: 7.6, eaves: 1.7, rise: 2 },
  { name: '10-단동-4', w: 8.2, eaves: 1.6, rise: 2.3 },
];
/** Share of each in the parks. Of all houses in use in 2013 half were narrower than 7 m (JAKO201307949875704) */
export const COMMON = [.36, .27, .15, .12, .1];
export const SPAN = 7.5;
export const MULTI = [{ name: '07-연동-1', eaves: 2.5, rise: 1.8 }, { name: '10-연동-1', eaves: 5, rise: 1.6 }];
export const GLASS = { span: 4, eaves: 5, rise: .8 };
/** Metres left between two single houses: snow slides down there, and it has to be carried away */
export const GAP = 1.5;
export const LANE = 3.5;     // metres of track between the ends of houses
export const LONGEST = 98;

/** The skin of a single house at its cross section, from the left eaves over the ridge to the right ones: [[v, y] ...], n points */
export function arch({ w, eaves, rise }, n = 7) {
  return Array.from({ length: n }, (_, i) => {
    const a = Math.PI * i / (n - 1);
    return [-w / 2 * Math.cos(a), eaves + rise * Math.sin(a) ** .8];
  });
}
