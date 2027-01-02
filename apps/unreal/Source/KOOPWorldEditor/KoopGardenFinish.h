#pragma once
#include "KoopGateStoneFinish.h"
#include "Materials/MaterialExpressionMultiply.h"
#include "Materials/MaterialExpressionSaturate.h"

namespace KoopGardenFinish
{
// The web texture remains in UV0. UV1 carries physical distance on
// the dominant plane of each stone face. The centimetres are local to
// the pool so a city rebase cannot move the specular flecks.
template<typename Vertex>
inline FVector2f Chart(const Vertex& V)
{
    // Timber on Chwihyanggyo and island soil share the web draw.
    if (V.Tags[0]>=4.f) return FVector2f(0.f,0.f);
    const float X=FMath::Abs(V.N[0]),Y=FMath::Abs(V.N[1]),Z=FMath::Abs(V.N[2]);
    if (Z>=X && Z>=Y) return FVector2f(20000.f+V.P[0],V.P[1]);
    return FVector2f(20000.f+(X>Y ? V.P[1] : V.P[0]),V.P[2]);
}

// A zero water level disables both close finishes. The garden plan uses
// metres above sea level. The renderer only rebases in the ground plane.
inline bool Bind(UMaterial* M,UTexture2D* Granite)
{
    using namespace KoopMaterials;
    if (!KoopGateStoneFinish::Bind(M,Granite,1)) return false;
    auto* Data=M->GetEditorOnlyData();
    UMaterialExpression* Base=Data->BaseColor.Expression;
    auto* Stone=Cast<UMaterialExpressionCustom>(Base);
    if (!Stone || Stone!=Data->Roughness.Expression) return false;
    auto* Fine=Stone->Inputs.FindByPredicate([](const FCustomInput& Slot){return Slot.InputName==TEXT("StoneCm");});
    auto* Mineral=Stone->Inputs.FindByPredicate([](const FCustomInput& Slot){return Slot.InputName==TEXT("Rock");});
    if (!Fine || !Fine->Input.Expression || !Mineral || !Mineral->Input.Expression) return false;
    M->PreEditChange(nullptr);
    auto* Level=Node<UMaterialExpressionScalarParameter>(M,-1450,4160);
    Level->ParameterName=TEXT("GardenLevelCm");
    Level->DefaultValue=0.f;
    Level->UpdateParameterGuid(true,true);
    auto* Enabled=Node<UMaterialExpressionSaturate>(M,-970,4160);
    Enabled->Input.Connect(0,Level);
    auto* Distance=Node<UMaterialExpressionMultiply>(M,-300,4110);
    Distance->A.Connect(0,Fine->Input.Expression);
    Distance->B.Connect(0,Enabled);
    Fine->Input.Connect(0,Distance);

    auto* Height=Node<UMaterialExpressionComponentMask>(M,310,4190);
    Height->Input.Connect(0,Node<UMaterialExpressionWorldPosition>(M,-125,4260));
    Height->R=Height->G=Height->A=false;
    Height->B=true;
    auto Custom=[&](const TCHAR* Title,const TCHAR* Code,int32 Y)
    {
        auto* E=Node<UMaterialExpressionCustom>(M,1540,Y);
        E->Description=Title;
        E->Code=Code;
        E->OutputType=CMOT_Float4;
        E->Inputs.Reset();
        return E;
    };
    auto* Waterline=Custom(TEXT("Garden waterline"),TEXT(
        "// Match the existing ten-centimetre lip and the next 22 cm\n"
        "// of discolouration. The cap, handrails and deck stay dry.\n"
        "float h=HeightCm-PoolCm-10.f;\n"
        "float footprint=max(.12f,fwidth(HeightCm));\n"
        "float2 dx=ddx(StoneCm),dy=ddy(StoneCm);\n"
        "float fade=1.f-smoothstep(2.2f,8.4f,max(length(dx),length(dy)));\n"
        "[branch] if (StoneCm.x<1.f || PoolCm<=0.f || h>42.f || fade<=0.f) return float4(Day,Finish);\n"
        "float2 q=StoneCm*float2(.0084f,.022f);\n"
        "float4 grain=Rock.SampleGrad(RockSampler,q,dx*float2(.0084f,.022f),dy*float2(.0084f,.022f));\n"
        "float pockets=saturate(grain.a+(grain.b-.5f)*.62f);\n"
        "float soak=h-(pockets-.45f)*14.f;\n"
        "float edge=1.f-smoothstep(-footprint,4.f+footprint,soak);\n"
        "float wick=1.f-smoothstep(3.f-footprint,22.f+footprint,soak);\n"
        "float moss=smoothstep(.39f,.68f,pockets)*wick*(1.f-edge*.54f);\n"
        "float3 band=Day*lerp(1.f,float3(.67f,.75f,.71f),wick);\n"
        "band=lerp(band,band*float3(.53f,.77f,.44f),moss);\n"
        "float polished=lerp(Finish,min(Finish,.41f+.24f*pockets),wick);\n"
        "polished=lerp(polished,.185f+.07f*pockets,edge);\n"
        "return lerp(float4(Day,Finish),float4(band,polished),fade);"),4010);
    Input(Waterline,TEXT("Rock"),Mineral->Input.Expression);
    Input(Waterline,TEXT("StoneCm"),Distance);
    Input(Waterline,TEXT("HeightCm"),Height);
    Input(Waterline,TEXT("PoolCm"),Level);
    Input(Waterline,TEXT("Day"),Stone,Data->BaseColor.OutputIndex);
    Input(Waterline,TEXT("Finish"),Stone,Data->Roughness.OutputIndex);
    auto* Colour=Node<UMaterialExpressionComponentMask>(M,1890,3920);
    Colour->Input.Connect(0,Waterline);
    Colour->R=Colour->G=Colour->B=true;
    Colour->A=false;
    auto* Rough=Node<UMaterialExpressionComponentMask>(M,1890,4280);
    Rough->Input.Connect(0,Waterline);
    Rough->R=Rough->G=Rough->B=false;
    Rough->A=true;
    Data->BaseColor.Connect(0,Colour);
    Data->Roughness.Connect(0,Rough);
    M->PostEditChange();
    return true;
}
}
