
#ifdef OPAQUE
if(uTrace>.5)gl_FragColor.a=1.-clamp(.77*gWm*gPm*(1.-gLod),0.,.94);
#endif
