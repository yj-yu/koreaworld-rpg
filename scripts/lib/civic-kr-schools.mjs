import { serviceGaps } from './civic-kr-gaps.mjs';

// Use the local civic-work radius to target gaps. All candidates are compared
// with the original schools, so a new campus never masks a second missing one.
export const SCHOOL_GAP_M = 1500;
// A second pass fills shorter gaps (one 500 m chunk in distance). This
// is a conservative matching tolerance, not a change to travel limits.
export const SCHOOL_INFILL_M = 500;

export function schoolGaps(points, schools, keep = () => true, radius = SCHOOL_GAP_M) {
  return serviceGaps(points, schools, keep, radius, 'school');
}
