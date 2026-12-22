/* wood */
{
  // Leaves and grass trap light. A smooth sheet of ground glares against the sun, and washed whole hills out.
  float matte=max(canopyK,.85*tG)*(1.-wM)*(1.-.7*uWet)*(1.-max(tRk,gM));
  reflectedLight.directSpecular*=1.-matte;
  reflectedLight.indirectSpecular*=1.-matte;
}
/* /wood */

