#pragma once
#include "KoopMaterials.h"

namespace KoopObservatoryWash
{
inline bool Bind(UMaterial* M)
{
    using namespace KoopMaterials;
    auto* Data=M->GetEditorOnlyData();
    if (M->TwoSided || !Data->BaseColor.Expression || !Data->EmissiveColor.Expression) return false;
    M->PreEditChange(nullptr);
    auto* Age=Node<UMaterialExpressionTextureCoordinate>(M,-990,4480);
    Age->CoordinateIndex=1;
    auto* Local=Node<UMaterialExpressionVertexInterpolator>(M,-990,4010);
    Local->Input.Connect(0,Node<UMaterialExpressionPreSkinnedPosition>(M,-1460,4010));
    auto* Face=Node<UMaterialExpressionVertexInterpolator>(M,-990,4250);
    Face->Input.Connect(0,Node<UMaterialExpressionVertexNormalWS>(M,-1460,4250));
    auto Custom=[&](const TCHAR* Title,const TCHAR* Code,int32 Y)
    {
        auto* E=Node<UMaterialExpressionCustom>(M,-210,Y);
        E->Description=Title;
        E->Code=Code;
        E->OutputType=CMOT_Float3;
        E->Inputs.Reset();
        return E;
    };
    auto* Wash=Custom(TEXT("Observatory wash"),TEXT(
        "// Undo the exporter's axes and centimetres for the browser's vGranite.\n"
        "// FaceNormal stays world-facing so a rotated instance sees the same light.\n"
        "float3 vGranite=float3(LocalCm.y,LocalCm.z,-LocalCm.x)*.01f;\n"
        "float3 nStone=float3(FaceNormal.y,FaceNormal.z,-FaceNormal.x)*\n"
        "    rsqrt(max(dot(FaceNormal,FaceNormal),.000001f));\n"
        "float level=clamp(vGranite.y/9.17f,0.f,1.f);\n"
        "float outside=smoothstep(.98f,1.38f,length(vGranite.xz));\n"
        "float lamp=.64f+.36f*abs(nStone.x-.42f*nStone.z);\n"
        "float shade=clamp(.8f-.65f*nStone.y,.08f,1.f);\n"
        "float3 cell=frac(floor(vGranite*79.f)*float3(.1031f,.1030f,.0973f));\n"
        "cell+=dot(cell,cell.yzx+33.33f);\n"
        "float grain=frac((cell.x+cell.y)*cell.z);\n"
        "// The real stone charts replace the coarse web cells at close range.\n"
        "grain=lerp(.5f,grain,Wear.x>0.f ? 0.f : outside);\n"
        "float pixel=length(fwidth(vGranite));\n"
        "float diffuse=.915f+.31f*(grain-.5f)*(1.f-smoothstep(.008f,.032f,pixel));\n"
        "// The existing LensTint already includes the vertex colour once.\n"
        "Amber=Light.rgb*diffuse*outside*lamp*shade*(2.26f-.91f*level);\n"
        "return Day.rgb*diffuse;"),3880);
    Input(Wash,TEXT("LocalCm"),Local);
    Input(Wash,TEXT("FaceNormal"),Face);
    Input(Wash,TEXT("Wear"),Age);
    Input(Wash,TEXT("Day"),Data->BaseColor.Expression,Data->BaseColor.OutputIndex);
    Input(Wash,TEXT("Light"),Data->EmissiveColor.Expression,Data->EmissiveColor.OutputIndex);
    Output(Wash,TEXT("Amber"),CMOT_Float3);
    Data->BaseColor.Connect(0,Wash);
    Data->EmissiveColor.Connect(1,Wash);
    M->PostEditChange();
    return true;
}
}
