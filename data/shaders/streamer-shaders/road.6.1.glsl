
#ifdef OPAQUE
if(uTrace>.5)gl_FragColor.a=1.-clamp(rdWater*rdFresnel*(.72+.46*rdGloss)*stRoad,0.,.94);
#endif
