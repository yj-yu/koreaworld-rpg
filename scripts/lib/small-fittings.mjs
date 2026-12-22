// Keys of public/data/seoul-community-props.json (rooftop-props-meta.json ck) that scripts/place-small-fittings.mjs decides about.
// REMOVED: nothing in the map data these could belong to, so no place. PLACED: stand with a wall line, roof, bay, hydrant, rack or tree.
export const REMOVED = ['b', 'U', 'E', 'V', 'X', 'I', 'Q', 'N', 'Y', 'J', 'D6', 'G7', 'T8', 'M8', 'B9', 'N1', 'H1', 'R1', 'C2'];
export const PLACED = ['z', 'F', 'A', 'Z', 'G8', 'S8', 'S2', 'K', 'H', 'P', 'W', 'C8', 'T6', 'M7', 'L8', 'R8', 'H9', 'T9', 'G9'];
// baked slot each one stands beside or inside: bakes must not clear that partner away
export const PARTNER = { z: 22, M7: 11, P: 149, W: 149, C8: 149 };
// on a wall or roof above the street, or round a tree: no baked row has to give way
export const ALOFT = new Set(['L8', 'R8', 'H9', 'T9', 'G9']);
