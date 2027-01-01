// Materials on the two floors and the planted bed. Coordinates
// follow the island frame, so the seams meet across slab boundaries.
function finish(material, paving) {
  const { levels, lower, top } = paving;
  material.customProgramCacheKey = () => 'nodeul-paving-3';
  material.onBeforeCompile = shader => {
    Object.assign(shader.uniforms, {
      yardFrame: { value: levels }, yardLower: { value: lower }, yardTop: { value: top },
      yardShrub: { value: paving.shrub }
    });
    const vertex = 'varying vec4 vPaving;\n';
    shader.vertexShader = vertex + `
      uniform vec3 yardFrame;
      uniform int yardShrub;
      uniform ivec4 yardLower;
      uniform ivec4 yardTop;
    ` + shader.vertexShader.replace('#include <begin_vertex>', `
      #include <begin_vertex>
      float finish = 0.;
      if (gl_VertexID >= yardLower.x && gl_VertexID < yardLower.y) finish = 1.;
      if (gl_VertexID >= yardLower.z && gl_VertexID < yardLower.w) finish = gl_VertexID < yardShrub ? 4. : 5.;
      if (gl_VertexID >= yardTop.x && gl_VertexID < yardTop.y && position.y >= yardFrame.z)
        finish = gl_VertexID >= yardTop.z && gl_VertexID < yardTop.w ? 3. : 2.;
      vPaving = vec4(dot(position.xz, yardFrame.xy), dot(position.zx, yardFrame.xy * vec2(1.,-1.)), position.y, finish);
    `);
    shader.fragmentShader = vertex + `
      float yardTone(vec3 cell) {
        vec3 seed = fract(cell * vec3(.1031,.1030,.0973));
        seed += dot(seed, seed.yzx + 33.33);
        return fract((seed.x + seed.y)*seed.z);
      }
    ` + shader.fragmentShader.replace('#include <color_fragment>', `
      #include <color_fragment>
      // Keep the width in metres constant through a turn. The sum of
      // the two axis widths grows by up to 41 percent on a diagonal.
      vec3 dx = dFdx(vPaving.xyz), dy = dFdy(vPaving.xyz);
      vec3 pixel = sqrt(dx*dx + dy*dy);
      vec2 foot = max(pixel.xy, vec2(.0001));
      if (vPaving.w > 3.5) {
        // A second projection onto the side of a shrub makes stripes
        // where the two meet. Sample one volume around the plant.
        bool bush = vPaving.w > 4.5;
        vec3 p = vPaving.xyz;
        p -= dot(p,vec3(2./3.)); // rotate grid away from the edges
        // Offset neighbouring leaves in three dimensions. Otherwise
        // the highlights fall on a regular grid across the crown.
        vec3 q = p * (bush ? vec3(17.,13.,26.) : vec3(43.));
        vec3 bend = abs(fract(q.zxy*.27)-.5);
        q += bend * (1.8 - 3.2*bend.yzx);
        float fleck = yardTone(floor(q));
        float clump = yardTone(floor(p*6. + bend));
        vec3 next = q.yzx + vec3(.44,.27,.59) + bend;
        float light = yardTone(floor(next));
        vec3 tip = fract(q) - .5 + (fleck-.5)*vec3(.30,-.36,.31);
        vec3 bud = fract(next) - .5;
        float leaf = 1.-smoothstep(.04,.26,dot(tip,tip));
        float small = 1.-smoothstep(.015,.23,dot(bud,bud));
        float k = .32 + .4*clump + .27*fleck + leaf*(.19+.69*fleck) + small*(.24+.95*light);
        float size = max(max(pixel.x,pixel.y),pixel.z) * (bush ? 1. : 2.);
        diffuseColor.rgb *= mix(k, .94, smoothstep(.011,.055,size));
      } else if (vPaving.w > .5) {
        bool deck = vPaving.w > 2.5;
        vec2 size = deck ? vec2(2.4,.145) : vec2(.345,.1725);
        vec2 run = deck ? vPaving.xy + vec2(38.,-13.28) : vPaving.xy + vec2(48.3,-16.);
        vec2 p = run / size;
        p.x += mod(floor(p.y), 2.) * .5;
        vec2 cell = floor(p);
        // The fraction of the pixel covered by a joint, then a fade
        // before an entire row of bricks fits in a single pixel.
        vec2 distanceToEdge = abs(fract(p + .5) - .5) * size;
        float width = deck ? .006 : .008;
        vec2 band = clamp(.5*(foot + width) - distanceToEdge, vec2(0.), min(foot,vec2(width))) / foot;
        float edge = max(band.x,band.y);
        if (!deck && vPaving.w>1.5) {
          vec2 joint = abs(fract(run / 3.45 + .5) - .5) * 3.45;
          vec2 rim = clamp(.5*(foot + .017) - joint, vec2(0.), min(foot,vec2(.017))) / foot;
          edge = max(edge,max(rim.x,rim.y));
        }
        float tone = yardTone(vec3(cell, 1.)) - .5;
        float fade = 1. - smoothstep(.25,.83,max(foot.x / size.x,foot.y / size.y));
        float tint = (deck ? .76 : .80) + .17*tone;
        if (deck) {
          float grain = abs(fract(p.y*7. + tone + .25*abs(fract(p.x*2.)-.5))-.5);
          tint += (grain-.25) * .24 * (1.-smoothstep(.004,.017,foot.y));
        }
        // Match the mean of the lit tiles and joints as the detail fades.
        diffuseColor.rgb *= mix(deck ? .737 : .76, tint * (1.-.67*edge), fade);
      }
    `).replace('#include <normal_fragment_begin>', `
      #include <normal_fragment_begin>
      // Thin blades share the same sky light on the underside.
      if (vPaving.w>4.5 && !gl_FrontFacing) normal = -normal;
    `);
  };
}
export function courtyard(THREE, scene, site, data, draw) {
  return draw(THREE, scene, site, data, null, finish);
}
