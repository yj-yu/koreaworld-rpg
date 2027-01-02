#pragma once
#include "KoopMaterials.h"
#include "Materials/MaterialExpressionTransform.h"

namespace KoopSurveyGranite
{
// The original carved guardians use UV islands of very different sizes.
// Project the same granite used at the palace gates in physical metres.
// A pixel-space footprint retires both scales on distant carvings.
inline void Bind(UMaterial* M,UTexture2D* Granite,UMaterialExpression* Wet,UMaterialExpression* Snow)
{
    using namespace KoopMaterials;
    auto* Data=M->GetEditorOnlyData();
    if (!Granite || !Data->BaseColor.Expression || !Data->Normal.Expression ||
        !Data->Roughness.Expression || !M->bTangentSpaceNormal) return;
    auto* Rock=Node<UMaterialExpressionTextureObjectParameter>(M,-1770,3900);
    Rock->Texture=Granite;
    Rock->SamplerType=SAMPLERTYPE_LinearColor;
    Rock->ParameterName=TEXT("Granite");
    Rock->UpdateParameterGuid(true,true);
    auto Custom=[&](const TCHAR* Name,const TCHAR* Code,int32 Y)
    {
        auto* E=Node<UMaterialExpressionCustom>(M,-950,Y);
        E->Description=Name;
        E->Code=Code;
        E->OutputType=CMOT_Float3;
        E->Inputs.Reset();
        return E;
    };
    auto* Granules=Custom(TEXT("Survey granite"),TEXT(
        "float3 dx=ddx(StoneEye),dy=ddy(StoneEye);\n"
        "float pixel=max(length(dx),length(dy));\n"
        "float coarse=1.f-smoothstep(.48f,2.15f,pixel);\n"
        "float fine=1.f-smoothstep(.046f,.39f,pixel);\n"
        "float3 face=cross(dx,dy);\n"
        "float area=dot(face,face);\n"
        "ChiselRough=StoneFinish; ChiselSlope=0.f;\n"
        "[branch] if (coarse<=0.f || area<1.e-19f) return StoneColour;\n"
        "face*=rsqrt(area);\n"
        "float3 weights=face*face; weights*=weights;\n"
        "weights=max(weights-.002f,0.f); weights/=dot(weights,float3(1,1,1));\n"
        "float quartz=0.f,mica=0.f,pores=0.f; float3 slope=0.f;\n"
        "// Both stone periods divide ten metres and the kilometre\n"
        "// rebase exactly. Reduce before dividing, not before ddx.\n"
        "float3 stone=StoneWorld-1000.f*round(StoneWorld*.001f);\n"
        "[unroll] for(int i=0;i<3;++i) {\n"
        "    float w=weights[i];\n"
        "    [branch] if(w>0.f) {\n"
        "        float2 u=i==0?stone.yz:(i==1?stone.zx:stone.xy);\n"
        "        float2 du=i==0?dx.yz:(i==1?dx.zx:dx.xy);\n"
        "        float2 dv=i==0?dy.yz:(i==1?dy.zx:dy.xy);\n"
        "        float4 chips=Rock.SampleGrad(RockSampler,frac(u/125.f),du/125.f,dv/125.f);\n"
        "        float4 grit=float4(128.f/255.f,128.f/255.f,.494f,.445f);\n"
        "        [branch] if(fine>0.f) grit=Rock.SampleGrad(RockSampler,frac(u/40.f),du/40.f,dv/40.f);\n"
        "        float2 d=(chips.xy-128.f/255.f)*.115f+(grit.xy-128.f/255.f)*.29f*fine;\n"
        "        slope+=w*(i==0?float3(0,d):i==1?float3(d.y,0,d.x):float3(d,0));\n"
        "        quartz+=w*((chips.b-.494f)*.30f+(grit.b-.494f)*.67f*fine);\n"
        "        mica+=w*fine*(1.f-smoothstep(.12f,.32f,grit.b));\n"
        "        pores+=w*lerp(chips.a,grit.a,.62f*fine);\n"
        "    }\n"
        "}\n"
        "float damp=saturate(StoneWet); float layer=coarse*(1.f-saturate(StoneSnow)*abs(face.z));\n"
        "float3 tangentSlope=slope-face*dot(slope,face);\n"
        "ChiselSlope=tangentSlope*layer*(1.f-.37f*damp);\n"
        "float pore=pores-.445f;\n"
        "ChiselRough=clamp(StoneFinish+layer*(.082f*pore-.038f*mica),.13f,1.f);\n"
        "float3 fleck=quartz-mica*float3(.087f,.064f,.054f)-.14f*pore*damp;\n"
        "return StoneColour*max(float3(.65f,.65f,.65f),1.f+fleck*layer);"),3960);
    Input(Granules,TEXT("Rock"),Rock);
    Input(Granules,TEXT("StoneWorld"),Node<UMaterialExpressionWorldPosition>(M,-1770,4100));
    // A close-up may be hundreds of metres from the simulation origin.
    // Take the footprint and geometric normal in camera-relative space.
    auto* Eye=Node<UMaterialExpressionWorldPosition>(M,-1770,4290);
    Eye->WorldPositionShaderOffset=WPT_CameraRelativeNoOffsets;
    Input(Granules,TEXT("StoneEye"),Eye);
    Input(Granules,TEXT("StoneColour"),Data->BaseColor.Expression,Data->BaseColor.OutputIndex);
    Input(Granules,TEXT("StoneFinish"),Data->Roughness.Expression,Data->Roughness.OutputIndex);
    Input(Granules,TEXT("StoneWet"),Wet);
    Input(Granules,TEXT("StoneSnow"),Snow);
    Output(Granules,TEXT("ChiselRough"),CMOT_Float1);
    Output(Granules,TEXT("ChiselSlope"),CMOT_Float3);

    auto* ToTangent=Node<UMaterialExpressionTransform>(M,-520,4190);
    ToTangent->TransformSourceType=TRANSFORMSOURCE_World;
    ToTangent->TransformType=TRANSFORM_Tangent;
    ToTangent->Input.Connect(2,Granules);
    // Reorient the fine slope around the original tangent-space normal.
    auto* Combined=Custom(TEXT("Carved relief"),TEXT(
        "float3 t=Carving+float3(0,0,1);\n"
        "float3 u=float3(-TextureSlope.xy,1.f);\n"
        "return normalize(t*(dot(t,u)/max(t.z,.01f))-u);"),4440);
    Input(Combined,TEXT("Carving"),Data->Normal.Expression,Data->Normal.OutputIndex);
    Input(Combined,TEXT("TextureSlope"),ToTangent);
    Data->BaseColor.Connect(0,Granules);
    Data->Roughness.Connect(1,Granules);
    Data->Normal.Connect(0,Combined);
}
}
