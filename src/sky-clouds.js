// Three Sky의 산란식에서 x^1.5 = x * sqrt(x)를 쓰고 두 항의 공통 인자를 공유한다.
// t는 태양 고도로 정해지며 밤에는 기존 pow 뒤의 clamp와 같이 1이다.
const SCATTERING = /* glsl */ `
  vec3 source = vSunE * ((betaRTheta + betaMTheta) / (vBetaR + vBetaM));
  vec3 air = source * (1. - Fex);
  float t = clamp(1. - vSunDirection.y, 0., 1.);
  vec3 Lin = air * sqrt(air) * mix(vec3(1.), sqrt(source * Fex), t*t*t*t*t);`;

// 네 층 모두 같은 격자점에서 밀도의 기울기도 구한다. 조명용 추가 샘플 없이
// 구름의 위쪽과 해를 향한 비탈을 구분한다.
const NOISE = /* glsl */ `
  float noise(vec2 p, out vec2 slope) {
    vec2 i = floor(p), f = fract(p);
    vec2 u = f*f * (3. - 2. * f);
    vec2 x = fract((i.xx + vec2(0.,1.)) * .1031);
    vec2 y = fract((i.yy + vec2(0.,1.)) * .11369);
    vec4 t = x.xyxy * (y.xxyy + 32.33) + y.xxyy * (x.xyxy + 37.7);
    vec4 v = fract(t * (t + 11.)) - .5;
    vec2 dx = v.yw - v.xz;
    vec2 row = v.xz + dx * u.x;
    slope = 6. * f * (1. - f) * vec2(mix(dx.x,dx.y,u.y), row.y - row.x);
    return mix(row.x,row.y,u.y) * 1.5;
  }`;

