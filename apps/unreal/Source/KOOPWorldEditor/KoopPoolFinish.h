#pragma once
#include "KoopMaterials.h"
#include "Materials/MaterialExpressionTransform.h"

namespace KoopPoolFinish
{
inline void Paint(UMaterial* M)
{
    using namespace KoopMaterials;
    M->PreEditChange(nullptr);
    M->bUsedWithInstancedStaticMeshes=true;
    M->bUsedWithNanite=true;
    M->bTangentSpaceNormal=true;
    auto* Data=M->GetEditorOnlyData();
    auto* Tags=Node<UMaterialExpressionTextureCoordinate>(M,-1640,-330);
    Tags->CoordinateIndex=1;
    auto* Eye=Node<UMaterialExpressionWorldPosition>(M,-1930,-80);
    Eye->WorldPositionShaderOffset=WPT_CameraRelativeNoOffsets;
    auto* Local=Node<UMaterialExpressionTransform>(M,-1640,-80);
    Local->TransformSourceType=TRANSFORMSOURCE_World;
    Local->TransformType=TRANSFORM_Tangent;
    Local->Input.Connect(0,Eye);
    auto Scalar=[&](const TCHAR* Name,int32 Y)
    {
        auto* V=Node<UMaterialExpressionScalarParameter>(M,-1640,Y);
        V->ParameterName=FName(Name);
        V->DefaultValue=0.f;
        V->UpdateParameterGuid(true,true);
        return V;
    };
    auto Tint=[&](const TCHAR* Name,int32 Y)
    {
        auto* V=Node<UMaterialExpressionVectorParameter>(M,-1640,Y);
        V->ParameterName=FName(Name);
        V->DefaultValue=FLinearColor::Black;
        V->UpdateParameterGuid(true,true);
        return V;
    };
    auto Custom=[&](const TCHAR* Name,const TCHAR* Code,int32 Y)
    {
        auto* V=Node<UMaterialExpressionCustom>(M,-790,Y);
        V->Description=Name;
        V->Code=Code;
        V->OutputType=CMOT_Float3;
        V->Inputs.Reset();
        return V;
    };
    auto* Basin=Custom(TEXT("Hangang basins"),TEXT(
        "// The original colour and the longest-side joint grid are fixed to the\n"
        "// surveyed geometry. Take derivatives before either material branch.\n"
        "float2 p=DeckUV;\n"
        "float2 px=max(fwidth(p),float2(.0002f,.0002f));\n"
        "float footprint=max(px.x,px.y);\n"
        "float fine=1.f-smoothstep(.003f,.018f,footprint);\n"
        "float tile=1.f-smoothstep(.035f,.18f,footprint);\n"
        "float rain=saturate(DeckRain);\n"
        "float wet=saturate(DeckWet);\n"
        "float snow=saturate(DeckSnow);\n"
        "float3 colour=DeckInk;\n"
        "DeckNormal=float3(0,0,1);\n"
        "DeckEmissive=0.f;\n"
        "DeckMetalness=0.f;\n"
        "DeckSpecular=.37f;\n"
        "DeckRough=.68f;\n"
        "if (DeckTag.x>0.f)\n"
        "{\n"
        "    float stepM=max(.1f,DeckTag.x);\n"
        "    float width=clamp(DeckTag.y,.001f,.2f);\n"
        "    float2 joint=abs(frac(p/stepM)-.5f)*stepM;\n"
        "    float2 painted=1.f-smoothstep(width-.5f*px,width+.5f*px,joint);\n"
        "    float jointLine=max(painted.x,painted.y)*(1.f-smoothstep(.07f,.42f,footprint));\n"
        "    if (DeckFilled>.5f)\n"
        "    {\n"
        "        // Two long swells and a finer capillary train. The higher\n"
        "        // frequency normal is integrated into roughness at distance.\n"
        "        float t=DeckTime;\n"
        "        float2 q=p+float2(.012f,-.016f)*t;\n"
        "        float wide=1.f-smoothstep(.12f,.64f,footprint);\n"
        "        float3 phase=float3(dot(q,float2(4.7f,2.8f))-3.1f*t,\n"
        "                            dot(q,float2(-4.4f,8.6f))-4.35f*t,\n"
        "                            dot(q,float2(14.f,12.1f))-6.f*t);\n"
        "        float3 swell=sin(phase);\n"
        "        float2 slope=wide*(float2(.029f,.017f)*swell.x+float2(-.012f,.023f)*swell.y)+\n"
        "                      tile*float2(.012f,.010f)*swell.z;\n"
        "        slope+=fine*(.006f+.016f*rain)*sin(float2(47.f,64.f)*p.yx+phase.yx*2.f);\n"
        "        DeckNormal=normalize(float3(slope,1.f));\n"
        "        // Refract through one estimated optical depth, without moving\n"
        "        // the floor or introducing a second nearly coplanar surface.\n"
        "        float3 eye=-EyeTS*rsqrt(max(.001f,dot(EyeTS,EyeTS)));\n"
        "        float3 ray=refract(-eye,DeckNormal,.75019f);\n"
        "        float2 bed=p+.82f*ray.xy/max(-ray.z,.42f);\n"
        "        float2 beams=bed+.07f*sin(bed.yx*7.1f+float2(t,-t)*.83f)+.053f*swell.xy;\n"
        "        float2 focus=sin(beams*float2(8.7f,9.2f)+float2(1.35f,-.93f)*t);\n"
        "        float edge=abs(focus.x+focus.y*.87f+.29f*sin(dot(beams,float2(9.f,-8.f))+.74f*t));\n"
        "        float light=tile*(1.f-smoothstep(.056f,.23f,edge))*(1.f-rain)*(1.f-saturate(DeckNight));\n"
        "        float2 grout=abs(frac(bed*4.f+.5f)-.5f)*.25f;\n"
        "        float trace=1.f-smoothstep(.002f,.008f+min(.09f,footprint),min(grout.x,grout.y));\n"
        "        float depth=saturate(.34f+.43f*abs(ray.z));\n"
        "        colour=lerp(DeckInk*(1.f-.19f*tile*trace),WaterDye,depth);\n"
        "        colour*=.89f+.30f*light+.028f*wide*swell.y;\n"
        "        DeckEmissive=WaterGlow*(.68f+.32f*light);\n"
        "        DeckRough=clamp(WaterRough+.08f*(1.f-tile)+.08f*rain,.065f,.4f);\n"
        "        DeckSpecular=.255f;\n"
        "        DeckMetalness=WaterMetal;\n"
        "    }\n"
        "    else\n"
        "    {\n"
        "        // Analytic joints avoid a second draw and a bouncing 1 cm strip.\n"
        "        float stipple=fine*sin(dot(p,float2(278.f,207.f)))*sin(dot(p,float2(134.f,-187.f)));\n"
        "        float faded=.53f+.19f*sin(dot(p,float2(.58f,.39f)))+.17f*cos(dot(p,float2(.87f,-.13f)));\n"
        "        colour*=float3(1.f-.36f*jointLine,1.f-.34f*jointLine,1.f-.31f*jointLine)*(.963f+.061f*faded+.022f*stipple);\n"
        "        colour*=1.f-.16f*wet;\n"
        "        DeckRough=lerp(.65f+.039f*stipple,.215f,wet);\n"
        "        DeckNormal=normalize(float3(.019f*stipple,.012f*stipple,1.f));\n"
        "    }\n"
        "}\n"
        "else\n"
        "{\n"
        "    // Use an integer count of stones on each mitred coping. The blue\n"
        "    // lining and the exposed return have different module sizes.\n"
        "    float top=DeckTag.x> -1.5f?1.f:0.f;\n"
        "    float lining=DeckTag.x< -1.5f && DeckTag.x> -2.5f?1.f:0.f;\n"
        "    float len=max(.04f,DeckTag.y);\n"
        "    float2 period=float2(len/max(1.f,round(len/lerp(.61f,.125f,lining))),lerp(.4f,.125f,lining));\n"
        "    float2 delta=(frac(p/period+.5f)-.5f)*period;\n"
        "    float2 size=abs(delta);\n"
        "    float2 seam=1.f-smoothstep(.0025f-.5f*px,.004f+.5f*px,size);\n"
        "    float2 lip=sign(delta)*(1.f-smoothstep(.0015f,.009f,size))*fine;\n"
        "    float mineral=fine*cos(212.f*p.x+319.f*p.y)*sin(503.f*p.x-557.f*p.y);\n"
        "    float tone=sin(dot(floor(p/period),float2(41.f,67.f)));\n"
        "    float gap=max(seam.x,seam.y)*tile;\n"
        "    colour*=1.f+.046f*mineral+.035f*tile*tone-.32f*gap;\n"
        "    DeckNormal=normalize(float3(-.21f*lip,1.f));\n"
        "    float damp=max(wet,lining*DeckFilled);\n"
        "    colour*=1.f-.12f*damp;\n"
        "    DeckRough=lerp(.68f-.33f*lining+.036f*mineral,.193f,damp)+gap*.11f;\n"
        "    snow*=top;\n"
        "}\n"
        "float frost=smoothstep(.1f,.94f,snow)*(DeckTag.x>0.f?saturate(1.f-DeckFilled):1.f);\n"
        "DeckRough=lerp(DeckRough,.87f,frost);\n"
        "return saturate(lerp(colour,float3(.77f,.82f,.86f),frost));\n"),-230);
    Input(Basin,TEXT("DeckUV"),Node<UMaterialExpressionTextureCoordinate>(M,-1640,-535));
    Input(Basin,TEXT("DeckTag"),Tags);
    Input(Basin,TEXT("DeckInk"),Node<UMaterialExpressionVertexColor>(M,-1640,-720));
    Input(Basin,TEXT("EyeTS"),Local);
    Input(Basin,TEXT("DeckTime"),Node<UMaterialExpressionTime>(M,-1640,80));
    Input(Basin,TEXT("DeckNight"),Scalar(TEXT("Night"),230));
    Input(Basin,TEXT("DeckSnow"),Scalar(TEXT("SnowCover"),385));
    Input(Basin,TEXT("DeckWet"),Scalar(TEXT("Wetness"),540));
    Input(Basin,TEXT("DeckRain"),Scalar(TEXT("RainRate"),695));
    Input(Basin,TEXT("DeckFilled"),Scalar(TEXT("PoolFilled"),850));
    Input(Basin,TEXT("WaterDye"),Tint(TEXT("PoolDye"),1005));
    Input(Basin,TEXT("WaterGlow"),Tint(TEXT("PoolGlow"),1240));
    Input(Basin,TEXT("WaterRough"),Scalar(TEXT("PoolRoughness"),1475));
    Input(Basin,TEXT("WaterMetal"),Scalar(TEXT("PoolMetal"),1630));
    Output(Basin,TEXT("DeckNormal"),CMOT_Float3);
    Output(Basin,TEXT("DeckEmissive"),CMOT_Float3);
    Output(Basin,TEXT("DeckMetalness"),CMOT_Float1);
    Output(Basin,TEXT("DeckRough"),CMOT_Float1);
    Output(Basin,TEXT("DeckSpecular"),CMOT_Float1);
    Data->BaseColor.Connect(0,Basin);
    Data->Normal.Connect(1,Basin);
    Data->EmissiveColor.Connect(2,Basin);
    Data->Metallic.Connect(3,Basin);
    Data->Roughness.Connect(4,Basin);
    Data->Specular.Connect(5,Basin);
    M->PostEditChange();
}
}
