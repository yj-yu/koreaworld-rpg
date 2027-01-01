#pragma once
#include "KoopMaterials.h"

namespace KoopLakeFinish
{
// The normal, flow, rain, stone contacts and depth are the shared stream
// inputs. Feed them to the engine water pass on the cinematic material
// only. Keep the ordinary lit surface for the lower presets.
inline bool Bind(UMaterial* M)
{
    using namespace KoopMaterials;
    auto* Data=M->GetEditorOnlyData();
    auto* Wave=Cast<UMaterialExpressionCustom>(Data->Normal.Expression);
    if (!Wave || !Data->BaseColor.Expression || !Data->Roughness.Expression) return false;
    auto Channel=[&](const TCHAR* Name)->UMaterialExpression*
    {
        const auto* Field=Wave->Inputs.FindByPredicate([Name](const FCustomInput& Slot)
            {return Slot.InputName==Name;});
        if (!Field) return nullptr;
        return Field->Input.Expression;
    };
    auto* Depth=Channel(TEXT("Ribbon"));
    auto* Current=Channel(TEXT("RoadTag"));
    auto* Rate=Channel(TEXT("RainRate"));
    if (!Depth || !Current || !Rate) return false;

    M->PreEditChange(nullptr);
    M->SetShadingModel(MSM_SingleLayerWater);
    M->BlendMode=BLEND_Opaque;
    M->bUsedWithNanite=false;
    M->bTangentSpaceNormal=false;
    auto Custom=[&](const TCHAR* Name,const TCHAR* Code,int32 Y)
    {
        auto* E=Node<UMaterialExpressionCustom>(M,80,Y);
        E->Description=Name;
        E->Code=Code;
        E->OutputType=CMOT_Float3;
        E->Inputs.Reset();
        return E;
    };
    auto* Pool=Custom(TEXT("Lake optics"),TEXT(
        "float depth=max(0.f,WaterDepth.x); float rain=saturate(RainRate);\n"
        "float still=1.f-smoothstep(.015f,.70f,length(Flow));\n"
        "float calm=still*(1.f-rain);\n"
        "// A sheltered pond holds a clearer image of the building.\n"
        "LakeNormal=normalize(float3(WaveNormal.xy*(1.f-.64f*calm),max(.2f,WaveNormal.z)));\n"
        "// Filter high-frequency slopes in GGX alpha squared. Bound the\n"
        "// footprint across depth discontinuities and at polygon edges.\n"
        "float3 dx=ddx(LakeNormal),dy=ddy(LakeNormal);\n"
        "float variance=min(.007f,.18f*(dot(dx,dx)+dot(dy,dy)));\n"
        "float rough=clamp(Clarity-.066f*calm+.082f*rain,.08f,.42f);\n"
        "LakeRough=sqrt(sqrt(rough*rough*rough*rough+variance));\n"
        "// Approximate absorption per metre, converted to inverse cm.\n"
        "// The engine integrates the actual path to the submerged scene.\n"
        "float shoal=1.f-smoothstep(.04f,1.10f,depth);\n"
        "LakeLoss=.01f*lerp(float3(.82f,.48f,.54f),float3(1.34f,.55f,.79f),still);\n"
        "float3 pigment=lerp(BedColour,float3(.042f,.112f,.092f),still*(1.f-shoal)*.68f);\n"
        "pigment=clamp(pigment*(1.f+.13f*rain),.001f,.42f);\n"
        "LakeScatter=LakeLoss*pigment/(1.f-pigment);\n"
        "LakeOpacity=.074f+.052f*rain+.11f*shoal;\n"
        "return pigment;"),-520);
    Input(Pool,TEXT("BedColour"),Data->BaseColor.Expression);
    Input(Pool,TEXT("Clarity"),Data->Roughness.Expression);
    Input(Pool,TEXT("WaveNormal"),Wave);
    Input(Pool,TEXT("WaterDepth"),Depth);
    Input(Pool,TEXT("Flow"),Current);
    Input(Pool,TEXT("RainRate"),Rate);
    Output(Pool,TEXT("LakeNormal"),CMOT_Float3);
    Output(Pool,TEXT("LakeRough"),CMOT_Float1);
    Output(Pool,TEXT("LakeScatter"),CMOT_Float3);
    Output(Pool,TEXT("LakeLoss"),CMOT_Float3);
    Output(Pool,TEXT("LakeOpacity"),CMOT_Float1);
    Data->BaseColor.Connect(0,Pool);
    Data->Normal.Connect(1,Pool);
    Data->Roughness.Connect(2,Pool);
    Data->Opacity.Connect(5,Pool);
    auto* Medium=Node<UMaterialExpressionSingleLayerWaterMaterialOutput>(M,520,-780);
    Medium->ScatteringCoefficients.Connect(3,Pool);
    Medium->AbsorptionCoefficients.Connect(4,Pool);
    auto Scalar=[&](const TCHAR* Name,float Value,int32 Y)
    {
        auto* E=Node<UMaterialExpressionScalarParameter>(M,80,Y);
        E->ParameterName=FName(Name);
        E->DefaultValue=Value;
        E->UpdateParameterGuid(true,true);
        return E;
    };
    // The original water specular of .255 gives F0=.0204.
    Medium->PhaseG.Connect(0,Scalar(TEXT("LakePhase"),.16f,-1030));
    Medium->ColorScaleBehindWater.Connect(0,Scalar(TEXT("LakeBehind"),1.f,-1210));
    M->PostEditChange();
    return true;
}
}
