import { hallMaterials } from '../mesh.js';

// Integrated into the solid pass. Project a blurred image of the vaulted
// skylight onto the polished floor, interrupted by the two bridges.
const finish = `
  float side = abs(vPos.x), depth = -vPos.z;
  float level = mod(vPos.y + .015, 6.);
  bool gallery = side > 18.16 && depth > 22.;
  bool quiet = gallery && vPos.x > 0. && depth > 22. && depth < 44. && vPos.y >= 5.995 && vPos.y < 11.9;
  float vault = 1. - smoothstep(5., 13., side);
  float bridge = min(abs(depth - 63.5) - 2.5, abs(depth - 119.5) - 4.5);
  float lamp = abs(fract(depth / 4.) - .5) * 4.;
  float pool = exp(-lamp * lamp * .9);
  float seam = max(.002, min(.08, fwidth(vPos.y)));
  if (vKind < 9.5 || vKind > 10.5) {
    if (gallery) {
      float z = min(abs(depth - 27.), min(abs(depth - 51.), min(abs(depth - 85.), abs(depth - 108.))));
      float door = exp(-.034*z*z) * (1.-smoothstep(18.,24.,side));
      col *= .39 + .38 * pool + door * .65;
      if (vKind > 2.5 && vKind < 9.5) col *= 1.84;
      if (!quiet) {
        // Soft reflected light inside the cases, with an oblique key so
        // shallow carving and glaze relief read even away from a ceiling spot.
        float key = max(0.,dot(n,normalize(vec3(-sign(vPos.x)*.58,.67,.45))));
        float vitrine = smoothstep(22.6,24.,side) * smoothstep(.22,.9,level) * (1.-smoothstep(2.4,3.45,level));
        col *= mix(.74 + key * .47, 1.08 + .71 * key, vitrine);
        col += vCol * (.14 + .15 * key) * vitrine;
        if (vKind > 8.5 && vKind < 9.5) {
          vec3 strip = normalize(vec3(-sign(vPos.x)*.74,.61,-.29));
          col += vec3(.54,.52,.47) * pow(max(0., dot(r,strip)),74.);
        }
        if (side > 28.58 && abs(n.x) > .9) {
          float wallLamp = abs(fract(depth / 2.6) - .5);
          float cone = exp(-wallLamp * wallLamp * (5. + level * level)) * smoothstep(.3,3.8,level);
          col += vec3(.146,.114,.077) * cone * (1.-smoothstep(4.1,5.12,level));
        }
        if (level < .04) col *= .51 + .49 * smoothstep(18.2,19.5,side) * (1.-smoothstep(27.,28.8,side));
      }
      if (quiet) {
        vec2 q = vec2(abs(vPos.x - 24.3) - 1.5, depth - 38.);
        float spot = exp(-.88 * dot(q,q));
        if (vKind > 4.5 && vKind < 7.5) {
          col = col * vec3(1.08,.96,.74) + vec3(.47,.31,.11) * pow(max(0.,dot(n,normalize(vec3(-.5,.8,.54)))),3.);
        } else {
          col *= vec3(.26,.18,.135) * (.26 + .36 * smoothstep(23.,38.,depth) + .38 * spot);
          float wash = exp(-.026 * pow(abs(vPos.x - 24.),2.) - .29 * level) * smoothstep(32.,43.,depth);
          float clay = grain(vPos * vec3(2.,15.,2.)) + grain(vPos * 35.);
          if (abs(n.y) < .4) col += vec3(.34,.162,.061) * wash * (.73 + .25 * clay);
          if (level < .48 && depth > 36.7 && depth < 39.3 && abs(vPos.x-24.3)<3.4) {
            float base = smoothstep(.15,.35,length(q));
            col += vec3(.34,.166,.073) * (.15 + .85 * spot) * (.35 + .65 * max(0.,n.y)) * (.28 + .72 * base);
          } else if (n.y > .8 && level < .03) col += vec3(.089,.047,.02)*smoothstep(27.,40.,depth);
        }
      }
    } else {
      float under = (.46 + .1 * pool + .1 * smoothstep(9., 16., vPos.y));
      float sun = mix(under, 1.27, vault * (.43 + .57 * smoothstep(-2., 2.8, bridge)));
      float entry = (1. - smoothstep(.0, 32., depth)) * .44;
      col *= (sun + entry) * mix(vec3(1.,.895,.786),vec3(.948,.99,1.),vault);
      if (abs(n.y) < .45 && vKind < .5) {
        float line = abs(fract(vPos.y * 1.25) - .5);
        float joint = 1. - smoothstep(.002, .005 + seam, line);
        col *= 1. - .25 * joint * min(1.,.012/seam);
        col *= .68 + .32 * smoothstep(.0, .55, level);
        col *= .75 + .25 * smoothstep(.0, .81, abs(level - 5.5));
      }
      if (vKind > 10.5 && n.y > .9) {
        // Skylight spill, with the projected grid softened away from the glass.
        vec2 pane = vec2(vPos.x - depth * .075 + 1.2, depth + vPos.x * .075);
        vec2 grid = abs(fract(pane / vec2(1.08,2.) + .5) - .5);
        float beam = smoothstep(.005,.158,grid.x) * smoothstep(.01,.091,grid.y);
        float windowLight = (1. - smoothstep(4.3,7.7,abs(vPos.x - 1.4))) * smoothstep(-.25,3.,bridge);
        col *= vec3(.63,.67,.71) + vec3(.39,.40,.42) * windowLight * (.29 + .71 * beam);
        float perimeter = min(abs(side - 4.8), abs(side - 5.05));
        col *= .74 + .26 * smoothstep(.06,.09,perimeter);
        float t = (19. - vPos.y) / max(.035,r.y);
        vec2 hit = vPos.xz + t * r.xz;
        float image = (1. - smoothstep(4.,12.,abs(hit.x))) * smoothstep(-130.,-116.,hit.y) * (1.-smoothstep(-5.,8.,hit.y));
        image *= .55 + .45 * smoothstep(-1.,3.,bridge);
        float glint = .6 + .4 * smoothstep(.0,.4,abs(fract(hit.y / 6.) - .5));
        col += vec3(.39,.51,.66) * image * glint * (.27 + edge * 1.35);
        float endLight = 1.-smoothstep(2.,10.,abs(vPos.x));
        col += vec3(.23,.26,.29) * endLight * edge * smoothstep(80.,110.,depth);
        col *= .63 + .37 * smoothstep(.1, 1.6, 18.-side);
        if (vPos.y < .1) {
          float foot = max(abs(depth - 103.), side) - 3.65;
          float column = length(vec2(min(abs(side-5.1),abs(side-7.8)), depth-21.));
          float desk = max(abs(depth-11.)-.72,abs(side-5.8)-2.17);
          float seat = max(abs(side-6.3)-.34,min(abs(depth-38.),abs(depth-78.))-1.54);
          col *= .46 + .54*smoothstep(.0,1.45,min(seat,min(foot,min(column-.35,desk))));
        }
      }
      if (vKind > 1.5 && vKind < 2.5 && depth > 99. && depth < 107.) {
        col *= .66 + .44 * max(0.,dot(n,normalize(vec3(-.74,.75,.65)))) + .17 * n.y;
        col *= .74 + .26 * grain(vPos * 4.);
        col += vec3(.06,.055,.042) * grain(vPos * 34.);
      }
    }
  }
`;
export function materials(T) {
  return hallMaterials(T, finish);
}
