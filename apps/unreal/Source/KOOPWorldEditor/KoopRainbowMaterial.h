#pragma once
#include "KoopMaterials.h"

namespace KoopRainbow
{
inline void Paint(UMaterial* M)
{
    using namespace KoopMaterials;
    M->PreEditChange(nullptr);
    M->SetShadingModel(MSM_Unlit);
    M->BlendMode=BLEND_Additive;
    M->TwoSided=true;
    M->bUseTranslucencyVertexFog=false;
    M->bDisableDepthTest=false;

    const auto Vector=[&](const TCHAR* Name,int32 Y)
    {
        auto* V=Node<UMaterialExpressionVectorParameter>(M,-980,Y);
        V->ParameterName=Name;
        V->DefaultValue=FLinearColor::Black;
        return V;
    };
    const auto Custom=[&](const TCHAR* Title,const TCHAR* Code,int32 Y)
    {
        auto* E=Node<UMaterialExpressionCustom>(M,-470,Y);
        E->Description=Title;
        E->Code=Code;
        E->OutputType=CMOT_Float3;
        E->Inputs.Reset();
        return E;
    };
    auto* Bow=Custom(TEXT("Rainbow dispersion"),TEXT(
        "// Local radial distance in the plane of the two original rings.\n"
        "// Work before the optical falloff so nearby objects can still occlude it.\n"
        "float radius=length(Disc);\n"
        "float secondary=step((First.y+Second.x)*.5f,radius);\n"
        "float2 limits=lerp(First.xy,Second.xy,secondary);\n"
        "float span=max(.1f,limits.y-limits.x);\n"
        "float t=(radius-limits.x)/span;\n"
        "float aa=clamp(.5f*fwidth(radius)/span,.0001f,.35f);\n"
        "float edge=smoothstep(-aa,.15f+aa,t)*smoothstep(-aa,.15f+aa,1.f-t);\n"
        "float height=dot(Disc,Plane.xy)+Plane.z;\n"
        "float pixel=max(.01f,.5f*fwidth(height));\n"
        "float visible=smoothstep(-pixel,pixel,height);\n"
        "// Overlapping bands approximate a daylight spectrum in linear RGB.\n"
        "// Red is outside the first bow and inside the second. The light\n"
        "// between the two strips is untouched, as in the original sky.\n"
        "float u=saturate(lerp(t,1.f-t,secondary));\n"
        "float3 band=(u-float3(.835f,.525f,.255f))*float3(4.65f,4.85f,4.26f);\n"
        "float3 light=exp2(-band*band);\n"
        "float violet=(u-.115f)*8.f;\n"
        "light.r+=.27f*exp2(-violet*violet);\n"
        "light=lerp(light,float3(.59f,.59f,.59f),.092f+.18f*secondary);\n"
        "return light*(visible*edge*First.z*lerp(1.f,Second.z,secondary));"),0);
    Input(Bow,TEXT("Disc"),Node<UMaterialExpressionTextureCoordinate>(M,-980,-300));
    Input(Bow,TEXT("First"),Vector(TEXT("PrimaryArc"),-130));
    Input(Bow,TEXT("Second"),Vector(TEXT("SecondaryArc"),90));
    Input(Bow,TEXT("Plane"),Vector(TEXT("ArcHorizon"),310));
    M->GetEditorOnlyData()->EmissiveColor.Connect(0,Bow);
    M->PostEditChange();
}
}