// 한강 사진을 참고한 색과 거리감의 근사치. 반사와 화면에 같은 산란광을 쓴다.
const CLOUDS = /* glsl */ `
  float evolve = time * cloudSpeed * 300., cover = 0.;
  float h = max(0., direction.y), lit = step(0., vSunDirection.y);
  float forwardLobe = max(cosTheta, 0.);
  float sunward = forwardLobe * forwardLobe;
  // The sky stays blue until the sun is nearly down. The last light (blue-hour.mjs) takes over
  // below 7 degrees, so a palette that is grey by then left a dull hour before every sunset.
  float day = smoothstep(.02, .14, vSunDirection.y);
  vec3 cloudAir = vec3(0.);
  if (lit > 0.) {
    vec3 scatter = texColor - sundiscColor;
    float low = 1. / (1. + 5.5 * h);
    // 낮은 태양 쪽만 따뜻하게 남기고 반대편은 푸른 대기색으로 이어진다.
    float warm = sunward * sunward * sunward;
    vec3 haze = scatter / (1. + .65 * scatter);
    vec3 blue = vec3(.076,.186,.38) + vec3(.51,.61,.74) * low*low
      + vec3(.156,.24,.462) * haze;
    vec3 dusk = mix(vec3(.065,.133,.235), vec3(.305,.313,.33), low)
      + vec3(2.07,.377,-.225) * low*low * warm;
    float halo = .0082 / (1.00065 - forwardLobe);
    vec3 clearSky = mix(dusk,blue,day);
    cloudAir = mix(clearSky, haze, .34 + .42 * uOvc);
    vec3 sky = clearSky + halo * mix(vec3(1.,.416,.054), vec3(1.), day);
    texColor = mix(sky,haze,uOvc*uOvc) + sundiscColor;
  }
  if (h > .016 && cloudCoverage > 0.) {
    float elevation = mix(1., .1, cloudElevation);
    float freq = 2. + lit * 1.34;
    vec2 scale = mix(vec2(4.2,5.7), vec2(6.04), lit) * cloudScale;
    vec2 p = direction.xz * scale / ((h + .115 + .085 * lit) * elevation);
    p = (p + time * cloudSpeed) * 1000. + vec2(13.43, 8.18);
    float field = 0., weight = 1., base = 0.;
    vec2 slope = vec2(0.);
    const mat2 spin = mat2(.8,.6,-.6,.8);
    for (int i = 0; i < 4; i++) {
      // 지평선에서 잔무늬의 비중을 먼저 0으로 낮춘 뒤 해당 노이즈 계산을 생략한다.
      if (i >= 2) {
        if (uLowCloud) break;
        float cutoff = i == 2 ? .047 : .165;
        if (h <= cutoff) break;
        weight *= smoothstep(cutoff, cutoff * 1.6, h);
      }
      vec2 grad;
      float layer = noise(p, grad);
      if (i == 0) { base = layer; slope = grad; }
      // Rotate the slopes of the smaller billows back to sky space. The
      // last two matrices are the square and cube of spin. The weights
      // already fade out the finest two layers at the horizon.
      if (i == 1) slope += .69 * (grad * spin);
      if (i == 2) slope += 1.05 * weight * (grad * mat2(.28,.96,-.96,.28));
      if (i == 3) slope += 1.19 * weight * (grad * mat2(-.352,.936,-.936,-.352));
      field += layer * weight;
      weight *= .495;
      p = spin * p * freq + (evolve + layer * .32);
    }
    float depth = .45 * field + cloudCoverage - .445;
    float fade = smoothstep(.016, .108, h);
    if (lit > 0.) {
      // 먼 구름은 시선이 통과하는 거리가 길어 더 겹쳐 보인다.
      depth += .175 * (1. - smoothstep(.04,.32,h)) - .033 * (1. - day);
      float opacity = smoothstep(-.083, .074, depth * cloudDensity * 2.5) * fade;
      float rim = 1. - smoothstep(-.04, .16, depth);
      float side = dot(slope, direction.xz * (.62 + .6 * vSunDirection.y) - .68 * vSunDirection.xz);
      // Round off the highlights on steep edges. The low, thick cloud
      // base catches cooler sky light, the thin sunward rim more sunlight.
      side *= inversesqrt(1. + .37 * dot(slope,slope));
      float light = smoothstep(-.72,.84, .73 * side + .12 - 1.09 * depth - .21 * base);
      // Clouds: white at 15 degrees, cream at 7, full colour from 2.
      vec3 tint = mix(vec3(1.83,.97,.49), vec3(1.,1.,1.04), smoothstep(.04, .24, vSunDirection.y)) * (.72 + .28 * Fex);
      vec3 ambient = mix(vec3(.095,.108,.145), vec3(.20,.31,.53), day) * (1.1 - .46 * base);
      float veil = max(0., 2. * uOvc - 1.);
      float glow = (.038 + .0045 * vSunE) * (.475 + .152 * day + forwardLobe * .54)
        * (light + rim * (.02 + .45 * sunward)) + day * vSunE * (.00026 + .0036 * veil);
      // 태양 원반은 산란광보다 훨씬 밝아 단순 혼합하면 먹구름 속에서도 흰 점으로 남는다.
      if (sundisc > 0.) {
        float transmission = exp2(-105. * max(depth * fade, .22 * veil));
        texColor = (texColor - sundiscColor) + sundiscColor * transmission;
      }
      // 역광에서도 두꺼운 구름은 남기고 얇은 가장자리로 빛이 스며들게 한다.
      opacity *= 1. - (1. - veil) * smoothstep(.974, 1., forwardLobe) * (.28 + .56 * rim);
      cover = opacity;
      // Distant banks lose contrast in the air in front of them. Keep
      // the sun disc out of the haze contribution.
      float airPath = (1. - smoothstep(.04,.38,h)) * (.43 - .18 * uOvc);
      vec3 cloudLight = mix(ambient + tint * glow, cloudAir, airPath);
      texColor = mix(texColor, cloudLight, opacity * (.96 - .24 * uOvc));
    } else {
      float amount = cover = smoothstep(-.13,.08, depth) * fade;
      texColor *= 1. - .82 * amount;
      texColor += uCitySkyglow * amount * mix(vec3(.060,.056,.058),vec3(.119,.083,.068),uOvc);
    }
  }`;

