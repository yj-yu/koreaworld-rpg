// The patterns of the wild coats, drawn over the plain colour of a corner in the fragment shader. p: the place on the resting body in metres, so a pattern
// moves with the animal. look.x: the pattern, see STRIPES to SPOTS in coats.js, look.y: a number of its own for every animal.
export const PELTS = `
vec3 anPelt(vec3 c, vec3 p, vec2 look, float fine) {
  vec3 black = vec3(.012, .01, .009); float own = look.y * 60.; float n = anN(p * vec3(4., 5., 4.) + own);
  if (look.x > 6.5) return mix(c, vec3(.72, .68, .58), .85 * smoothstep(.64, .69, anN(p * 15. + own)) * smoothstep(.55, .62, p.y) * smoothstep(1., .95, p.y)); // dapples of a deer
  if (look.x > 5.5) return mix(c, black * 3., .8 * smoothstep(.6, .66, anN(p * 11. + own)) * smoothstep(.2, .3, p.y));
  if (look.x > 4.5) { // a net of pale lines, wider apart on the body than on the legs
    float line = abs(anN(p * vec3(4.4, 3.8, 4.4) + own) - .5); float field = smoothstep(.03, .06, line);
    return mix(vec3(.78, .62, .38), c, mix(.75, field, max(fine, .35)) * smoothstep(.5, .9, p.y));
  }
  // bands stand across the body and round the legs
  float leg = 1. - smoothstep(.5, .78, p.y);
  if (look.x > 3.5) {
    float band = sin(mix(p.z * 38. + p.y * 9., p.y * 62., leg) + n * 3.4);
    return mix(c, black, smoothstep(-.12, .22, band) * mix(.7, 1., fine));
  }
  float band = sin(mix(p.z * 34. + p.y * 5., p.y * 52., leg) + n * 7.) - .35 * anN(p * 9. + own);
  float bright = smoothstep(.55, .75, min(c.g, c.b) * 1.3); // the white belly and chin of a tiger keep free of most of them
  return mix(c, black, smoothstep(.42, .62, band) * (1. - .6 * bright) * mix(.75, 1., fine));
}
`;
