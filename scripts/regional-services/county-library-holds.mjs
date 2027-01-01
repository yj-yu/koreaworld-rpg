// Two former Yeongyang names at the pre-move address and two crossed
// Chilgok names. No address is geocoded. Never exchange book counts or
// turn a new address into a travel destination without a verified pin.
const reviewed = [
  ['경상북도교육청 영양도서관',188231,100414,'경북 영양군'],
  ['영양공공도서관',188231,100418,'경북 영양군'],
  ['북삼도서관',126282,165538,'경북 칠곡군'],
  ['석적도서관',120341,166847,'경북 칠곡군'],
];

export function countyLibraryHolds(rows, areas) {
  return reviewed.map(([name,x,z,district])=>{
    const hits = rows.filter(row=>row[0]===name && row[1]===x && row[2]===z &&
      row[3]==='library' && areas[row[4]]===district);
    if (hits.length!==1) throw Error('Review changed county library pin: '+name);
    return hits[0];
  });
}
