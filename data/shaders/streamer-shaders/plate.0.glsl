
if(aCoat.x < -7.5){
  float k=-aCoat.x-8.;
  vLamp=vec2(mod(k,2.),mod(floor(k*.5),2.));
  vCoat=-1.-floor(k*.25);
}else if(aCoat.x < -6.5)transformed=vec3(0.);

