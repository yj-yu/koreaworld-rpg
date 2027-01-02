#pragma once

#include "KoopMaterials.h"
#include "Materials/MaterialExpressionIf.h"

// Add the original two-club sheet to the existing sports graph. The
// ordinary ball, bat and fittings have negative U. The alpha mask is
// active only on the printed panels. Never read a page or font in UE.
namespace KoopClubInk
{
inline bool Bind(UMaterial* M)
{
    using namespace KoopMaterials;
    auto* Default=LoadObject<UTexture2D>(nullptr,TEXT("/Engine/EngineResources/DefaultTexture.DefaultTexture"));
    if (!Default) return false;
    M->PreEditChange(nullptr);
    M->BlendMode=BLEND_Masked;
    M->OpacityMaskClipValue=.33f;

    auto* UV=Node<UMaterialExpressionTextureCoordinate>(M,-1190,870);
    UV->CoordinateIndex=1;
    auto* U=Node<UMaterialExpressionComponentMask>(M,-880,860);
    U->Input.Connect(0,UV);
    U->R=true;
    U->G=U->B=U->A=false;
    auto* Ink=Node<UMaterialExpressionTextureSampleParameter2D>(M,-890,500);
    Ink->Texture=Default;
    Ink->SamplerType=SAMPLERTYPE_Color;
    Ink->ParameterName=TEXT("ClubMarks");
    Ink->Coordinates.Connect(0,UV);

    auto* Colour=Node<UMaterialExpressionVertexColor>(M,-870,250);
    auto* Badge=Node<UMaterialExpressionMultiply>(M,-620,370);
    Badge->A.Connect(0,Colour);
    Badge->B.Connect(0,Ink);
    auto* Solid=Node<UMaterialExpressionConstant>(M,-870,1170);
    Solid->R=1.f;
    auto* Present=Node<UMaterialExpressionScalarParameter>(M,-870,1000);
    Present->ParameterName=TEXT("ClubVisible");
    Present->DefaultValue=0.f;
    auto* Mask=Node<UMaterialExpressionMultiply>(M,-630,750);
    Mask->A.Connect(4,Ink);
    Mask->B.Connect(0,Present);
    auto* Cut=Node<UMaterialExpressionConstant>(M,-610,940);
    Cut->R=-.5f;
    const auto Choose=[&](UMaterialExpression* Label,UMaterialExpression* Equipment,int32 Y)
    {
        auto* Select=Node<UMaterialExpressionIf>(M,-310,Y);
        Select->A.Connect(0,U);
        Select->B.Connect(0,Cut);
        Select->AGreaterThanB.Connect(0,Label);
        Select->AEqualsB.Connect(0,Label);
        Select->ALessThanB.Connect(0,Equipment);
        return Select;
    };
    M->GetEditorOnlyData()->BaseColor.Connect(0,Choose(Badge,Colour,350));
    M->GetEditorOnlyData()->OpacityMask.Connect(0,Choose(Mask,Solid,740));
    M->PostEditChange();
    return true;
}
}
