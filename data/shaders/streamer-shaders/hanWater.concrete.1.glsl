
vec2 castSize=fwidth(vCast.xy);
if(vCast.z>1.5){
  // Horizontal caps need two plan coordinates. A wall projection collapses
  // on an upward normal and used to leave a glowing white rectangle.
  vec2 top=vCast.xy;
  float fade=1.-smoothstep(.035,.21,max(castSize.x,castSize.y));
  float grain=castNoise(top*6.)-.5, wear=castNoise(top*.86)-.5;
  float grit=castHash(floor(top*107.))-.5;
  vec2 line=abs(fract(top/1.8+.5)-.5)*1.8;
  float seam=1.-smoothstep(.004,.017+max(castSize.x,castSize.y),min(line.x,line.y));
  diffuseColor.rgb*=vec3(.36,.35,.32)*(.97+fade*(.26*grain+.38*wear-.1*seam+.19*grit));
}else if(vCast.z>.5){
  vec2 m=vCast.xy-vec2(0.,riverLevel);
  float px=max(.001,max(castSize.x,castSize.y));
  float close=1.-smoothstep(.07,.32,px);
  vec2 cell=m/vec2(1.8,1.14);
  float stain=castNoise(m*vec2(4.7,.53)), runoff=castNoise(m*vec2(12.,.63));
  float mottling=castNoise(m*2.3)*.17+.14*stain+.09*runoff;
  vec2 seam=abs(fract(cell+.5)-.5)*vec2(1.8,1.14);
  float joint=1.-smoothstep(.002,.009+px,min(seam.x,seam.y));
  float hole=length((fract(cell*vec2(2.,2.))-.5)*vec2(.90,.57));
  float ties=(1.-smoothstep(.012,.023+px,hole))*(1.-smoothstep(.02,.06,px));
  float grit=(castHash(floor(m*144.))-.5)*(1.-smoothstep(.004,.022,px));
  float waterline=m.y;
  if(close>0. && m.y<1.2){
    // Run-up on the exposed face. The actual river level and the deck
    // geometry stay fixed. Slightly lag the darker retreating water mark.
    float t=riverClock.x;
    float surge=.5+.5*sin(2.6*m.x-2.9*t+2.4*stain);
    float crossWave=.5+.5*sin(5.4*m.x+4.5*t+runoff);
    waterline-=close*(.018+.063*surge+.049*crossWave+.032*(runoff-.5));
  }
  float wet=1.-smoothstep(.045,.46,waterline-.18*stain-.15*runoff);
  float tide=1.-smoothstep(.02,.08,abs(m.y-.41-.094*stain));
  vec3 tone=vec3(.79,.78,.73)*(.58+close*(mottling-.20+.16*grit
       +.08*(castHash(floor(cell))-.5)-.105*joint-.23*ties));
  float moss=smoothstep(.39,.86,runoff*.38+stain*.62)*wet;
  diffuseColor.rgb*=tone*mix(vec3(1.),vec3(.37,.44,.36),wet)*(1.-tide*.24-.29*moss);
  if(close>.0 && m.y<.35){
    float froth=castNoise(m*vec2(34.,54.)-vec2(riverClock.x*1.7,0.));
    float swash=waterline+.046*(froth-.5);
    float rim=1.-smoothstep(.0,.029+px,abs(swash));
    vec3 film=vec3(.006,.013,.016)*(.38+1.37*froth);
    float crest=smoothstep(.39,.79,.73*froth+.27*runoff);
    diffuseColor.rgb=mix(diffuseColor.rgb,film,close*(1.-smoothstep(-.038,.028+px,swash)));
    diffuseColor.rgb+=vec3(.049,.070,.071)*close*rim*crest;
  }
}

