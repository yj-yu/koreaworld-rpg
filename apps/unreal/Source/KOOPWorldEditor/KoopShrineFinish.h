#pragma once
#include "KoopMaterials.h"

namespace KoopShrineFinish
{
// One chart and one spare channel from the imported mesh. Normals must
// be wired before KoopHallLight reads PixelNormalWS for the shrine bounce.
template <typename TShader>
inline bool Apply(UMaterial* M,UTexture2D* Map,const TCHAR* Parameter,const TCHAR* Resource,
                  const TShader& Make)
{
    using namespace KoopMaterials;
    auto* Data=M->GetEditorOnlyData();
    if (!M->TwoSided || !Data->BaseColor.Expression || !Data->EmissiveColor.Expression ||
        !Data->Metallic.Expression || !Data->Roughness.Expression || Data->Normal.Expression || Data->AmbientOcclusion.Expression)
        return false;
    UMaterialExpressionScalarParameter* Wet=nullptr;
    for (const auto& Item:M->GetExpressionCollection().Expressions)
        if (auto* Param=Cast<UMaterialExpressionScalarParameter>(Item.Get()))
            if (Param->ParameterName==TEXT("Wetness")) Wet=Param;
    if (!Wet) return false;
    M->PreEditChange(nullptr);
    auto* MapNode=Node<UMaterialExpressionTextureObjectParameter>(M,-980,4090);
    MapNode->Texture=Map;
    MapNode->SamplerType=SAMPLERTYPE_LinearColor;
    MapNode->ParameterName=Parameter;
    MapNode->UpdateParameterGuid(true,true);
    auto* Chart=Node<UMaterialExpressionTextureCoordinate>(M,-980,4310);
    auto* Part=Node<UMaterialExpressionTextureCoordinate>(M,-980,4570);
    Part->CoordinateIndex=1;
    auto Custom=[&](const TCHAR* Title,const TCHAR* Code,int32 Y)
    {
        auto* E=Node<UMaterialExpressionCustom>(M,80,Y);
        E->Description=Title;
        E->Code=Code;
        E->OutputType=CMOT_Float3;
        E->Inputs.Reset();
        return E;
    };
    auto* Treatment=Make(Custom);
    Input(Treatment,Resource,MapNode);
    Input(Treatment,TEXT("Chart"),Chart);
    Input(Treatment,TEXT("Strip"),Part);
    Input(Treatment,TEXT("Wetness"),Wet);
    Input(Treatment,TEXT("Paint"),Data->BaseColor.Expression,Data->BaseColor.OutputIndex);
    Input(Treatment,TEXT("Finish"),Data->Roughness.Expression,Data->Roughness.OutputIndex);
    Input(Treatment,TEXT("Light"),Data->EmissiveColor.Expression,Data->EmissiveColor.OutputIndex);
    Input(Treatment,TEXT("Metal"),Data->Metallic.Expression,Data->Metallic.OutputIndex);
    Data->BaseColor.Connect(0,Treatment);
    Data->Normal.Connect(1,Treatment);
    Data->Roughness.Connect(2,Treatment);
    Data->AmbientOcclusion.Connect(3,Treatment);
    Data->EmissiveColor.Connect(4,Treatment);
    Data->Metallic.Connect(5,Treatment);
    M->PostEditChange();
    return true;
}
}
