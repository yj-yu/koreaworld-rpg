uniform float uZ;\
varying vec4 vP;\
flat varying vec4 vC;\
flat varying float vS;\
attribute float aSig;\
uniform float uA[5];\
uniform vec3 uW;\
varying vec3 vW;\
float wF,wZ,wC,wS,wM,wX,wK,wN;\
flat varying vec4 vB;\
varying float vLv;
#ifndef TGLB
flat varying float vNose;
#endif
/* clear coat */
#ifdef CAR_CABIN
uniform float uCab[6],uVSnow;
#endif
/* clear coat end */
/* cabin and street */
#ifdef CAR_CABIN
attribute vec4 aStreet;flat varying vec3 vStreet;flat varying vec4 vCabQ;
#endif
/* cabin and street end */
/* street lamp reflection */
attribute vec4 aPool;varying vec4 vPool;
