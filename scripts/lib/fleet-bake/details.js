// Data tables for the vehicle builders, from fleet-details.json.
export const fleetExtra = { profiles: {} };
export function setFleetDetails(m) {
  if (m?._profiles) Object.assign(fleetExtra.profiles, m._profiles);
}
