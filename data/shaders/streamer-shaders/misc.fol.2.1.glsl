
reflectedLight.indirectDiffuse+=diffuseColor.rgb*vec3(.09,.13,.06)*(1.-uNight*.85);
#if NUM_DIR_LIGHTS > 0
// Thin-leaf transmission is strongest through the tips facing the viewer.
// Crown normals are smoothed outwards, so face them towards the eye only
// for evaluating transmission. Preserve the diffuse term on the front.
vec3 eye=normalize(vViewPosition),lightDir=directionalLights[0].direction;
vec3 leafNormal=normal*mix(-1.,1.,step(0.,dot(normal,eye)));
float thin=smoothstep(.002,.032,diffuseColor.g-diffuseColor.b)*(1.-uNight);
float vein=clamp(diffuseColor.g*5.5+.45*(1.-min(diffuseColor.a,1.)),0.,1.);
float incidence=clamp(.32-.68*dot(leafNormal,lightDir),0.,1.);
float back=max(dot(-eye,lightDir),0.);
float lobe=back*back; lobe*=lobe;
float shell=1.-abs(dot(leafNormal,eye));
float through=(.06+.18*incidence+.5*lobe*(.32+.68*incidence))*(.42+.58*vein+.19*shell);
vec3 sunFlux=directionalLights[0].color;
vec3 scatter=diffuseColor.rgb*vec3(1.42,1.15,.45)*sunFlux/(1.+.26*sunFlux);
// Forward scattering through the lamina. The narrow peak gives
// translucent margins against the sky without lifting shaded twigs.
float rim=shell*shell*(.14+.45*lobe);
float forward=lobe*lobe;
// A blade is glossy, a spray of small ones is not: at a grazing sun the full
// gloss of the flat card turned whole trees white.
reflectedLight.directSpecular*=.22;
reflectedLight.indirectDiffuse+=scatter*thin*(through+.37*rim+.22*forward*forward*vein);
#ifdef USE_MAP
vec3 halfDir=normalize(lightDir+eye);
float highlight=pow(max(0.,dot(leafNormal,halfDir)),62.);
reflectedLight.directSpecular+=sunFlux*film*highlight*(.07+.25*shell)*(1.-incidence);
#endif
#endif

