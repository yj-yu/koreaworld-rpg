#define S smoothstep
uniform float uT,uA;\
varying vec2 v;\
void main(){\
vec3 rb=clamp(abs(mod((v.x*1.8-uT*.05)*6.+vec3(0.,4.,2.),6.)-3.)-1.,0.,1.);\
float m=S(.08,.78,v.y),s1=.5+.5*sin(v.x*310.+sin(v.y*8.)),s2=.5+.5*sin(v.x*137.-v.y*6.+uT*2.5),j=mix(.38+.62*s1*(.65+.35*s2),.74,m*.68),fl=.65+.35*sin(v.y*22.-uT*8.5+s2*2.),sp=S(.6,.88,v.y)*(1.-S(.8,1.,v.y));\
gl_FragColor=vec4(mix(rb*.85+.12,vec3(.92,.96,1.),sp*.42+m*.14)*(.62+fl*.32),uA*S(0.,.04,min(v.x,1.-v.x))*(S(0.,.08,v.y)*(1.-S(.74,1.,v.y))*j*(.52+.38*fl)+sp*.18));\
}
