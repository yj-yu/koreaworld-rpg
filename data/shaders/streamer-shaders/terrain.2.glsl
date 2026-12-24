float gRg=clamp(.72+.15*gRn+.14*gJn+.08*gFr-.06*gBn+.05*(1.-gGr),.68,.92);
// Keep porous forecourts distinct from sealed lots. Reuse the terrain noise
// at two scales so only shallow depressions catch a broad sky reflection.
float lotPool=S(.48,.72,.62*tMs+.38*tMi)*(1.-lotGroove);
float lotWet=mix(mix(.69,.49,lotPool),mix(.56,.39,lotPool),lotAsphalt);
float wetGround=mix(mix(.28,.22,gM),lotWet,tU*(1.-max(tRk,gM)));
roughnessFactor=mix(mix(mix(mix(clamp(mix(.94-.09*tMi,.79+.15*(1.-tCk),tRk),.76,.98),gRg,gM),wetGround,wetHere),.55,trSn),mix(.45,.18,uNight),wM);
roughnessFactor+=(seaRough-mix(.45,.18,uNight))*wM*seaK;
roughnessFactor=mix(roughnessFactor,.34,seaWet);
/* surface scans */
roughnessFactor+=groundRough*(1.-trSn)*(1.-gM)*(1.-tRk)*(1.-wM)*(1.-wetHere);

