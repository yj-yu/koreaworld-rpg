totalEmissiveRadiance*=1.-wM*.94;totalEmissiveRadiance+=wFo;
/* shop spill */
shopContact(vTrW,tU*(1.-wM)*(1.-gM)*smoothstep(.55,.91,tN.y)*(1.-trSn*.6),diffuseColor.rgb,totalEmissiveRadiance);
/* /shop spill */

