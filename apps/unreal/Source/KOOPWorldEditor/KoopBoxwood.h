#pragma once
#include "KoopMaterials.h"
#include "Materials/MaterialExpressionPixelNormalWS.h"

// Folded blades and the clipped core are one opaque Nanite mesh. No
// masked cards, per-instance wind or moving virtual shadow silhouettes.
namespace KoopBoxwood
{
inline void Paint(UMaterial* M)
{
    using namespace KoopMaterials;
    M->PreEditChange(nullptr);
    M->SetShadingModel(MSM_TwoSidedFoliage);
    M->TwoSided=true;
    M->bUsedWithInstancedStaticMeshes=true;
    M->bUsedWithNanite=true;
    auto* Data=M->GetEditorOnlyData();
    auto* UV=Node<UMaterialExpressionTextureCoordinate>(M,-1350,-380);
    auto* Ink=Node<UMaterialExpressionVertexColor>(M,-1350,-180);
    auto* Facing=Node<UMaterialExpressionPixelNormalWS>(M,-1350,40);
    auto Param=[&](const TCHAR* Key,int32 Y)
    {
        auto* V=Node<UMaterialExpressionScalarParameter>(M,-1350,Y);
        V->ParameterName=FName(Key);
        V->DefaultValue=0.f;
        V->UpdateParameterGuid(true,true);
        return V;
    };
    auto Custom=[&](const TCHAR* Name,const TCHAR* Code,int32 Y)
    {
        auto* E=Node<UMaterialExpressionCustom>(M,-910,Y);
        E->Description=Name;
        E->Code=Code;
        E->OutputType=CMOT_Float3;
        E->Inputs.Reset();
        Input(E,TEXT("BladeUV"),UV);
        return E;
    };
    auto* Surface=Custom(TEXT("Boxwood cuticle"),TEXT(
        "float blade=step(-.25f,BladeUV.y);\n"
        "float s=abs(BladeUV.x); float t=saturate(BladeUV.y);\n"
        "float up=smoothstep(.17f,.92f,BladeFacing.z);\n"
        "float film=saturate(BladeRain)*(.49f+.51f*up);\n"
        "float snow=smoothstep(.15f,.92f,saturate(BladeSnow)*(.21f+.79f*up));\n"
        "float footprint=max(fwidth(BladeUV.x),fwidth(BladeUV.y));\n"
        "float clear=blade*(1.f-smoothstep(.016f,.14f,footprint));\n"
        "float pitch=6.f*t-1.61f*s-.43f*s*s;\n"
        "float grooves=1.f-smoothstep(.025f,.105f,abs(frac(pitch)-.5f));\n"
        "float rib=1.f-smoothstep(.018f,.069f,s);\n"
        "float veins=clear*saturate(rib+.44f*grooves*(1.f-s));\n"
        "float3 hue=BladeInk*(1.f+veins*float3(.37f,.32f,.14f));\n"
        "float3 frosted=lerp(hue*(1.f-.28f*film),float3(.67f,.76f,.84f),.93f*snow);\n"
        "float coat=lerp(.89f-.32f*blade,.58f-.34f*blade,film);\n"
        "return float4(frosted,lerp(coat+veins*.067f,.91f,snow));\n"),-360);
    Surface->OutputType=CMOT_Float4;
    Input(Surface,TEXT("BladeInk"),Ink);
    Input(Surface,TEXT("BladeFacing"),Facing);
    Input(Surface,TEXT("BladeRain"),Param(TEXT("Wetness"),270));
    Input(Surface,TEXT("BladeSnow"),Param(TEXT("SnowCover"),460));
    auto* Colour=Node<UMaterialExpressionComponentMask>(M,-415,-370);
    Colour->Input.Connect(0,Surface);
    Colour->R=Colour->G=Colour->B=true;
    Colour->A=false;
    auto* Coat=Node<UMaterialExpressionComponentMask>(M,-415,-160);
    Coat->Input.Connect(0,Surface);
    Coat->R=Coat->G=Coat->B=false;
    Coat->A=true;
    auto* Thin=Custom(TEXT("Boxwood transmission"),TEXT(
        "float tip=saturate(BladeUV.y);\n"
        "return BladeInk*float3(.49f,.64f,.25f)*smoothstep(.02f,.67f,tip);\n"),160);
    Input(Thin,TEXT("BladeInk"),Ink);
    Data->BaseColor.Connect(0,Colour);
    Data->Roughness.Connect(0,Coat);
    Data->SubsurfaceColor.Connect(0,Thin);
    M->PostEditChange();
}
}
