
#ifdef OPAQUE
if(uTrace>.5)gl_FragColor.a=1.-clamp(rdWater*rdFresnel*(.72+.46*rdGloss)*stRoad*(1.-.7*min(1.,length(rdRing))),0.,.94);
#endif
