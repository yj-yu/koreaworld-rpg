/* wood */
{
  // Leaves and grass trap light. A smooth sheet of ground glares against the sun, and washed whole hills out.
  float matte=max(canopyK,.85*tG)*(1.-wM)*(1.-.7*wetHere)*(1.-max(tRk,gM));
  reflectedLight.directSpecular*=1.-matte;
  reflectedLight.indirectSpecular*=1.-matte;
  if(uTrace>1.5){
    // Less open sky at the foot of a stand or in a rock joint.
    float cracks=max(gM*gFr,tRk*(1.-tCk));
    float shaded=max(tFm*(1.-canopyK)*(.6+.4*tCn),cracks);
    float blocked=shaded*(1.-trSn)*(1.-wM);
    reflectedLight.indirectDiffuse*=1.-.38*blocked;
    reflectedLight.indirectSpecular*=1.-.52*blocked;
  }
}
/* /wood */

