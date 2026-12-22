
float castRough=.94;
if(vCast.z>.5){
  // Kinds and faces are written by src/han-parts.js: 1 pier concrete, 2 deck concrete,
  // 3 painted steel, plus 8 on horizontal faces. The fraction runs from the top edge down.
  bool plan=vCast.z>8.;
  float kind=plan ? vCast.z-8. : vCast.z, t=fract(kind);
  vec2 at=vCast.xy, wide=fwidth(at);
  float px=max(.001,max(wide.x,wide.y));
  float close=1.-smoothstep(.07,.32,px), mid=1.-smoothstep(.3,1.6,px);
  float cloud=castNoise(at*.21)-.5, grain=castNoise(at*2.3)-.5;
  float grit=(castHash(floor(at*144.))-.5)*(1.-smoothstep(.004,.022,px));
  vec3 base=vColor.rgb;
  if(kind<2.){
    // Cast concrete. Lifts of 1.8 m and boards of 1.14 m are estimates.
    vec3 tone=vec3(.60,.605,.585);
    vec2 cell=at/vec2(1.8,1.14), edge=abs(fract(cell+.5)-.5)*vec2(1.8,1.14);
    float joint=castLine(min(edge.x,edge.y),.006,px);
    float lift=castHash(floor(cell))-.5;
    base*=tone*(.95+.22*cloud+close*(.18*grain+.10*lift+.2*grit)-.3*joint*mid);
    if(!plan){
      vec2 m=vec2(at.x,at.y-riverLevel);
      float stain=castNoise(m*vec2(1.7,.21)), runoff=castNoise(m*vec2(3.3,.24)+stain);
      float hole=length((fract(cell*2.)-.5)*vec2(.90,.57));
      base*=1.-.3*close*(1.-smoothstep(.012,.023+px,hole))*(1.-smoothstep(.02,.06,px));
      // Soot and rainwater run down from the cap. Lime leaves paler tracks.
      float drip=smoothstep(.5,.95,.6*runoff+.5*stain);
      base*=1.-(.36*drip*mid+.08)*(1.-.75*t);
      base+=vec3(.035,.035,.032)*mid*smoothstep(.74,.97,castNoise(m*vec2(1.9,.11)+31.));
      // Flood level band, algae and the wet skirt above the water.
      float high=m.y-.34*stain-.12*runoff-.05*grain;
      base*=mix(vec3(1.),vec3(.74,.71,.63),1.-smoothstep(.45,1.5,high));
      float algae=(1.-smoothstep(.04,.50,high))*(.65+.35*runoff);
      base=mix(base,base*vec3(.42,.47,.33),algae);
      float level=m.y;
      if(close>0. && m.y<1.2){
        // Run-up on the exposed face. The river level itself stays fixed.
        float w=riverClock.x;
        level-=close*(.018+.063*(.5+.5*sin(2.6*m.x-2.9*w+2.4*stain))
          +.049*(.5+.5*sin(5.4*m.x+4.5*w+runoff))+.032*(runoff-.5));
      }
      float wet=1.-smoothstep(.03,.24,level-.1*runoff);
      base*=mix(1.,.42,wet);
      castRough=mix(.93,.32,wet);
      if(close>0. && m.y<.35){
        float froth=castNoise(m*vec2(34.,54.)-vec2(riverClock.x*1.7,0.));
        float swash=level+.046*(froth-.5);
        float rim=1.-smoothstep(.0,.029+px,abs(swash));
        vec3 film=vec3(.006,.013,.016)*(.38+1.37*froth);
        base=mix(base,film,close*(1.-smoothstep(-.038,.028+px,swash)));
        base+=vec3(.049,.070,.071)*close*rim*smoothstep(.39,.79,.73*froth+.27*runoff);
      }
    }
  }else if(kind<3.){
    // Slab edges, parapets and soffits. A joint every 10 m, drips under it.
    vec3 tone=vec3(.63,.635,.62);
    float bay=abs(fract(at.x/10.+.5)-.5)*10.;
    float runoff=castNoise(vec2(at.x*1.7,at.y*.25)), stain=castNoise(vec2(at.x*.55,3.7));
    base*=tone*(.96+.2*cloud+close*(.16*grain+.2*grit));
    base*=1.-.45*castLine(bay,.02,px);
    float drip=smoothstep(.45,.85,.55*runoff+.4*stain+.35*exp(-bay*2.2));
    base*=1.-(plan ? .14 : .34)*drip*mid;
    if(plan) base*=1.-.18*close*castLine(abs(fract(at.x/2.4)-.5)*2.4,.012,px);
  }else{
    // Painted plate: stiffeners every 2.5 m, a bolted splice every 15 m, chalked paint,
    // soot under the slab and rust where water stands.
    float bay=(fract(at.x/2.5)-.5)*2.5, seam=abs(fract(at.x/15.)-.5)*15.;
    float streak=castNoise(vec2(at.x*1.9,at.y*.3)), fade=castNoise(vec2(at.x*.17,at.y*.5+7.));
    base*=.9+.24*(fade-.5)+.1*cloud+close*.06*grain;
    if(!plan){
      base*=1.-mid*.42*castLine(abs(bay-.06),.05,px)+mid*.16*castLine(abs(bay+.05),.03,px);
      base*=1.-.2*mid*smoothstep(.5,.95,streak)*(1.-t);
      base*=1.-.3*(1.-smoothstep(.0,.28,t));
    }
    float plate=1.-smoothstep(.34,.36+px,seam);
    base*=1.-.12*plate*mid;
    vec2 bolt=fract(vec2(at.x,at.y)/.13)-.5;
    base*=1.+.35*plate*(1.-smoothstep(.01,.03,px))*(.5-smoothstep(.12,.3,length(bolt)));
    float rust=smoothstep(.68,1.,castNoise(at*vec2(1.3,2.9)+11.)*.45+streak*.25+.12*grain
      +.3*exp(-seam*1.6)+(plan ? 0. : .16*smoothstep(.6,.9,t)));
    base=mix(base,vec3(.135,.058,.026)*(.7+.6*streak),.5*rust*mid);
    castRough=mix(.46+.16*fade,.9,rust);
  }
  diffuseColor.rgb=base;
  // Street lamps and the water throw a little light back at night. Estimated.
  totalEmissiveRadiance+=base*vec3(1.,.83,.6)*.075*riverClock.z;
}

