#pragma once
#include "KoopMaterials.h"

namespace KoopBeaconFinish
{
// Modulate the existing site light. This never supplies its own clock,
// colour or source paint. UV1 stays zero on all unchanged triangles.
inline bool Bind(UMaterial* M)
{
    using namespace KoopMaterials;
    auto* Data=M->GetEditorOnlyData();
    if (!M->TwoSided || !Data->BaseColor.Expression || !Data->EmissiveColor.Expression ||
        !Data->Roughness.Expression || !Data->Metallic.Expression) return false;
    M->PreEditChange(nullptr);
    auto* Profile=Node<UMaterialExpressionTextureCoordinate>(M,-420,2820);
    Profile->CoordinateIndex=1;
    auto Custom=[&](const TCHAR* Title,const TCHAR* Code,int32 Y)
    {
        auto* E=Node<UMaterialExpressionCustom>(M,840,Y);
        E->Description=Title;
        E->Code=Code;
        E->OutputType=CMOT_Float3;
        E->Inputs.Reset();
        return E;
    };
    auto* Eye=Node<UMaterialExpressionWorldPosition>(M,-1100,2650);
    Eye->WorldPositionShaderOffset=WPT_CameraRelative;
    auto* Barrel=Custom(TEXT("Lantern optic"),TEXT(
        "// Preserve every untagged window and the original low-frequency lamp.\n"
        "// UV0 is (angle, normalised height). UV1 is (finish, height/radius).\n"
        "float2 dx=ddx(Chart),dy=ddy(Chart);\n"
        "float3 wx=ddx(Eye),wy=ddy(Eye);\n"
        "float2 span=abs(dx)+abs(dy);\n"
        "float sharp=1.f-smoothstep(.014f,.112f,max(.43f*span.x,span.y));\n"
        "float amount=sharp*saturate(Section.x);\n"
        "DrumMetal=Coated;\n"
        "DrumRough=OriginalRough;\n"
        "DrumLight=Light.rgb;\n"
        "[branch] if (amount<=.0001f) return Day.rgb;\n"
        "float seal=saturate(1.f-abs(Section.x-2.f));\n"
        "float rim=saturate(Section.x-2.f);\n"
        "float glass=saturate(1.f-rim-seal);\n"
        "float power=1.f;\n"
        "float tint=1.f;\n"
        "float det=dx.x*dy.y-dy.x*dx.y;\n"
        "[branch] if (glass>.001f && abs(det)>1.e-10f)\n"
        "{\n"
        "    // Intersect the ray behind the glazing with a concentric optic.\n"
        "    // Use the chart along each facet, independent of tower location.\n"
        "    float2 u=(wx.xy*dy.y-wy.xy*dx.y)*sign(det);\n"
        "    u*=rsqrt(max(dot(u,u),1.e-24f));\n"
        "    float3 ray=Eye*rsqrt(max(1.e-6f,dot(Eye,Eye)));\n"
        "    float side=dot(ray.xy,u);\n"
        "    float front=abs(ray.x*u.y-ray.y*u.x);\n"
        "    float radial=max(1.e-5f,dot(ray.xy,ray.xy));\n"
        "    float r=.61f;\n"
        "    float disc=r*r*radial-side*side;\n"
        "    float dist=(front-sqrt(max(0.f,disc)))/radial;\n"
        "    float v=Chart.y+ray.z*dist/max(.09f,Section.y);\n"
        "    float edge=abs(v-.5f);\n"
        "    float soft=clamp(.02f+2.f*span.y+.21f*span.x,.02f,.17f);\n"
        "    float inside=smoothstep(-soft,soft,disc/radial)*(1.f-smoothstep(.42f-soft,.42f+soft,edge));\n"
        "    float theta=Chart.x+asin(clamp(dist*side/r,-.995f,.995f));\n"
        "    float fine=1.f-smoothstep(.005f,.025f,max(span.y,.29f*span.x));\n"
        "    float ribs=smoothstep(.952f,1.f,cos(8.f*theta))*fine;\n"
        "    float belt=1.f-smoothstep(.075f,.164f,edge);\n"
        "    float ridge=cos(131.94689f*edge)*fine;\n"
        "    float focus=1.f-smoothstep(.0f,.043f+soft,edge);\n"
        "    float lens=(1.24f+.82f*belt+1.36f*focus+.39f*ridge)*(1.f-.77f*ribs);\n"
        "    power=lerp(.44f,clamp(lens,.2f,3.6f),inside);\n"
        "    tint=lerp(.50f,.83f+.09f*ridge+.2f*belt-.29f*ribs,inside);\n"
        "}\n"
        "float3 paint=Day.rgb*tint*glass+float3(.023,.026,.027)*seal+float3(.32,.345,.35)*rim;\n"
        "DrumMetal=lerp(Coated,.055f*glass+.81f*rim,amount);\n"
        "DrumRough=lerp(OriginalRough,.142f*glass+.61f*seal+.28f*rim,amount);\n"
        "DrumLight=Light.rgb*lerp(1.f,glass*power,amount);\n"
        "return lerp(Day.rgb,paint,amount);"),2540);
    Input(Barrel,TEXT("Chart"),Node<UMaterialExpressionTextureCoordinate>(M,-420,2590));
    Input(Barrel,TEXT("Section"),Profile);
    Input(Barrel,TEXT("Eye"),Eye);
    Input(Barrel,TEXT("Day"),Data->BaseColor.Expression,Data->BaseColor.OutputIndex);
    Input(Barrel,TEXT("Light"),Data->EmissiveColor.Expression,Data->EmissiveColor.OutputIndex);
    Input(Barrel,TEXT("Coated"),Data->Metallic.Expression,Data->Metallic.OutputIndex);
    Input(Barrel,TEXT("OriginalRough"),Data->Roughness.Expression,Data->Roughness.OutputIndex);
    Output(Barrel,TEXT("DrumMetal"),CMOT_Float1);
    Output(Barrel,TEXT("DrumRough"),CMOT_Float1);
    Output(Barrel,TEXT("DrumLight"),CMOT_Float3);
    Data->BaseColor.Connect(0,Barrel);
    Data->Metallic.Connect(1,Barrel);
    Data->Roughness.Connect(2,Barrel);
    Data->EmissiveColor.Connect(3,Barrel);
    M->PostEditChange();
    return true;
}
}
