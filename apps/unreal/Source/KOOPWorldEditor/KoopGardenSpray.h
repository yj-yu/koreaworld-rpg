#pragma once
#include "KoopMaterials.h"

// One translucent mesh in the same street batch as the hall. The envelope
// is already in metres along the original parabolas. Displacing only the
// upright plumes downwards keeps all motion inside the cooked bounds.
namespace KoopGardenSpray
{
inline void Paint(UMaterial* M)
{
    using namespace KoopMaterials;
    M->PreEditChange(nullptr);
    M->SetShadingModel(MSM_DefaultLit);
    M->TwoSided=false;
    M->bUsedWithInstancedStaticMeshes=true;
    M->bUsedWithNanite=false;
    M->BlendMode=BLEND_Translucent;
    M->TranslucencyLightingMode=TLM_SurfacePerPixelLighting;
    M->TranslucencyPass=MTP_BeforeDOF;
    auto* Data=M->GetEditorOnlyData();
    auto* UV=Node<UMaterialExpressionTextureCoordinate>(M,-1580,-850);
    auto* Flow=Node<UMaterialExpressionTextureCoordinate>(M,-1580,-640);
    Flow->CoordinateIndex=1;
    auto* Tint=Node<UMaterialExpressionVertexColor>(M,-1580,-440);
    auto* Time=Node<UMaterialExpressionTime>(M,-1580,-140);
    auto* Eye=Node<UMaterialExpressionWorldPosition>(M,-1580,80);
    Eye->WorldPositionShaderOffset=WPT_CameraRelativeNoOffsets;
    auto Param=[&](const TCHAR* Key,int32 Y)
    {
        auto* V=Node<UMaterialExpressionScalarParameter>(M,-1580,Y);
        V->ParameterName=FName(Key);
        V->DefaultValue=0.f;
        V->UpdateParameterGuid(true,true);
        return V;
    };
    auto Custom=[&](const TCHAR* Name,const TCHAR* Code,int32 Y)
    {
        auto* E=Node<UMaterialExpressionCustom>(M,-850,Y);
        E->Description=Name;
        E->Code=Code;
        E->OutputType=CMOT_Float3;
        E->Inputs.Reset();
        Input(E,TEXT("JetUV"),UV);
        Input(E,TEXT("JetFlow"),Flow);
        Input(E,TEXT("JetTime"),Time);
        return E;
    };

    // The same three pressure frequencies as jetMaterial, evaluated on
    // the GPU. Keep the per-nozzle steady fraction in vertex alpha.
    auto* Head=Custom(TEXT("Fountain pressure"),TEXT(
        "float h=max(0.f,-JetFlow.y); float phase=frac(JetFlow.x)*64.f-16.f;\n"
        "float t=frac(JetTime/628.3185307f)*628.3185307f;\n"
        "float wave=.5f+.5f*sin(t*.8f-phase);\n"
        "float calm=smoothstep(-.95f,-.55f,sin(t*.19f));\n"
        "float pulse=lerp((.34f+.66f*wave)*lerp(.35f,1.f,calm),.93f+.07f*sin(t*2.3f+phase),JetStill);\n"
        "return float3(0,0,106.f*h*JetUV.y*(saturate(pulse)-1.f));\n"),-940);
    Input(Head,TEXT("JetStill"),Tint,4);
    Data->WorldPositionOffset.Connect(0,Head);

    // UV1.x packs integer visual reach in metres and a biased fractional
    // launch phase. UV1.y is positive flight time, negative plume height
    // or zero at an impact. Derivatives soften crests as they recede.
    auto* Foam=Custom(TEXT("Fountain droplets"),TEXT(
        "float reach=max(1.f,floor(JetFlow.x)); float seed=(frac(JetFlow.x)*64.f-16.f)*7.31f;\n"
        "float distanceM=length(JetEye)*.01f; float fade=1.f-smoothstep(.7f*reach,reach,distanceM);\n"
        "float t=frac(JetTime/6.283185307f)*6.283185307f;\n"
        "float s=saturate(JetUV.y); float a=JetUV.x*6.283185307f;\n"
        "float age=JetFlow.y*s; float plume=step(.0001f,-JetFlow.y);\n"
        "float top=sqrt(max(0.f,-JetFlow.y)*.2038736f);\n"
        "float falling=top*(1.f+sqrt(saturate(1.f-s)));\n"
        "float rising=top*2.f-falling;\n"
        "float waterAge=lerp(age,rising,plume);\n"
        "float q=31.f*(t-waterAge)+seed; float r=19.f*(t-lerp(age,falling,plume))-seed;\n"
        "float width=max(fwidth(q),fwidth(r));\n"
        "float clear=(1.f-smoothstep(.5f,3.6f,width))*(1.f-smoothstep(24.f,70.f,distanceM));\n"
        "float ripple=.5f*sin(q+sin(a*3.f+r))+.32f*cos(r+2.f*a)+.18f*sin(2.f*q-a);\n"
        "float veil=smoothstep(-.45f,.62f,ripple);\n"
        "float air=lerp(.46f,veil,clear); float fray=smoothstep(.12f,.99f,s);\n"
        "float wet=lerp(.69f,.11f+.73f*air,fray); float lamp=.39f+.78f*exp(-s*3.f);\n"
        "float white=.12f+fray*(.24f+.57f*air);\n"
        "float rad=length(JetUV); float edge=smoothstep(.035f,.42f,fwidth(rad));\n"
        "if(abs(JetFlow.y)<.0001f){\n"
        "  float ring=.5f+.5f*sin(rad*17.f-t*11.f+seed);\n"
        "  float2 dir=JetUV/max(.05f,rad);\n"
        "  float lobe=dot(dir,float2(cos(seed),sin(seed)));\n"
        "  float hop=smoothstep(.13f,.91f,sin(17.f*lobe+31.f*rad-t*16.f+seed));\n"
        "  float film=lerp(.52f*hop+.3f*ring,.28f,edge);\n"
        "  wet=(1.f-smoothstep(.2f,1.f,rad))*film; white=.61f+.37f*ring*(1.f-edge); lamp=.8f;\n"
        "}\n"
        "white=saturate(white+.08f*saturate(JetWet));\n"
        "float gloss=lerp(.074f,.36f,white);\n"
        "float gain=saturate(JetNight)*lamp*(1.f-.28f*saturate(JetSnow));\n"
        "return float4(.32f+.63f*white,fade*wet,gloss,gain);\n"),-420);
    Foam->OutputType=CMOT_Float4;
    Input(Foam,TEXT("JetEye"),Eye);
    Input(Foam,TEXT("JetNight"),Param(TEXT("Night"),300));
    Input(Foam,TEXT("JetWet"),Param(TEXT("Wetness"),500));
    Input(Foam,TEXT("JetSnow"),Param(TEXT("SnowCover"),700));
    auto Pin=[&](int32 I)
    {
        auto* Mask=Node<UMaterialExpressionComponentMask>(M,-440,-440+I*190);
        Mask->Input.Connect(0,Foam);
        Mask->R=I==0;
        Mask->G=I==1;
        Mask->B=I==2;
        Mask->A=I==3;
        return Mask;
    };
    auto* Lamp=Node<UMaterialExpressionMultiply>(M,-180,130);
    Lamp->A.Connect(0,Tint);
    Lamp->B.Connect(0,Pin(3));
    Data->BaseColor.Connect(0,Pin(0));
    Data->Opacity.Connect(0,Pin(1));
    Data->Roughness.Connect(0,Pin(2));
    auto* Gloss=Node<UMaterialExpressionConstant>(M,-180,370);
    Gloss->R=.25f;
    Data->Specular.Connect(0,Gloss);
    Data->EmissiveColor.Connect(0,Lamp);
    M->PostEditChange();
}
}
