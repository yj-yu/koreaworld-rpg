#pragma once
#include "KoopMaterials.h"
#include "KoopSurveyGranite.h"
#include "KoopSurfaces.h"
#include "Materials/MaterialExpressionConstant3Vector.h"
#include "Materials/MaterialExpressionPixelNormalWS.h"

namespace KoopSurveyFinish
{
// The base graph owns the original colour, opacity, tangent normal and
// emissive maps. Add microrelief on the surveyed bridges and pavilion supports.
inline bool Bind(UMaterial* M,const KoopSurfaces::FSurveyPaint& Paint,UTexture2D* Granite)
{
    using namespace KoopMaterials;
    auto* Data=M->GetEditorOnlyData();
    if (!Data->BaseColor.Expression || !Data->Roughness.Expression) return false;
    UMaterialExpressionScalarParameter* Wet=nullptr;
    UMaterialExpressionScalarParameter* Snow=nullptr;
    for (const auto& Item:M->GetExpressionCollection().Expressions)
        if (auto* Param=Cast<UMaterialExpressionScalarParameter>(Item.Get()))
        {
            if (Param->ParameterName==TEXT("Wetness")) Wet=Param;
            if (Param->ParameterName==TEXT("SnowCover")) Snow=Param;
        }
    if (!Wet || !Snow) return false;
    M->PreEditChange(nullptr);
    using EKind=KoopSurfaces::FSurveyPaint::EKind;
    if (Paint.Kind==EKind::Granite) KoopSurveyGranite::Bind(M,Granite,Wet,Snow);
    auto* Gain=Node<UMaterialExpressionConstant3Vector>(M,-1050,3020);
    Gain->Constant=FLinearColor(Paint.Gains[0],Paint.Gains[1],Paint.Gains[2]);
    // Relative rain exposure, saturated roughness and diffuse absorption.
    auto* Layer=Node<UMaterialExpressionConstant3Vector>(M,-1050,3240);
    switch (Paint.Kind)
    {
        case EKind::Granite:
        case EKind::Stone: Layer->Constant=FLinearColor(.84f,.32f,.33f); break;
        case EKind::Giwa: Layer->Constant=FLinearColor(1.f,.19f,.16f); break;
        case EKind::Timber: Layer->Constant=FLinearColor(.23f,.36f,.12f); break;
        default: Layer->Constant=FLinearColor::Black; break;
    }
    auto Custom=[&](const TCHAR* Title,const TCHAR* Code,int32 Y)
    {
        auto* E=Node<UMaterialExpressionCustom>(M,100,Y);
        E->Description=Title;
        E->Code=Code;
        E->OutputType=CMOT_Float4;
        E->Inputs.Reset();
        return E;
    };
    auto* Coat=Custom(TEXT("Gyeonghoeru rain"),TEXT(
        "float3 dry=Paint.rgb*Gain;\n"
        "float rain=saturate(Wetness), snow=saturate(SnowCover);\n"
        "if (Layer.x<=0.f || rain+snow<=0.f) return float4(dry,Finish);\n"
        "// KHS contact shading is stored in the vertex colour. Leave the\n"
        "// recessed brackets alone. Use the mip-filtered mapped normal\n"
        "// to settle snow and break the reflected sky along tile ridges.\n"
        "float sky=smoothstep(.39f,.86f,dot(Contact,float3(.28f,.58f,.14f)));\n"
        "float up=saturate(WorldN.z);\n"
        "float ledge=smoothstep(.38f,.94f,up);\n"
        "float cover=Layer.x*sky;\n"
        "float frost=cover*ledge*snow;\n"
        "float film=cover*rain*(.29f+.71f*up)*(1.f-frost);\n"
        "float3 damp=dry*(1.f-film*Layer.z);\n"
        "float rough=lerp(Finish,min(Finish,Layer.y),film);\n"
        "return float4(lerp(damp,float3(.72f,.765f,.81f),frost),lerp(rough,.88f,frost));"),3170);
    Input(Coat,TEXT("Gain"),Gain);
    Input(Coat,TEXT("Layer"),Layer);
    Input(Coat,TEXT("WorldN"),Node<UMaterialExpressionPixelNormalWS>(M,-1050,3480));
    Input(Coat,TEXT("Contact"),Node<UMaterialExpressionVertexColor>(M,-1050,3630));
    Input(Coat,TEXT("Wetness"),Wet);
    Input(Coat,TEXT("SnowCover"),Snow);
    Input(Coat,TEXT("Paint"),Data->BaseColor.Expression,Data->BaseColor.OutputIndex);
    Input(Coat,TEXT("Finish"),Data->Roughness.Expression,Data->Roughness.OutputIndex);
    auto* Colour=Node<UMaterialExpressionComponentMask>(M,460,3120);
    Colour->Input.Connect(0,Coat);
    Colour->R=Colour->G=Colour->B=true;
    Colour->A=false;
    auto* Gloss=Node<UMaterialExpressionComponentMask>(M,460,3340);
    Gloss->Input.Connect(0,Coat);
    Gloss->R=Gloss->G=Gloss->B=false;
    Gloss->A=true;
    Data->BaseColor.Connect(0,Colour);
    Data->Roughness.Connect(0,Gloss);
    M->PostEditChange();
    return true;
}
}
