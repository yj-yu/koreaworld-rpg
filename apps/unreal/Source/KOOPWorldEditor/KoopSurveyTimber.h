#pragma once
#include "KoopMaterials.h"
#include "KoopPine.h"
#include "Materials/MaterialExpressionConstant3Vector.h"
#include "Materials/MaterialExpressionTextureCoordinate.h"

namespace KoopSurveyTimber
{
// One filtered sample from the existing painted pine atlas. UV2 stores
// metres. Its axes follow UV0, so the relief can use the original tangent
// frame even when a long purlin runs across its painted texture.
inline bool Bind(UMaterial* M,UTexture2D* Map)
{
    using namespace KoopMaterials;
    auto* Data=M->GetEditorOnlyData();
    if (!Map || Map->SRGB || Map->Source.GetSizeX()!=KoopPine::Edge ||
        Map->Source.GetSizeY()!=KoopPine::Edge || Map->AddressX!=TA_Wrap || Map->AddressY!=TA_Wrap ||
        !Data->BaseColor.Expression || !Data->Roughness.Expression || !M->bTangentSpaceNormal) return false;
    UMaterialExpressionScalarParameter* Wet=nullptr;
    for (const auto& Item:M->GetExpressionCollection().Expressions)
        if (auto* Param=Cast<UMaterialExpressionScalarParameter>(Item.Get()))
            if (Param->ParameterName==TEXT("Wetness")) Wet=Param;
    if (!Wet) return false;
    M->PreEditChange(nullptr);
    auto* Wood=Node<UMaterialExpressionTextureObjectParameter>(M,-1800,4470);
    Wood->Texture=Map;
    Wood->SamplerType=SAMPLERTYPE_LinearColor;
    Wood->ParameterName=TEXT("SurveyPine");
    Wood->UpdateParameterGuid(true,true);
    auto* Chart=Node<UMaterialExpressionTextureCoordinate>(M,-1800,4660);
    Chart->CoordinateIndex=2;
    auto Custom=[&](const TCHAR* Title,const TCHAR* Code,int32 Y)
    {
        auto* E=Node<UMaterialExpressionCustom>(M,-1050,Y);
        E->Description=Title;
        E->Code=Code;
        E->OutputType=CMOT_Float3;
        E->Inputs.Reset();
        return E;
    };
    auto* LacquerGrain=Custom(TEXT("Survey pine"),TEXT(
        "GrainFinish=Varnish; GrainNormal=DetailN;\n"
        "float2 m=abs(Board);\n"
        "float2 x=ddx(m),y=ddy(m);\n"
        "float footprint=max(length(x),length(y));\n"
        "float keep=1.f-smoothstep(.006f,.026f,footprint);\n"
        "[branch] if (keep<=0.f || m.x<.125f) return Pigment;\n"
        "bool turn=Board.x<0.f;\n"
        "float2 rate=float2(2.37f,.63f);\n"
        "float4 fibre=Wood.SampleGrad(WoodSampler,(turn?m.yx:m)*rate,(turn?x.yx:x)*rate,(turn?y.yx:y)*rate);\n"
        "float stain=fibre.b-.48f;\n"
        "float hairline=saturate(fibre.a);\n"
        "float dry=1.f-.65f*saturate(GrainWet);\n"
        "GrainFinish=saturate(Varnish+keep*dry*(.113f*hairline-.14f*stain));\n"
        "float2 slope=(fibre.rg*255.f-128.f)*(.154f/127.f)*keep*dry;\n"
        "float3 u=float3(-(turn?slope.yx:slope),1.f);\n"
        "float3 t=DetailN+float3(0.f,0.f,1.f);\n"
        "GrainNormal=normalize(t*(dot(t,u)/max(t.z,.01f))-u);\n"
        "float3 response=float3(.19f,.22f,.25f)*stain-.083f*hairline;\n"
        "return Pigment*(1.f+keep*response);"),4510);
    Input(LacquerGrain,TEXT("Wood"),Wood);
    Input(LacquerGrain,TEXT("Board"),Chart);
    Input(LacquerGrain,TEXT("Pigment"),Data->BaseColor.Expression,Data->BaseColor.OutputIndex);
    Input(LacquerGrain,TEXT("Varnish"),Data->Roughness.Expression,Data->Roughness.OutputIndex);
    if (Data->Normal.Expression)
        Input(LacquerGrain,TEXT("DetailN"),Data->Normal.Expression,Data->Normal.OutputIndex);
    else
    {
        auto* Flat=Node<UMaterialExpressionConstant3Vector>(M,-1800,4850);
        Flat->Constant=FLinearColor(0.f,0.f,1.f);
        Input(LacquerGrain,TEXT("DetailN"),Flat);
    }
    Input(LacquerGrain,TEXT("GrainWet"),Wet);
    Output(LacquerGrain,TEXT("GrainFinish"),CMOT_Float1);
    Output(LacquerGrain,TEXT("GrainNormal"),CMOT_Float3);
    Data->BaseColor.Connect(0,LacquerGrain);
    Data->Roughness.Connect(1,LacquerGrain);
    Data->Normal.Connect(2,LacquerGrain);
    M->PostEditChange();
    return true;
}
}
