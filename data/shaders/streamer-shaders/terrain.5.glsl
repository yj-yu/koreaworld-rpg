/* wood */
#ifdef USE_COLOR
{
  float wood=clamp((color.g-max(color.r,color.b)-.07)*25.,0.,1.)*(1.-smoothstep(.385,.42,color.g));
  if(wood>0.){
    vec3 ground=(modelMatrix*vec4(position,1.)).xyz;
    // Green from the bank can reach the bed. Keep the 3.55 m Han
    // clear, easing back to full crowns from 4 to 8 m elevation.
    // Beyond the river bounds restore coastal woods over 1 km.
    vec2 edge=abs(ground.xz-vec2(2000.,1000.))-vec2(21500.,6500.);
    float dry=max((ground.y-4.)*.25,max(edge.x,edge.y)*.001);
    transformed.y+=7.*wood*smoothstep(0.,1.,dry)*smoothstep(480.,860.,distance(ground,cameraPosition));
  }
}
#endif
/* /wood */

