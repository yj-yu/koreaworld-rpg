#ifdef CAR_CABIN
if(busK>.5){
reflectedLight.directDiffuse=reflectedLight.directSpecular=vec3(0.);
material.diffuseContribution=material.diffuseColor=material.specularColorBlended=vec3(0.);material.specularF90=0.;
}
#endif
