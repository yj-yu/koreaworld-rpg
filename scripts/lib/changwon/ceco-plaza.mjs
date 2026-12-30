// CECO plaza design on the game's 10 m grid. Each row begins with
// column and row from (148000,258000), then consecutive rises in dm
// relative to the unedited (148140,258280) cell inside the building.
// Shape the three landings with a sloping return to the existing grade.
// No changed triangle touches the carriageway or either tile margin.
// Only the detailed terrain needs this. The overview stays at its own level.
const rows=[
  [5,18,8,23,35,42,42],
  [5,19,19,16,17,25,35,52,31],
  [4,20,37,35,25,20,15,26,34,23,13,-8],
  [5,21,64,52,38,31,28,22,14,4,-9],
  [15,21,-39],
  [6,22,74,62,48,35,19,6,2,-9,-17,-30,-37,-39],
  [8,23,59,37,17,-2,2,1,-2,-10,-19,-32,-39,-45],
  [7,24,77,57,34,10,-2,-1,-1,1,3,-11,-22,-28,-31,-37,-25],
  [9,25,38,22,9],
  [13,25,-1,-2,2,-6,-11,-16,-19,-22,-9,-3,-3],
  [13,26,-1,-1,-4,-4,-4,-5,-5,-2,6,6,0,-5],
  [16,27,-5,-6,-8,-14,-6,6,8,6,-4],
  [18,28,-8,-17,-15,-5,6,1,-3],
  [20,29,-18,-13,-8,-7,-3],
  [23,30,-1,6],
];
const cell=(i,j)=>(j+2)*105+i+2;
const q=cell(14,28);
const cells=rows.flatMap(([i,j,...rises])=>rises.map((rise,k)=>[cell(i+k,j)-q,rise]));
export const plaza=[148,258,q,cells,1,[],[],null];
