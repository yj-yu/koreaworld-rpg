#pragma once
#include "KoopMaterials.h"

namespace KoopJamsilLenses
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
    auto* Optic=Custom(TEXT("Jamsil lens"),TEXT(
        "// Filter each optical axis separately. The DC gain stays one as\n"
        "// either set of ridges approaches its Nyquist limit on a moving view.\n"
        "float2 dx=ddx(Module),dy=ddy(Module);\n"
        "float2 span=abs(dx)+abs(dy);\n"
        "float3 P=ddx(Eye),Q=ddy(Eye);\n"
        "CapsuleLight=Light.rgb;\n"
        "CapsuleMetal=Coated;\n"
        "CapsuleRough=OriginalRough;\n"
        "[branch] if (Module.x<.25f) return Day.rgb;\n"
        "[branch] if (Module.x<1.5f) {\n"
        "    float band=saturate(2.f*Module.x-1.f);\n"
        "    CapsuleLight=float3(0,0,0);\n"
        "    CapsuleMetal=lerp(.014f,.82f,band);\n"
        "    CapsuleRough=saturate(.82f*OriginalRough+lerp(.34f,.055f,band));\n"
        "    return lerp(float3(.016,.021,.026),Day.rgb*float3(.58,.64,.68),band);\n"
        "}\n"
        "float focus=1.f;\n"
        "float2 w=1.f-smoothstep(.14f,.48f,span);\n"
        "float det=dx.x*dy.y-dx.y*dy.x;\n"
        "[branch] if (max(w.x,w.y)>.0001f && abs(det)>1.e-11f) {\n"
        "    // Refract a ray through a clear cover above the diode grid.\n"
        "    // Work in camera-relative cm and derive both axes from the lens,\n"
        "    // including the four edge fins whose source UV0 is a single texel.\n"
        "    float3 u=(P*dy.y-Q*dx.y)/det;\n"
        "    float3 v=(Q*dx.x-P*dy.x)/det;\n"
        "    float2 inv=rsqrt(max(float2(1.e-4f,1.e-4f),float2(dot(u,u),dot(v,v))));\n"
        "    float2 t=float2(dot(Eye,u),dot(Eye,v))*inv*rsqrt(max(1.e-4f,dot(Eye,Eye)));\n"
        "    float2 offset=.86f*inv*t*rsqrt(2.2201f-min(1.f,dot(t,t)));\n"
        "    float2 phase=cos(6.28318530718f*frac(Module+offset));\n"
        "    float2 second=1.f-smoothstep(.07f,.24f,span);\n"
        "    float2 ridge=1.f+.6f*w*phase+.156f*second*(2.f*phase*phase-1.f);\n"
        "    focus=ridge.x*ridge.y;\n"
        "}\n"
        "// Return the energy displaced by the rolled lips over the clear area.\n"
        "CapsuleLight=Light.rgb*(focus/(.924f*.968f));\n"
        "CapsuleMetal=.056f;\n"
        "CapsuleRough=saturate(.68f*OriginalRough+.064f-.019f*(focus-1.f));\n"
        "return Day.rgb*(.83f+.075f*(focus-1.f));"),2540);
    Input(Optic,TEXT("Module"),Profile);
    Input(Optic,TEXT("Eye"),Eye);
    Input(Optic,TEXT("Day"),Data->BaseColor.Expression,Data->BaseColor.OutputIndex);
    Input(Optic,TEXT("Light"),Data->EmissiveColor.Expression,Data->EmissiveColor.OutputIndex);
    Input(Optic,TEXT("Coated"),Data->Metallic.Expression,Data->Metallic.OutputIndex);
    Input(Optic,TEXT("OriginalRough"),Data->Roughness.Expression,Data->Roughness.OutputIndex);
    Output(Optic,TEXT("CapsuleMetal"),CMOT_Float1);
    Output(Optic,TEXT("CapsuleRough"),CMOT_Float1);
    Output(Optic,TEXT("CapsuleLight"),CMOT_Float3);
    Data->BaseColor.Connect(0,Optic);
    Data->Metallic.Connect(1,Optic);
    Data->Roughness.Connect(2,Optic);
    Data->EmissiveColor.Connect(3,Optic);
    M->PostEditChange();
    return true;
}
}
