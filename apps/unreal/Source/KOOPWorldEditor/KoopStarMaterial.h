#pragma once
#include "KoopMaterials.h"

namespace KoopStars
{
inline void Paint(UMaterial* M)
{
    using namespace KoopMaterials;
    M->PreEditChange(nullptr);
    M->SetShadingModel(MSM_Unlit);
    M->BlendMode=BLEND_Additive;
    M->TwoSided=true;
    M->bUseTranslucencyVertexFog=false;
    M->bDisableDepthTest=false;
    const auto UV=[&](int32 Index)
    {
        auto* E=Node<UMaterialExpressionTextureCoordinate>(M,-1120,160*Index-600);
        E->CoordinateIndex=Index;
        return E;
    };
    const auto Parameter=[&](const TCHAR* Name,int32 Y,const FLinearColor& Value)
    {
        auto* E=Node<UMaterialExpressionVectorParameter>(M,-1120,Y);
        E->ParameterName=Name;
        E->DefaultValue=Value;
        return E;
    };
    auto* Corner=UV(0);
    auto* Profile=UV(1);
    const auto Custom=[&](const TCHAR* Title,const TCHAR* Code,int32 Y)
    {
        auto* E=Node<UMaterialExpressionCustom>(M,-510,Y);
        E->Description=Title;
        E->Code=Code;
        E->OutputType=CMOT_Float3;
        E->Inputs.Reset();
        Input(E,TEXT("Corner"),Corner);
        Input(E,TEXT("Profile"),Profile);
        return E;
    };
    auto* Motion=Custom(TEXT("Star motion"),TEXT(
        "// Camera basis multiplied by the vertical tangent at catalogue distance.\n"
        "// The signed depth keeps a constant pixel diameter off axis.\n"
        "float depth=saturate(dot(Facing,normalize(cross(Across,Above))));\n"
        "float width=1.6f*Profile.x+5.f;\n"
        "return (Corner.x*Across+Corner.y*Above)*(depth*width);"),-530);
    Input(Motion,TEXT("Facing"),Node<UMaterialExpressionVertexNormalWS>(M,-1120,-770));
    Input(Motion,TEXT("Across"),Parameter(TEXT("StarRight"),-1150,FLinearColor(0,1,0)));
    Input(Motion,TEXT("Above"),Parameter(TEXT("StarUp"),-960,FLinearColor(0,0,1)));
    auto* Glow=Custom(TEXT("Star light"),TEXT(
        "// Match the integrated flux of smoothstep(1,.25,r) in the game.\n"
        "// Include the area of a render pixel even under temporal upscaling.\n"
        "float2 p=Corner*(1.6f+5.f/Profile.x);\n"
        "float2 dx=ddx(p),dy=ddy(p);\n"
        "float variance=.209375f+.365f*max(dot(dx,dx),dot(dy,dy));\n"
        "float flux=.209375f/variance*exp2(-.72134752f*dot(p,p)/variance);\n"
        "float rate=Cadence.x+Cadence.y;\n"
        "float twinkle=1.f+Flicker.y*sin(Night.x*rate+Flicker.x);\n"
        "float strength=Profile.y*Night.y*twinkle;\n"
        "return Tint*(strength>=.01f ? flux*strength : 0.f);"),50);
    Input(Glow,TEXT("Flicker"),UV(2));
    Input(Glow,TEXT("Cadence"),UV(3));
    Input(Glow,TEXT("Night"),Parameter(TEXT("StarTime"),200,FLinearColor(0,1,0)));
    Input(Glow,TEXT("Tint"),Node<UMaterialExpressionVertexColor>(M,-1120,420));
    M->GetEditorOnlyData()->WorldPositionOffset.Connect(0,Motion);
    M->GetEditorOnlyData()->EmissiveColor.Connect(0,Glow);
    M->PostEditChange();
}
}
