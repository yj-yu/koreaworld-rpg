vPs=position;vPv=vec3(0.,0.,1.);vPk=vec3(1.);vPh=0.;
#ifdef USE_INSTANCING
vPk=vec3(length(instanceMatrix[0].xyz),length(instanceMatrix[1].xyz),length(instanceMatrix[2].xyz));
vPh=pH(instanceMatrix[3].xz*.37+vec2(instanceMatrix[3].y*.13));
vec3 pWd=cameraPosition-(instanceMatrix*vec4(position,1.)).xyz;
vPv=vec3(dot(pWd,instanceMatrix[0].xyz)/vPk.x,dot(pWd,instanceMatrix[1].xyz)/vPk.y,dot(pWd,instanceMatrix[2].xyz)/vPk.z);
#endif
