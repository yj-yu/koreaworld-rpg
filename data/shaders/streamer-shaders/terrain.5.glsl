/* wood */
#ifdef USE_COLOR
{
  float wood=clamp((color.g-max(color.r,color.b)-.07)*25.,0.,1.)*(1.-smoothstep(.385,.42,color.g));
  if(wood>0.)transformed.y+=7.*wood*smoothstep(480.,860.,distance((modelMatrix*vec4(position,1.)).xyz,cameraPosition));
}
#endif
/* /wood */

