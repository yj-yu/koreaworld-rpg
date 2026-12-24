#if NUM_HEMI_LIGHTS>0
reflectedLight.indirectDiffuse+=BRDF_Lambert(diffuseColor.rgb)*dot(hemisphereLights[0].skyColor,vec3(.8,1.1,.8))*clamp(-vR01N.y,0.,1.);
#endif
/* dry sheen */
{
  float graze=1.-clamp(dot(normalize(mat3(viewMatrix)*vR01N),normalize(vViewPosition)),0.,1.);
  float hide=.7*graze*graze*graze*clamp(stRoad,0.,1.)*(1.-coat)*(1.-max(max(uWet,uSnow),uNight));
  reflectedLight.directSpecular*=1.-hide;
  reflectedLight.indirectSpecular*=1.-hide;
}
/* rain film */
if(rdWater>.001){
  vec3 v=normalize(cameraPosition-vR01W);
  vec3 n=normalize(normal*mat3(viewMatrix));
  vec3 ray=reflect(-v,n);
  ray.y=max(.035,ray.y);
  vec3 sky=uSkyTint;
  #if defined(USE_ENVMAP) && defined(ENVMAP_TYPE_PMREM)
    sky=radiance;
  #endif
  float facade=uNight>.93?1.:wetBlock(ray,rdGloss,rdPud,rdFw);
  // At night retain the dark gaps between pools, including at shallow angles.
  float filmGrain=clamp(.77+1.64*stGrain-.81*roadScan.z+.29*rdPud,.34,1.08);
  // Keep the probe in scene-linear units through ACES. Near the horizon
  // rough lobes sample below the ground, so restore the skylight there.
  vec3 horizon=uSkyTint;
  #if NUM_HEMI_LIGHTS > 0
    horizon=mix(horizon,hemisphereLights[0].skyColor*.49,.45);
  #endif
  float horizonWeight=1.-S(.025,.54,ray.y);
  sky=mix(sky,max(sky,horizon),.68*horizonWeight);
  // At night a low reflected ray ends on the dark street and its fronts, not on the sky glow: standing water is dark between
  // the lamp streaks. .3 of the sky probe at the horizon is an estimate.
  vec3 ref=sky*mix(.16,1.,facade)*(.93+.19*stGrain)*(1.-.7*uNight*(1.-S(.2,.75,ray.y)));
  ref+=vec3(.11,.14,.17)*length(rdRing)*(1.-.76*uNight);
  if(uNight>.2&&rdWater>.15&&isWalk<.5&&uShopEdge[0].w>0.){
    float strength=S(.15,.33,rdWater)*(1.-S(22.,44.,length(vViewPosition)));
    if(strength>.001)ref+=wetShop(ray)*(.86*S(.2,.75,uNight)*strength);
  }
  // Local grain remains visible in the reflection as the view turns.
  float reflectance=uTrace>1.5?mix(filmGrain,1.,rdGloss*.64):1.;
  // Shallow wet tracks return a continuous strip of sky at grazing angles.
  // Keep the screen reflection and the fallback probe on the same mask.
  if(uTrace>1.5){
    float film=stRoad*(1.-coat)*S(.045,.48,rdFresnel);
    rdWater=mix(rdWater,max(rdWater,wetHere*(.52+.36*rdPud)*(1.-rdSn)),film*(1.-S(.08,.38,rdFw)));
  }
  float reflected=min(1.,rdWater*rdFresnel*reflectance);
  reflectedLight.directDiffuse*=1.-reflected;
  reflectedLight.indirectDiffuse*=1.-reflected;
  // The substrate is still visible through the film. Attenuate its
  // reflection on entry and exit instead of replacing it at full coverage.
  reflectedLight.indirectSpecular=reflectedLight.indirectSpecular*(1.-reflected)*(1.-reflected)+ref*reflected;
}