// Used by the source build and the offline Three shader pack. Leave the
// tone-mapping hook for the active weather, skyglow and sunset code.
export function cloudSky(fragment) {
  const layer = /if\s*\(\s*direction\.y\s*>\s*0\.0\s*&&\s*cloudCoverage\b[\s\S]*?}\s*(?=gl_FragColor)/;
  const noise = /vec2\s+gradient\s*\([^)]*\)\s*\{[\s\S]*?(?=const\s+float\s+pi\s*=)/;
  if (!layer.test(fragment) || !noise.test(fragment)) throw new Error('Three Sky cloud layer changed');
  return 'uniform float uCitySkyglow,uHa,uOvc;uniform bool uLowCloud;uniform float uAirK;uniform vec3 uAir;\n' + fragment
    .replace(layer, CLOUDS + '\n')
    .replace(noise, NOISE)
    // Three is also patched after GLSL minification, with optional whitespace.
    .replace(/vec3\s+Lin\s*=\s*pow\([^;]+;\s*Lin\s*\*=\s*mix\([^;]+;/, SCATTERING)
    .replace(/cos\(\s*zenithAngle\s*\)/, 'max(0., direction.y)')
    .replace(/pow\(\s*(cosTheta|g)\s*,\s*2\.0\s*\)/g, '$1 * $1')
    .replace(/float\s+inverse\s*=\s*1\.0\s*\/\s*pow\(([^,;]+),\s*1\.5\s*\);/,
      'float d = $1; float inverse = inversesqrt(d) / d;');
}

// Sample the sky at the sun direction once for the whole scene. This mirrors
// the daylight branch of CLOUDS, without the high-frequency rim lighting.
// CPU evaluation avoids a shadow texture, framebuffer readback or extra pass.
const fract = v => v - Math.floor(v);
const mix = (a, b, t) => a + (b - a) * t;
const ease = x => x * x * (3 - 2 * x);
const smooth = (a, b, x) => ease(Math.min(1, Math.max(0, (x - a) / (b - a))));
function cloudCell(i, j) {
  const x = fract(i * .1031), y = fract(j * .11369);
  const t = x * (y + 32.33) + y * (x + 37.7);
  return fract(t * (t + 11)) - .5;
}

export function sunCloud(u) {
  const dir = u.sunPosition.value, h = dir.y;
  if (h <= .016 || !u.cloudCoverage?.value) return 0;
  const time = u.time.value * u.cloudSpeed.value;
  const scale = 6040 * u.cloudScale.value / ((h + .2) * (1 - .9 * u.cloudElevation.value));
  let x = dir.x * scale + time * 1000 + 13.43, y = dir.z * scale + time * 1000 + 8.18;
  let field = 0, weight = 1;
  for (let i = 0, layers = u.uLowCloud?.value ? 2 : 4; i < layers; i++) {
    if (i >= 2) {
      const cutoff = i === 2 ? .047 : .165;
      weight *= smooth(cutoff, cutoff * 1.6, h);
    }
    const a = Math.floor(x), b = Math.floor(y), t = ease(x - a);
    const layer = 1.5 * mix(mix(cloudCell(a, b), cloudCell(a + 1, b), t),
      mix(cloudCell(a, b + 1), cloudCell(a + 1, b + 1), t), ease(y - b));
    field += layer * weight;
    weight *= .495;
    const shift = time * 300 + layer * .32;
    const next = (.8 * x - .6 * y) * 3.34 + shift;
    y = (.6 * x + .8 * y) * 3.34 + shift;
    x = next;
  }
  const depth = .45 * field + u.cloudCoverage.value - .445
    + .175 * (1 - smooth(.04, .32, h)) - .033 * (1 - smooth(.12, .39, h));
  return smooth(-.083, .074, depth * u.cloudDensity.value * 2.5) * smooth(.016, .108, h);
}
