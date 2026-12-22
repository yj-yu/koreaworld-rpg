
if(aCoat < -7.5){
  float k=-aCoat-8.;
  vLamp=vec2(mod(k,2.),mod(floor(k*.5),2.));
  vCoat=-1.-floor(k*.25);
}else if(aCoat < -6.5)transformed=vec3(0.);

