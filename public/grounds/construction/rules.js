// Sizes and rules of a Korean building site, shared by the bake and the shapes.
//   Hoarding: Enforcement Rule of the Clean Air Conservation Act (대기환경보전법 시행규칙), table 14: 1.8 m at least round a building site, 3 m where homes or shops
//     stand within 50 m of its edge. Two sites side by side need none between them.
//   Nets: Rules on Occupational Safety and Health Standards (산업안전보건기준에 관한 규칙), article 14: one within every 10 m of height, 2 m out at least,
//     20 to 30 degrees from level. Article 13: the upper rail stands 90 cm at least above the floor, with a rail half way.
//   Lights: masts and other pointed frames of 60 m and more carry obstacle lights, red at night (Airport Facilities Act 공항시설법 and its notices).
//   Distance between blocks of flats: Enforcement Decree of the Building Act (건축법 시행령), article 86: half the height at least in front of living rooms.
// ESTIMATED: heights of storeys, how far cranes stand above the work, their jibs, and everything else here.
export const HOARDING = { low: 1.8, high: 3, near: 50 };
export const NET = { every: 10, out: 2.2, rise: 1 }; // 1 m up in 2.2 m: 24 degrees
export const RAIL = { top: 1.1, middle: .55 };
export const LIT = 60;
export const APART = .5;

export const STOREY = { tower: 2.9, frame: 3.9 };
/** Storeys from which a building gets a tower crane */
export const CRANED = 6;

/** Metres from the ground to the slab that is made now */
export const standing = ({ kind, built }) => built * STOREY[kind];

/** Types of tower crane: a level jib under a peak with ties, as on most estates, or a luffing jib that is raised between other buildings */
export const LEVEL = 0;
export const LUFFING = 1;

/** Metres to the foot of the jib: clear of the work by the load, its slings and the men below. turn: neighbours stand one above the other */
export const craneHeight = (work, turn = 0) => Math.round(Math.max(30, work + 13) + 7 * turn);
