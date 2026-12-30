// Offline only. A service group can be far from its anchor, especially when
// bus stop names identify a stand-alone monument or machine rental.
import { encodeTowns } from '../../../public/countryside/town/places.js';
import { boundaryTowns } from './town-boundaries.mjs';

const independent = new Set(['march', 'memorial', 'rental']);

export function labelServices(towns, registry, locate = boundaryTowns()) {
  // Use the exact rounded coordinates the player sees. Keep the anchor name
  // if a group straddles a boundary or the two sources disagree on spelling.
  const packed = encodeTowns(towns);
  return towns.map((group, index) => {
    const [name, x, z, steps] = packed[index];
    const candidate = locate(x, z);
    if (!candidate || candidate === name || !registry.has(candidate)) return group;
    if (!/[읍면]$/.test(candidate) && !group.places.every(p => independent.has(p.role))) return group;
    for (let i = 0; i < steps.length; i += 3) {
      if (locate(x + steps[i], z + steps[i + 1]) !== candidate) return group;
    }
    return { ...group, name: candidate };
  });
}
