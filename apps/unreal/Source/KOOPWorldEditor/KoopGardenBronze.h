#pragma once
#include "KoopMaterials.h"
#include "Materials/MaterialExpressionPixelNormalWS.h"

// Metric coordinates travel with each local casting. Rebase and tile
// changes must leave every oxidised patch in the same place.
namespace KoopGardenBronze
{
inline void Paint(UMaterial* M)
{
    using namespace KoopMaterials;
    M->PreEditChange(nullptr);
    M->TwoSided=true;
    M->bUsedWithInstancedStaticMeshes=true;
    M->bUsedWithNanite=true;
    auto* Data=M->GetEditorOnlyData();
    auto* UV=Node<UMaterialExpressionTextureCoordinate>(M,-1750,-550);
    auto* Depth=Node<UMaterialExpressionTextureCoordinate>(M,-1750,-365);
    Depth->CoordinateIndex=1;
    auto* Facing=Node<UMaterialExpressionPixelNormalWS>(M,-1750,-185);
    auto* Ink=Node<UMaterialExpressionVertexColor>(M,-970,270);
    auto Param=[&](const TCHAR* Key,int32 Y)
    {
        auto* V=Node<UMaterialExpressionScalarParameter>(M,-1750,Y);
        V->ParameterName=FName(Key);
        V->DefaultValue=0.f;
        V->UpdateParameterGuid(true,true);
        return V;
    };
    auto Custom=[&](const TCHAR* Name,const TCHAR* Code,int32 X,int32 Y)
    {
        auto* E=Node<UMaterialExpressionCustom>(M,X,Y);
        E->Description=Name;
        E->Code=Code;
        E->OutputType=CMOT_Float3;
        E->Inputs.Reset();
        return E;
    };
    // Keep the mineral line tied to the shared water height. Filter
    // the grain and rivulets separately, before they become subpixel.
    auto* Surface=Custom(TEXT("Bronze patina"),TEXT(
        "float3 p=float3(CastUV,CastDepth.x);\n"
        "float wear=saturate(CastDepth.y);\n"
        "float pixel=max(length(ddx(p)),length(ddy(p)));\n"
        "float wash=1.f-smoothstep(.005f,.024f,pixel);\n"
        "float grain=1.f-smoothstep(.0007f,.004f,pixel);\n"
        "float exposed=smoothstep(.14f,.93f,CastFacing.z);\n"
        "float seam=.01f*sin(dot(p.xz,float2(27.f,31.f)))+.004f*wash*sin(171.f*p.x);\n"
        "float h=p.y-seam;\n"
        "float edge=clamp(pixel,.003f,.3f);\n"
        "float soak=1.f-smoothstep(.016f-edge,.079f+edge,h);\n"
        "float tide=1.f-smoothstep(.004f,.023f+edge,abs(h-.072f));\n"
        "float rivulet=sin(113.f*p.x+56.f*p.z+1.3f*sin(19.f*p.z+6.f*p.y));\n"
        "float run=wash*rivulet*(1.f-exposed);\n"
        "float pits=grain*sin(570.f*p.x+419.f*p.y)*cos(619.f*p.z-404.f*p.y);\n"
        "float film=saturate(soak+CastWet*(.46f+.48f*exposed+.12f*run));\n"
        "float snow=smoothstep(.18f,.95f,saturate(CastSnow)*exposed)*(1.f-soak);\n"
        "float oxide=saturate(.63f-.74f*wear+.18f*tide*wash+.125f*run+.094f*pits);\n"
        "float rough=lerp(.31f+.39f*oxide+.024f*pits,.256f+.105f*oxide,film);\n"
        "return float4(oxide,film,snow,lerp(rough,.89f,snow));\n"),-1330,-475);
    Surface->OutputType=CMOT_Float4;
    Input(Surface,TEXT("CastUV"),UV);
    Input(Surface,TEXT("CastDepth"),Depth);
    Input(Surface,TEXT("CastFacing"),Facing);
    Input(Surface,TEXT("CastWet"),Param(TEXT("Wetness"),0));
    Input(Surface,TEXT("CastSnow"),Param(TEXT("SnowCover"),180));
    auto* Tone=Custom(TEXT("Bronze colour"),TEXT(
        "float3 aged=CastInk*float3(.7f,1.23f,1.21f);\n"
        "float3 metal=CastInk*float3(1.85f,1.27f,.96f);\n"
        "float3 hue=lerp(metal,aged,CastFinish.x)*(1.f-.28f*CastFinish.y);\n"
        "return lerp(hue,float3(.69f,.76f,.84f),CastFinish.z);\n"),-730,-160);
    Input(Tone,TEXT("CastInk"),Ink);
    Input(Tone,TEXT("CastFinish"),Surface);
    auto* Metal=Custom(TEXT("Bronze conductivity"),TEXT(
        "float copper=1.f-smoothstep(.1f,.88f,CastFinish.x);\n"
        "return (.065f+.91f*copper)*(1.f-CastFinish.z);\n"),-730,50);
    Metal->OutputType=CMOT_Float1;
    Input(Metal,TEXT("CastFinish"),Surface);
    auto* Coat=Node<UMaterialExpressionComponentMask>(M,-730,-390);
    Coat->Input.Connect(0,Surface);
    Coat->R=Coat->G=Coat->B=false;
    Coat->A=true;
    Data->BaseColor.Connect(0,Tone);
    Data->Roughness.Connect(0,Coat);
    Data->Metallic.Connect(0,Metal);
    M->PostEditChange();
}
}
