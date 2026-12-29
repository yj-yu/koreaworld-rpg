// Cross sections of the canals, in metres.
// Source: bench flumes of KS F 4010 are made as medium 800 and large 1200 pieces among others (JAKO202330366550843). ESTIMATED: walls, depth, height over the ground.
//   rim: height of the rim over the highest ground beside it; deep: from the rim to the floor. The ground of the game cannot be dug, so all of the channel that is to
//   be seen lies over it.
export const LATERAL = { inner: .6, half: .73, rim: .44, deep: .37, shell: 0 };
export const RAISED = { inner: .4, half: .48, rim: .82, deep: .42, shell: .52 };

export const sectionOf = raised => (raised ? RAISED : LATERAL);
/** Metres between the edge of the farm road and the wall */
export const VERGE = .8;
