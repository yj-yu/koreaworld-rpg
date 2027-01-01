#pragma once
#include "KoopMaterials.h"

namespace KoopYeouidoFinish
{
inline bool Bind(UMaterial* M)
{
    using namespace KoopMaterials;
    auto* Data=M->GetEditorOnlyData();
    if (M->TwoSided || !Data->BaseColor.Expression || !Data->EmissiveColor.Expression ||
        !Data->Roughness.Expression || !Data->Metallic.Expression) return false;
    M->PreEditChange(nullptr);
    auto* DayUV=Node<UMaterialExpressionTextureCoordinate>(M,-430,2820);
    auto* Base=Node<UMaterialExpressionVertexColor>(M,-870,2850);
    auto* Surface=Node<UMaterialExpressionVertexInterpolator>(M,-470,3250);
    Surface->Input.Connect(0,Node<UMaterialExpressionVertexNormalWS>(M,-950,3250));
    auto Custom=[&](const TCHAR* Title,const TCHAR* Code,int32 Y)
    {
        auto* E=Node<UMaterialExpressionCustom>(M,840,Y);
        E->Description=Title;
        E->Code=Code;
        E->OutputType=CMOT_Float3;
        E->Inputs.Reset();
        return E;
    };
    auto* Eye=Node<UMaterialExpressionWorldPosition>(M,-1100,2650);
    Eye->WorldPositionShaderOffset=WPT_CameraRelative;
    auto* Gold=Custom(TEXT("Yeouido glazing"),TEXT(
        "// Keep the original room locations in UV1. The left and right\n"
        "// faces need opposite mappings to follow the same office painting.\n"
        "float2 pixel=fwidth(Chart*1024.f);\n"
        "float active=1.f-smoothstep(.28f,2.25f,max(pixel.x,pixel.y));\n"
        "float finish=3.f*saturate(Profile);\n"
        "GoldMetal=Coated;\n"
        "GoldRough=OriginalRough;\n"
        "GoldLight=Light.rgb;\n"
        "[branch] if (finish>=2.999f || active<.0001f) return Day.rgb;\n"
        "// The engine handles reflected radiance. Attenuate only the view\n"
        "// into the room using unpolarised dielectric transmission, normalised\n"
        "// to the original head-on emission. No painted sky or new light source.\n"
        "float3 view=Eye*rsqrt(max(1.e-6f,dot(Eye,Eye)));\n"
        "float cosine=saturate(abs(dot(view,FaceNormal))*rsqrt(max(1.e-6f,dot(FaceNormal,FaceNormal))));\n"
        "const float indexOfGlass=1.52f;\n"
        "float t=sqrt(1.f-(1.f-cosine*cosine)/(indexOfGlass*indexOfGlass));\n"
        "float s=(cosine-indexOfGlass*t)/(cosine+indexOfGlass*t);\n"
        "float p=(indexOfGlass*cosine-t)/(indexOfGlass*cosine+t);\n"
        "float transmit=saturate((1.f-.5f*(s*s+p*p))/.95742f);\n"
        "float glass=saturate(1.f-abs(finish-2.f));\n"
        "float metal=saturate(1.f-abs(finish-1.f));\n"
        "float seal=saturate(1.f-finish);\n"
        "float3 frame=lerp(float3(.51,.326,.153),Day.rgb,.36f);\n"
        "float3 gasket=float3(.018,.014,.012);\n"
        "float retained=1.f-active*(glass+metal+seal);\n"
        "float3 colour=Day.rgb*retained+active*(glass*Day.rgb+metal*frame+seal*gasket);\n"
        "GoldMetal=saturate(Coated*retained+active*(.54f*glass+.82f*metal+.012f*seal));\n"
        "// Keep a finite highlight width on thin frames. Blur subpixel\n"
        "// glints gradually before restoring the atlas for skyline views.\n"
        "float micro=smoothstep(.08f,.68f,max(pixel.x,pixel.y));\n"
        "GoldRough=saturate(OriginalRough*retained+active*(glass*(.155f+.084f*micro)+.316f*metal+.65f*seal));\n"
        "GoldLight=Light.rgb*saturate(retained+active*glass*transmit);\n"
        "return colour;"),2540);
    Input(Gold,TEXT("Profile"),Base,4);
    Input(Gold,TEXT("Chart"),DayUV);
    Input(Gold,TEXT("FaceNormal"),Surface);
    Input(Gold,TEXT("Eye"),Eye);
    Input(Gold,TEXT("Day"),Data->BaseColor.Expression,Data->BaseColor.OutputIndex);
    Input(Gold,TEXT("Light"),Data->EmissiveColor.Expression,Data->EmissiveColor.OutputIndex);
    Input(Gold,TEXT("Coated"),Data->Metallic.Expression,Data->Metallic.OutputIndex);
    Input(Gold,TEXT("OriginalRough"),Data->Roughness.Expression,Data->Roughness.OutputIndex);
    Output(Gold,TEXT("GoldMetal"),CMOT_Float1);
    Output(Gold,TEXT("GoldRough"),CMOT_Float1);
    Output(Gold,TEXT("GoldLight"),CMOT_Float3);
    Data->BaseColor.Connect(0,Gold);
    Data->Metallic.Connect(1,Gold);
    Data->Roughness.Connect(2,Gold);
    Data->EmissiveColor.Connect(3,Gold);
    M->PostEditChange();
    return true;
}
}
