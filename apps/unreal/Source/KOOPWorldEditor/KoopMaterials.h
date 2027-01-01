#pragma once

#include "Engine/Texture2D.h"
#include "KoopArc.h"
#include "Materials/MaterialExpressionVectorParameter.h"
#include "Materials/Material.h"
#include "Materials/MaterialExpressionTextureSample.h"
#include "Materials/MaterialExpressionTextureSampleParameter2D.h"
#include "Materials/MaterialExpressionTextureObjectParameter.h"
#include "Materials/MaterialExpressionFresnel.h"
#include "Materials/MaterialExpressionAdd.h"
#include "Materials/MaterialExpressionMultiply.h"
#include "Materials/MaterialExpressionPerInstanceCustomData.h"
#include "Materials/MaterialExpressionComponentMask.h"
#include "Materials/MaterialExpressionConstant4Vector.h"
#include "Materials/MaterialExpressionCustom.h"
#include "Materials/MaterialExpressionDepthFade.h"
#include "Materials/MaterialExpressionScalarParameter.h"
#include "Materials/MaterialExpressionSingleLayerWaterMaterialOutput.h"
#include "Materials/MaterialExpressionTextureCoordinate.h"
#include "Materials/MaterialExpressionTime.h"
#include "Materials/MaterialExpressionVertexInterpolator.h"
#include "Materials/MaterialExpressionConstant.h"
#include "Materials/MaterialExpressionPreSkinnedPosition.h"
#include "Materials/MaterialExpressionPreviousFrameSwitch.h"
#include "Materials/MaterialExpressionVertexNormalWS.h"
#include "Materials/MaterialExpressionVertexColor.h"
#include "Materials/MaterialExpressionWorldPosition.h"
#include "KoopStreetInk.inl"

namespace KoopMaterials
{
// The only shader sources are compiled into the editor module. External mesh
// files can supply geometry and numbers, never shader text or module names.
template <typename T>
T* Node(UMaterial* M, int32 X, int32 Y)
{
    T* E = NewObject<T>(M);
    E->MaterialExpressionEditorX = X;
    E->MaterialExpressionEditorY = Y;
    M->GetExpressionCollection().AddExpression(E);
    return E;
}

inline void Input(UMaterialExpressionCustom* Out, const TCHAR* Name, UMaterialExpression* Value, int32 Output=0)
{
    FCustomInput& Link = Out->Inputs.AddDefaulted_GetRef();
    Link.InputName = FName(Name);
    Link.Input.Connect(Output, Value);
}

// Additional pins share a single evaluation of the material. Keep pin
// zero for the return value, then the extra pins in declaration order.
inline void Output(UMaterialExpressionCustom* Expression,const TCHAR* Name,ECustomMaterialOutputType Type)
{
    auto& Pin=Expression->AdditionalOutputs.AddDefaulted_GetRef();
    Pin.OutputName=FName(Name);
    Pin.OutputType=Type;
    auto& Outputs=Expression->GetOutputs();
    Outputs.SetNum(1+Expression->AdditionalOutputs.Num());
    Outputs.Last().OutputName=Pin.OutputName;
}

struct FLayer
{
    UTexture2D* Texture;
    int32 UV;
    EMaterialSamplerType Sampler;
};

inline void Create(UMaterial* M, const FString& Style, bool DoubleSided, const TMap<FString, FLayer>& Layers,
    const FString& Alpha, bool bPanes=false, bool bSeats=false, const FLinearColor* Office=nullptr, bool bLobby=false,
    const FLinearColor* Plaza=nullptr)
{
    M->PreEditChange(nullptr);
    M->SetShadingModel(MSM_DefaultLit);
    M->TwoSided = DoubleSided;
    M->bUsedWithInstancedStaticMeshes = true;
    const bool bBlend = Alpha == TEXT("Blend");
    M->bUsedWithNanite = !bBlend;
    if (bBlend)
    {
        M->BlendMode = BLEND_Translucent;
        M->TranslucencyLightingMode = TLM_SurfacePerPixelLighting;
    }
    else if (Alpha.StartsWith(TEXT("Mask")))
    {
        M->BlendMode = BLEND_Masked;
        M->OpacityMaskClipValue = FCString::Atoi(*Alpha.Mid(4)) / 1000000.f;
    }
    auto* Data = M->GetEditorOnlyData();
    auto Param = [M](const TCHAR* Key, float Default, int32 Y)
    {
        auto* S = Node<UMaterialExpressionScalarParameter>(M, -850, Y);
        S->ParameterName = FName(Key);
        S->DefaultValue = Default;
        S->UpdateParameterGuid(true, true);
        return S;
    };
    if (Style==TEXT("banpo") || Style==TEXT("beams"))
    {
        const bool bJets=Style==TEXT("banpo");
        M->SetShadingModel(MSM_Unlit);
        M->BlendMode=bJets ? BLEND_AlphaComposite : BLEND_Additive;
        M->TranslucencyPass=MTP_BeforeDOF;
        M->bUsedWithNanite=false;
        auto* UV0=Node<UMaterialExpressionTextureCoordinate>(M,-1550,-1400);
        auto* UV1=Node<UMaterialExpressionTextureCoordinate>(M,-1550,-1260);
        auto* UV2=Node<UMaterialExpressionTextureCoordinate>(M,-1550,-1120);
        UV1->CoordinateIndex=1;
        UV2->CoordinateIndex=2;
        auto* Strength=Param(TEXT("Night"),0.f,130);
        auto Custom=[&](const TCHAR* Title,const FString& Code,int32 Y)
        {
            auto* E=Node<UMaterialExpressionCustom>(M,-870,Y);
            E->Description=Title;
            E->Code=Code;
            E->OutputType=CMOT_Float3;
            E->Inputs.Reset();
            return E;
        };
        auto Interpolator=[&](UMaterialExpression* E,int32 Pin,int32 Y)
        {
            auto* V=Node<UMaterialExpressionVertexInterpolator>(M,-620,Y);
            V->Input.Connect(Pin,E);
            return V;
        };
        UMaterialExpressionCustom* Pixel=nullptr;
        if (bJets)
        {
            // Evaluate the dance at emission, including negative launch
            // times during the first 2.75 s. GLSL mod differs from fmod.
            const FString Curtain = TEXT(
                "struct FHanShow {\n"
                "    float wrapTime(float x,float period){ return x-period*floor(x/period); }\n");
            const FString Start = TEXT(
                "};\nFHanShow Show;\n");
            const FString Fine = TEXT(
                "};\nFHanShow Mist;\n"
                "float3 v=float3(Ribbon.x,Flight.xy);\n");
            auto* Launch=Custom(TEXT("Banpo launch"),Curtain + HanDance + Start + HanLaunch + TEXT(
                "Flight=float3(t,uT-t,p.y);\n"
                "return float3(-p.z,p.x,p.y)*100.f;\n"),-970);
            Input(Launch,TEXT("uv"),UV0);
            Input(Launch,TEXT("aO"),UV1);
            Input(Launch,TEXT("uT"),Node<UMaterialExpressionTime>(M,-1480,-860));
            Output(Launch,TEXT("Flight"),CMOT_Float3);
            Data->WorldPositionOffset.Connect(0,Launch);
            Pixel=Custom(TEXT("Banpo veil"),Curtain + HanDroplets + Fine + HanSpray + TEXT("\n"),-270);
            Input(Pixel,TEXT("Ribbon"),UV0);
            Input(Pixel,TEXT("Flight"),Interpolator(Launch,1,-750));
            Input(Pixel,TEXT("Metric"),UV2);
            Input(Pixel,TEXT("NightAmount"),Strength);
            Input(Pixel,TEXT("Coverage"),Param(TEXT("JetAlpha"),.9f,290));
        }
        else
        {
            auto* Eye=Node<UMaterialExpressionWorldPosition>(M,-1480,-890);
            Eye->WorldPositionShaderOffset=WPT_CameraRelativeNoOffsets;
            const FString LightAxis = TEXT(
                "float3 axis=float3(Along,Metric.x);\n");
            auto* Shift=Custom(TEXT("Bridge spread"),LightAxis + HanStrip + TEXT(
                "return float3(-q.z,q.x,q.y)*100.f;\n"),-960);
            Input(Shift,TEXT("Eye"),Eye);
            Input(Shift,TEXT("uv"),UV0);
            Input(Shift,TEXT("Along"),UV1);
            Input(Shift,TEXT("Metric"),UV2);
            Input(Shift,TEXT("Tint"),Node<UMaterialExpressionVertexColor>(M,-1500,-730));
            Output(Shift,TEXT("vTube"),CMOT_Float3);
            Output(Shift,TEXT("vColour"),CMOT_Float3);
            Data->WorldPositionOffset.Connect(0,Shift);
            Pixel=Custom(TEXT("Bridge light"),HanLamp + TEXT("\n"),-240);
            Input(Pixel,TEXT("vTube"),Interpolator(Shift,1,-640));
            Input(Pixel,TEXT("vColour"),Interpolator(Shift,2,-500));
            Input(Pixel,TEXT("NightAmount"),Strength);
        }
        Pixel->OutputType=CMOT_Float4;
        Pixel->MaterialExpressionEditorX=-410;
        // The original spray is premultiplied. Do not multiply it by
        // coverage a second time. Bridge strips return unit opacity.
        auto Channel=[&](bool bAlpha,int32 Y)
        {
            auto* Component=Node<UMaterialExpressionComponentMask>(M,-170,Y);
            Component->Input.Connect(0,Pixel);
            Component->R=Component->G=Component->B=!bAlpha;
            Component->A=bAlpha;
            return Component;
        };
        Data->EmissiveColor.Connect(0,Channel(false,-410));
        Data->Opacity.Connect(0,Channel(true,-230));
        M->PostEditChange();
        return;
    }
    if (Style==TEXT("match"))
    {
        // The source's puppet vertices have one rigid influence each.
        // Six float4 texels per joint keep both poses together. Keep all
        // palette fetches in the vertex stage, including the normal.
        M->bUsedWithNanite=false;
        M->bTangentSpaceNormal=false;
        auto* Poses=Node<UMaterialExpressionTextureObjectParameter>(M,-1330,-1010);
        Poses->ParameterName=TEXT("SportsJoints");
        Poses->Texture=LoadObject<UTexture2D>(nullptr,TEXT("/Engine/EngineResources/DefaultTexture.DefaultTexture"));
        Poses->SamplerType=SAMPLERTYPE_Color;
        Poses->UpdateParameterGuid(true,true);
        auto* Joint=Node<UMaterialExpressionTextureCoordinate>(M,-1330,-830);
        auto* Rest=Node<UMaterialExpressionPreSkinnedPosition>(M,-1330,-650);
        auto* Axis=Node<UMaterialExpressionVertexNormalWS>(M,-1330,-470);
        auto FieldCustom=[&](const TCHAR* Title,const FString& Code,int32 Y)
        {
            auto* E=Node<UMaterialExpressionCustom>(M,-760,Y);
            E->Description=Title;
            E->Code=Code;
            E->OutputType=CMOT_Float3;
            E->Inputs.Reset();
            Input(E,TEXT("Joint"),Joint);
            return E;
        };
        const FString SportRows = TEXT(
            "int jointNo=(int)(Joint.x+.5f);\n"
            "int first=(int)RowStart;\n"
            "float4 xAxis=BoneMap.Load(int3(first,jointNo,0));\n"
            "float4 yAxis=BoneMap.Load(int3(first+1,jointNo,0));\n"
            "float4 zAxis=BoneMap.Load(int3(first+2,jointNo,0));\n");
        auto* Delta=FieldCustom(TEXT("Sports motion"),SportRows+TEXT(
            "float4 v=float4(RestPosition,1.f);\n"
            "return float3(dot(xAxis,v),dot(yAxis,v),dot(zAxis,v))-RestPosition;\n"),-990);
        auto* Which=Node<UMaterialExpressionPreviousFrameSwitch>(M,-1090,-1200);
        auto* Now=Node<UMaterialExpressionConstant>(M,-1300,-1340);
        auto* Earlier=Node<UMaterialExpressionConstant>(M,-1300,-1210);
        Now->R=0.f;
        Earlier->R=3.f;
        Which->CurrentFrame.Connect(0,Now);
        Which->PreviousFrame.Connect(0,Earlier);
        Input(Delta,TEXT("BoneMap"),Poses);
        Input(Delta,TEXT("RowStart"),Which);
        Input(Delta,TEXT("RestPosition"),Rest);
        Data->WorldPositionOffset.Connect(0,Delta);
        auto* Tilt=FieldCustom(TEXT("Sports normals"),SportRows+TEXT(
            "float3 n=float3(dot(xAxis.xyz,Facing),dot(yAxis.xyz,Facing),dot(zAxis.xyz,Facing));\n"
            "float s=dot(n,n);\n"
            "return s>1.e-10f ? n*rsqrt(max(s,1.e-10f)) : float3(0,0,1);\n"),-570);
        Input(Tilt,TEXT("BoneMap"),Poses);
        Input(Tilt,TEXT("RowStart"),Now);
        Input(Tilt,TEXT("Facing"),Axis);
        auto* Normal=Node<UMaterialExpressionVertexInterpolator>(M,-380,-570);
        Normal->Input.Connect(0,Tilt);
        Data->Normal.Connect(0,Normal);
        auto* Dye=Node<UMaterialExpressionVertexColor>(M,-1210,-120);
        auto* Night=FieldCustom(TEXT("Sports spill"),TEXT(
            "return Tint*(Joint.y*NightAmount*1.6f);\n"),-90);
        Input(Night,TEXT("Tint"),Dye);
        Input(Night,TEXT("NightAmount"),Param(TEXT("StandLight"),0.f,70));
        Data->BaseColor.Connect(0,Dye);
        Data->Roughness.Connect(0,Param(TEXT("KitRoughness"),.8f,220));
        Data->EmissiveColor.Connect(0,Night);
        M->PostEditChange();
        return;
    }
    if (Style==TEXT("skyline"))
    {
        // One depth-tested additive pass per lit building. UV0 contains
        // side and end, UV1 and UV2 the world-space segment and lens radius.
        M->SetShadingModel(MSM_Unlit);
        M->BlendMode=BLEND_Additive;
        M->TranslucencyPass=MTP_BeforeDOF;
        auto* Eye=Node<UMaterialExpressionWorldPosition>(M,-1300,-1000);
        Eye->WorldPositionShaderOffset=WPT_CameraRelativeNoOffsets;
        auto* End=Node<UMaterialExpressionTextureCoordinate>(M,-1300,-820);
        auto* Delta=Node<UMaterialExpressionTextureCoordinate>(M,-1300,-640);
        Delta->CoordinateIndex=1;
        auto* Metric=Node<UMaterialExpressionTextureCoordinate>(M,-1300,-460);
        Metric->CoordinateIndex=2;
        auto* Power=Param(TEXT("Night"),0.f,300);
        auto* Width=Param(TEXT("PixelSpread"),.004f,460);
        auto RoofCustom=[&](const TCHAR* Title,const FString& Code,int32 Y)
        {
            auto* E=Node<UMaterialExpressionCustom>(M,-690,Y);
            E->Description=Title;
            E->Code=Code;
            E->OutputType=CMOT_Float3;
            E->Inputs.Reset();
            Input(E,TEXT("Metric"),Metric);
            return E;
        };
        // The projected axis is shared across all four corners. The
        // fallback remains finite when looking straight along a lamp.
        const FString SkylineBasis = TEXT(
            "float3 q = Eye*.01;\n"
            "float3 beam = float3(RoadTag,Metric.x);\n"
            "float3 centre = q+(.5-Ribbon.y)*beam;\n"
            "float3 view = dot(centre,centre)>.0001 ? centre*rsqrt(max(.0001,dot(centre,centre))) : float3(1,0,0);\n"
            "float3 along = beam-view*dot(view,beam);\n"
            "float len = length(along);\n"
            "float3 up = abs(view.z)<.875 ? float3(0,0,1) : float3(0,1,0);\n"
            "along = len>.002 ? along/max(.002,len) : normalize(cross(view,up));\n"
            "float d = length(q);\n"
            "float spread = Metric.y*3.2+min(72.f,PixelSpread*d);\n"
            "float2 offset = float2(Ribbon.x,2.*Ribbon.y-1.)*spread;\n");
        auto* Move=RoofCustom(TEXT("Skyline motion"),SkylineBasis+TEXT(
            "float margin = .5*length(beam);\n"
            "float range = length(centre);\n"
            "if (NightAmount<=0. || range-margin>=8600. || range+margin<=125.) return 0.;\n"
            "float3 across = cross(along,view);\n"
            "float3 toward = q*min(.002,1.22/max(d,.01));\n"
            "return 100.*(across*offset.x+along*offset.y-toward);\n"),-1000);
        auto* Extent=RoofCustom(TEXT("Skyline span"),SkylineBasis+TEXT(
            "float fade = smoothstep(125.,460.,d)*(1.-smoothstep(3300.,8600.,d));\n"
            "return float4(offset.x,offset.y+Ribbon.y*len,len,fade);\n"),-600);
        Extent->OutputType=CMOT_Float4;
        for (auto* E : {Move,Extent})
        {
            Input(E,TEXT("Eye"),Eye);
            Input(E,TEXT("Ribbon"),End);
            Input(E,TEXT("RoadTag"),Delta);
            Input(E,TEXT("PixelSpread"),Width);
        }
        Input(Move,TEXT("NightAmount"),Power);
        Data->WorldPositionOffset.Connect(0,Move);
        auto* Span=Node<UMaterialExpressionVertexInterpolator>(M,-380,-670);
        Span->Input.Connect(0,Extent);
        // Filter across the line in screen space. Estimating the pixel
        // size along both axes made the core flicker as the camera turned.
        auto* Shine=RoofCustom(TEXT("Skyline radiance"),TEXT(
            "float2 segment = float2(Span.x,Span.y-clamp(Span.y,0.,Span.z));\n"
            "float r2 = dot(segment,segment);\n"
            "float pixel = max(.025,length(float2(ddx(Span.x),ddy(Span.x))));\n"
            "float sigma2 = .24*Metric.y*Metric.y+.36*pixel*pixel;\n"
            "float halo = Metric.y+1.6*pixel;\n"
            "float core = exp(-.5*r2/sigma2);\n"
            "float power = .68+.32*min(1.,Metric.y/pixel);\n"
            "return Tint*(NightAmount*Span.w*power*(core*1.23+.31*exp(-r2/(halo*halo))));\n"),-120);
        Input(Shine,TEXT("Tint"),Node<UMaterialExpressionVertexColor>(M,-1020,-80));
        Input(Shine,TEXT("NightAmount"),Power);
        Input(Shine,TEXT("Span"),Span);
        Data->EmissiveColor.Connect(0,Shine);
        M->PostEditChange();
        return;
    }
    if (Style==TEXT("weather"))
    {
        M->SetShadingModel(MSM_Unlit);
        auto Vector=[M](const TCHAR* Key,int32 Y)
        {
            auto* V=Node<UMaterialExpressionVectorParameter>(M,-850,Y);
            V->ParameterName=FName(Key);
            V->UpdateParameterGuid(true,true);
            return V;
        };
        auto* Corner=Node<UMaterialExpressionTextureCoordinate>(M,-850,-1000);
        auto* Identity=Node<UMaterialExpressionTextureCoordinate>(M,-850,-850);
        Identity->CoordinateIndex=1;
        auto* Fall=Vector(TEXT("Fall"),-720);
        auto WeatherCustom=[&](const TCHAR* Title,const FString& Code,int32 Y)
        {
            auto* E=Node<UMaterialExpressionCustom>(M,-380,Y);
            E->Description=Title;
            E->Code=Code;
            E->Inputs.Reset();
            Input(E,TEXT("Ribbon"),Corner);
            Input(E,TEXT("Fall"),Fall);
            return E;
        };
        // No scene texture, world-position or pixel-only operations in WPO.
        auto* Move=WeatherCustom(TEXT("Weather motion"),TEXT(
            "// RoadTag holds two exact 8-bit integers even on half-precision UVs.\n"
            "uint id = uint(RoadTag.x+.5) + 256u*uint(RoadTag.y+.5);\n"
            "bool outer = (id%3u)==0u;\n"
            "bool flakes = Fall.y>.5;\n"
            "float2 corner = 2.*Ribbon-1.;\n"
            "float3 rest = float3(outer ? 1. : -1.,corner)*8192.;\n"
            "uint4 h = (id+1u)*uint4(48611u,7331u,26713u,38351u);\n"
            "h ^= h >> 16; h *= 0x7feb352du; h ^= h >> 15; h *= 0x846ca68bu; h ^= h >> 16;\n"
            "float4 seed = float4(h >> 8)*(1./16777216.);\n"
            "if (seed.w>=Fall.x) return -rest;\n"
            "float scale = float((h.w ^ h.x) & 65535u)/65535.;\n"
            "float width = outer ? (flakes ? 160.f : 96.f) : (flakes ? 32.f : 28.f);\n"
            "float height = outer ? (flakes ? 68.f : 54.f) : 20.f;\n"
            "float3 phase = seed.xyz + (outer ? FarPhase : NearPhase);\n"
            "float speed = flakes ? 3.4+1.2*scale : 6.5+3.6*scale;\n"
            "phase.z -= round(speed*1024./height)*Breeze.z;\n"
            "if (flakes) {\n"
            "    float2 sway = 6.2831853*(float2(244.,293.)*Breeze.z+seed.xy);\n"
            "    phase.xy += float2(.733333*cos(sway.x),-.611111*cos(sway.y))/width;\n"
            "}\n"
            "float3 cell = frac(phase)-.5;\n"
            "float3 centre = cell*float3(width,width,height);\n"
            "float ahead = dot(centre,ViewRay);\n"
            "if (ahead<.12) return -rest;\n"
            "float edge = max(abs(cell.x),max(abs(cell.y),abs(cell.z)));\n"
            "float fade = smoothstep(.25,1.8,ahead)*(1.-smoothstep(.41,.50,edge));\n"
            "float3 right = normalize(cross(ViewRise,ViewRay));\n"
            "float px = max(.0001,ahead*Fall.z);\n"
            "float3 offset;\n"
            "if (flakes) {\n"
            "    float radius = (.007+.024*scale)*(outer ? 2. : 1.);\n"
            "    offset = (corner.x*right+corner.y*ViewRise)*max(.85*px,radius)*fade;\n"
            "} else {\n"
            "    float3 velocity = float3(Breeze.xy,-speed);\n"
            "    float3 axis = cross(velocity,ViewRay);\n"
            "    float3 side = dot(axis,axis)<.0001 ? right : normalize(axis);\n"
            "    float exposure = (.018+.016*scale)*(outer ? 1.48 : 1.);\n"
            "    float halfWidth = max(.001+.0015*scale,.46*px);\n"
            "    offset = (side*corner.x*halfWidth-velocity*Ribbon.y*exposure)*fade;\n"
            "}\n"
            "return (centre+offset)*100.-rest;\n"),-680);
        Move->OutputType=CMOT_Float3;
        Input(Move,TEXT("RoadTag"),Identity);
        Input(Move,TEXT("NearPhase"),Vector(TEXT("NearPhase"),-570));
        Input(Move,TEXT("FarPhase"),Vector(TEXT("FarPhase"),-420));
        Input(Move,TEXT("Breeze"),Vector(TEXT("Breeze"),-270));
        Input(Move,TEXT("ViewRay"),Vector(TEXT("ViewRay"),-120));
        Input(Move,TEXT("ViewRise"),Vector(TEXT("ViewRise"),30));
        Data->WorldPositionOffset.Connect(0,Move);
        auto* Soft=WeatherCustom(TEXT("Weather opacity"),TEXT(
            "float2 q = 2.*Ribbon-1.;\n"
            "float alpha;\n"
            "if (Fall.y>.5) {\n"
            "    float d = dot(q,q);\n"
            "    float3 sector = abs(float3(q.x,.5*q.x+.866025*q.y,.5*q.x-.866025*q.y));\n"
            "    float ridge = min(sector.x,min(sector.y,sector.z));\n"
            "    float branch = .53*(1.-smoothstep(.025,.17,ridge));\n"
            "    alpha = saturate(1.-smoothstep(.02,.52,d)+branch)*(1.-smoothstep(.52,1.,d));\n"
            "} else {\n"
            "    float head = smoothstep(0.,.060,Ribbon.y);\n"
            "    alpha = (1.-smoothstep(.02,1.,abs(q.x)))*head*pow(1.-saturate(Ribbon.y),1.4);\n"
            "}\n"
            "return saturate(alpha*Visibility);\n"),310);
        Soft->OutputType=CMOT_Float1;
        Input(Soft,TEXT("Visibility"),Param(TEXT("Visibility"),0,230));
        auto* Contact=Node<UMaterialExpressionDepthFade>(M,-140,410);
        Contact->InOpacity.Connect(0,Soft);
        Contact->FadeDistanceDefault=16.f;
        Data->Opacity.Connect(0,Contact);
        Data->EmissiveColor.Connect(0,Vector(TEXT("Scatter"),-1200));
        M->PostEditChange();
        return;
    }
    auto* Base = Node<UMaterialExpressionVertexColor>(M, -850, -750);
    UMaterialExpressionMultiply* Opacity = nullptr;
    if (!Alpha.IsEmpty())
    {
        // Vertex alpha includes the glTF baseColorFactor. The alpha
        // channel of the colour texture is linear even when RGB is sRGB.
        Opacity = Node<UMaterialExpressionMultiply>(M,-350,-1220);
        Opacity->A.Connect(4,Base);
        Opacity->ConstB = 1.f;
        if (bBlend) Data->Opacity.Connect(0,Opacity);
        else Data->OpacityMask.Connect(0,Opacity);
    }
    auto* Position = Node<UMaterialExpressionWorldPosition>(M, -850, -600);
    auto* UV = Node<UMaterialExpressionTextureCoordinate>(M, -850, -450);
    auto* Tag = Node<UMaterialExpressionTextureCoordinate>(M, -850, -300);
    Tag->CoordinateIndex = 1;
    auto* Clock = Node<UMaterialExpressionTime>(M, -850, -150);
    auto* Night = Param(TEXT("Night"), 0, 0);
    auto* Rain = Param(TEXT("Wetness"), 0, 1730);
    auto* Snow = Param(TEXT("SnowCover"), 0, 1890);
    auto* Roughness = Param(TEXT("SurfaceRoughness"), .83f, 230);
    auto* Metallic = Param(TEXT("SurfaceMetal"), 0, 410);
    UMaterialExpressionCustom* Glow = nullptr;
    Data->Roughness.Connect(0, Roughness);
    Data->Metallic.Connect(0, Metallic);
    auto* Specular=Param(TEXT("SurfaceSpecular"), .5f, 580);
    Data->Specular.Connect(0,Specular);
    auto Custom = [&](const TCHAR* Title, const FString& Code, int32 Y)
    {
        auto* E = Node<UMaterialExpressionCustom>(M, -400, Y);
        E->Description = Title;
        E->Code = Code;
        E->OutputType = CMOT_Float3;
        E->Inputs.Reset();
        Input(E, TEXT("Tint"), Base);
        Input(E, TEXT("Pcm"), Position);
        Input(E, TEXT("Ribbon"), UV);
        Input(E, TEXT("RoadTag"), Tag);
        Input(E, TEXT("SecondsInScene"), Clock);
        Input(E, TEXT("NightAmount"), Night);
        Input(E, TEXT("Wetness"), Rain);
        Input(E, TEXT("SnowCover"), Snow);
        return E;
    };
    auto Half=[&](UMaterialExpression* From,bool bLast,int32 Y)
    {
        auto* Mask=Node<UMaterialExpressionComponentMask>(M,-170,Y);
        Mask->Input.Connect(0,From);
        Mask->R=Mask->G=Mask->B=!bLast;
        Mask->A=bLast;
        return Mask;
    };
    if (Style==TEXT("hanWater"))
    {
        M->bTangentSpaceNormal=false;
        M->bUsedWithNanite=false;
        M->BlendMode=BLEND_Opaque;
        auto* Eye=Node<UMaterialExpressionWorldPosition>(M,-1130,-1750);
        Eye->WorldPositionShaderOffset=WPT_CameraRelativeNoOffsets;
        auto Colour=[&](const TCHAR* Name,FLinearColor Value,int32 Y)
        {
            auto* C=Node<UMaterialExpressionVectorParameter>(M,-1170,Y);
            C->ParameterName=FName(Name);
            C->DefaultValue=Value;
            C->UpdateParameterGuid(true,true);
            return C;
        };
        const FString TideClass = TEXT(
            "struct FHanRipple {\n"
            "    float2 repeatAt(float2 x,float period) { return x-period*floor(x/period); }\n"
            "    float4 repeatAt(float4 x,float period) { return x-period*floor(x/period); }\n");
        const FString TideStart = TEXT(
            "};\n"
            "FHanRipple Waves;\n"
            "float3 ToEye=float3(-Eye.y,-Eye.z,Eye.x)*.01f;\n"
            "float3 V=ToEye*rsqrt(max(1.e-8f,dot(ToEye,ToEye)));\n"
            "float3 pigment=lerp(Deep,BodyColour,.47f);\n"
            "WaveNormal=float3(0,0,1);\n"
            "WaveRough=.30f;\n"
            "WaveLoss=float3(.89f,.59f,.72f);\n"
            "[branch] if(Detail>.5f){\n");
        const FString TideEnd = TEXT(
            "pigment=body;\n"
            "    WaveNormal=float3(-N.z,N.x,N.y);\n"
            "    // The browser's GGX parameter is alpha squared. UE takes perceptual roughness.\n"
            "    WaveRough=clamp(sqrt(sqrt(a2))+.024f*Drops+.014f*Shade,.12f,.42f);\n"
            "}\n"
            "// Keep the shared attenuation per metre. UE integrates in centimetres.\n"
            "WaveLoss*=.01f;\n"
            "pigment=saturate(pigment*(1.f-.24f*Cloud));\n"
            "WaveScatter=WaveLoss*pigment/max(.20f,1.f-pigment);\n"
            "WaveOpacity=.09f+.06f*Drops;\n"
            "return pigment;\n");
        auto* Tide=Custom(TEXT("Han water"),TideClass + HanWaves + TideStart + HanCurrent + TideEnd + TEXT("\n"),-1350);
        Input(Tide,TEXT("Eye"),Eye);
        Input(Tide,TEXT("Detail"),Param(TEXT("HanDetail"),1.f,-1910));
        Input(Tide,TEXT("Deep"),Colour(TEXT("HanDeep"),FLinearColor(.042f,.114f,.122f),-2300));
        Input(Tide,TEXT("BodyColour"),Colour(TEXT("HanBody"),FLinearColor(.084f,.188f,.195f),-2070));
        Input(Tide,TEXT("uWave"),Param(TEXT("HanWave"),1.f,-2460));
        Input(Tide,TEXT("Drops"),Param(TEXT("HanRain"),0.f,-2620));
        Input(Tide,TEXT("Cloud"),Param(TEXT("HanCloud"),0.f,-2780));
        Input(Tide,TEXT("Shade"),Param(TEXT("HanShade"),0.f,-2940));
        Output(Tide,TEXT("WaveNormal"),CMOT_Float3);
        Output(Tide,TEXT("WaveRough"),CMOT_Float1);
        Output(Tide,TEXT("WaveScatter"),CMOT_Float3);
        Output(Tide,TEXT("WaveLoss"),CMOT_Float3);
        Output(Tide,TEXT("WaveOpacity"),CMOT_Float1);
        Data->BaseColor.Connect(0,Tide);
        Data->Normal.Connect(1,Tide);
        Data->Roughness.Connect(2,Tide);
        // Water to air F0 of .0204. The engine's dielectric scale is .08.
        Data->Specular.Connect(0,Param(TEXT("HanSpecular"),.255f,-3100));
        M->SetShadingModel(MSM_SingleLayerWater);
        Data->Opacity.Connect(5,Tide);
        auto* Medium=Node<UMaterialExpressionSingleLayerWaterMaterialOutput>(M,30,-1040);
        Medium->ScatteringCoefficients.Connect(3,Tide);
        Medium->AbsorptionCoefficients.Connect(4,Tide);
        Medium->PhaseG.Connect(0,Param(TEXT("HanPhase"),.16f,-3260));
        Medium->ColorScaleBehindWater.Connect(0,Param(TEXT("HanBehind"),1.f,-3420));
        M->PostEditChange();
        return;
    }
    if (Style==TEXT("crossing") || Style==TEXT("girder"))
    {
        M->bTangentSpaceNormal=false;
        auto* Face=Node<UMaterialExpressionVertexInterpolator>(M,-1160,-1870);
        Face->Input.Connect(0,Node<UMaterialExpressionVertexNormalWS>(M,-1530,-1870));
        auto* Eye=Node<UMaterialExpressionWorldPosition>(M,-950,-2060);
        Eye->WorldPositionShaderOffset=WPT_CameraRelativeNoOffsets;
        auto* Light=Node<UMaterialExpressionVectorParameter>(M,-950,-2240);
        Light->ParameterName=TEXT("HanGlow");
        Light->DefaultValue=FLinearColor::Black;
        Light->UpdateParameterGuid(true,true);
        const FString CastClass = TEXT(
            "struct FKoopCast\n"
            "{\n");
        const FString CastSetup = TEXT(
            "};\n"
            "FKoopCast Cast;\n"
            "float3 vColor=Tint, vCast=float3(Ribbon,RoadTag.x);\n"
            "float4 diffuseColor=float4(Tint,1.f);\n"
            "float riverLevel=RoadTag.y, roughnessFactor=.94f;\n"
            "float3 riverClock=float3(SecondsInScene,1.f,saturate(NightAmount));\n"
            "float3 totalEmissiveRadiance=0.f;\n"
            "float3 q=Eye*.01f;\n"
            "float3 dx=ddx(q),dy=ddy(q);\n"
            "float3 facer=Facing*rsqrt(max(dot(Facing,Facing),1.e-12f));\n"
            "float dome=saturate(facer.z);\n"
            "if(dot(facer,facer)<.5f) facer=float3(0,0,1);\n"
            "float pxSize=max(.0001f,max(length(dx),length(dy)));\n"
            "float reliefWeight=Detail*(1.f-smoothstep(.011f,.092f,pxSize));\n"
            "float height=0.f, dirt=0.f, wearMask=0.f, pond=0.f;\n"
            "float metalPart=.02f;\n");
        const FString SteelBase = TEXT(
            "totalEmissiveRadiance=SkyGlow;\n"
            "metalPart=0.f;\n");
        const FString SpanSimple = TEXT(
            "// Use the web finish throughout base mode. Detail is uniform per material.\n"
            "[branch] if(Detail<.5f) {\n"
            "    SpanNormal=facer;\n"
            "    SpanRough=roughnessFactor;\n"
            "    SpanAO=1.f;\n"
            "    SpanMetal=metalPart;\n"
            "    SpanGlow=totalEmissiveRadiance;\n"
            "    return saturate(diffuseColor.rgb);\n"
            "}\n");
        const FString DeckDepth = TEXT(
            "// Cast marks and shutter ties share the web mould. Distances in metres.\n"
            "// Shape estimates affect lighting only and taper out before a pixel covers them.\n"
            "float planBit=step(8.f,vCast.z);\n"
            "float paintKind=vCast.z-8.f*planBit;\n"
            "float2 atSpan=Ribbon;\n"
            "float spanWidth=max(.0001f,max(fwidth(atSpan.x),fwidth(atSpan.y)));\n"
            "if(paintKind<-.5f) {\n"
            "    // Road grit, wheel-polish and the joints in Mapo paving.\n"
            "    float2 m=atSpan;\n"
            "    float grain=Cast.castNoise(m*86.f)-.5f;\n"
            "    float lower=Cast.castNoise(m*float2(.61f,.15f));\n"
            "    float waterLine=Cast.castNoise(m*float2(.18f,.12f)+lower);\n"
            "    pond=smoothstep(.51f,.84f,.69f*lower+.31f*waterLine);\n"
            "    wearMask=saturate((.94f-roughnessFactor)*5.88f);\n"
            "    height=.00165f*grain*(1.f-smoothstep(.003f,.011f,spanWidth))+.0007f*wearMask-.003f*pond;\n"
            "    if(paintKind>-3.5f && paintKind< -2.5f) {\n"
            "        float2 gap=abs(frac(atSpan/float2(.5f,1.f)+.5f)-.5f)*float2(.5f,1.f);\n"
            "        dirt=1.f-smoothstep(.001f,.007f,min(gap.x,gap.y));\n"
            "        height-=.004f*dirt;\n"
            "    }\n"
            "} else if(paintKind>.5f && paintKind<2.f) {\n"
            "    float2 cell=atSpan/float2(1.8f,1.14f);\n"
            "    float2 lineDist=abs(frac(cell+.5f)-.5f)*float2(1.8f,1.14f);\n"
            "    float board=1.f-smoothstep(.001f,.009f,min(lineDist.x,lineDist.y));\n"
            "    float radius=length((frac(cell*2.f)-.5f)*float2(.9f,.57f));\n"
            "    float tie=(1.f-planBit)*(1.f-smoothstep(.011f,.023f,radius));\n"
            "    dirt=saturate(.8f*tie+.38f*board);\n"
            "    height=.0013f*(Cast.castNoise(atSpan*51.f)-.5f)*(1.f-smoothstep(.006f,.018f,spanWidth))-.0027f*board-.009f*tie;\n"
            "} else if(paintKind>.5f && paintKind<3.f) {\n"
            "    float joint=abs(frac(atSpan.x/10.f+.5f)-.5f)*10.f;\n"
            "    dirt=1.f-smoothstep(.008f,.029f,joint);\n"
            "    height=.0012f*(Cast.castNoise(atSpan*31.f)-.5f)*(1.f-smoothstep(.011f,.028f,spanWidth))-.006f*dirt;\n"
            "} else if(paintKind>=3.f) {\n"
            "    float splice=abs(frac(atSpan.x/15.f)-.5f)*15.f;\n"
            "    float plate=1.f-smoothstep(.34f,.36f,splice);\n"
            "    float bolt=plate*(1.f-smoothstep(.010f,.034f,length((frac(atSpan/.13f)-.5f)*.13f)));\n"
            "    float rib=(1.f-planBit)*(1.f-smoothstep(.022f,.059f,abs(frac(atSpan.x/2.5f)-.5f)*2.5f));\n"
            "    dirt=plate*.1f+.18f*rib;\n"
            "    height=.005f*plate+.012f*bolt+.011f*rib;\n"
            "}\n"
            "reliefWeight*=1.f-smoothstep(.016f,.081f,spanWidth);\n");
        const FString FlangeDepth = TEXT(
            "// Rolled steel remains dielectric under its enamel. Break up the\n"
            "// highlights only where mill texture can be resolved in screen space.\n"
            "float2 atSpan=float2(vCast.x+vCast.z,vCast.y);\n"
            "float grain=Cast.castNoise(atSpan*float2(135.f,39.f))-.5f;\n"
            "dirt=saturate((roughnessFactor-.57f)*2.1f);\n"
            "height=(.00031f+.0018f*dirt)*grain;\n"
            "reliefWeight*=1.f-smoothstep(.002f,.009f,pxSize);\n");
        const FString SpanFinish = TEXT(
            "float3 c0=cross(dy,facer),c1=cross(facer,dx);\n"
            "float area=dot(dx,c0);\n"
            "float3 slope=(c0*ddx(height)+c1*ddy(height))*sign(area)/max(1.e-11f,abs(area));\n"
            "float3 gradient=slope*min(1.f,.64f*rsqrt(max(1.e-8f,dot(slope,slope))));\n"
            "float exposed=saturate(.2f+.8f*dome-.2f*saturate(-facer.z));\n"
            "float wet=saturate(Wetness*Detail)*exposed;\n"
            "float freeze=saturate(SnowCover*Detail)*smoothstep(.35f,.89f,dome);\n"
            "float frost=freeze*saturate(.96f+.12f*dirt-.41f*wearMask);\n"
            "float film=saturate(wet*(.37f+.63f*pond));\n"
            "float3 finish=diffuseColor.rgb*(1.f-wet*(.19f+.33f*pond));\n"
            "SpanAO=1.f-.29f*reliefWeight*dirt;\n"
            "SpanMetal=metalPart*(1.f-frost);\n"
            "SpanRough=clamp(lerp(lerp(roughnessFactor,.135f,film),.82f,frost),.063f,1.f);\n"
            "SpanGlow=max(0.f,totalEmissiveRadiance)*(1.f-frost);\n"
            "SpanNormal=normalize(facer-gradient*reliefWeight*(1.f-.86f*film)*(1.f-.78f*frost));\n"
            "return saturate(lerp(finish,float3(.69f,.75f,.81f),frost));\n");
        auto* Crossing=Style==TEXT("girder") ?
            Custom(TEXT("Han steel"),CastClass + HanFunctions + CastSetup + SteelBase + HanSteel + SpanSimple + FlangeDepth + SpanFinish + TEXT("\n"),-1350) :
            Custom(TEXT("Han deck"),CastClass + HanFunctions + CastSetup + HanDeck + SpanSimple + DeckDepth + SpanFinish + TEXT("\n"),-1350);
        Input(Crossing,TEXT("Eye"),Eye);
        Input(Crossing,TEXT("Facing"),Face);
        Input(Crossing,TEXT("Detail"),Param(TEXT("HanDetail"),0.f,-1680));
        Input(Crossing,TEXT("SkyGlow"),Light);
        Output(Crossing,TEXT("SpanGlow"),CMOT_Float3);
        Output(Crossing,TEXT("SpanNormal"),CMOT_Float3);
        Output(Crossing,TEXT("SpanRough"),CMOT_Float1);
        Output(Crossing,TEXT("SpanMetal"),CMOT_Float1);
        Output(Crossing,TEXT("SpanAO"),CMOT_Float1);
        Data->BaseColor.Connect(0,Crossing);
        Data->EmissiveColor.Connect(1,Crossing);
        Data->Normal.Connect(2,Crossing);
        Data->Roughness.Connect(3,Crossing);
        Data->Metallic.Connect(4,Crossing);
        Data->AmbientOcclusion.Connect(5,Crossing);
        M->PostEditChange();
        return;
    }
    if (Style==TEXT("lettering"))
    {
        M->bTangentSpaceNormal=false;
        M->bUsedWithNanite=false;
        const auto& Layer=Layers.FindChecked(TEXT("albedo"));
        auto* Atlas=Node<UMaterialExpressionTextureObjectParameter>(M,-950,-2640);
        Atlas->ParameterName=TEXT("SignBook");
        Atlas->Texture=Layer.Texture;
        Atlas->SamplerType=Layer.Sampler;
        Atlas->UpdateParameterGuid(true,true);
        auto* Eye=Node<UMaterialExpressionWorldPosition>(M,-950,-2400);
        Eye->WorldPositionShaderOffset=WPT_CameraRelative;
        auto* Metric=Node<UMaterialExpressionTextureCoordinate>(M,-950,-2200);
        Metric->CoordinateIndex=2;
        const FString InkClass = TEXT(
            "struct FKoopInk\n"
            "{\n");
        const FString InkContext = TEXT(
            "};\n"
            "FKoopInk Ink;\n"
            "float2 vMapUv=Ribbon;\n"
            "float vSgEm=RoadTag.x,vSgAge=RoadTag.y,vSgPh=Course.y;\n"
            "float2 vSgAt=float2(Course.x,Pcm.z*.01f);\n"
            "float uSgT=SecondsInScene;\n"
            "float3 vViewPosition=-Eye*.01f;\n"
            "float3 vx=ddx(vViewPosition),vy=ddy(vViewPosition);\n"
            "float2 alongX=ddx(vSgAt),alongY=ddy(vSgAt);\n"
            "float3 faceArea=cross(vx,vy);\n"
            "float n2=dot(faceArea,faceArea);\n"
            "float3 normal=(n2>1.e-20f) ? faceArea*rsqrt(max(n2,1.e-20f)) : float3(0.f,0.f,1.f);\n"
            "if (dot(normal,vViewPosition)<0.f) normal=-normal;\n"
            "float3 vColor=Tint;\n"
            "float4 diffuseColor=float4(1.f,1.f,1.f,1.f);\n"
            "float roughnessFactor=.5f,metalnessFactor=.15f;\n"
            "float3 totalEmissiveRadiance=0.f;\n"
            "float3 emissive=lerp(.08f,1.f,saturate(NightAmount)).xxx;\n"
            "float2 logical=float2(4096.f,MaskHeight);\n"
            "float2 deltaX=ddx(vMapUv),deltaY=ddy(vMapUv);\n"
            "float2 sampleAt=vMapUv*logical;\n"
            "float scale=max(length(deltaX*logical),length(deltaY*logical));\n"
            "bool glyph=max(sampleAt.x,sampleAt.y)>=64.f;\n"
            "float focus=1.f-smoothstep(4.f,15.f,scale);\n"
            "float range=1.f-smoothstep(105.f,310.f,length(vViewPosition));\n"
            "InkNormal=normal;\n"
            "InkMetal=.13f;\n"
            "InkRough=.61f;\n"
            "InkMask=1.f;\n"
            "float high=Detail<.5f ? 0.f : range*(glyph ? focus : 1.f);\n"
            "float rate=(abs(vSgEm-.461f)<.002f || abs(vSgEm-.472f)<.002f) ? 0.f : max(0.f,vSgEm);\n"
            "InkGlow=Tint*emissive.r*min(1.25f,rate)*(1.f-.18f*vSgAge);\n"
            "// Ordinary play and the far figures keep the original lettering, with\n"
            "// one sample per glyph. Never mip the solid aluminium into a letter.\n"
            "[branch] if (glyph && high<1.f) {\n"
            "    float level=min(1.f,6.f/max(scale,.01f));\n"
            "    InkMask=Sheet.SampleGrad(SheetSampler,vMapUv,deltaX*level,deltaY*level).r;\n"
            "}\n"
            "[branch] if (high<=0.f) return Tint;");
        auto* Ink=Custom(TEXT("Street lettering"),InkClass + ShopFunctions + InkContext + ShopLayer + TEXT(
            "\n"
            "// Match surface water and snow to the rest of the street.\n"
            "// Small drops cling to the top coat. Filter them back to a continuous\n"
            "// wet film before a drop becomes smaller than a pixel.\n"
            "float rain=saturate(Wetness);\n"
            "float sky=saturate(.62f+.38f*normal.z);\n"
            "float film=rain*sky*(1.f-.40f*rust)*(1.f-.29f*old);\n"
            "float dropFocus=1.f-smoothstep(.0018f,.010f,footprint);\n"
            "float fine=dropFocus*film;\n"
            "float3 unbent=normal;\n"
            "[branch] if (fine>.0001f) {\n"
            "    float2 d=panel*float2(41.f,32.f);\n"
            "    float2 q=floor(d);\n"
            "    float h=Ink.inkHash(q);\n"
            "    float2 o=float2(h,Ink.inkHash(q+13.f))-.5f;\n"
            "    float2 at=frac(d)-.5f-o*.47f;\n"
            "    at.y*=.73f;\n"
            "    float r=.075f+.115f*h;\n"
            "    float w=1.f-smoothstep(.45f*r,r,length(at));\n"
            "    float dome=step(.4f,h)*w*fine;\n"
            "    float3 side=cross(normal,float3(0.f,0.f,1.f));\n"
            "    float2 slope=at/max(.03f,r)*dome;\n"
            "    normal=normalize(normal+.36f*(side*slope.x+float3(0.f,0.f,slope.y)));\n"
            "    diffuseColor.rgb*=1.f-.11f*dome;\n"
            "}\n"
            "// A deposit on the top returns leaves the vertical lettering readable.\n"
            "float powder=saturate(SnowCover)*smoothstep(.36f,.93f,unbent.z);\n"
            "powder=saturate(powder*(.91f+.16f*patina));\n"
            "// Finite normal variance at glancing angles. No derivatives inside\n"
            "// divergent material branches, including along the outer silhouette.\n"
            "float variance=min(.10f,.012f*dot(bevel,bevel)*saturate(span)+.005f*fine*(1.f-dropFocus));\n"
            "float finish=lerp(roughnessFactor,clamp(.145f+.14f*old,.13f,.41f),film);\n"
            "float grainRough=sqrt(sqrt(saturate(finish*finish*finish*finish+variance)));\n"
            "float gloss=lerp(grainRough,.9f,powder);\n"
            "float3 enamel=lerp(diffuseColor.rgb*(1.f-.085f*film),float3(.72f,.78f,.84f),powder);\n"
            "InkMetal=lerp(.13f,metalnessFactor*(1.f-powder),high);\n"
            "InkRough=lerp(.61f,gloss,high);\n"
            "InkNormal=normalize(lerp(InkNormal,normal,high));\n"
            "InkGlow=lerp(InkGlow,totalEmissiveRadiance*(1.f-powder),high);\n"
            "InkMask=lerp(InkMask,diffuseColor.a,high);\n"
            "return lerp(Tint,enamel,high);"),-1550);
        Input(Ink,TEXT("Eye"),Eye);
        Input(Ink,TEXT("Course"),Metric);
        Input(Ink,TEXT("MaskHeight"),Param(TEXT("BookHeight"),float(Layer.Texture->Source.GetSizeY()),-1950));
        Input(Ink,TEXT("Detail"),Param(TEXT("LetterDetail"),0.f,-1770));
        Input(Ink,TEXT("Sheet"),Atlas);
        Output(Ink,TEXT("InkMask"),CMOT_Float1);
        Output(Ink,TEXT("InkGlow"),CMOT_Float3);
        Output(Ink,TEXT("InkNormal"),CMOT_Float3);
        Output(Ink,TEXT("InkRough"),CMOT_Float1);
        Output(Ink,TEXT("InkMetal"),CMOT_Float1);
        Data->BaseColor.Connect(0,Ink);
        Data->OpacityMask.Connect(1,Ink);
        Data->EmissiveColor.Connect(2,Ink);
        Data->Normal.Connect(3,Ink);
        Data->Roughness.Connect(4,Ink);
        Data->Metallic.Connect(5,Ink);
        M->PostEditChange();
        return;
    }
    if (Style==TEXT("windbreak"))
    {
        M->SetShadingModel(MSM_TwoSidedFoliage);
        M->bTangentSpaceNormal=false;
        M->bUsedWithNanite=false;
        auto* Bark=Node<UMaterialExpressionTextureSample>(M,-920,760);
        const auto& Atlas=Layers.FindChecked(TEXT("albedo"));
        Bark->Texture=Atlas.Texture;
        Bark->SamplerType=Atlas.Sampler;
        auto Attribute=[&](int32 Index)
        {
            auto* Slot=Node<UMaterialExpressionPerInstanceCustomData>(M,-1810,Index*160);
            Slot->DataIndex=Index;
            return Slot;
        };
        auto Interpolate=[&](UMaterialExpression* Source,int32 Y)
        {
            auto* ToPixel=Node<UMaterialExpressionVertexInterpolator>(M,-1250,Y);
            ToPixel->Input.Connect(0,Source);
            return ToPixel;
        };
        auto TreeCustom=[&](const TCHAR* Title,const FString& Code,int32 Y)
        {
            auto* E=Node<UMaterialExpressionCustom>(M,-670,Y);
            E->Description=Title;
            E->Code=Code;
            E->OutputType=CMOT_Float3;
            E->Inputs.Reset();
            return E;
        };
        auto* Shift=TreeCustom(TEXT("Windbreak shear"),TEXT(
            "return float3(0.,0.,dot(LocalCm,float2(GradeN,GradeE)));\n"),-1560);
        Input(Shift,TEXT("LocalCm"),Tag);
        Input(Shift,TEXT("GradeN"),Attribute(3));
        Input(Shift,TEXT("GradeE"),Attribute(4));
        Data->WorldPositionOffset.Connect(0,Shift);

        auto* Tilt=TreeCustom(TEXT("Windbreak normals"),TEXT(
            "float3 n = Facing-float3(GradeN,GradeE,0.)*Facing.z;\n"
            "return n*rsqrt(max(1.e-8,dot(n,n)));\n"),-1250);
        Input(Tilt,TEXT("Facing"),Node<UMaterialExpressionVertexNormalWS>(M,-1790,-510));
        Input(Tilt,TEXT("GradeN"),Attribute(6));
        Input(Tilt,TEXT("GradeE"),Attribute(7));
        auto* Face=Interpolate(Tilt,-1270);
        Data->Normal.Connect(0,Face);

        // Two 512 x 320 paintings per row. All four use the original
        // canvas UV orientation and the same alpha test on both faces.
        auto* Lookup=TreeCustom(TEXT("Windbreak atlas"),TEXT(
            "float k = clamp(floor(Season+.5),0.,3.);\n"
            "return Ribbon*float2(.5,.3125)+float2(frac(k*.5),floor(k*.5)*.5);\n"),540);
        Lookup->OutputType=CMOT_Float2;
        Input(Lookup,TEXT("Ribbon"),UV);
        auto* Season=Interpolate(Attribute(5),420);
        Input(Lookup,TEXT("Season"),Season);
        Bark->Coordinates.Connect(0,Lookup);
        Data->OpacityMask.Connect(4,Bark);
        auto* Surface=TreeCustom(TEXT("Windbreak weather"),TEXT(
            "float leaf = smoothstep(.117,.127,Ribbon.x);\n"
            "float foot = smoothstep(.798,.818,Ribbon.y);\n"
            "float3 hue = Tint*1.25*float3(DyeR,DyeG,DyeB);\n"
            "float3 colour = Paint*hue;\n"
            "float rain = saturate(Wetness)*(1.-.36*leaf);\n"
            "float facing = saturate(SurfaceNormal.z*.75+.27);\n"
            "float nest = saturate(.13+1.1*Paint.g-.26*Paint.r);\n"
            "float gather = saturate(.60*facing+.44*foot+.25*leaf*nest);\n"
            "float snow = smoothstep(.18,.92,saturate(SnowCover)*gather);\n"
            "float3 frost = float3(.70,.79,.90)*(.64+.36*saturate(hue));\n"
            "float rough = lerp(.81-.18*leaf,.48-.21*leaf,rain);\n"
            "return float4(lerp(colour*(1.-.24*rain),frost,.87*snow),lerp(rough,.88,snow));\n"),860);
        Surface->OutputType=CMOT_Float4;
        Input(Surface,TEXT("Paint"),Bark);
        Input(Surface,TEXT("Tint"),Base);
        Input(Surface,TEXT("Ribbon"),UV);
        Input(Surface,TEXT("DyeR"),Interpolate(Attribute(0),0));
        Input(Surface,TEXT("DyeG"),Interpolate(Attribute(1),140));
        Input(Surface,TEXT("DyeB"),Interpolate(Attribute(2),280));
        Input(Surface,TEXT("SurfaceNormal"),Face);
        Input(Surface,TEXT("Wetness"),Rain);
        Input(Surface,TEXT("SnowCover"),Snow);
        auto* Leaf=Half(Surface,false,880);
        Data->BaseColor.Connect(0,Leaf);
        Data->Roughness.Connect(0,Half(Surface,true,1050));
        auto* Thin=TreeCustom(TEXT("Windbreak transmission"),TEXT(
            "float blade = smoothstep(.117,.127,Ribbon.x);\n"
            "float winter = 1.-smoothstep(2.,3.,Season);\n"
            "float leaf = saturate(8.*(Colour.g-.59*Colour.b-.24*Colour.r));\n"
            "return Colour*(blade*winter*(.12+.53*leaf));\n"),1230);
        Input(Thin,TEXT("Ribbon"),UV);
        Input(Thin,TEXT("Colour"),Leaf);
        Input(Thin,TEXT("Season"),Season);
        Data->SubsurfaceColor.Connect(0,Thin);
        M->PostEditChange();
        return;
    }
    if (Style==TEXT("frontage"))
    {
        // The shared game owns the lights, paint and hinges. Only
        // generated fixtures use these attributes and local metre UVs.
        auto PerShop=[&](int32 Index)
        {
            auto* Attribute=Node<UMaterialExpressionPerInstanceCustomData>(M,-1500,Index*170);
            Attribute->DataIndex=Index;
            auto* Varying=Node<UMaterialExpressionVertexInterpolator>(M,-1140,Index*170);
            Varying->Input.Connect(0,Attribute);
            return Varying;
        };
        auto* Face=Node<UMaterialExpressionVertexInterpolator>(M,-1140,1640);
        Face->Input.Connect(0,Node<UMaterialExpressionVertexNormalWS>(M,-1500,1640));
        M->bTangentSpaceNormal=false;
        auto* Film=Custom(TEXT("Shop weather"),TEXT(
                "int k=int(floor(RoadTag.y+.5f));\n"
                "float3 p=float3(Ribbon,RoadTag.x)*float3(DepthM,WidthM,HeightM);\n"
                "float3 n=dot(SurfaceNormal,SurfaceNormal)>.000001f?normalize(SurfaceNormal):float3(0.f,0.f,1.f);\n"
                "float px=max(length(ddx(p)),length(ddy(p)));\n"
                "float band=1.f-smoothstep(.0028f,.011f,px);\n"
                "float fine=1.f-smoothstep(.00045f,.0018f,px);\n"
                "bool trim=(k<=2 || k==4 || k>=12);\n"
                "bool cloth=(k>=7 && k<=10);\n"
                "float runoff=0.f;\n"
                "float2 slope=0.f;\n"
                "[branch] if(band>.0001f) {\n"
                "    float u=p.y+.83f*p.x;\n"
                "    float v=p.z+.57f*p.x;\n"
                "    float h=sin(282.f*v+1.4f*sin(16.3f*u)+.6f*sin(31.f*v));\n"
                "    float j=sin(877.f*v+1.1f*sin(227.f*v)+4.3f*sin(1.5f*u+.74f));\n"
                "    float2 fibre=sin(2300.f*float2(u,v)+float2(3.7f*h,2.3f*j));\n"
                "    slope=trim ? float2(.011f*h,.018f*h+fine*(.017f*j+.024f*fibre.y)) :\n"
                "        (cloth ? .066f*fine*fibre : .028f*float2(j*fine,h));\n"
                "    [branch] if(Wetness>.001f && !cloth) {\n"
                "        float2 cell=float2(42.f*u,27.f*v);\n"
                "        float3 r=frac(floor(cell).xyx*float3(.1031f,.103f,.0973f));\n"
                "        r+=dot(r,r.yzx+33.33f);\n"
                "        r=frac((r.xxy+r.yzz)*r.zyx);\n"
                "        float2 d=(frac(cell)-.5f)-.4f*(r.xy-.5f);\n"
                "        d.y*=1.34f-.87f*r.z;\n"
                "        float bead=1.f-smoothstep(.005f,.052f,dot(d,d));\n"
                "        bead*=smoothstep(.15f,.77f,r.z)*(1.f-smoothstep(.0009f,.0036f,px));\n"
                "        float drip=sin(71.f*u+1.4f*sin(15.f*u)+.19f*sin(7.f*v));\n"
                "        runoff=smoothstep(.72f,1.f,drip)*.4f+.6f*bead;\n"
                "        slope+=Wetness*(1.72f*d*bead+float2(.03f*drip,0.f));\n"
                "    }\n"
                "    slope*=band;\n"
                "}\n"
                "float exposed=smoothstep(-.72f,.46f,n.z);\n"
                "float wet=saturate(Wetness)*exposed*(cloth?.48f:.8f+.2f*band*runoff);\n"
                "float snow=saturate(SnowCover)*smoothstep(.56f,.94f,n.z);\n"
                "return float4(slope,wet*(1.f-snow),snow);"),-1080);
        Film->OutputType=CMOT_Float4;
        Input(Film,TEXT("SurfaceNormal"),Face);
        Input(Film,TEXT("DepthM"),PerShop(6));
        Input(Film,TEXT("WidthM"),PerShop(7));
        Input(Film,TEXT("HeightM"),PerShop(8));
        auto* DyeR=PerShop(0);
        auto* DyeG=PerShop(1);
        auto* DyeB=PerShop(2);
        auto* Pigment=Custom(TEXT("Shop pigment"),TEXT(
                "int k=int(floor(RoadTag.y+.5f));\n"
                "float3 dye=float3(DyeR,DyeG,DyeB);\n"
                "float hi=max(Tint.r,max(Tint.g,Tint.b));\n"
                "float sat=hi-min(Tint.r,min(Tint.g,Tint.b));\n"
                "bool chair=k==3 && sat<.006f;\n"
                "if(k==3 && !chair) dye=1.f;\n"
                "bool frame=k==4 || k==12;\n"
                "bool steel=frame && sat<.06f && hi<.89f && hi>.055f;\n"
                "bool trim=k<=2 || k==14;\n"
                "float metal=steel?.81f:(trim?max(.44f,Metal):(frame?0.f:Metal));\n"
                "float3 paint=Tint*min(dye,1.f);\n"
                "float grain=clamp(Film.y,-.085f,.085f);\n"
                "paint*=1.f+grain*(steel?.63f:.42f)-Film.z*(metal>.21f?.061f:.18f);\n"
                "float3 frost=float3(.762f,.802f,.854f)*(1.f+.31f*grain);\n"
                "return float4(saturate(lerp(paint,frost,Film.w)),metal*(1.f-Film.w));"),-480);
        Pigment->OutputType=CMOT_Float4;
        Input(Pigment,TEXT("DyeR"),DyeR);
        Input(Pigment,TEXT("DyeG"),DyeG);
        Input(Pigment,TEXT("DyeB"),DyeB);
        Input(Pigment,TEXT("Film"),Film);
        Input(Pigment,TEXT("Metal"),Metallic);
        auto* Paint=Half(Pigment,false,-420);
        auto* Coating=Half(Pigment,true,-300);
        Data->BaseColor.Connect(0,Paint);
        Data->Metallic.Connect(0,Coating);
        auto* Polish=Custom(TEXT("Shop finish"),TEXT(
                "int k=int(floor(RoadTag.y+.5f));\n"
                "float3 n=dot(SurfaceNormal,SurfaceNormal)>.000001f?normalize(SurfaceNormal):float3(0.f,0.f,1.f);\n"
                "float3 axis=abs(n.z)<.956f ? float3(0.f,0.f,1.f):float3(1.f,0.f,0.f);\n"
                "float3 tangent=normalize(cross(axis,n));\n"
                "float3 micro=Film.x*tangent+Film.y*cross(n,tangent);\n"
                "float3 shade=normalize(n+micro*(1.f-.72f*Film.w));\n"
                "bool cloth=k>=7 && k<=10;\n"
                "float rough=cloth?.801f:(k==5?.493f:(k==3?.427f:Finish));\n"
                "if(k==4 || k==12) rough=MetallicCoat>.5f?.285f:.462f;\n"
                "rough+=.36f*min(.27f,abs(Film.y));\n"
                "rough=lerp(rough,max(.185f,rough*.45f),Film.z);\n"
                "return float4(shade,clamp(lerp(rough,.886f,Film.w),.18f,.98f));"),82);
        Polish->OutputType=CMOT_Float4;
        Input(Polish,TEXT("Film"),Film);
        Input(Polish,TEXT("SurfaceNormal"),Face);
        Input(Polish,TEXT("Finish"),Roughness);
        Input(Polish,TEXT("MetallicCoat"),Coating);
        Data->Normal.Connect(0,Half(Polish,false,0));
        Data->Roughness.Connect(0,Half(Polish,true,120));
        auto* Spill=Custom(TEXT("Shop spill"),TEXT(
                "int k=int(floor(RoadTag.y+.5f));\n"
                "float3 spill=float3(SpillR,SpillG,SpillB);\n"
                "if(k==3) return spill*(Paint*2.8f+.2f);\n"
                "float3 gain=max(0.f,float3(DyeR,DyeG,DyeB)-1.f);\n"
                "float3 glow=(k==13 || k==14) ? gain*Paint : float3(0.f,0.f,0.f);\n"
                "return spill+glow;"),630);
        Input(Spill,TEXT("SpillR"),PerShop(3));
        Input(Spill,TEXT("SpillG"),PerShop(4));
        Input(Spill,TEXT("SpillB"),PerShop(5));
        Input(Spill,TEXT("DyeR"),DyeR);
        Input(Spill,TEXT("DyeG"),DyeG);
        Input(Spill,TEXT("DyeB"),DyeB);
        Input(Spill,TEXT("Paint"),Paint);
        Data->EmissiveColor.Connect(0,Spill);
        M->PostEditChange();
        return;
    }
    if (Style==TEXT("turning"))
    {
        // Cut follows the local axis through swings and world rebases.
        // Keep the untagged far mesh on the stock vertex colour and finish.
        auto* Cut=Custom(TEXT("Turned grain"),TEXT(
                "float2 d=fwidth(Ribbon);\n"
                "int kind=int(floor(RoadTag.y+.5f));\n"
                "if (kind==0) return 0.f;\n"
                "float pi2=6.28318530718f;\n"
                "float a=pi2*(frac(Ribbon.x+.5f)-.5f);\n"
                "float v=Ribbon.y;\n"
                "float radius=max(.0003f,RoadTag.x);\n"
                "float2 slope=0.f;\n"
                "float mark=0.f,oxide=0.f;\n"
                "if (kind==1 || kind==2) {\n"
                "    bool cap=kind==2;\n"
                "    bool beam=radius>.032f;\n"
                "    float scale=beam?1.f:.148f;\n"
                "    float2 p=(cap?Ribbon:radius*float2(cos(a),sin(a)))/scale;\n"
                "    float z=cap?0.f:v/scale;\n"
                "    float crossPx=cap ? length(d)/scale : pi2*radius*d.x/scale;\n"
                "    float lengthPx=cap ? crossPx : d.y/scale;\n"
                "    float coat=1.f-smoothstep(.007f,.032f,crossPx+.45f*lengthPx);\n"
                "    [branch] if(coat>.0001f) {\n"
                "        // Growth follows an eccentric pith through the cylinder and\n"
                "        // its cross section. A small axial wander bends the latewood.\n"
                "        float2 path=float2(sin(3.71f*z),sin(5.29f*z+.92f));\n"
                "        float2 q=p+float2(.0157f,-.0128f)+.0067f*path;\n"
                "        q+=.0023f*float2(sin(44.f*p.y+7.9f*z),cos(52.f*p.x-3.47f*z));\n"
                "        q.y*=1.071f;\n"
                "        float r=length(q);\n"
                "        float2 ray=q/max(.00001f,r);\n"
                "        float2 growth=q;\n"
                "        float knot=0.f,ink=0.f,drift=0.f;\n"
                "        float2 scar=0.f;\n"
                "        if(!cap) {\n"
                "            float2 bends=beam?float2(.43f,-.24f):float2(.95f,-.72f);\n"
                "            float2 pos=beam?float2(1.284f,.697f):float2(1.9f,.54f);\n"
                "            float2 da=a-bends;\n"
                "            float2 dx=sin(da)*radius/scale;\n"
                "            float2 dz=(z-pos)*float2(.479f,.663f)+float2(.28f,-.42f)*dx;\n"
                "            dx+=.0024f*sin(106.f*dz+.78f*sin(183.f*dx))+.0013f*sin(149.f*dx);\n"
                "            float2 fall=1.f-cos(da);\n"
                "            float2 dist=sqrt(dx*dx+dz*dz+.032f*fall*fall);\n"
                "            float2 halo=1.f-smoothstep(.004f,.052f,dist);\n"
                "            float2 core=1.f-smoothstep(.005f,.018f,dist);\n"
                "            float blur=1.f-smoothstep(.002f,.009f,crossPx+.6f*lengthPx);\n"
                "            drift=dot(dx*halo,float2(-1.18f,-.92f));\n"
                "            growth+=.0087f*ray*dot(halo,float2(1.f,-.71f));\n"
                "            knot=saturate(core.x+.84f*core.y)*blur;\n"
                "            ink=dot(sin(1138.f*dist+2.2f*sin(347.f*dz)),core)*blur;\n"
                "            scar=float2(dot(core,dx),dot(core,dz))*7.4f*blur;\n"
                "        }\n"
                "        float distR=length(growth);\n"
                "        float rate=distR*1328.f+3.24f*sin(167.f*distR)+.93f*sin(421.f*distR);\n"
                "        float waver=sin(31.f*q.y+z*8.7f)*sin(47.f*q.x-z*4.f);\n"
                "        float phase=rate+1.97f*waver+.72f*sin(96.f*q.y+141.f*q.x+z*5.15f);\n"
                "        float annual=sin(phase);\n"
                "        float filterSpan=cap?crossPx:crossPx*.41f+lengthPx*.083f;\n"
                "        float fine=1.f-smoothstep(.00057f,.0022f,filterSpan);\n"
                "        float density=sin(phase*.327f+1.7f*waver);\n"
                "        float late=smoothstep(.37f,.98f,annual);\n"
                "        mark=(.083f*density+.042f*waver)*coat+(.043f-.194f*late)*fine;\n"
                "        if(cap) {\n"
                "            float border=length(p)/max(.0001f,radius/scale);\n"
                "            float2 cut=float2(dot(ray,float2(.828f,-.56f)),dot(ray,float2(.394f,.919f)));\n"
                "            cut+=.014f*sin(float2(237.f,183.f)*r+3.2f*ray.y);\n"
                "            float2 split=1.f-smoothstep(.002f,.019f,abs(cut));\n"
                "            float fissure=split.x*smoothstep(.39f+.35f*saturate(ray.y),.88f,border);\n"
                "            fissure+=split.y*smoothstep(.68f,.98f,border)*saturate(.36f-ray.x);\n"
                "            mark+=.046f*sin(69.f*r)*coat-.53f*fissure*fine;\n"
                "            slope=ray*(.079f*cos(phase)*fine);\n"
                "        } else {\n"
                "            float theta=a+drift*scale/radius;\n"
                "            float wave=2.91f*sin(7.f*theta-6.2f*z)+.72f*sin(19.f*theta+9.f*z);\n"
                "            float fibre=sin(127.f*theta+wave+.71f*phase);\n"
                "            float fade=1.f-smoothstep(.00046f,.0021f,crossPx+.048f*lengthPx);\n"
                "            float pore=smoothstep(.76f,1.f,fibre)*smoothstep(-.86f,.46f,sin(37.f*theta+51.f*z))*fade;\n"
                "            float sap=sin(19.f*theta+1.57f*sin(11.f*theta-2.73f*z)+waver);\n"
                "            float hair=sin(217.f*theta+1.5f*wave+5.5f*sin(12.f*theta-2.f*z));\n"
                "            float splits=smoothstep(.905f,.99f,hair)*smoothstep(.06f,.83f,sap+.66f*fibre);\n"
                "            mark+=.072f*sap*coat-.127f*pore-.149f*fade*splits-.563f*knot+.164f*ink;\n"
                "            slope=float2(.034f*cos(phase)*fine+.05f*fibre*fade,.012f*pore)+scar;\n"
                "        }\n"
                "    }\n"
                "} else if (kind==3) {\n"
                "    float lay=7.f*a+v*139.f;\n"
                "    float fine=1.f-smoothstep(.13f,.43f,7.f*d.x+22.f*d.y);\n"
                "    float fuzz=sin(lay+.67f*sin(2.f*a+v*76.f))*fine;\n"
                "    mark=.22f*fuzz;\n"
                "    slope=float2(.103f,-.047f)*fuzz;\n"
                "} else if (kind==6) {\n"
                "    float2 p=Ribbon-float2(.5f,.54f);\n"
                "    float2 q=float2(abs(p.x),p.y);\n"
                "    float2 u=float2(q.x*.766f+q.y*.643f,-q.x*.643f+q.y*.766f)-float2(.14f,.025f);\n"
                "    float heart=abs(length(p*float2(1.58f,.76f))-.186f);\n"
                "    float wings=abs(length(u*float2(1.64f,.79f))-.181f);\n"
                "    float border=min(.44f-abs(p.x),.454f-abs(p.y+.04f));\n"
                "    float dist=min(min(heart,wings),abs(border));\n"
                "    float lineWidth=max(d.x,d.y);\n"
                "    float fine=1.f-smoothstep(.012f,.05f,lineWidth);\n"
                "    float edge=(1.f-smoothstep(.003f,.009f+.46f*lineWidth,dist))*fine;\n"
                "    mark=.33f*edge;\n"
                "    float stain=1.f-smoothstep(.049f,.127f,lineWidth);\n"
                "    oxide=.16f+.11f*sin(21.f*p.x)*cos(14.f*p.y)*stain-.25f*edge;\n"
                "    slope=.078f*edge*float2(sign(p.x),-1.f);\n"
                "} else {\n"
                "    float face=1.f-smoothstep(.008f,.046f,d.x+2.4f*d.y);\n"
                "    float polish=1.f-smoothstep(.12f,.43f,421.f*d.y+3.f*d.x);\n"
                "    float cloud=sin(a*5.f+v*89.f)*cos(a*7.f+v*63.f)+.42f*sin(a*13.f-v*147.f);\n"
                "    float lathe=sin(pi2*421.f*v+.31f*sin(3.f*a))*polish;\n"
                "    float pit=smoothstep(.53f,1.34f,cloud)*face;\n"
                "    oxide=pit*(kind==4 ? .34f : .47f);\n"
                "    mark=.092f*cloud*face+.06f*lathe;\n"
                "    slope=float2(.022f*cloud*face,.037f*lathe-.079f*pit);\n"
                "}\n"
                "return float4(slope,mark,saturate(oxide));"),-930);
        Cut->OutputType=CMOT_Float4;
        auto* Pigment=Custom(TEXT("Turned pigment"),TEXT(
                "int kind=int(floor(RoadTag.y+.5f));\n"
                "if (kind==0) return float4(Tint,Metal);\n"
                "float3 colour=Tint*(1.f+Cut.z);\n"
                "float wet=saturate(Wetness);\n"
                "if (kind<4) return float4(saturate(colour*(1.f-.21f*wet)),0.f);\n"
                "bool iron=kind==4;\n"
                "float3 oxide=iron ? float3(.103f,.057f,.029f) : float3(.033f,.119f,.089f);\n"
                "float3 base=colour*(iron ? 1.54f : 1.19f);\n"
                "float3 coat=lerp(base,oxide,Cut.w)*(1.f-.067f*wet);\n"
                "return float4(saturate(coat),(iron ? .77f : .73f)*(1.f-.94f*Cut.w));"),-540);
        Pigment->OutputType=CMOT_Float4;
        Input(Pigment,TEXT("Cut"),Cut);
        Input(Pigment,TEXT("Metal"),Metallic);
        Data->BaseColor.Connect(0,Half(Pigment,false,-420));
        Data->Metallic.Connect(0,Half(Pigment,true,-300));
        auto* Polish=Custom(TEXT("Turned finish"),TEXT(
                "int kind=int(floor(RoadTag.y+.5f));\n"
                "if (kind==0) return float4(0.f,0.f,1.f,Finish);\n"
                "float wet=saturate(Wetness);\n"
                "float rough=kind==3 ? .863f : (kind<4 ? .563f : (kind==4 ? .428f : .348f));\n"
                "rough+=.26f*Cut.w-.18f*Cut.z;\n"
                "rough=lerp(rough,max(.224f,rough*.66f),wet);\n"
                "float3 n=normalize(float3(Cut.xy*(1.f-.41f*wet),1.f));\n"
                "return float4(n,clamp(rough,.21f,.97f));"),-100);
        Polish->OutputType=CMOT_Float4;
        Input(Polish,TEXT("Cut"),Cut);
        Input(Polish,TEXT("Finish"),Roughness);
        Data->Normal.Connect(0,Half(Polish,false,0));
        Data->Roughness.Connect(0,Half(Polish,true,120));
        M->PostEditChange();
        return;
    }
    if (Style==TEXT("yard"))
    {
        // The editor puts object metres in the two unused UV channels.
        // Both the kiln marks and the powder boundary stay on the same
        // tile when the live origin moves. No per-building texture sets.
        auto* Face=Node<UMaterialExpressionVertexInterpolator>(M,-1100,970);
        Face->Input.Connect(0,Node<UMaterialExpressionVertexNormalWS>(M,-1550,970));
        M->bTangentSpaceNormal=false;
            // The bell hangs under a roof. No outdoor powder or rain
            // collects on embossed projections under the eaves.
        auto* Film=Custom(TEXT("Yard deposits"),TEXT(
            "float3 p=float3(Ribbon,RoadTag.x);\n"
            "float3 n=dot(SurfaceNormal,SurfaceNormal)>.000001f?normalize(SurfaceNormal):float3(0.f,0.f,1.f);\n"
            "float span=max(length(ddx(p)),length(ddy(p)));\n"
            "float broad=1.f-smoothstep(.022f,.095f,span);\n"
            "float fine=1.f-smoothstep(.00065f,.0036f,span);\n"
            "bool timber=RoadTag.y>2.5f && RoadTag.y<3.5f;\n"
            "bool bronze=RoadTag.y>3.5f;\n"
            "float mark=0.f;\n"
            "[branch] if(broad>0.f){\n"
            "    float3 phase=mul(float3x3(21.f,16.f,8.f,-7.f,25.f,17.f,12.f,8.f,32.f),p);\n"
            "    float3 wave=sin(phase+sin(phase.yzx*.31f));\n"
            "    mark=broad*(wave.x*wave.y*.71f+wave.z*.29f);\n"
            "    [branch] if(bronze){\n"
            "        float3 spots=sin(phase.zxy*4.9f+wave.yzx*3.2f);\n"
            "        float bloom=(1.f-smoothstep(.004f,.016f,span))*spots.x*spots.y;\n"
            "        mark=clamp(.79f*mark+.21f*bloom,-1.f,1.f);\n"
            "    }\n"
            "}\n"
            "if(bronze) return float4(0.f,0.f,mark,fine);\n"
            "float sky=smoothstep(.16f,.89f,n.z);\n"
            "float wet=saturate(Wetness*(timber?.18f:(.32f+.71f*sky))*(1.f+.16f*mark));\n"
            "float pack=saturate(SnowCover)*smoothstep(.18f,.76f,n.z+.14f*mark);\n"
            "float snow=timber?0.f:saturate(pack+2.4f*mark*pack*(1.f-pack));\n"
            "return float4(wet,snow,mark,fine);"),-1020);
        Film->OutputType=CMOT_Float4;
        Input(Film,TEXT("SurfaceNormal"),Face);
        auto* Pigment=Custom(TEXT("Yard pigment"),TEXT(
            "float wet=Coat.x,snow=Coat.y,mark=Coat.z;\n"
            "bool iron=RoadTag.y>1.5f && RoadTag.y<2.5f;\n"
            "float oxide=iron?smoothstep(.12f,.78f,mark):0.f;\n"
            "if(RoadTag.y>3.5f){\n"
            "    float pit=smoothstep(.29f,.73f,mark);\n"
            "    float hollow=smoothstep(-.013f,.032f,Tint.g-Tint.r);\n"
            "    float patina=saturate(.48f*hollow+pit*(.62f+.37f*hollow));\n"
            "    float3 bronze=Tint*(1.f+.09f*mark);\n"
            "    float3 salt=float3(.041f,.119f,.096f)*(1.f+.33f*mark);\n"
            "    return float4(saturate(lerp(bronze,salt,patina)),saturate(Metal*(1.f-.92f*patina)));\n"
            "}\n"
            "float3 a=Tint*(1.f+mark*(iron?.18f:.107f));\n"
            "a=lerp(a,a*float3(1.21f,.77f,.58f),oxide);\n"
            "a*=1.f-wet*(iron?.095f:.316f);\n"
            "float3 powder=float3(.783f,.821f,.868f)*(1.f+.049f*mark);\n"
            "return float4(saturate(lerp(a,powder,snow)),saturate(Metal*(1.f-snow)*(1.f-.72f*oxide)));"),-510);
        Pigment->OutputType=CMOT_Float4;
        auto* Coat=Half(Film,false,-700);
        Input(Pigment,TEXT("Coat"),Coat);
        Input(Pigment,TEXT("Metal"),Metallic);
        Data->BaseColor.Connect(0,Half(Pigment,false,-415));
        Data->Metallic.Connect(0,Half(Pigment,true,-295));
        auto* Polish=Custom(TEXT("Yard finish"),TEXT(
            "float3 n=dot(SurfaceNormal,SurfaceNormal)>.000001f?normalize(SurfaceNormal):float3(0.f,0.f,1.f);\n"
            "float wet=Coat.x,snow=Coat.y,mark=Coat.z;\n"
            "bool iron=RoadTag.y>1.5f && RoadTag.y<2.5f;\n"
            "bool wood=RoadTag.y>2.5f && RoadTag.y<3.5f;\n"
            "bool bronze=RoadTag.y>3.5f;\n"
            "float rough=Finish+(iron?.088f:.04f)*mark;\n"
            "if(bronze) rough+=.21f*smoothstep(.29f,.73f,mark)+.15f*smoothstep(-.013f,.032f,Tint.g-Tint.r);\n"
            "float variance=dot(fwidth(n),fwidth(n));\n"
            "[branch] if(Grain>0.f){\n"
            "    float3 p=float3(Ribbon,RoadTag.x);\n"
            "    float3 q=p*(wood?float3(48.f,79.f,863.f):float3(607.f,719.f,851.f));\n"
            "    float3 pores=cos(q+sin(q.zxy*.37f))*sin(q.yzx);\n"
            "    float3 ridge=wood?float3(.14f*pores.x,.21f*pores.y,pores.z):pores;\n"
            "    float3 slope=ridge-n*dot(ridge,n);\n"
            "    float strength=wood?.046f:iron?.032f:bronze?.046f:.067f;\n"
            "    n=normalize(n+Grain*slope*lerp(strength*(1.f-.54f*wet),.099f,snow));\n"
            "    rough+=.064f*Grain*pores.y;\n"
            "}\n"
            "rough=lerp(rough,iron?.18f:.204f,wet);\n"
            "rough=lerp(rough,.897f,snow);\n"
            "return float4(n,saturate(sqrt(rough*rough+min(.12f,variance*.31f))));"),-100);
        Polish->OutputType=CMOT_Float4;
        Input(Polish,TEXT("Coat"),Coat);
        Input(Polish,TEXT("Grain"),Half(Film,true,320));
        Input(Polish,TEXT("SurfaceNormal"),Face);
        Input(Polish,TEXT("Finish"),Roughness);
        Data->Normal.Connect(0,Half(Polish,false,0));
        Data->Roughness.Connect(0,Half(Polish,true,120));
        M->PostEditChange();
        return;
    }
    if (bSeats || Style==TEXT("supporters"))
    {
        // The source sets seat colours and width independently. Preserve
        // the fixed size of the hall's enamel tags on the curved shell.
        auto PerChair=[&](int32 Index)
        {
            auto* Attribute=Node<UMaterialExpressionPerInstanceCustomData>(M,-1500,Index*170);
            Attribute->DataIndex=Index;
            auto* Varying=Node<UMaterialExpressionVertexInterpolator>(M,-1140,Index*170);
            Varying->Input.Connect(0,Attribute);
            return Varying;
        };
        if (!bSeats)
        {
            M->bUsedWithNanite=false;
            auto* Shirts=Custom(TEXT("Supporter colours"),TEXT(
                "float dye=RoadTag.x>.5f ? saturate(RoadTag.y) : 1.f;\n"
                "return Tint*lerp(1.f.xxx,float3(SeatR,SeatG,SeatB),dye);\n"),-435);
            Input(Shirts,TEXT("SeatR"),PerChair(0));
            Input(Shirts,TEXT("SeatG"),PerChair(1));
            Input(Shirts,TEXT("SeatB"),PerChair(2));
            Data->BaseColor.Connect(0,Shirts);
            M->PostEditChange();
            return;
        }
        // Reconstruct the enamel digits only on the original plate UV island.
        // Filter the strokes before the plate becomes a single pixel.
        auto* Colour=Custom(TEXT("Seat enamel"),TEXT(
            "bool inlay=Ribbon.x>2.f;\n"
            "float3 shell=2.f*Tint*(Ribbon.x<-.5f?float3(1.f,1.f,1.f):float3(SeatR,SeatG,SeatB));\n"
            "float2 tile=inlay?float2((Ribbon.x-8.f)*ChairWidth+.5f,Ribbon.y):Ribbon;\n"
            "float2 p=(tile-.5f)*float2(2.f,1.f);\n"
            "float2 aa=max(fwidth(p),.0001f);\n"
            "if(Ribbon.x<=0.f) return shell;\n"
            "float2 inset=(float2(1.f,.5f)-abs(p))/aa;\n"
            "float mask=inlay?saturate(min(inset.x,inset.y)+.5f):1.f;\n"
            "if(mask<=0.f) return shell;\n"
            "float num=round(Plate)+1.f;\n"
            "if(num>=10.f){\n"
            "    float tens=floor(num*.1f);\n"
            "    num=p.x<0.f?tens:num-tens*10.f;\n"
            "    p.x+=p.x<0.f?.235f:-.235f;\n"
            "}\n"
            "int digit=(int)num;\n"
            "if(digit==9){digit=6;p=-p;}\n"
            "float x=p.x,y=p.y;\n"
            "float dx=abs(x)-.14f;\n"
            "float top=abs(length(p-float2(0.f,.134f))-.127f);\n"
            "float bottom=abs(length(p+float2(0.f,.118f))-.142f);\n"
            "float s=0.f;\n"
            "if(digit==0){\n"
            "    s=abs(length(float2(x,max(abs(y)-.11f,0.f)))-.15f);\n"
            "}else if(digit==1){\n"
            "    s=length(float2(x-.022f,max(0.f,abs(y)-.251f)));\n"
            "    s=min(s,length(p-float2(clamp(x,-.125f,.145f),-.254f)));\n"
            "    float2 a=p-float2(-.105f,.158f),b=float2(.127f,.097f);\n"
            "    s=min(s,length(a-b*saturate(dot(a,b)/dot(b,b))));\n"
            "}else if(digit==2){\n"
            "    s=max(top,.179f-y);\n"
            "    float2 mid=float2(.125f,.038f);\n"
            "    float2 c=float2(-.136f,-.239f);\n"
            "    float2 slope=c-mid;\n"
            "    s=min(s,length(p-mid-slope*saturate(dot(p-mid,slope)/dot(slope,slope))));\n"
            "    s=min(s,length(float2(x-.126f,max(abs(y-.087f)-.047f,0.f))));\n"
            "    s=min(s,length(p-float2(clamp(x,-.136f,.14f),-.255f)));\n"
            "}else if(digit==3){\n"
            "    s=min(max(top,min(.19f-y,-x)),max(bottom,min(y+.17f,-x)));\n"
            "}else if(digit==4){\n"
            "    float2 a=p-float2(.068f,.248f),b=float2(-.218f,-.343f);\n"
            "    s=length(a-b*saturate(dot(a,b)/dot(b,b)));\n"
            "    s=min(s,length(float2(x-.075f,max(abs(y)-.25f,0.f))));\n"
            "    s=min(s,length(float2(max(dx,0.f),y+.094f)));\n"
            "}else if(digit==5){\n"
            "    s=max(bottom,min(y+.17f,-x));\n"
            "    s=min(s,length(float2(x+.12f,max(abs(y-.137f)-.113f,0.f))));\n"
            "    s=min(s,length(float2(max(abs(x)-.12f,0.f),y-.25f)));\n"
            "    s=min(s,length(float2(max(abs(x+.064f)-.055f,0.f),y-.018f)));\n"
            "}else if(digit==6){\n"
            "    s=min(bottom,max(abs(length(p-float2(.006f,.112f))-.15f),.113f-y));\n"
            "    s=min(s,length(float2(x+.144f,max(abs(y)-.115f,0.f))));\n"
            "}else if(digit==7){\n"
            "    float2 a=p-float2(.141f,.25f),b=float2(-.204f,-.503f);\n"
            "    s=min(length(a-b*saturate(dot(a,b)/dot(b,b))),length(float2(max(dx,0.f),y-.25f)));\n"
            "}else{\n"
            "    s=min(bottom,top);\n"
            "}\n"
            "float width=max(max(aa.x,aa.y)*.58f,.002f);\n"
            "float ink=1.f-smoothstep(.052f-width,.052f+width,s);\n"
            "ink=lerp(ink,.145f, smoothstep(.09f,.32f,width));\n"
            "float3 label=lerp(float3(.78354f,.76052f,.64448f),float3(.00913f,.01850f,.03560f),ink);\n"
            "return lerp(shell,label,mask);\n"),-680);
        Input(Colour,TEXT("SeatR"),PerChair(0));
        Input(Colour,TEXT("SeatG"),PerChair(1));
        Input(Colour,TEXT("SeatB"),PerChair(2));
        Input(Colour,TEXT("Plate"),PerChair(3));
        Input(Colour,TEXT("ChairWidth"),PerChair(4));
        Data->BaseColor.Connect(0,Colour);
        M->bTangentSpaceNormal=false;
        auto* Finish=Custom(TEXT("Seat mould"),TEXT(
            "float3 n=dot(SurfaceNormal,SurfaceNormal)>.000001f?normalize(SurfaceNormal):float3(0.f,0.f,1.f);\n"
            "float footprint=length(fwidth(Pcm));\n"
            "bool frame=Ribbon.x<-.5f;\n"
            "bool plate=Ribbon.x>0.f && Ribbon.x<=2.f;\n"
            "float rough=frame?.33f:plate?.29f:Resin;\n"
            "float band=1.f-smoothstep(.065f,.34f,footprint);\n"
            "[branch] if(band>0.f && !plate){\n"
            "    // Relief follows the object across the 1 km origin shift.\n"
            "    float3 cm=Pcm-100.f*floor(Pcm*.01f);\n"
            "    float3 q=frac(cm*float3(1.71f,1.93f,1.57f));\n"
            "    float3 grain=sin(6.2831853f*q) * cos(6.2831853f*q.yzx);\n"
            "    float3 slope=grain-n*dot(grain,n);\n"
            "    n=normalize(n+band*slope*(frame?.014f:.041f));\n"
            "    rough+=.046f*band*grain.x;\n"
            "}\n"
            "return float4(n,saturate(rough));"),-220);
        auto* SeatNormal=Node<UMaterialExpressionVertexInterpolator>(M,-1100,970);
        SeatNormal->Input.Connect(0,Node<UMaterialExpressionVertexNormalWS>(M,-1550,970));
        Input(Finish,TEXT("SurfaceNormal"),SeatNormal);
        Input(Finish,TEXT("Resin"),Roughness);
        Finish->OutputType=CMOT_Float4;
        Data->Normal.Connect(0,Half(Finish,false,-120));
        Data->Roughness.Connect(0,Half(Finish,true,70));
        auto* Hardware=Custom(TEXT("Seat hardware"),TEXT(
            "return Ribbon.x<-.5f?lerp(.16f,.79f,smoothstep(.04f,.52f,Tint.r*2.f)):Metal;"),370);
        Input(Hardware,TEXT("Metal"),Metallic);
        Hardware->OutputType=CMOT_Float1;
        Data->Metallic.Connect(0,Hardware);
        M->PostEditChange();
        return;
    }
    if (Style==TEXT("footshade"))
    {
        // The station positions these planes under shoes and bench seats.
        // Match footShadows in public/metro/metro-passengers.js.
        M->SetShadingModel(MSM_Unlit);
        Data->EmissiveColor.Connect(0,Base);
        auto* Shade=Custom(TEXT("Passenger contact"),TEXT(
            "float2 p=Ribbon*2.-1.;\n"
            "float2 q=float2(abs(p.x)-.19,p.y);\n"
            "float shoe=1.-smoothstep(.015,.34,length(q*float2(1.68,1.)));\n"
            "float shade=1.-smoothstep(.08,1.,length(p));\n"
            "return .28*shade+.32*shoe;\n"),120);
        Shade->OutputType=CMOT_Float1;
        Data->Opacity.Connect(0,Shade);
        M->PostEditChange();
        return;
    }
    if (Style==TEXT("notice"))
    {
        // Runtime data is a bounded RGBA copy of a detached sign face.
        M->SetShadingModel(MSM_Unlit);
        auto* Sign=Node<UMaterialExpressionTextureSampleParameter2D>(M,-410,0);
        Sign->ParameterName=TEXT("StationSign");
        Sign->Texture=LoadObject<UTexture2D>(nullptr,TEXT("/Engine/EngineResources/DefaultTexture.DefaultTexture"));
        Sign->SamplerType=SAMPLERTYPE_Color;
        Sign->Coordinates.Connect(0,UV);
        Sign->UpdateParameterGuid(true,true);
        Data->OpacityMask.Connect(4,Sign);
        Data->EmissiveColor.Connect(0,Sign);
        M->PostEditChange();
        return;
    }
    if (Style==TEXT("lightbox"))
    {
        M->SetShadingModel(MSM_Unlit);
        auto* Brightness=Node<UMaterialExpressionMultiply>(M,-390,0);
        Brightness->A.Connect(0,Base);
        Brightness->B.Connect(0,Param(TEXT("LampPower"),1.f,0));
        Data->EmissiveColor.Connect(0,Brightness);
        M->PostEditChange();
        return;
    }
    if (Style==TEXT("passage"))
    {
        M->SetShadingModel(MSM_Unlit);
        Data->EmissiveColor.Connect(0,Custom(TEXT("Arched passage"),TEXT(
            "// section.x is arclength and section.y is measured from the centreline.\n"
            "float d=Ribbon.x,u=abs(Ribbon.y),h=RoadTag.x;\n"
            "float2 p=float2(d,u+h);\n"
            "float2 px=max(fwidth(p),.0002);\n"
            "float2 pitch=float2(1.35,1.1);\n"
            "float2 edge=abs(frac(p/pitch+.5)-.5)*pitch;\n"
            "float2 m=saturate((.021+.5*px-edge)/px)*min(.042/px,1.);\n"
            "float joint=max(m.x,m.y);\n"
            "float toLamp=abs(frac(d/6.+.5)-.5)*6.;\n"
            "float pool=1./(1.+.95*toLamp*toLamp+.28*(h-2.)*(h-2.));\n"
            "float rail=step(.67,u)*step(u,.77)*step(-.99,h)*step(h,-.95);\n"
            "float daylight=saturate(RoadTag.y);\n"
            "float bounce=lerp(.36+1.52*pool,.97,daylight);\n"
            "return Tint*max(.12,.86-.42*joint)*bounce+rail*.092;\n"),-770));
        M->PostEditChange();
        return;
    }
    if (Style==TEXT("railpane"))
    {
        auto* Grazing=Node<UMaterialExpressionFresnel>(M,-860,180);
        Grazing->Exponent=3.f;
        Grazing->BaseReflectFraction=0.f;
        auto* Weight=Node<UMaterialExpressionMultiply>(M,-520,180);
        Weight->A.Connect(0,Grazing);
        Weight->ConstB=.34f;
        auto* AlphaLevel=Node<UMaterialExpressionAdd>(M,-240,180);
        AlphaLevel->A.Connect(0,Weight);
        AlphaLevel->ConstB=.26f;
        Data->BaseColor.Connect(0,Base);
        Data->Opacity.Connect(0,AlphaLevel);
        Data->Roughness.Connect(0,Param(TEXT("GlassBlur"),.16f,610));
        M->PostEditChange();
        return;
    }
    if (Style==TEXT("platform"))
    {
        const FString Coating = TEXT(
            "// Mesh-local metres from the game's finish tag and projection.\n"
            "float2 p=RoadTag;\n"
            "float family=round(Ribbon.x);\n"
            "float2 size=0.;\n"
            "float width=.003;\n"
            "float groutTone=.41;\n"
            "float rough=.62;\n"
            "float metal=0.;\n"
            "float base=1.;\n"
            "float variance=.08;\n"
            "float fade=1.-smoothstep(.001,.016,length(fwidth(p)));\n"
            "// Fixed local noise. No camera, clock or floating-world offset in the grain.\n"
            "float2 j=floor(p*float2(395.,561.));\n"
            "float3 n=frac(float3(j.xyx)*float3(.1031,.1030,.0973));\n"
            "n+=dot(n,n.yzx+33.33);\n"
            "float grain=(frac((n.x+n.y)*n.z)-.5)*fade;\n"
            "if(family==1.){ size=.62;rough=.34;variance=.22; }\n"
            "else if(family==2.){ size=float2(.455,.228);rough=.29; }\n"
            "else if(family==3.){\n"
            "    metal=.62;rough=.29+.16*grain;\n"
            "    float streak=sin(p.y*2891.)*sin(p.y*317.)*fade;\n"
            "    base=1.15+.22*streak;\n"
            "}\n"
            "else if(family==4.){ size=float2(2.4,1.7);width=.002;groutTone=.78;rough=.48;variance=.24; }\n"
            "else if(family==5.){\n"
            "    float2 repeatUV=p*float2(20.,31.);\n"
            "    float weave=sin(6.283185*(repeatUV.x+repeatUV.y))*sin(6.283185*(repeatUV.x-repeatUV.y));\n"
            "    base=1.+.26*weave*(1.-smoothstep(.12,.52,length(fwidth(repeatUV))));\n"
            "    p.x+=.26;size=float2(.52,4.);width=.018;groutTone=.61;rough=.93;variance=.36;\n"
            "}\n"
            "else if(family==6.){ size=float2(.30,.9);width=.006;metal=.16;groutTone=.54;base=1.32; }\n"
            "else if(family==7.){\n"
            "    float stud=1.-smoothstep(.009,.015,length((frac(p/.06+.5)-.5)*.06));\n"
            "    float relief=stud*(1.-smoothstep(.01,.05,length(fwidth(p))));\n"
            "    base=.89+.20*relief;rough=.75-.36*relief;\n"
            "}\n"
            "else if(family==8.){rough=.29;base=.63+.37*smoothstep(0.,.36,Ribbon.y);}\n"
            "else if(family==10.||family==11.){\n"
            "    size=family==11.?float2(.1,.1):float2(.216,.096);\n"
            "    width=.0044;groutTone=.16;rough=.235;variance=.15;\n"
            "    base=.63+.37*smoothstep(0.,.48,Ribbon.y);\n"
            "}\n"
            "else if(family==12.){\n"
            "    size=float2(1.,.82);p.x=.5;rough=.43;variance=.35;\n"
            "    base=.74+.30*smoothstep(.38,.72,Ribbon.y);\n"
            "}\n"
            "else if(family==13.){size=float2(.603,8.41);width=.004;base=1.16;rough=.52;groutTone=.52;}\n"
            "else if(family>=15. && family<=17.){\n"
            "    size=family==17.?float2(.163,.163):(family==16.?float2(.57,.79):float2(.095,.106));\n"
            "    width=family==16.?.003:.0036;groutTone=.27;rough=.25;\n"
            "}\n"
            "else if(family>=18.){\n"
            "    size=family>=19.?float2(2.4,.142):float2(1.2,.6);\n"
            "    width=family>=19.?.011:.004;rough=.47;groutTone=.39;\n"
            "}\n"
            "float2 pitch=max(size,.001);\n"
            "float2 px=max(fwidth(p),.0002);\n"
            "float2 edge=abs(frac(p/pitch+.5)-.5)*pitch;\n"
            "float2 mark=saturate((width+.5*px-edge)/px)*min(2.*width/px,1.);\n"
            "float joint=size.x>0.?max(mark.x,mark.y):0.;\n"
            "float2 cell=floor(p/pitch);\n"
            "float3 salt=frac(float3(cell.xyx)*float3(.1031,.1030,.0973));\n"
            "salt+=dot(salt,salt.yzx+33.33);\n"
            "float speckle=(frac((salt.x+salt.y)*salt.z)-.5)*(1.-smoothstep(.2,1.1,length(px/pitch)));\n"
            "float variation=(family==1.||family==2.||family==10.||family==11.||family==17.)?.14:0.;\n"
            "float light=base*(1.+grain*variance+variation*speckle)*lerp(1.,groutTone,joint);\n");
        Data->BaseColor.Connect(0,Custom(TEXT("Station finish"),Coating + TEXT("return Tint*light;"),-830));
        auto* Finish=Custom(TEXT("Station roughness"),Coating + TEXT("return saturate(rough+.39*joint+.083*grain);"),-290);
        Finish->OutputType=CMOT_Float1;
        auto* Metal=Custom(TEXT("Station metal"),Coating + TEXT("return metal;"),220);
        Metal->OutputType=CMOT_Float1;
        Data->Roughness.Connect(0,Finish);
        Data->Metallic.Connect(0,Metal);
        M->PostEditChange();
        return;
    }
    const FString Soil = TEXT(
        "// Tileable snow and damp patches. Derive the pixel footprint before\n"
        "// wrapping. Fixed integer periods keep the field continuous on recenter.\n"
        "float extent=length(fwidth(Pcm.xy))*.01;\n"
        "float2 land=frac(Pcm.xy*.00001);\n"
        "float mottling=0.;\n"
        "[unroll] for(int octave=0;octave<3;++octave){\n"
        "    uint size=octave==0?37u:(octave==1?161u:733u);\n"
        "    float filter=1.-smoothstep(.19,.85,extent*float(size)*.001);\n"
        "    float2 q=land*float(size);\n"
        "    uint2 ij=uint2(floor(q));\n"
        "    uint4 v=uint4(ij.x,ij.x+1u,ij.x,ij.x+1u)%size;\n"
        "    v+=uint4(ij.y,ij.y,ij.y+1u,ij.y+1u)%size*7283u;\n"
        "    v=(v+59u)*0x7feb352du; v^=v>>15; v*=0x846ca68bu; v^=v>>16;\n"
        "    float4 field=float4(v>>8)*(1./16777216.);\n"
        "    float2 uvn=smoothstep(0.,1.,frac(q));\n"
        "    float2 pair=lerp(field.xz,field.yw,uvn.x);\n"
        "    float weight=octave==0?.52f:(octave==1?.31f:.17f);\n"
        "    mottling+=(lerp(pair.x,pair.y,uvn.y)-.5)*filter*weight;\n"
        "}\n");
    const FString Drops = TEXT(
        "// Active drops excite a film. A damp surface alone does not.\n"
        "float2 puddleSlope=0.;\n"
        "float footprint=length(fwidth(Pcm.xy))*.01;\n"
        "float rippleStrength=RainRate*(1.-smoothstep(.018,.085,footprint));\n"
        "if(rippleStrength>.0001){\n"
        "    [unroll] for(int j=0;j<2;++j){\n"
        "        float2 cellPos=frac(Pcm.xy*.00001)*4000.+float(j)*float2(.37,.81);\n"
        "        uint2 c=uint2(floor(cellPos))%4000u;\n"
        "        uint h=(c.x+4000u*c.y+16000000u*uint(j)+1u)*0x7feb352du;\n"
        "        h^=h>>15; h*=0x846ca68bu; h^=h>>16;\n"
        "        float3 random=float3(uint3(h,h>>10,h>>20)&1023u)/1023.;\n"
        "        float age=frac(SecondsInScene*1.81+random.z);\n"
        "        float2 delta=(frac(cellPos)-.5-(random.xy-.5)*.26)*.25;\n"
        "        float r=max(.0005,length(delta));\n"
        "        float wave=r-.008-.085*age;\n"
        "        float fade=smoothstep(0.,.12,age)*(1.-smoothstep(.4,1.,age));\n"
        "        float amplitude=fade*(1.-smoothstep(.073,.091,r))*exp2(-5200.*wave*wave);\n"
        "        puddleSlope+=amplitude*delta/r*sin(wave*228.);\n"
        "    }\n"
        "    puddleSlope*=rippleStrength;\n"
        "}\n");
    if (Style == TEXT("rail"))
    {
        Data->BaseColor.Connect(0,Base);
        Data->EmissiveColor.Connect(0,Custom(TEXT("Rail lights"),TEXT(
            "return Tint * RoadTag.x * NightAmount;"),-760));
    }
    else if (Style == TEXT("portrait1"))
    {
        Data->BaseColor.Connect(0, Base);
        Data->Roughness.Connect(4, Base);
    }
    else if (Style == TEXT("portrait2"))
    {
        // KWP1 packs sRGB and the surface kind. The two UV channels
        // hold the rest position in cm, independent of world origin and
        // animation. Attenuate pore and thread detail below pixel size.
        const FString Grain = TEXT(
            "float3 p=float3(Ribbon,RoadTag.x)*10.0; float kind=round(RoadTag.y);\n"
            "float skin=kind==1.0, lip=kind==2.0, eye=kind==3.0||kind==8.0;\n"
            "float hair=kind==4.0||kind==5.0, cloth=kind==7.0;\n"
            "float footprint=max(length(ddx(p)),length(ddy(p)));\n"
            "float fine=1.0-smoothstep(.16,.61,footprint);\n"
            "float mid=1.0-smoothstep(.58,2.1,footprint);\n"
            "float3 q=p*2.47; float3 cell=floor(q); float3 d=frac(q)-.5;\n"
            "float3 n=frac(cell*float3(.1031,.1030,.0973)); n+=dot(n,n.yzx+33.33);\n"
            "float3 jitter=frac((n.xxy+n.yzz)*n.zyx)-.5; d-=.36*jitter;\n"
            "float pore=fine*max(0.0,1.0-8.0*dot(d,d));\n"
            "float waves=mid*sin(dot(p,float3(.64,1.31,2.22)))*cos(dot(p,float3(-.96,2.1,.83)));\n"
            "float weave=fine*sin((p.y+p.z*.31)*10.5)*sin((p.x-p.z*1.22)*9.6);\n");
        Data->BaseColor.Connect(0,Custom(TEXT("Portrait pigment"), Grain + TEXT(
            "float3 c=lerp(Tint/12.92,pow(max((Tint+.055)/1.055,0.0),2.4),step(.04045,Tint));\n"
            "float3 blood=float3(.012,-.008,-.012)*(skin+.62*lip)*waves;\n"
            "float finish=1.0-.153*skin*pore+cloth*(.102*weave+.021*waves)+.021*hair*waves;\n"
            "return saturate(c*(finish+blood));"),-1250));
        auto* Finish=Custom(TEXT("Portrait polish"), Grain + TEXT(
            "float value=lerp(SourceFinish,.48+.21*pore+.051*waves,skin);\n"
            "value=lerp(value,.294+.042*waves,lip); value=lerp(value,.167,eye);\n"
            "value=lerp(value,.429+.064*waves,hair);\n"
            "return clamp(value+cloth*(.07*weave+.02*waves),.085,1.0);"),110);
        Input(Finish,TEXT("SourceFinish"),Base,4);
        Finish->OutputType=CMOT_Float1;
        Data->Roughness.Connect(0,Finish);
        auto* Shine=Custom(TEXT("Portrait reflection"), TEXT(
            "float kind=round(RoadTag.y);\n"
            "return kind==1.0?.34f:(kind==3.0||kind==8.0?.59f:(kind==7.0?.26f:.44f));"),380);
        Shine->OutputType=CMOT_Float1;
        Data->Specular.Connect(0,Shine);
        auto* Inlay=Custom(TEXT("Portrait jewellery"), TEXT(
            "return round(RoadTag.y)==6.0?.79:0.0;"),615);
        Inlay->OutputType=CMOT_Float1;
        Data->Metallic.Connect(0,Inlay);
        Data->Normal.Connect(0,Custom(TEXT("Portrait grain"), Grain + TEXT(
            "float2 slope=.13*skin*pore*d.yz+.022*(skin+.3*lip)*waves*float2(1.0,-.63);\n"
            "slope+=.058*cloth*float2(weave,.45*waves);\n"
            "return normalize(float3(slope,1.0));"),885));
    }
    else if (Style == TEXT("wall") || Style == TEXT("shop") || Style == TEXT("glass"))
    {
        // Ribbon holds the worker's perimeter bay and storey. The high
        // bits of its original V channel travel separately in RoadTag to
        // preserve the identity of each window through Unreal origin shifts.
        // Match src/night-windows.js unsigned sample() even for negative rows.
        // Vertex alpha carries the wall class and finish written by
        // tools/pc/world/facade-finish.mjs. The opening sizes and recesses
        // are the tables of public/props-ext/facade-relief.js.
        // The glass sits behind the wall: the view ray enters the opening
        // and ends on the pane, a reveal, the sill or the head. This costs
        // no triangles, but the outline of a building stays flat.
        M->bTangentSpaceNormal = false;
        const FString Grid = TEXT(
            "float3 p=Pcm*.01; float3 g=cross(ddx(Eye),ddy(Eye)); float3 n=g*rsqrt(max(.0000000001,dot(g,g)));\n"
            "n*=1.-2.*step(0.,dot(n,Eye)); float3 way=Eye*rsqrt(max(.0001,dot(Eye,Eye)));\n"
            "bool nativeCell=RoadTag.x>=.5; bool retail=RoadTag.y>1.5;\n"
            "float2 xy=float2(lerp(p.x,p.y,step(abs(n.y),abs(n.x))),p.z);\n"
            "float2 q=lerp(xy/float2(2.68,3.15),Ribbon,step(.5,RoadTag.x));\n"
            "int2 ij=int2(floor(q)); int tag=max(0,(int)round(RoadTag.x)-1);\n"
            "uint key=(uint)((tag>>1)+1)*73856093u;\n"
            "uint4 h=uint4(key^((uint)ij.x*19349663u)^((uint)ij.y*83492791u),key^((uint)(-17)*83492791u),\n"
            " key^((uint)(-53)*19349663u)^((uint)(-59)*83492791u),key^((uint)ij.x*19349663u)^((uint)(ij.y+203)*83492791u));\n"
            "h=(h^(h>>16u))*0x7feb352du; float4 seed=(float4)((h^(h>>15u))&65535u)/65536.;\n"
            "float rnd=seed.x; float2 pixel=max(fwidth(q),.00001);\n"
            "bool office=(tag&1)!=0; float4 type=frac(seed.y*float4(51.4,72.84,3.52,9.72));\n"
            "int code=ClassCode>.99?-1:(int)floor(ClassCode*32.);\n"
            "int kind=clamp(code>>2,0,7); int skin=code&3; kind=code<0?1+4*(tag&1):kind; kind=retail?8:kind;\n"
            "// opening from x to 1-x and from y to z, recess in metres\n"
            "const float4 holes[9]={float4(.07,.16,.90,.12),float4(.21,.23,.80,.18),float4(.02,.24,.79,.16),\n"
            " float4(.12,.41,.82,.17),float4(.24,.23,.79,.20),float4(.09,.20,.84,.15),float4(.12,.24,.76,.14),\n"
            " float4(.025,.17,.985,.05),float4(.06,.11,.89,.12)};\n"
            "// outer frame, gap of the bars from the middle, height of the rail (0 = below the sash) and joinery: 1 sashes, 2 bars, 4 rail\n"
            "const float4 bars9[9]={float4(.045,0.,0.,6.),float4(.094,0.,.64,7.),float4(.094,0.,0.,7.),float4(.094,.13,0.,3.),\n"
            " float4(.094,0.,0.,3.),float4(.045,.1667,0.,6.),float4(.094,0.,0.,7.),float4(.03,0.,0.,0.),float4(.045,0.,0.,0.)};\n"
            "float4 hole=holes[kind]; float4 make=bars9[kind];\n"
            "float2 lo=hole.xy; float2 hi=float2(1.-hole.x,hole.z);\n"
            "float service=kind==5?4.:fmod(kind*2.+1.,5.);\n"
            "bool louvre=nativeCell && !retail && kind!=3 && kind!=4 && kind!=6 && kind<7 && ij.y>=10+(int)service &&\n"
            " fmod(ij.y-10.-service,12.+service)<.5;\n"
            "// metres along the wall and up, from the camera-relative position, exact at any distance from the origin\n"
            "float3 side=normalize(float3(-n.y,n.x,0.)+float3(.00001,0.,0.));\n"
            "// Lumen captures cards of Nanite meshes in a compute pass where the engine defines ddx(x) as 0, so keep it whole\n"
            "float3 ex=ddx(Eye); float3 ey=ddy(Eye);\n"
            "float2 dx=float2(dot(ex,side),ex.z)*.01; float2 dy=float2(dot(ey,side),ey.z)*.01;\n"
            "float2 per=(dx*ddx(q)+dy*ddy(q))/max(dx*dx+dy*dy,.0000000001);\n"
            "float2 turn=2.*step(0.,per)-1.; per=clamp(abs(per),.05,3.);\n"
            "float2 px=max(abs(dx)+abs(dy),.0001);\n"
            "float facing=step(abs(n.z),.45)*step(-.1,RoadTag.y)*(louvre?0.:1.);\n"
            "float roof=smoothstep(.9,.998,abs(n.z)); float2 lod=smoothstep(.27,1.23,pixel);\n"
            "float filtered=max(lod.x,lod.y); float2 meanPane=hi-lo;\n"
            "float2 at=frac(q); float2 rim=min(at-lo,hi-at)/per;\n"
            "float2 cover=saturate(rim/px+.5); float opening=cover.x*cover.y*facing;\n"
            "// walk from the wall plane to the depth of the glass\n"
            "float2 slope=float2(dot(way,side),way.z)*turn/max(.10,-dot(way,n));\n"
            "float depth=hole.w*(1.-smoothstep(.05,.30,max(pixel.x,pixel.y)));\n"
            "float2 room=lerp(at-lo,hi-at,step(0.,slope))/per; float2 reach=max(room,0.)/max(abs(slope),.0001);\n"
            "float stop=min(reach.x,reach.y); bool jamb=reach.x<reach.y;\n"
            "float across=step(reach.x,reach.y); float soft=max(lerp(px.y,px.x,across),.0005)/max(lerp(abs(slope.y),abs(slope.x),across),.05);\n"
            "float reveal=saturate((depth-stop)/soft+.5)*step(.002,depth);\n"
            "float2 f=clamp(at+slope*depth*per,lo,hi); float2 edge=min(f-lo,hi-f)/per;\n"
            "float inner=min(depth,stop)/max(depth,.001);\n"
            "// frames, sashes and bars in metres. Thin bars melt into their mean.\n"
            "int parts=(int)make.w; bool sashes=(parts&1)!=0; float bar=(parts&2)!=0?1.:0.; float cross1=(parts&4)!=0?1.:0.; float width=make.x;\n"
            "float2 ring=saturate((width-edge)/px+.5)*min(1.,.13/px);\n"
            "float off=(abs(f.x-.5)-make.y)/per.x;\n"
            "float post=bar*saturate((.028-abs(off))/px.x+.5)*min(1.,.056/px.x);\n"
            "float level=lerp(lerp(lo.y,hi.y,.245),make.z,step(.01,make.z));\n"
            "float rail=cross1*saturate((.026-abs(f.y-level)/per.y)/px.y+.5)*min(1.,.052/px.y);\n"
            "float joinery=1.-(1.-ring.x)*(1.-ring.y)*(1.-post)*(1.-rail);\n"
            "float sash=(float)(parts&1); float behind=sash*saturate((.5-f.x)/per.x/px.x+.5);\n"
            "float groove=(1.-smoothstep(.004,.006+px.x,abs(min(edge.x,edge.y)-.042)))*min(1.,.012/px.x)*sash;\n"
            "float glazing=opening*(1.-reveal)*(1.-joinery);\n"
            "float glass=lerp(glazing,meanPane.x*meanPane.y*.86*facing,filtered);\n"
            "// blinds: more often in offices, let down to a different height in every bay\n"
            "float cloth=frac(seed.w*7.31+rnd*3.7); float y=saturate((f.y-lo.y)/(hi.y-lo.y));\n"
            "float drop=lerp(.86,.25,frac(cloth*1.67)); float fold=max(.004,px.y*per.y/(hi.y-lo.y));\n"
            "float blind=step(cloth,kind==7?.30f:office?.61f:.34f)*smoothstep(drop-fold,drop+fold,y)*(retail?0.:1.);\n"
            "float head=(1.-smoothstep(.02,.34,(hi.y-f.y)/per.y))*step(.002,depth);\n"
            "float open=1.-smoothstep(.06,.24,max(pixel.x,pixel.y));\n");
        const FString Dark = TEXT(
            "if(NightAmount<.004) return 0.; // by day this pass ends here\n");
        const FString Room = TEXT(
            "// a room behind the glass: the ray ends on the back wall, a side wall, the floor or the ceiling\n"
            "float2 cell=f; float2 view=slope*per; float2 span=lerp(cell,float2(1.,.95)-cell,step(0.,view))/max(abs(view),.0001);\n"
            "float back=3.+2.2*seed.w; float end=min(back,min(span.x,span.y)); float2 hit=saturate(cell+view*end);\n"
            "float far=end/back; bool ceiling=span.y<=end && view.y>0.; bool ground=span.y<=end && view.y<=0.;\n"
            "float3 lampAt=float3(hit.x-.35-.3*seed.w,(hit.y-.95)*.9,(far-.42)*1.3);\n"
            "float pool=1.2/(1.+5.*dot(lampAt,lampAt)); float bulb=ceiling?1.-smoothstep(.10,.13,max(abs(lampAt.x),abs(lampAt.z))):0.;\n"
            "float3 interior=(ground?float3(.40,.30,.21):ceiling?float3(.84,.83,.80):lerp(float3(.82,.79,.72),float3(.66,.71,.72),step(.5,frac(rnd*9.7))))\n"
            " *(span.x<=end&&!ground&&!ceiling?.80:1.)*pool+2.*bulb;\n");
        // Surfaces in the opening and on the wall itself.
        const FString Coat = TEXT(
            "float finish=skin==0?.5f:skin==1?.72f:skin==2?.42f:(kind==4?.90f:.79f);\n"
            "float3 tone=!sashes?(seed.z<.3?float3(.36,.37,.38):float3(.05,.053,.058)):\n"
            " (kind==2||kind==6)?(seed.z<.25?float3(.70,.69,.66):seed.z<.6?float3(.36,.37,.38):float3(.05,.053,.058)):\n"
            " seed.z<.5?float3(.70,.69,.66):seed.z<.68?float3(.36,.37,.38):seed.z<.9?float3(.105,.068,.045):float3(.05,.053,.058);\n"
            "// Brick courses, tiles, slabs and sheets fit a whole number of times into a bay and a storey.\n"
            "float2 unit=kind==4?float2(.20,.067):skin==0?float2(.10,.10):skin==1?float2(.90,.60):float2(1.35,1.55);\n"
            "float2 fit=max(1.,round(1./(per*unit))); float2 m=frac(q)*fit; float row=floor(m.y);\n"
            "if(kind==4) m.x+=.5*fmod(row,2.);\n"
            "float2 pace=max(pixel*fit,.0001); float2 seam=min(frac(m),1.-frac(m));\n"
            "float gap=kind==4?.010f:skin==0?.004f:.007f; float2 thin=.5*gap/unit;\n"
            "float2 line2=saturate((thin-seam)/pace+.5)*min(1.,2.*thin/pace);\n"
            "bool plain=skin==3&&kind!=4; float joint=plain||kind>=7?0.:max(line2.x,line2.y);\n"
            "uint2 id=uint2(int2(floor(m.x)+ij.x*(int)fit.x,(int)row+ij.y*(int)fit.y)); uint v=(id.x*19349663u)^(id.y*83492791u)^key;\n"
            "v=(v^(v>>16u))*0x7feb352du; float grain=(((v^(v>>15u))&1023u)/1023.-.5)*(1.-smoothstep(.25,.9,max(pace.x,pace.y)));\n");
        // The roof membrane and drainage seams repeat over 1 km origin shifts.
        // Fade joints and fine grain independently.
        auto* Skin=Custom(TEXT("Facade"), Grid + Room + Coat + TEXT(
            "float3 body=kind==7?float3(.10,.115,.125):Tint*(plain||kind==8?.93:1.);\n"
            "body*=1.+(plain?0.:1.)*grain*(kind==4?.30f:skin==1?.13f:skin==2?.05f:.10f);\n"
            "body=lerp(body,kind==4?float3(.24,.22,.20):body*(skin==2?.45:.66),joint*(kind==4?.62:.8));\n"
            "// a slab line at every floor, a darker foot below the sill where rain runs off, light on the sill edge\n"
            "float below=(lo.y-at.y)/per.y; float beside=saturate(min(at.x-lo.x,hi.x-at.x)/per.x/px.x+.5);\n"
            "float ledge=kind==7||retail?0.:step(0.,below)*beside*facing*(1.-smoothstep(.055-px.y,.055+px.y,below))*min(1.,.055/px.y);\n"
            "float under=step(.055,below)*beside*facing*(1.-smoothstep(.055,.16,below));\n"
            "float run=beside*facing*step(.055,below)*(1.-smoothstep(.1,.7,below))*(.35+.65*seed.w);\n"
            "body*=1.-(kind==7||retail?0.:1.-lod.y)*(.38*under+.10*run);\n"
            "float3 stone=kind==4?float3(.27,.245,.215):kind==0||kind==5||kind==6?float3(.20,.21,.225):float3(.46,.45,.43);\n"
            "body=lerp(body,stone*1.1,ledge*(1.-lod.y));\n"
            "if(louvre){ float slat=frac(at.y*22.); float blur=saturate(pixel.y*22.); body=float3(.15,.165,.19)*lerp(.62+.6*slat,.92,blur); }\n"
            "// the sides of the opening are the wall itself, darker towards the glass\n"
            "float3 lining=(jamb?body:slope.y<0.?stone:body*.86)*lerp(1.,.72,inner);\n"
            "float3 deepTone=frac(seed.y*7.7)<.13?float3(.040,.085,.080):frac(seed.y*7.7)<.25?float3(.066,.055,.043):float3(.043,.050,.057);\n"
            "if(kind==7) deepTone=lerp(deepTone,Tint*.22,.7);\n"
            "float3 pane=lerp(deepTone,deepTone*(.75+.5*seed.w)+interior*(retail?.10:.055)*(1.-.5*head),open);\n"
            "float slats=(1.-smoothstep(.08,.3,px.y/.05))*step(.80,frac((hi.y-f.y)/per.y/.05));\n"
            "float3 fabric=lerp(float3(.34,.37,.37),float3(.61,.55,.46),frac(rnd*5.3))*(1.-.24*slats);\n"
            "pane=lerp(pane,fabric*(.55+.25*y),blind*.80);\n"
            "pane=lerp(pane,float3(.075,.080,.085),.45*behind*step(seed.w,.78)*(kind==7?0.:1.)*open);\n"
            "pane*=1.-.5*head; float3 bars=tone*(1.-.55*groove)*lerp(1.,.74,behind)*(1.-.4*head);\n"
            "float3 inset=lerp(lerp(pane,bars,joinery),lining,reveal);\n"
            "// Project the actual pane or reveal hit back towards the sun.\n"
            "// Only attenuate this estimate of diffuse light. The glass\n"
            "// reflection and the room's own light remain independent.\n"
            "float incident=dot(n,SunRay);\n"
            "if(incident>0. && depth>.002 && opening>0.){\n"
            "    float travel=min(depth,stop);\n"
            "    float2 sunSlope=turn*float2(dot(SunRay,side),SunRay.z)/max(.001,incident);\n"
            "    float2 exitAt=at+(slope+sunSlope)*travel*per;\n"
            "    float2 gapToWall=min(exitAt-lo,hi-exitAt)/per;\n"
            "    // Approximate 0.53 degree solar disc plus pixel footprint.\n"
            "    float2 penumbra=.5*px+.00465*travel*(1.+sunSlope*sunSlope);\n"
            "    // The opening already clips the outer edge of a pixel.\n"
            "    float2 outer=smoothstep(-penumbra,penumbra,rim);\n"
            "    float2 clearSky=saturate((smoothstep(-penumbra,penumbra,gapToWall)+.00001)/(outer+.00001));\n"
            "    float shade=(1.-clearSky.x*clearSky.y)*smoothstep(0.,.18,incident);\n"
            "    inset*=1.-.64*shade*saturate(length(SunRay));\n"
            "}\n"
            "float3 near=lerp(body,inset,opening);\n"
            "float3 away=lerp(body,lerp(deepTone*1.25+.012,fabric*.55,office?.24:.13),meanPane.x*meanPane.y*facing*.9);\n"
            "float3 facade=lerp(near,away,filtered)*(1.-.13*Wetness*(1.-glass));\n"
            "float2 r=p.xy; float texel=max(length(ddx(r)),length(ddy(r)));\n"
            "float2 lap=abs(frac(r/float2(5,2.5)+.5)-.5)*float2(5,2.5);\n"
            "float ridge=1-smoothstep(.012,.06+.45*texel,min(lap.x,lap.y));\n"
            "float grit=sin(6.2831853*(r.x*.67+r.y*.31))*cos(6.2831853*(r.y*.72-r.x*.43));\n"
            "float flake=(.041*grit-.17*ridge)*(1-smoothstep(.15,1.28,texel));\n"
            "float drain=sin(6.2831853*(.04*r.x+.07*r.y))*.55+cos(6.2831853*r.x*.13)*.45;\n"
            "drain*=1-smoothstep(1.,5.,texel);\n"
            "float3 deck=Tint*(.83+flake+.074*drain)*(1-Wetness*(.265-.11*drain));\n"
            "deck=lerp(deck,float3(.79,.835,.894),saturate(SnowCover*(.9+.12*drain)));\n"
            "float coating=lerp(finish+.12*joint,.4,Wetness); float paneGloss=lerp(kind==7?.06:.10,.05,Wetness);\n"
            "float gloss=lerp(coating,.5,opening*joinery*(1.-filtered)); gloss=lerp(gloss,lerp(paneGloss,.62,blind*.35),glass);\n"
            "return float4(lerp(facade,deck,roof),lerp(gloss,lerp(coating,.94,SnowCover),roof));"), -610);
        // One pass over the opening for colour and roughness, one for normal and shelter.
        Skin->OutputType=CMOT_Float4;
        Data->BaseColor.Connect(0,Half(Skin,false,-610));
        Data->Roughness.Connect(0,Half(Skin,true,130));
        // The reveals face each other, the sill faces up and the head down.
        // Every pane hangs a little out of true, so reflections break at each one.
        // Light from the sky does not reach the corners of a deep opening.
        auto* Bent=Custom(TEXT("Facade normal"), Grid + TEXT(
            "float3 base=normalize(WallNormal);\n"
            "float3 cheek=jamb?side*turn.x*(slope.x>0.?-1.:1.):float3(0.,0.,slope.y>0.?-1.:1.);\n"
            "float2 lean=(seed.xw-.5)*.011+(f-.5)*.006;\n"
            "base=normalize(base+(side*lean.x+float3(0.,0.,lean.y))*glazing*(1.-filtered));\n"
            "float corner=1.-smoothstep(0.,.22,min(edge.x,edge.y));\n"
            "float shut=lerp(.30*corner+.42*head,.10+.30*inner,reveal)*step(.002,depth);\n"
            "return float4(normalize(lerp(base,cheek,reveal*opening*(1.-filtered)*.98)),1.-saturate(shut)*opening*(1.-filtered));"), 530);
        Bent->OutputType=CMOT_Float4;
        // For a distant pane, integrate its projected area with the same
        // occupancy rate. The nearby grid still uses the web sample per cell.
        auto* Windows=Custom(TEXT("Evening windows"), Dark + Grid + Room + TEXT(
            "float rate=retail?RetailRate:(office?OfficeRate:HomeBase+HomeSpread*seed.y);\n"
            "float lit=1-step(rate,rnd);\n"
            "float3 warm=lerp(float3(1,.395,.153),float3(.98,.745,.524),frac(rnd*11));\n"
            "float3 lamp=(office&&!retail)?lerp(warm,float3(.63,.799,1),.42+.4*type.w):warm;\n"
            "// the lit room, or its lamp through the blind\n"
            "float3 inside=lerp(float3(.52,.52,.52),interior*1.1,open); inside=lerp(inside,.50*float3(1.,.94,.84),blind*.85);\n"
            "float3 close=lamp*glazing*lit*inside*(.35+1.1*frac(rnd*33.71));\n"
            "close+=lamp*opening*(1.-glazing)*lit*reveal*.045;\n"
            "float3 mean=(office&&!retail)?float3(.77,.712,.748):float3(.99,.57,.339);\n"
            "uint floorKey=key^((uint)ij.y*83492791u); floorKey=(floorKey^(floorKey>>16u))*0x7feb352du;\n"
            "float floorShade=((floorKey^(floorKey>>15u))&65535u)/65536.;\n"
            "float light=lerp(.084+.582*floorShade,.375,lod.y);\n"
            "float3 farLight=mean*glass*saturate(rate)*light;\n"
            "return lerp(close,farLight,filtered)*NightAmount;"), -290);
        auto* Eye=Node<UMaterialExpressionWorldPosition>(M,-850,-1040);
        Eye->WorldPositionShaderOffset=WPT_CameraRelative;
        auto* Direction=Node<UMaterialExpressionVectorParameter>(M,-850,2800);
        Direction->ParameterName=TEXT("RecessSun");
        Direction->DefaultValue=FLinearColor::Black;
        Direction->UpdateParameterGuid(true,true);
        Input(Skin,TEXT("SunRay"),Direction);
        auto* WallNormal=Node<UMaterialExpressionVertexNormalWS>(M,-850,-900);
        for (auto* Part : {Skin,Bent,Windows})
        {
            Input(Part,TEXT("Eye"),Eye);
            Input(Part,TEXT("ClassCode"),Base,4);
        }
        Input(Bent,TEXT("WallNormal"),WallNormal);
        Data->Normal.Connect(0,Half(Bent,false,530));
        Data->AmbientOcclusion.Connect(0,Half(Bent,true,330));
        Input(Windows,TEXT("HomeBase"),Param(TEXT("HomeBase"),.36f,2080));
        Input(Windows,TEXT("HomeSpread"),Param(TEXT("HomeSpread"),0,2260));
        Input(Windows,TEXT("OfficeRate"),Param(TEXT("OfficeRate"),.36f,2440));
        Input(Windows,TEXT("RetailRate"),Param(TEXT("RetailRate"),.36f,2620));
        Data->EmissiveColor.Connect(0,Windows);
    }
    else if (Style == TEXT("road"))
    {
        // Decode at vertices before UE interpolates any amount of paint.
        // Adjacent vertices often carry different suppression bits. Decoding
        // an interpolated integer would draw random lines in the junction.
        auto* LaneCode = Node<UMaterialExpressionTextureCoordinate>(M, -1660, -1310);
        auto* MarkCode = Node<UMaterialExpressionTextureCoordinate>(M, -1660, -1140);
        LaneCode->CoordinateIndex = 2;
        MarkCode->CoordinateIndex = 3;
        auto Interpolate = [&](UMaterialExpressionCustom* Source, int32 Y)
        {
            Source->Inputs.Reset();
            Source->OutputType = CMOT_Float4;
            Source->MaterialExpressionEditorX = -1380;
            Input(Source, TEXT("LaneCode"), LaneCode);
            Input(Source, TEXT("MarkCode"), MarkCode);
            auto* Varying = Node<UMaterialExpressionVertexInterpolator>(M, -1030, Y);
            Varying->Input.Connect(0, Source);
            return Varying;
        };
        // Decode the kerb style before interpolating between survey rows.
        // The two high bits leave nine style bits per lane component.
        const FString Fields = TEXT(
            "float valid=step(512.,LaneCode.y);\n"
            "float code=valid*(fmod(LaneCode.x,512.)+fmod(LaneCode.y,512.)*512.);\n"
            "float bus=step(131072.,code);code-=bus*131072.;\n"
            "float median=floor(code/512.),band=floor((median-1.)/9.),gap=3.+frac((median-1.)/9.)*9.;\n"
            "gap=round(gap);gap+=max(0.,gap-7.)+max(0.,gap-8.)+step(11.,gap);\n"
            "float bit0=fmod(MarkCode.x,2.);\n");
        auto* Stroke = Interpolate(Custom(TEXT("Road strokes"), Fields + TEXT(
            "float3 bits=float3(code,code*.5,code*.25);\n"
            "float3 lines=fmod(floor(bits),2.)-fmod(floor(bits*.125),2.);\n"
            "return float4(lines,fmod(floor(code/256.),2.)-lerp(median,11.+gap,bus));\n"), -2050), -2050);
        auto* Control = Interpolate(Custom(TEXT("Road controls"), Fields + TEXT(
            "float x=fmod(floor(code/64.),2.);\n"
            "x=lerp(x,2.,bit0)-bus*max(3.,gap);\n"
            "float offset=bus*.5*(band-13.+max(0.,band-20.));\n"
            "float solid=step(1024.,LaneCode.x);\n"
            "float kerb=LaneCode.y>=1024.?4.*solid-1.:solid;\n"
            "return float4(x,fmod(floor(code/128.),2.),offset,valid>0?kerb:LaneCode.x);\n"), -1770), -1770);
        auto* Breaks = Interpolate(Custom(TEXT("Road interruptions"), Fields + TEXT(
            "float low=valid*MarkCode.x,high=valid*(MarkCode.y+fmod(floor(LaneCode.x/512.),2.)*2048.);\n"
            "float start=floor(low/256.)+8.*fmod(high,32.)-128.;\n"
            "float end=floor(high/32.)-64.;\n"
            "return float4(fmod(floor(low/float2(64.,128.)),2.),start,end);\n"), -1490), -1490);
        auto* Survey = Interpolate(Custom(TEXT("Road surveys"), Fields + TEXT(
            "float low=valid*MarkCode.x;\n"
            "float4 fields=fmod(floor(low/float4(32.,4.,8.,16.)),2.);\n"
            "fields.x+=.25*fmod(floor(.5*low),2.);\n"
            "return fields;\n"), -1210), -1210);
        // The game's road.1.1 field. Pcm is north, east, up in cm,
        // texture rows head south. Eight centres at -7,-5,...,7 m.
        // Evaluate once for both albedo and the microfacet response.
        auto* Origin=Node<UMaterialExpressionVectorParameter>(M,-1120,2430);
        Origin->ParameterName=TEXT("PavementOrigin");
        Origin->UpdateParameterGuid(true,true);
        auto* Grid=Node<UMaterialExpressionTextureObjectParameter>(M,-1120,2670);
        Grid->ParameterName=TEXT("PavementMap");
        Grid->Texture=LoadObject<UTexture2D>(nullptr,TEXT("/Engine/EngineResources/DefaultTexture.DefaultTexture"));
        Grid->SamplerType=SAMPLERTYPE_Color;
        Grid->UpdateParameterGuid(true,true);
        // Test in cm first. 170.f * .01f rounds below 1.7f.
        auto* Patch=Custom(TEXT("Pavement sample"),TEXT(
            "float3 neutral=float3(1.f,0.f,0.f);\n"
            "[branch] if(Enabled<.5f) return neutral;\n"
            "float3 d=Pcm-Centre;\n"
            "float span=max(abs(d.x),abs(d.y));\n"
            "[branch] if(span>=620.f || abs(d.z)>=170.f) return neutral;\n"
            "float2 uv=.5f+float2(d.y,-d.x)/1600.f;\n"
            "float3 cell=GridTex.SampleLevel(GridTexSampler,uv,0.f).rgb;\n"
            "cell.xy=saturate(cell.xy*(255.f/248.f));\n"
            "return lerp(cell,neutral,smoothstep(390.f,620.f,span));"),2470);
        Input(Patch,TEXT("GridTex"),Grid);
        Input(Patch,TEXT("Centre"),Origin);
        Input(Patch,TEXT("Enabled"),Param(TEXT("LocalPavement"),0,2800));
        // One sample of the original cart-road field serves pigment,
        // compacted tyre grooves, rain and snow. No second road mesh.
        auto* Kilometres=Node<UMaterialExpressionVectorParameter>(M,-1120,2960);
        Kilometres->ParameterName=TEXT("RoadKilometres");
        Kilometres->DefaultValue=FLinearColor::Black;
        Kilometres->UpdateParameterGuid(true,true);
        auto* Track=Custom(TEXT("Unsealed ribbon"),TEXT(
                "// Keep the original lane width and the negative y marker. A regular\n"
                "// fillet, bridge, crossing or asphalt apron never enters this branch.\n"
                "float extent=length(fwidth(Pcm.xy))*.01f;\n"
                "float blur=max(.019f,.61f*fwidth(Ribbon.x*5.f));\n"
                "float tag=RoadTag.x;\n"
                "[branch] if(!(tag>.04f && tag<.1f && Ribbon.y< -16.5f && Ribbon.y> -19.5f))\n"
                "    return float4(0.f,0.f,0.f,-1.f);\n"
                "float kind=round(-16.f-Ribbon.y);\n"
                "float soil=1.f-step(1.5f,kind);\n"
                "// World east and south, in centimetres relative to the live origin.\n"
                "// Each original frequency has a whole number of cells per kilometre.\n"
                "// Offset the wrapped integer lattice, not the sub-metre interpolation.\n"
                "float2 cm=float2(Pcm.y,-Pcm.x);\n"
                "float2 shift=round(cm*.00001f);\n"
                "float2 metres=(cm-100000.f*shift)*.01f;\n"
                "float2 km=round(TileKm.xy)+shift;\n"
                "float broad=0.f,spread=0.f,scattered=0.f,grit=.5f;\n"
                "[unroll] for(int i=0;i<6;++i) {\n"
                "    float density=i==0?140.f:i==1?520.f:i==2?410.f:i==3?2700.f:i==4?3000.f:13500.f;\n"
                "    float bias=i==1?7.1f:i==2?5.2f:i==3?-1.1f:i==5?3.7f:0.f;\n"
                "    float2 pos=metres*(density*.001f)+bias;\n"
                "    float2 base=floor(pos);\n"
                "    float2 f=pos-base;\n"
                "    f=f*f*(3.f-2.f*f);\n"
                "    float2 ij=base+km*density;\n"
                "    precise float4 c=frac(frac(float4(ij,ij+1.f)/1024.f)*float4(130150.4f,319180.8f,130150.4f,319180.8f));\n"
                "    precise float4 a=c.xzxz,b=c.yyww;\n"
                "    precise float4 h=a*(a+34.23f)+b*(b+34.23f);\n"
                "    float4 v=frac((a+h)*(b+h));\n"
                "    float2 sides=lerp(v.xz,v.yw,f.x);\n"
                "    float noise=lerp(sides.x,sides.y,f.y)-.5f;\n"
                "    if(i<2) broad+=noise*(i==0?.65f:.35f);\n"
                "    else if(i==2) spread=noise;\n"
                "    else if(i==3) scattered=noise;\n"
                "    else if(i==4) grit+=noise*.55f*(1.f-smoothstep(.16f,.5f,extent));\n"
                "    else grit+=noise*.45f*(1.f-smoothstep(.036f,.12f,extent));\n"
                "}\n"
                "float close=1.f-smoothstep(.22f,.54f,extent);\n"
                "float transverse=abs(Ribbon.x*5.f+.37f*spread+.052f*scattered);\n"
                "float axle=min(.82f,10.8f*tag)+.15f*broad;\n"
                "float gap=abs(transverse-axle);\n"
                "float band=.13f+.118f*broad+.053f*scattered;\n"
                "float wear=1.f-smoothstep(band-blur,band+blur,gap);\n"
                "float rim=1.f-smoothstep(band+.04f-blur,band+.126f+blur,gap);\n"
                "float spine=1.f-smoothstep(.05f+broad*.17f,.39f+broad*.33f+blur,transverse);\n"
                "float grass=soil*spine*smoothstep(.28f,.71f,.5f+spread+.34f*scattered);\n"
                "float3 dirt=Tint*.68f*(.8f+.08f*broad)*(.94f+.12f*grit);\n"
                "dirt*=1.f+.38f*broad+.32f*scattered;\n"
                "dirt*=1.f+close*((.33f+.15f*soil)*wear-.216f*rim);\n"
                "float3 weeds=float3(.096f,.106f,.031f)*(.84f+.61f*grit+scattered*.74f);\n"
                "return float4(lerp(dirt,weeds,grass*.83f*close),wear*close);"),2830);
        Track->OutputType=CMOT_Float4;
        Input(Track,TEXT("TileKm"),Kilometres);
        auto* Markings = Custom(TEXT("Lane and crossing paint"), Soil + TEXT(
            "float2 uv=Ribbon; float tag=RoadTag.x; float3 c=Tint*.85;\n"
            "float ax=fwidth(uv.x)*5.,az=fwidth(uv.y)*5.;\n"
            "float aa=clamp(ax,.015,.16);\n"
            "float coverage=1.-smoothstep(.16,1.25,ax);\n"
            "if(tag>9.5) {\n"
            "    float bits=floor(tag+.5),flags=fmod(bits,16.);\n"
            "    float ow=fmod(flags,2.),bus=fmod(floor(flags*.5),2.);\n"
            "    float ring=fmod(floor(flags*.25),2.),express=floor(flags*.125);\n"
            "    float sharedBus=bus*ring;bus-=sharedBus;ring-=sharedBus;\n"
            "    float one=max(ow,ring);\n"
            "    float fullWidth=max(.1,floor(bits/16.)*.1);\n"
            "    float taper=max(0.,64.*(tag-bits-.375));\n"
            "    float hw=max(.1,fullWidth-.5*taper), x=uv.x*5.*hw/fullWidth;\n"
            "    float along=uv.y*5.,jd=RoadTag.y*24.-6.;\n"
            "    float offset=.5*Control.z;\n"
            "    fullWidth+=offset; hw+=offset; x+=offset;\n"
            "    float median=max(0.,-.05*(Stroke.w+1.)), origin=.5;\n"
            "    bool sharedRoad=median>=.49 && ow>.5 && express<.5;\n"
            "    if(sharedRoad) {\n"
            "        origin=median;x=abs(x+hw-median)-hw+median;\n"
            "        if(Control.x< -1.5){origin=median-.05*Control.x;bus=1.;}\n"
            "    }\n"
            "    float a=abs(x),island=(1.-one)*median*step(.5,Survey.x);\n"
            "    float span=one>.5?max(2.8,fullWidth*2.-1.):max(2.2,hw-.5-island);\n"
            "    float count=floor((tag-bits)*32.+.5);\n"
            "    if(count<.5||count>11.5) count=max(1.,floor(span/(one>.5?3.2:3.15)+.35));\n"
            "    float pitch=sharedRoad?3.15:span/count;\n"
            "    float left=x+hw-origin;\n"
            "    float lane=(one>.5?left:a-island)/pitch;\n"
            "    if(sharedRoad) count=min(count+max(0.,floor(Control.z/pitch+.5)),floor((span+.5-origin)/pitch+.35));\n"
            "    float edgeF=lerp(smoothstep(.6,1.3,jd),1.,ring)*(1.-step(.5,Control.y));\n"
            "    float keep=1.-smoothstep(-.5,0.,min(Breaks.z,Breaks.w));\n"
            "    float centreF=lerp(smoothstep(4.3,4.75,jd),1.,ring)*keep*(1.-step(.5,Stroke.w));\n"
            "    float divF=lerp(smoothstep(5.5,5.95,jd),1.,ring)*keep;\n"
            "    float busF=(1.-ring)*(1.-express)*smoothstep(4.6,5.05,jd);\n"
            "    float kerbF=hw<6.5 && express<.5?min(edgeF,lerp(smoothstep(4.3,4.75,jd),1.,ring)*keep):edgeF*keep;\n"
            "    float centre=0.,white=0.,blue=0.,yellowEdge=0.;\n"
            "    if(one<.5){\n"
            "        if((count>=2. && Control.x<.5)||Survey.x>.5) centre=1.-smoothstep(.075-aa,.075+aa,abs(a-max(.145,island)));\n"
            "        else if(hw>=3.2||Survey.x>.125) centre=1.-smoothstep(.08-aa,.08+aa,a);\n"
            "    } else if(ring<.5 && (hw>=6.5||sharedRoad) && Control.x<.5 && (median>0.||x+hw>=0.)){\n"
            "        centre=1.-smoothstep(.075-aa,.075+aa,abs(abs(x+hw-median)-max(max(.145,.52-median),-.05*Control.x)));\n"
            "    }\n"
            "    if((sharedRoad && Control.x>=.5 && Survey.x>.125)||(one<.5 && Control.x>=1.5)){\n"
            "        centre=0.;white=centreF*(1.-smoothstep(.08-aa,.08+aa,sharedRoad?abs(left):a));\n"
            "    }\n"
            "    if((hw>=3.|| (hw>=2.65 && ow>.5)) && (ow<.5 || Breaks.x+2.*Breaks.y<1.25)){\n"
            "        float kerbAt=abs(x-(hw-.52));\n"
            "        if(one<.5 || ring>.5 || (hw<6.5 && !sharedRoad)) kerbAt=min(kerbAt,abs(x+(hw-.52)));\n"
            "        if(Control.w>1.5) kerbAt=abs(kerbAt-.14)+.015;\n"
            "        float kerb=kerbF*(1.-smoothstep(.085-aa,.085+aa,kerbAt));\n"
            "        if(Control.w<-.5) {\n"
            "            float blur=clamp(.5*az/6.,.0003,.18),phase=abs(frac(along/6.+.25)-.5);\n"
            "            kerb*=lerp(1.-smoothstep(.25-blur,.25+blur,phase),.5,smoothstep(.32,1.,az/6.));\n"
            "        }\n"
            "        if(abs(Control.w)>.5) yellowEdge=kerb; else white=max(white,kerb);\n"
            "    }\n"
            "    float n=floor(lane+.5),slot=frac(((one>.5||x<0.)?n-1.:-n)/3.)*3.;\n"
            "    float covered=slot<.5?Survey.y:slot<1.5?Survey.z:Survey.w;\n"
            "    float style=slot<.5?Stroke.x:slot<1.5?Stroke.y:Stroke.z;\n"
            "    float dedicated=bus*max(step(6.5,hw),step(1.5,-Control.x));\n"
            "    float skipBus=(1.-express)*max(dedicated*step(abs(n-1.),.1),sharedBus*step(abs(n-count+1.),.1));\n"
            "    if(Stroke.w<.5 && covered<.5 && count>=2. && a<=hw-.45 && n>=.5 && n<=count-.5-taper/pitch) {\n"
            "        float period=ring>.5?4.4:8.,duty=ring>.5?.45:.375;\n"
            "        float blur=clamp(.5*az/period,.002,.18);\n"
            "        float phase=abs(frac(along/period-.5*duty+.5)-.5);\n"
            "        float dash=lerp(1.-smoothstep(.5*duty-blur,.5*duty+blur,phase),duty,smoothstep(.32,1.,az/period));\n"
            "        float solid=style>.5?1.:style<-.5?0.:(1.-ring)*(1.-smoothstep(11.5,13.5,jd));\n"
            "        white=max(white,(1.-skipBus)*max(dash,solid)*divF*(1.-smoothstep(.075-aa,.075+aa,abs(lane-n)*pitch)));\n"
            "    }\n"
            "    if(busF>.01 && (dedicated>.5||sharedBus>.5) && count>=2.) {\n"
            "        float gap=abs((one>.5?left:a)-(sharedBus>.5?count-1.:1.)*pitch);\n"
            "        blue=busF*keep*(1.-smoothstep(.065-aa,.065+aa,abs(gap-.12)));\n"
            "    }\n"
            "    float grain=.975+.025*sin(dot(Pcm.xy,float2(.087,.041))+sin(Pcm.x*.003));\n"
            "    c=lerp(Tint*.75*grain,float3(.69,.69,.65),saturate(white*coverage));\n"
            "    c=lerp(c,float3(.81,.5,.05),saturate(max(centre*centreF,yellowEdge)*coverage));\n"
            "    c=lerp(c,float3(.055,.28,.65),saturate(blue*coverage));\n"
            "}\n"
            "else if(tag>=1.99 && tag<2.5) {\n"
            "    float h=fmod(RoadTag.y,32.),px=clamp(ax*.2,.016,.11);\n"
            "    float bars=floor((h+.385)/.48),across=tag>2.1?uv.x+Control.w:uv.x*(.48*bars-.24)/(h-.1);\n"
            "    float z=abs(frac(abs(across)/.96+.5*bars)-.5);\n"
            "    float mark=(1.-smoothstep(.24-px,.24+px,z))*smoothstep(0.,.05,uv.y)*(1.-smoothstep(3.55,3.6,uv.y))*step(abs(uv.x),h-.1);\n"
            "    if(RoadTag.y>=64. && (uv.x>.24||RoadTag.y>=96.))\n"
            "        mark=max(mark,(1.-smoothstep(.20,.27,abs(uv.y-5.285)))*step(abs(uv.x),h-.45));\n"
            "    c=lerp(c,float3(.68,.68,.65),mark);\n"
            "}\n"
            "else if(tag>4.5 && tag<5.5) {\n"
            "    c=lerp(float3(.78,.47,.03),float3(.68,.67,.63),step(.5,frac((uv.x+uv.y)*.82)));\n"
            "}\n"
            "else if(abs(tag-6.25)<.0625) { c=Tint; }\n"
            "else if(abs(tag-7.25)<.0625) {\n"
            "    float gap=min(min(uv.x,uv.y),(RoadTag.y-uv.x-uv.y)*.707107);\n"
            "    float aa=clamp(fwidth(gap),.012,.09);\n"
            "    float bandMask=1.-smoothstep(.145-aa,.145+aa,abs(frac((gap-.09)*.96+.5)-.5));\n"
            "    c=lerp(float3(.041,.046,.059),float3(.74,.43,.045),bandMask);\n"
            "}\n"
            "else if(tag>5.5 && tag<7.5) {\n"
            "    float h=RoadTag.y,t=tag<6.5?abs(uv.y-h):h*abs(uv.y-1.8)/1.8;\n"
            "    float w=clamp(ax*.2,.01,.1),z=abs(frac(abs(uv.x)+.5)-.5);\n"
            "    float edge=smoothstep(h-.25-w,h-.25+w,t)*(1.-smoothstep(.24-w,.24+w,z));\n"
            "    c=lerp(float3(.255,.068,.044),float3(.67,.66,.62),edge);\n"
            "}\n"
            "else if(abs(tag-8.)<.5) {\n"
            "    float x=abs(uv.x),w=RoadTag.y-x;\n"
            "    float hatch=max(1.-smoothstep(.15,.2,w),smoothstep(.28,.34,w)*(1.-smoothstep(.065,.082,abs(frac((uv.y-.8*x)*.46+.5)-.5))));\n"
            "    c=lerp(float3(.041,.046,.059),float3(.63,.63,.59),hatch);\n"
            "}\n"
            "float xroad=uv.x*5.; float lane=floor(xroad/3.2+.5)*3.2;\n"
            "float laneDist=abs(abs(xroad-lane)-.79);\n"
            "float track=(1-smoothstep(.08,.33+fwidth(xroad),laneDist))*step(9.5,tag);\n"
            "if(Track.w>=0.f){ c=Track.rgb; track=Track.w; }\n"
            "float patch=.93+.3*mottling;\n"
            "float snow=saturate(SnowCover*patch*(.77-.52*track))*LocalSnow.x;\n"
            "c*=lerp(float3(1.f,1.f,1.f),float3(.79f,.845f,.9f),LocalSnow.z);\n"
            "return lerp(c*(1.-.36*max(Wetness,LocalSnow.y)),float3(.76,.81,.86),snow);"), -620);
        Input(Markings,TEXT("LocalSnow"),Patch);
        Input(Markings,TEXT("Track"),Track);
        Input(Markings,TEXT("Stroke"),Stroke);
        Input(Markings,TEXT("Control"),Control);
        Input(Markings,TEXT("Breaks"),Breaks);
        Input(Markings,TEXT("Survey"),Survey);
        Data->BaseColor.Connect(0,Markings);
        // The slope is expressed in world XY, including on sloping ribbons
        // and at crossings whose UV axes need not match the asphalt below.
        M->bTangentSpaceNormal=false;
        auto* Film = Custom(TEXT("Rain film"), Soil + Drops + TEXT(
            "float wet=max(Wetness,LocalSnow.y),snow=SnowCover*LocalSnow.x;\n"
            "float glaze=LocalSnow.z*(1.f-snow);\n"
            "float pool=smoothstep(.055,.24,mottling);\n"
            "float cover=wet*(.72+.28*pool*(1.-smoothstep(.15,1.4,extent)));\n"
            "float rough=lerp(.84,.12,cover)+.13*pool*length(puddleSlope);\n"
            "// The negative sentinel leaves existing paved roads untouched.\n"
            "bool earth=Track.w>=0.f;\n"
            "float wear=saturate(Track.w);\n"
            "float3 dx=ddx(Pcm)*.01f,dy=ddy(Pcm)*.01f;\n"
            "float2 grade=float2(ddx(wear),ddy(wear));\n"
            "if(earth) {\n"
            "    snow*=1.f-.63f*wear;\n"
            "    pool=saturate(pool*.32f+.78f*wear);\n"
            "    float dry=Ribbon.y< -18.5f?.931f:(Ribbon.y< -17.5f?.843f:.892f);\n"
            "    rough=lerp(dry-.055f*wear,.545f-.25f*wear,wet);\n"
            "}\n"
            "float3 n=dot(SurfaceNormal,SurfaceNormal)>.00001?normalize(SurfaceNormal):float3(0.,0.,1.);\n"
            "if(HighDetail>.5 && n.z>.5 && snow<1.){\n"
            "    // Analytic gradient of two smooth fields, 4 cm and 1 cm.\n"
            "    // Wrap lattice points at 1 km, never the derivatives.\n"
            "    float2 grit=0.;\n"
            "    [unroll] for(int layer=0;layer<2;++layer){\n"
            "        float scale=layer==0?.25:1.;\n"
            "        float band=1.-smoothstep(.18,.65,extent*100.*scale);\n"
            "        if(band>0.){\n"
            "            float2 q=Pcm.xy*scale; float2 f=frac(q);\n"
            "            float2 t=f*f*(3.-2.*f);\n"
            "            uint cells=layer==0?25000u:100000u;\n"
            "            float2 grid=floor(q);\n"
            "            uint2 a=uint2(grid-floor(grid/float(cells))*float(cells));\n"
            "            uint2 b=(a+1u)%cells;\n"
            "            uint4 h=uint4(a.x,b.x,a.x,b.x)*73856093u ^ uint4(a.y,a.y,b.y,b.y)*19349663u;\n"
            "            h+=uint(layer)*83492791u; h^=h>>16; h*=0x7feb352du; h^=h>>15;\n"
            "            float4 v=float4(h>>8)*(1./16777216.);\n"
            "            float2 slope=float2(lerp(v.y-v.x,v.w-v.z,t.y),lerp(v.z-v.x,v.w-v.y,t.x));\n"
            "            grit+=slope*(6.*f*(1.-f))*band*(layer==0?.058:.105);\n"
            "        }\n"
            "    }\n"
            "    // Flat hollows fill first. Snow covers both grit and moving rings.\n"
            "    float standing=wet*pool*smoothstep(.994,.9998,n.z)*(1.-smoothstep(.15,1.4,extent));\n"
            "    float2 tilt=grit*(1.-.54*wet)*(1.-.96*standing)*(1.-.90*glaze);\n"
            "    tilt+=puddleSlope*wet*(.022+.082*standing)*(1.-glaze);\n"
            "    float3 delta=float3(tilt,0.);\n"
            "    if(earth) {\n"
            "        // Derivatives follow the surveyed road across bends and slopes.\n"
            "        // Cap the normal change on edge pixels and suppress it in standing water.\n"
            "        float3 alongX=cross(dy,n),alongY=cross(n,dx);\n"
            "        float area=dot(dx,alongX);\n"
            "        float3 incline=(alongX*grade.x+alongY*grade.y)*sign(area)/max(1.e-8f,abs(area));\n"
            "        float relief=.011f*(1.f-smoothstep(.029f,.131f,extent));\n"
            "        incline*=min(relief,.19f/max(.001f,length(incline)));\n"
            "        delta+=incline*(1.f-.94f*standing)*(1.f-glaze);\n"
            "    }\n"
            "    n=normalize(n+(delta-n*dot(n,delta))*(1.-snow));\n"
            "    if(!earth) rough=lerp(.80+.14*mottling,.32+.12*mottling,wet);\n"
            "    rough=lerp(rough,.085+.08*length(puddleSlope),standing);\n"
            "    rough=lerp(rough,.115f+.065f*saturate(mottling+.5f),glaze);\n"
            "}\n"
            "return float4(n,saturate(lerp(rough,.92,snow)));"),180);
        Input(Film,TEXT("LocalSnow"),Patch);
        Input(Film,TEXT("Track"),Track);
        auto* RoadNormal=Node<UMaterialExpressionVertexInterpolator>(M,-1030,-970);
        RoadNormal->Input.Connect(0,Node<UMaterialExpressionVertexNormalWS>(M,-1380,-970));
        Input(Film,TEXT("RainRate"),Param(TEXT("RainRate"),0,2110));
        Input(Film,TEXT("SurfaceNormal"),RoadNormal);
        auto* RoadDetail=Param(TEXT("RoadDetail"),0,2270);
        Input(Film,TEXT("HighDetail"),RoadDetail);
        Film->OutputType=CMOT_Float4;
        Data->Normal.Connect(0,Half(Film,false,530));
        Data->Roughness.Connect(0,Half(Film,true,180));
        // A lamp lights whatever lies on the road. Arrows, crossings and junction fill are faces of
        // their own whose tag is not a lane width, and stayed black on a glowing carriageway. A
        // marking takes an average pool. Plain paving, which has no lane to say how wide the road
        // is, takes the dim end of one. Paint returns more of that light than the asphalt beside
        // it, up to four times, and dry bare asphalt glows as it did.
        auto* Pools = Custom(TEXT("Street light pools"), TEXT(
            "if(HighDetail>.5) return 0.;\n"
            "bool lane=RoadTag.x>9.5; bool plain=abs(RoadTag.x)<.5;\n"
            "float s=lane?sin(Ribbon.y*.9)*.5+.5:.61f;\n"
            "float reach=lane?smoothstep(400.,1100.,RoadTag.x):(plain?.3f:.7f);\n"
            "float3 weight=float3(.2126,.7152,.0722);\n"
            "float tone=clamp(dot(Paint,weight)/max(dot(Tint*.85,weight),.02),1.,4.);\n"
            "return float3(1.,.59,.25)*NightAmount*(.018+.10*s*s)*reach*tone;"), -310);
        // Cinematic roads reflect the physical light instead of adding a second pool.
        Input(Pools,TEXT("HighDetail"),RoadDetail);
        Input(Pools,TEXT("Paint"),Markings);
        Data->EmissiveColor.Connect(0, Pools);
    }
    else if (Style == TEXT("terrain"))
    {
        // Signed vertical distance from the same triangles that are visible.
        // Negative values are dry. Do not wet roads or the distant relief.
        const FString Bank = TEXT(
            "float edge=smoothstep(.05,.94,Ribbon.y);\n"
            "float wet=edge*smoothstep(-.095,.012,Ribbon.x);\n");
        Data->BaseColor.Connect(0, Custom(TEXT("Alluvial bank"), Bank + Soil + TEXT(
            "float2 p=float2(Pcm.y,-Pcm.x)*.01; float px=length(fwidth(p));\n"
            "float close=1-smoothstep(.08,.46,px); float gravel=1-smoothstep(.01,.084,px);\n"
            "float band=edge*smoothstep(-.38,-.12,Ribbon.x);\n"
            "float speckle=frac(52.982*frac(dot(floor(p*20),float2(.06711,.00583))))-.5;\n"
            "float grain=.21*speckle*gravel+.063*sin(p.x*3.6+sin(p.y*4.1))*cos(p.y*2.1)*close;\n"
            "float3 sediment=lerp(Tint,float3(.24,.203,.154),band*.57);\n"
            "float damp=max(wet,.72*Wetness); float3 dry=sediment*(1+grain*band+.28*mottling)*(1-.39*damp);\n"
            "return lerp(dry,float3(.81,.85,.91),saturate(SnowCover*(1.-wet)*(.87+.36*mottling)));"), -620));
        auto* Sheen = Custom(TEXT("Wet gravel"), Bank + TEXT(
            "return lerp(lerp(.89,.36,max(wet,.65*Wetness)),.94,SnowCover*(1.-wet));"), -310);
        Sheen->OutputType = CMOT_Float1;
        Data->Roughness.Connect(0, Sheen);
    }
    else if (Style == TEXT("water"))
    {
        M->bTangentSpaceNormal = false;
        // Absorption and surface slopes are illustrative. No transparency or
        // extra scene pass. Default-lit water reflects through the active RHI.
        const FString Stream = TEXT(
            "float2 p=float2(Pcm.y,-Pcm.x)*.01; float t=SecondsInScene;\n"
            "float depth=max(0.,Ribbon.x); float px=length(fwidth(p));\n");
        Data->BaseColor.Connect(0, Custom(TEXT("Ui Stream bed"), Stream + TEXT(
            "float light=.5+.25*sin(dot(p,float2(1.3,.71))+.62*t)+.25*cos(p.y*.93+t*.37);\n"
            "float3 grit=float3(.164,.147,.095)*(.9+.16*light);\n"
            "float3 body=float3(.012,.073,.09)*(.9+.16*light);\n"
            "return lerp(body,grit,exp(-depth*float3(10.,6.,5.)));"), -620));
        // Advection happens in world metres. Cross-fade two bounded offsets
        // instead of projecting large absolute positions on a turning tangent.
        // The current remains continuous across tile edges and phase wraps.
        auto* Ripples = Custom(TEXT("Moving ripple normal"), Stream + Drops + TEXT(
            "float fine=1-smoothstep(.018,.12,px); float broad=1-smoothstep(.16,1.6,px);\n"
            "float medium=1-smoothstep(.07,.49,px); float cycle=frac(t*.25);\n"
            "float fade=smoothstep(0,1,abs(2*cycle-1)); float2 slope=0;\n"
            "[unroll] for(int j=0;j<2;++j){\n"
            "float2 q=p-RoadTag*(frac(cycle+.5*j)*4-2);\n"
            "float bend=sin(dot(q,float2(.75,-.35))+.43*t)+.68*cos(dot(q,float2(.32,.41))-.62*t);\n"
            "float2 w=float2(.42,.91)*.026*cos(dot(q,float2(1.45,3.15))-.85*t+bend)*broad;\n"
            "w+=float2(-.31,.95)*.018*sin(dot(q,float2(-3.27,9.96))-1.1*t+bend)*medium;\n"
            "w+=float2(.93,.37)*.015*cos(dot(q,float2(5.4,2.1))-.88*t-bend)*medium;\n"
            "w+=float2(.97,-.25)*.012*cos(dot(q,float2(34.,-9.))-2.2*t+2*bend)*fine;\n"
            "slope+=w*(j==0?1-fade:fade); }\n"
            "if(Hit0.z>0 && fine>0){ float3 hits[6]={Hit0,Hit1,Hit2,Hit3,Hit4,Hit5};\n"
            "[unroll] for(int k=0;k<6;++k){ float age=hits[k].z; if(age<=0) continue;\n"
            "float2 delta=p-hits[k].xy-RoadTag*age*.45; float r=max(.001,length(delta));\n"
            "float ring=r-.055-1.12*age; float envelope=exp2(-95*ring*ring)*(1-smoothstep(.12,.8,age));\n"
            "slope+=.16*fine*envelope*sin(ring*54)*delta/r; }}\n"
            "slope+=.12*float2(-puddleSlope.y,puddleSlope.x);\n"
            "slope*=smoothstep(.003,.13,depth);\n"
            "return normalize(float3(slope.y,-slope.x,1.));"), -300);
        for (int32 Index = 0; Index < KoopArc::RippleSlots; ++Index)
        {
            const FString Key = FString::Printf(TEXT("Hit%d"), Index);
            auto* Hit = Node<UMaterialExpressionVectorParameter>(M, -1450, Index * 170);
            Hit->ParameterName = FName(*Key);
            Hit->DefaultValue = FLinearColor::Black;
            Hit->UpdateParameterGuid(true, true);
            Input(Ripples, *Key, Hit);
        }
        Input(Ripples,TEXT("RainRate"),Param(TEXT("RainRate"),0,2110));
        Data->Normal.Connect(0, Ripples);
        auto* Clarity = Custom(TEXT("Water roughness"), Stream + TEXT(
            "return .148+.11*(1-smoothstep(.006,.12,depth))+.065*smoothstep(.13,1.6,px);"), 40);
        Clarity->OutputType = CMOT_Float1;
        Data->Roughness.Connect(0, Clarity);
        Data->Specular.Connect(0, Param(TEXT("InterfaceSpecular"), .255f, 760));
    }
    else
    {
        Data->BaseColor.Connect(0, Base);
        Glow = Custom(TEXT("Lens"), TEXT("return float3(LensR,LensG,LensB)*lerp(.12,1.,NightAmount)*lerp(1.,Tint,VertexLight);"), -500);
        Input(Glow, TEXT("VertexLight"), Param(TEXT("LensTint"), 0, 1510));
        Input(Glow, TEXT("LensR"), Param(TEXT("LensR"), 0, 760));
        Input(Glow, TEXT("LensG"), Param(TEXT("LensG"), 0, 910));
        Input(Glow, TEXT("LensB"), Param(TEXT("LensB"), 0, 1060));
        Data->EmissiveColor.Connect(0, Glow);
    }
    if (Style==TEXT("picnic") && Opacity)
    {
        // The game moves an empty mat out of sight. Its original vertex
        // range shares a single number across each triangle. Preserve the
        // painted alpha cutout and leave every untagged surface untouched.
        auto* Visible=Custom(TEXT("Picnic occupancy"),TEXT(
            "uint id=(uint)clamp(round(RoadTag.x),0.f,16.f);\n"
            "uint occupied=(uint)clamp(round(Seats),0.f,65535.f);\n"
            "uint bit=1u<<(max(id,1u)-1u);\n"
            "return id==0u || (occupied&bit)!=0u ? Ink : 0.f;"),-1450);
        Visible->OutputType=CMOT_Float1;
        Input(Visible,TEXT("Seats"),Param(TEXT("PicnicMask"),0,-1750));
        Input(Visible,TEXT("Ink"),Base,4);
        Opacity->A.Connect(0,Visible);
    }
    if (!Layers.IsEmpty() && Glow)
    {
        auto Sample = [&](const FLayer& Layer, int32 Y)
        {
            auto* Tex = Node<UMaterialExpressionTextureSample>(M, -1560, Y);
            Tex->Texture = Layer.Texture;
            Tex->SamplerType = Layer.Sampler;
            Tex->Coordinates.Connect(0, Layer.UV ? Tag : UV);
            return Tex;
        };
        if (Plaza)
        {
            auto* Eye=Node<UMaterialExpressionWorldPosition>(M,-1240,-2350);
            Eye->WorldPositionShaderOffset=WPT_CameraRelative;
            auto* Alloy=Custom(TEXT("Plaza aluminium"),TEXT(
                "// Both source maps keep their own coordinates. The warm wash and the\n"
                "// lights are never projected onto the roof's separate dark island.\n"
                "float2 texels=Ribbon*1024.f;\n"
                "float2 gx=ddx(texels),gy=ddy(texels);\n"
                "float2 hx=ddx(RoadTag),hy=ddy(RoadTag);\n"
                "float3 ux=ddx(Eye)*.01f,uy=ddy(Eye)*.01f;\n"
                "float dist2=max(dot(Eye,Eye),.0001f);\n"
                "float span=max(length(gx),length(gy));\n"
                "float det=gx.x*gy.y-gx.y*gy.x;\n"
                "float fine=(1.f-smoothstep(.62f,2.45f,span))*(1.f-smoothstep(36.f,94.f,.01f*sqrt(dist2)));\n"
                "float3 base=Tint*Paint;\n"
                "FoldNormal=normalize(float3(NMap.xy*MapStrength,max(.0001f,NMap.z)));\n"
                "FoldGlow=Lights*LightMap;\n"
                "FoldMetal=Metal;\n"
                "FoldRough=Finish;\n"
                "FoldAO=1.f;\n"
                "[branch] if (fine<=0.f || abs(det)<1.e-10f || all(abs(RoadTag-.01f)<.0002f)) return base;\n"
                "// Reconstruct metres per texel on this sloping part of the actual mesh.\n"
                "float3 dx=(ux*gy.y-uy*gx.y)/det;\n"
                "float3 dy=(uy*gx.x-ux*gy.x)/det;\n"
                "float3 plane=cross(dx,dy);\n"
                "float size=dot(plane,plane);\n"
                "[branch] if (size<1.e-12f) return base;\n"
                "float3 forward=plane*rsqrt(size);\n"
                "float3 view=-Eye*rsqrt(dist2);\n"
                "float ndv=saturate(dot(forward,view));\n"
                "float2 ray=float2(dot(view,cross(dy,forward)),dot(view,cross(forward,dx)));\n"
                "ray*=rsqrt(size)/max(.20f,ndv);\n"
                "// Near grazing angles, average the tiny wall and the return together.\n"
                "fine*=smoothstep(.055f,.24f,ndv);\n"
                "float2 local=frac(Ribbon*16.f)*64.f;\n"
                "int2 address=(int2)floor(frac(Ribbon)*16.f);\n"
                "float4 bits=address.y<8 ? (address.y<4 ? Mask0 : Mask1) : (address.y<12 ? Mask2 : Mask3);\n"
                "uint code=(uint)round(bits[address.y & 3]);\n"
                "float punched=float((code>>address.x)&1u);\n"
                "float aa=max(.041f,.48f*span);\n"
                "float2 fold=frac((texels-1.f)/64.f+.5f)*64.f-32.f;\n"
                "float2 absFold=abs(fold);\n"
                "float edge=min(absFold.x,absFold.y);\n"
                "float2 across=absFold.x<absFold.y ? float2(sign(fold.x),0.f) : float2(0.f,sign(fold.y));\n"
                "float joint=1.f-smoothstep(.57f-aa,.57f+aa,edge);\n"
                "float lip=smoothstep(.54f-aa,.54f+aa,edge)*(1.f-smoothstep(1.09f-aa,1.09f+aa,edge));\n"
                "float2 centre=texels-local;\n"
                "float2 sampleTile=(centre+clamp(local,6.f,58.f))/1024.f;\n"
                "float3 broad=Day.SampleLevel(DaySampler,sampleTile,2.45f).rgb;\n"
                "// Even out the low resolution dots only inside a punched sheet. Keep\n"
                "// the variation and the rolling direction of each original aluminium coil.\n"
                "float3 sheet=lerp(Paint,broad*(1.f+.17f*punched),saturate(punched+joint+lip));\n"
                "float2 offset=local-float2(2.5f,2.5f);\n"
                "float col=floor(offset.x/5.f+.5f);\n"
                "offset.y+=2.f*fmod(col,2.f);\n"
                "float2 delta=frac(offset/5.f+.5f)*5.f-2.5f;\n"
                "float r=length(delta);\n"
                "// Admit whole holes by centre so the stagger never slices one at the sheet margin.\n"
                "float2 cell=local-delta;\n"
                "float active=punched*float(all(cell>=7.f) && all(cell<=58.f));\n"
                "float hole=1.f-smoothstep(1.48f-aa,1.48f+aa,r);\n"
                "float rim=smoothstep(1.32f-aa,1.32f+aa,r)*(1.f-smoothstep(1.68f-aa,1.68f+aa,r));\n"
                "float3 face=sheet*Tint;\n"
                "// Trace through a rolled, 4 mm return. The silhouette of the cavity\n"
                "// moves with the viewing angle. Its far wall stays inside the same hole.\n"
                "float2 shift=ray*.004f;\n"
                "float rear=length(delta-shift);\n"
                "float throat=active*hole;\n"
                "float passage=throat*(1.f-smoothstep(1.38f-aa,1.38f+aa,rear));\n"
                "float tube=throat-passage;\n"
                "float2 radius=delta*rsqrt(max(.001f,dot(delta,delta)));\n"
                "float bite=active*rim;\n"
                "float2 axle=active*radius;\n"
                "float2 slope=FoldNormal.xy*.50f;\n"
                "slope=lerp(slope,-.72f*across,lip);\n"
                "slope-=axle*(rim*.45f+tube*.82f);\n"
                "float rain=saturate(Wetness);\n"
                "float wet=rain*saturate(.64f+.51f*forward.z)*(1.f-passage);\n"
                "float glitter=1.f-smoothstep(.025f,.17f,span);\n"
                "float tooth=sin(texels.x*9.63f+sin(texels.y*.4f))*.6f+sin(texels.x*5.17f-texels.y*.19f)*.4f;\n"
                "slope.x+=.013f*glitter*tooth*(1.f-wet);\n"
                "face*=1.f+.029f*tooth*glitter;\n"
                "float tone=1.f+.04f*sin(Ribbon.x*351.7f);\n"
                "face*=tone*(1.f-.06f*wet);\n"
                "face*=1.f-.22f*lip;\n"
                "face=lerp(face,float3(.018f,.022f,.026f),joint);\n"
                "face=lerp(face,float3(.53f,.55f,.57f),bite*.44f);\n"
                "face=lerp(face,float3(.24f,.255f,.27f),tube);\n"
                "face=lerp(face,float3(.025f,.031f,.038f),passage);\n"
                "float pore=min(1.f,joint+passage);\n"
                "float cavity=min(1.f,pore+.35f*tube+.22f*lip);\n"
                "FoldAO=lerp(1.f,1.f-.68f*cavity,fine);\n"
                "float powder=saturate(SnowCover)*smoothstep(.42f,.92f,forward.z)*(1.f-.74f*pore);\n"
                "face=lerp(face,float3(.77f,.81f,.84f),powder);\n"
                "float gloss=lerp(Finish-.055f-.06f*bite-.032f*lip,.195f,wet);\n"
                "gloss=lerp(gloss,.70f,pore);\n"
                "gloss=lerp(gloss,.86f,powder);\n"
                "float area=min(1.f,span)*(lip+bite+.51f*tube);\n"
                "float r2=gloss*gloss;\n"
                "gloss=sqrt(sqrt(saturate(r2*r2+.049f*area)));\n"
                "float spec=lerp(min(1.f,Metal+.095f+.08f*bite),.14f,pore)*(1.f-powder);\n"
                "FoldMetal=lerp(FoldMetal,spec,fine);\n"
                "FoldRough=lerp(FoldRough,gloss,fine);\n"
                "FoldNormal=normalize(lerp(FoldNormal,normalize(float3(slope*(1.f-powder),1.f)),fine));\n"
                "// The night image uses a four-texel grille. Integrate one such period\n"
                "// before looking through the physical five-texel holes. Stay inside the\n"
                "// selected lamp and respect the scheduled power of the original placement.\n"
                "float3 lit=FoldGlow;\n"
                "[branch] if (punched>.5f && any(Lights>0.f) && any(LightMap>0.f)) {\n"
                "    float2 backDir=((hx*gy.y-hy*gx.y)*ray.x+(hy*gx.x-hx*gy.x)*ray.y)/det;\n"
                "    float2 lamp=floor(RoadTag*32.f);\n"
                "    float2 lampEdge=.5f-abs(RoadTag*32.f-lamp-.5f);\n"
                "    float2 back=clamp((RoadTag-.028f*backDir)*32.f-lamp,.05f,.95f);\n"
                "    float3 diffuser=Behind.SampleLevel(BehindSampler,(lamp+back)/32.f,2.f).rgb;\n"
                "    // Preserve the painted separator across a stretched light course.\n"
                "    diffuser=lerp(LightMap,diffuser,smoothstep(.002f,.056f,min(lampEdge.x,lampEdge.y)));\n"
                "    float glow=smoothstep(.045f,.13f,max(diffuser.x,max(diffuser.y,diffuser.z)));\n"
                "    float border=min(min(local.x,local.y),64.f-max(local.x,local.y));\n"
                "    float field=smoothstep(3.f,7.f,border);\n"
                "    float energy=1.f-field*lerp(.24f,.78f,glow);\n"
                "    energy+=passage*lerp(1.17f,3.8f,glow)+.62f*tube+.24f*bite;\n"
                "    lit=lerp(lit,Lights*diffuser*energy,smoothstep(1.5f,5.f,border));\n"
                "}\n"
                "lit*=(1.f-.69f*joint)*(1.f-powder);\n"
                "FoldGlow=lerp(FoldGlow,lit,fine);\n"
                "return lerp(base,face,fine);"),-1390);
            Input(Alloy,TEXT("Eye"),Eye);
            Input(Alloy,TEXT("Paint"),Sample(Layers.FindChecked(TEXT("albedo")),-1000));
            Input(Alloy,TEXT("NMap"),Sample(Layers.FindChecked(TEXT("normal")),-750));
            Input(Alloy,TEXT("LightMap"),Sample(Layers.FindChecked(TEXT("glow")),-500));
            Input(Alloy,TEXT("MapStrength"),Param(TEXT("NormalScale"),1,1320));
            Input(Alloy,TEXT("Finish"),Roughness);
            Input(Alloy,TEXT("Metal"),Metallic);
            Input(Alloy,TEXT("Lights"),Glow);
            auto Sheet=[&](const TCHAR* Key,const TCHAR* Parameter,const TCHAR* Channel,int32 Y)
            {
                const auto& Layer=Layers.FindChecked(Channel);
                auto* Page=Node<UMaterialExpressionTextureObjectParameter>(M,-1470,Y);
                Page->ParameterName=FName(Parameter);
                Page->Texture=Layer.Texture;
                Page->SamplerType=Layer.Sampler;
                Page->UpdateParameterGuid(true,true);
                Input(Alloy,Key,Page);
            };
            Sheet(TEXT("Day"),TEXT("PanelSheet"),TEXT("albedo"),-2750);
            Sheet(TEXT("Behind"),TEXT("PanelBacking"),TEXT("glow"),-2500);
            const TCHAR* Keys[]={TEXT("Mask0"),TEXT("Mask1"),TEXT("Mask2"),TEXT("Mask3")};
            for (int32 I=0;I<4;++I)
            {
                auto* Row=Node<UMaterialExpressionConstant4Vector>(M,-1140,-2000+I*180);
                Row->Constant=Plaza[I];
                Input(Alloy,Keys[I],Row);
            }
            Output(Alloy,TEXT("FoldNormal"),CMOT_Float3);
            Output(Alloy,TEXT("FoldGlow"),CMOT_Float3);
            Output(Alloy,TEXT("FoldRough"),CMOT_Float1);
            Output(Alloy,TEXT("FoldMetal"),CMOT_Float1);
            Output(Alloy,TEXT("FoldAO"),CMOT_Float1);
            Data->BaseColor.Connect(0,Alloy);
            Data->Normal.Connect(1,Alloy);
            Data->EmissiveColor.Connect(2,Alloy);
            Data->Roughness.Connect(3,Alloy);
            Data->Metallic.Connect(4,Alloy);
            Data->AmbientOcclusion.Connect(5,Alloy);
            M->PostEditChange();
            return;
        }
        // The decoder keeps cast and glazed triangles in a separate,
        // untextured range. Its original UVs may sample another sign.
        // A flat sign bit per triangle avoids an extra mesh and draw call.
        if (Style==TEXT("district1"))
        {
            auto* Albedo=Custom(TEXT("District stone"),TEXT(
                "return Tint*(RoadTag.y<0.?float3(1.,1.,1.):Paint);"),-900);
            Input(Albedo,TEXT("Paint"),Sample(Layers.FindChecked(TEXT("albedo")),-1000));
            Data->BaseColor.Connect(0,Albedo);
            auto* Lights=Custom(TEXT("District lights"),TEXT(
                "return RoadTag.y<0.?float3(TrimR,TrimG,TrimB):Windows*Levels;"),1300);
            Input(Lights,TEXT("Windows"),Sample(Layers.FindChecked(TEXT("glow")),420));
            Input(Lights,TEXT("Levels"),Glow);
            Input(Lights,TEXT("TrimR"),Param(TEXT("TrimR"),0,2030));
            Input(Lights,TEXT("TrimG"),Param(TEXT("TrimG"),0,2180));
            Input(Lights,TEXT("TrimB"),Param(TEXT("TrimB"),0,2330));
            Data->EmissiveColor.Connect(0,Lights);
            auto* Finish=Custom(TEXT("District roughness"),TEXT(
                "float r=RoadTag.y<0.?Trim:Stone; return lerp(r,max(.13,r*.66),Wetness);"),440);
            Finish->OutputType=CMOT_Float1;
            Input(Finish,TEXT("Stone"),Roughness);
            Input(Finish,TEXT("Trim"),Param(TEXT("TrimRough"),.5f,2480));
            Data->Roughness.Connect(0,Finish);
            auto* Cast=Custom(TEXT("District metal"),TEXT(
                "return RoadTag.y<0.?Trim:Stone;"),710);
            Cast->OutputType=CMOT_Float1;
            Input(Cast,TEXT("Stone"),Metallic);
            Input(Cast,TEXT("Trim"),Param(TEXT("TrimMetal"),.2f,2630));
            Data->Metallic.Connect(0,Cast);
            M->PostEditChange();
            return;
        }
        if (Style==TEXT("giwa"))
        {
            // Match the four courses and rounded caps in palace_textures.giwa.
            // Estimate relief in metres from the actual surface derivatives.
            // The primary UVs and both source images stay intact.
            auto* Camera=Node<UMaterialExpressionWorldPosition>(M,-1260,-1430);
            Camera->WorldPositionShaderOffset=WPT_CameraRelative;
            auto* Relief=Custom(TEXT("Giwa relief"),TEXT(
                "float2 du=ddx(Ribbon),dv=ddy(Ribbon);\n"
                "float2 span=4.f*(abs(du)+abs(dv));\n"
                "float3 dx=ddx(Eye)*.01f,dy=ddy(Eye)*.01f;\n"
                "float det=du.x*dv.y-du.y*dv.x;\n"
                "float focus=1.f-smoothstep(.039f,.17f,max(span.x,span.y));\n"
                "float3 look=-Eye*rsqrt(max(1.e-6f,dot(Eye,Eye)));\n"
                "float3 n=cross(dx,dy);\n"
                "n*=rsqrt(max(1.e-20f,dot(n,n)));\n"
                "float sky=smoothstep(.22f,.84f,n.z*sign(dot(n,look)));\n"
                "float4 flatTile=float4(Ribbon,0.f,.86f*sky*saturate(SnowCover));\n"
                "[branch] if(focus<=0.f || abs(det)<1.e-12f) return flatTile;\n"
                "float3 u=(dx*dv.y-dy*du.y)/det,v=(dy*du.x-dx*dv.x)/det;\n"
                "float3 face=cross(u,v);\n"
                "float square=dot(face,face);\n"
                "[branch] if(square<1.e-9f) return flatTile;\n"
                "float cosine=abs(dot(face,look))*rsqrt(square);\n"
                "float2 slope=float2(dot(look,cross(v,face)),dot(look,cross(face,u)))/square;\n"
                "float pitch=.25f*clamp(min(length(u),length(v)),.5f,2.f);\n"
                "float2 shift=slope*(.18f*pitch/max(cosine,.19f));\n"
                "float2 ray=clamp(shift,-.069f,.069f)*focus*smoothstep(.07f,.26f,cosine);\n"
                "float prior=1.f,hit=1.f,retention=.5f;\n"
                "[unroll] for(int i=0;i<=8;++i)\n"
                "{\n"
                "    float t=float(i)*.125f;\n"
                "    float2 cell=frac((Ribbon-ray*t)*float2(4.f,-4.f));\n"
                "    float x=abs(cell.x-.5f),ratio=x/.235f;\n"
                "    float ridge=1.f-smoothstep(.223f,.247f,x);\n"
                "    float crest=sqrt(saturate(1.f-ratio*ratio));\n"
                "    float hollow=saturate((.5f-x)/.265f);\n"
                "    float cover=.30f+.62f*crest+.085f*(1.f-cell.y);\n"
                "    float bed=.27f*hollow*hollow+.13f*(1.f-frac(cell.y+.5f));\n"
                "    float height=saturate(lerp(bed,cover,ridge));\n"
                "    float delta=1.f-height-t;\n"
                "    if(delta<=0.f && prior>0.f)\n"
                "    {\n"
                "        float crossing=max(0.f,t-.125f*(-delta)/max(prior-delta,1.e-6f));\n"
                "        if(crossing<=hit){ hit=crossing; retention=lerp(1.f,.62f,ridge*crest); }\n"
                "    }\n"
                "    prior=delta;\n"
                "}\n"
                "float snow=sky*saturate(SnowCover)*lerp(.86f,retention,focus);\n"
                "return float4(Ribbon-ray*hit,focus,snow);"),-1470);
            Relief->OutputType=CMOT_Float4;
            Input(Relief,TEXT("Eye"),Camera);
            // Keep mip gradients continuous at a tile lip. Differentiating
            // the displaced UV here would blur or shimmer at each overlap.
            auto* Grad=Custom(TEXT("Giwa gradients"),TEXT(
                "return float4(ddx(Ribbon),ddy(Ribbon));"),-1930);
            Grad->OutputType=CMOT_Float4;
            auto Pair=[&](UMaterialExpression* Value,bool bSecond,int32 Y)
            {
                auto* Mask=Node<UMaterialExpressionComponentMask>(M,-1500,Y);
                Mask->Input.Connect(0,Value);
                Mask->R=Mask->G=!bSecond;
                Mask->B=Mask->A=bSecond;
                return Mask;
            };
            auto* Address=Pair(Relief,false,-1140);
            auto* U=Pair(Grad,false,-1700);
            auto* V=Pair(Grad,true,-1540);
            auto* Paint=Sample(Layers.FindChecked(TEXT("albedo")),-1000);
            auto* Normal=Sample(Layers.FindChecked(TEXT("normal")),-660);
            for (auto* Tex : {Paint,Normal})
            {
                Tex->Coordinates.Connect(0,Address);
                Tex->MipValueMode=TMVM_Derivative;
                Tex->CoordinatesDX.Connect(0,U);
                Tex->CoordinatesDY.Connect(0,V);
            }
            auto* Pigment=Custom(TEXT("Giwa pigment"),TEXT(
                "float wet=saturate(Wetness);\n"
                "float3 clay=Tint*Paint*(1.f-.32f*wet);\n"
                "float snow=smoothstep(.025f,.84f,Deposit);\n"
                "return float4(lerp(clay,float3(.71f,.77f,.86f),snow),snow);"),-760);
            Pigment->OutputType=CMOT_Float4;
            Input(Pigment,TEXT("Paint"),Paint);
            Input(Pigment,TEXT("Deposit"),Half(Relief,true,-1030));
            auto* Coating=Custom(TEXT("Giwa finish"),TEXT(
                "float detail=Relief.z;\n"
                "float2 grain=frac(Relief.xy)*6.2831853f;\n"
                "float2 footprint=abs(ddx(Ribbon))+abs(ddy(Ribbon));\n"
                "float grainWeight=1.f-smoothstep(.001f,.004f,max(footprint.x,footprint.y));\n"
                "float2 pores=sin(grain*float2(91.f,79.f))*cos(grain.yx*float2(63.f,107.f));\n"
                "float wet=saturate(Wetness);\n"
                "float2 bevel=NMap.xy*lerp(.52f,.91f,detail);\n"
                "float2 tilt=bevel+.014f*pores*grainWeight*(1.f-wet);\n"
                "float3 normal=normalize(float3(tilt*(1.f-.72f*Powder),lerp(max(.14f,NMap.z),1.f,Powder)));\n"
                "float gloss=lerp(.34f,.175f,detail)+.092f*saturate(dot(bevel,bevel));\n"
                "float clay=Finish+.055f*pores.x*grainWeight;\n"
                "float r=clamp(lerp(lerp(clay,gloss,wet),.87f,Powder),.15f,1.f);\n"
                "// Broaden the specular lobe where the footprint crosses a steep tile lip.\n"
                "float3 dx=ddx(normal),dy=ddy(normal);\n"
                "float variance=min(.10f,.32f*(dot(dx,dx)+dot(dy,dy)));\n"
                "return float4(normal,sqrt(sqrt(saturate(r*r*r*r+variance))));"),130);
            Coating->OutputType=CMOT_Float4;
            Input(Coating,TEXT("Relief"),Half(Relief,false,-910));
            Input(Coating,TEXT("Powder"),Half(Pigment,true,-570));
            Input(Coating,TEXT("Finish"),Roughness);
            Input(Coating,TEXT("NMap"),Normal);
            Data->BaseColor.Connect(0,Half(Pigment,false,-650));
            Data->Roughness.Connect(0,Half(Coating,true,210));
            Data->Normal.Connect(0,Half(Coating,false,550));
            M->PostEditChange();
            return;
        }
        if (bLobby)
        {
            // Both maps use the exact same UV0 rectangle on the original
            // curtain wall. Trace it once, with no new texture or mesh.
            auto* Eye=Node<UMaterialExpressionWorldPosition>(M,-1250,-2420);
            Eye->WorldPositionShaderOffset=WPT_CameraRelative;
            auto* Ray=Custom(TEXT("Lobby trace"),TEXT(
                "// The two original Jamsil paintings share UV0. Only the lobby islands\n"
                "// occupy these rows. Keep the service strips, canopy and shaft untouched.\n"
                "float4 original=float4(0.f,0.f,1.f,0.f);\n"
                "float2 p=Ribbon*1024.f;\n"
                "float2 sx=ddx(p),sy=ddy(p),px=abs(sx)+abs(sy);\n"
                "float3 dx=ddx(Eye)*.01f,dy=ddy(Eye)*.01f;\n"
                "float det=sx.x*sy.y-sx.y*sy.x;\n"
                "float focus=saturate(Amount)*(1.f-smoothstep(.48f,1.52f,max(px.x,px.y)));\n"
                "[branch] if (p.y<840.98f || p.y>959.02f || focus<=0.f || abs(det)<1.e-9f) return original;\n"
                "float3 u=(dx*sy.y-dy*sx.y)/det;\n"
                "float3 v=(dy*sx.x-dx*sy.x)/det;\n"
                "float3 n=cross(u,v);\n"
                "float3 eye=Eye*rsqrt(max(1.e-6f,dot(Eye,Eye)));\n"
                "float incidence=abs(dot(n,eye))*rsqrt(max(dot(n,n),1.e-11f));\n"
                "focus*=smoothstep(.10f,.29f,incidence);\n"
                "float2 scale2=float2(dot(u,u),dot(v,v));\n"
                "float2 ray=float2(dot(u,eye),dot(v,eye))/max(scale2,.00001f);\n"
                "float panel=floor(p.x/64.f);\n"
                "float2 q=p-float2(panel*64.f,840.f);\n"
                "bool door=panel>=12.f;\n"
                "bool wing=!door && panel==0.f && scale2.y<.0049f;\n"
                "bool ground=door && q.y>79.f;\n"
                "// The continuous rear wall runs behind all three lights. Select the\n"
                "// foreground in colour space so straight features do not curl into a seal.\n"
                "float2 lo=float2(2.65f,wing?11.7f:2.6f),hi=float2(61.5f,102.f);\n"
                "if (door) {\n"
                "    lo.y=ground?80.5f:2.6f;\n"
                "    hi.y=ground?111.4f:68.7f;\n"
                "}\n"
                "float2 rim=min(q-lo,hi-q);\n"
                "if (!door) {\n"
                "    rim.x=min(rim.x,min(abs(q.x-22.f),abs(q.x-44.f))-1.6f);\n"
                "    rim.y=min(rim.y,min(abs(q.y-26.f),abs(q.y-74.f))-1.65f);\n"
                "}\n"
                "float2 lock=smoothstep(.06f+.32f*px,.67f+px,rim);\n"
                "focus*=lock.x*lock.y;\n"
                "[branch] if (focus<=0.f) return original;\n"
                "// Optical depths are estimates. The reflection at the foot of the doors\n"
                "// stays shallow. Lamps, columns and the upper gallery travel together.\n"
                "float depth=door?(ground?.067f:.31f):(wing?.51f:.84f);\n"
                "float2 travel=ray*(depth/max(incidence,.21f));\n"
                "float2 span=(hi-lo)*float2(.236f,.169f);\n"
                "float2 relative=travel/span;\n"
                "travel*=rsqrt(1.f+dot(relative,relative));\n"
                "float2 stop=lerp(q-lo,hi-q,step(0.f,travel))/max(abs(travel),1.e-5f);\n"
                "float hit=saturate(min(stop.x,stop.y));\n"
                "float reveal=1.f-hit;\n"
                "float2 wall=clamp(q+travel*(hit-.38f*reveal),lo,hi);\n"
                "float shade=smoothstep(.08f,.87f,reveal);\n"
                "return float4((wall-q)/1024.f,1.f-focus,focus*(1.f-.62f*shade));"),-2240);
            Ray->OutputType=CMOT_Float4;
            Input(Ray,TEXT("Eye"),Eye);
            Input(Ray,TEXT("Amount"),Param(TEXT("LobbyDepth"),0,-2170));
            auto Project=[&](bool bNight,int32 H)
            {
                const auto& Layer=Layers.FindChecked(bNight ? TEXT("glow") : TEXT("albedo"));
                auto* Sheet=Node<UMaterialExpressionTextureObjectParameter>(M,-850,H);
                Sheet->ParameterName=bNight ? TEXT("LobbyNight") : TEXT("LobbyDay");
                Sheet->Texture=Layer.Texture;
                Sheet->SamplerType=Layer.Sampler;
                Sheet->UpdateParameterGuid(true,true);
                auto* Paint=Custom(TEXT("Lobby sample"),TEXT(
                    "// Gradients belong to the glass, even across occlusion changes.\n"
                    "float2 sx=ddx(Ribbon),sy=ddy(Ribbon);\n"
                    "[branch] if (Path.w<=0.f) return Sheet.SampleGrad(SheetSampler,Ribbon,sx,sy).rgb;\n"
                    "float2 uv=Ribbon+Path.xy;\n"
                    "float panel=floor(Ribbon.x*16.f);\n"
                    "float2 orig=float2(panel*64.f,840.f);\n"
                    "float2 wall=uv*1024.f-orig;\n"
                    "// A painted mullion must only appear at the front. Interpolate across its\n"
                    "// missing strip from the closest two intact texels, in linear light. The\n"
                    "// four-way case is restricted to the rear projection of a cross joint.\n"
                    "float2 edge=float2(wall.x<33.f?22.f:44.f,wall.y<50.f?26.f:74.f);\n"
                    "float2 extent=float2(1.7f,1.74f)+min(1.41f,512.f*(abs(sx)+abs(sy)));\n"
                    "float2 delta=wall-edge;\n"
                    "bool crossX=panel<12.f && abs(delta.x)<extent.x;\n"
                    "bool crossY=panel<12.f && abs(delta.y)<extent.y;\n"
                    "float2 a=(orig+edge-extent)/1024.f,b=(orig+edge+extent)/1024.f;\n"
                    "float2 f=saturate(.5f+.5f*delta/extent);\n"
                    "float2 lower=float2(crossX?a.x:uv.x,crossY?a.y:uv.y);\n"
                    "float3 light=Sheet.SampleGrad(SheetSampler,lower,sx,sy).rgb;\n"
                    "[branch] if (crossX) light=lerp(light,Sheet.SampleGrad(SheetSampler,float2(b.x,lower.y),sx,sy).rgb,f.x);\n"
                    "[branch] if (crossY) {\n"
                    "    float3 top=Sheet.SampleGrad(SheetSampler,float2(lower.x,b.y),sx,sy).rgb;\n"
                    "    [branch] if (crossX) top=lerp(top,Sheet.SampleGrad(SheetSampler,b,sx,sy).rgb,f.x);\n"
                    "    light=lerp(light,top,f.y);\n"
                    "}\n"
                    "float3 colour=light*Path.w;\n"
                    "[branch] if (Path.z>0.f) colour+=Sheet.SampleGrad(SheetSampler,Ribbon,sx,sy).rgb*Path.z;\n"
                    "return colour;"),H);
                Paint->MaterialExpressionEditorX=-60;
                Input(Paint,TEXT("Sheet"),Sheet);
                Input(Paint,TEXT("Path"),Ray);
                auto* Result=Node<UMaterialExpressionMultiply>(M,280,H);
                Result->A.Connect(0,Paint);
                if (bNight) Result->B.Connect(0,Glow);
                else Result->B.Connect(0,Base);
                return Result;
            };
            Data->BaseColor.Connect(0,Project(false,-1660));
            Data->EmissiveColor.Connect(0,Project(true,-1050));
            // Keep the original unshifted normal and surface finish below.
        }
        if (Office)
        {
            auto* Eye=Node<UMaterialExpressionWorldPosition>(M,-1230,-2420);
            Eye->WorldPositionShaderOffset=WPT_CameraRelative;
            auto* Ray=Custom(TEXT("Office trace"),TEXT(
                "// UV0 and UV1 are real image coordinates. Resolve visibility once for\n"
                "// both sheets. Reject signs, mixed triangles and sub-pixel offices.\n"
                "float4 original=float4(0.f,0.f,1.f,1.f);\n"
                "float2 p=Ribbon*1024.f;\n"
                "float2 gap=(RoadTag-Ribbon-float2(.5f,0.f))*1024.f;\n"
                "float2 sx=ddx(p),sy=ddy(p),px=abs(sx)+abs(sy);\n"
                "float3 dx=ddx(Eye)*.01f,dy=ddy(Eye)*.01f;\n"
                "float2 mismatch=abs(gap)+fwidth(gap);\n"
                "float focus=saturate(Amount)*(1.f-smoothstep(.56f,1.72f,max(px.x,px.y)));\n"
                "float det=sx.x*sy.y-sx.y*sy.x;\n"
                "[branch] if (focus<=0.f || any(mismatch>.07f) || abs(det)<1.e-9f) return original;\n"
                "// Two columns and four rows in the civic kit. Glyphs, slats and other\n"
                "// surfaces sit beyond their two-texel gutters.\n"
                "float top=p.y<500.f ? 2.f : 830.f;\n"
                "float left=p.x<250.f ? 2.f : 254.f;\n"
                "float2 st=p-float2(left,top+88.f*step(86.f,p.y-top));\n"
                "[branch] if (any(st<-.02f) || any(st>float2(244.02f,80.02f))) return original;\n"
                "float4 words=p.y<500.f ? UpperA : LowerA;\n"
                "if (p.y-top>=86.f) words=p.y<500.f ? UpperB : LowerB;\n"
                "uint k=min(5u,uint(max(0.f,st.x)*(1.f/41.f)));\n"
                "uint which=2u*uint(p.x>=250.f)+uint(k>=3u);\n"
                "uint code=(uint(words[which]+.5f)>>(7u*(k%3u)))&127u;\n"
                "float stop=float(code&63u);\n"
                "float lamp=float(code>>6u);\n"
                "float width=k==5u ? 39.f : 41.f;\n"
                "float2 q=st-float2(41.f*float(k),0.f);\n"
                "float2 aa=clamp(px*.55f,.045f,1.f);\n"
                "float2 lip=float2(q.x-1.65f,width-.55f-q.x);\n"
                "float mask=smoothstep(-aa.x,.65f+aa.x,min(lip.x,lip.y));\n"
                "float blind=stop>9.f ? 1.f-smoothstep(stop-aa.y,stop+.5f+aa.y,q.y) : 0.f;\n"
                "// Solve metres per texel on this specific wall. Cropped storeys and a\n"
                "// mirrored facade need no extra mesh attribute or absolute world origin.\n"
                "float3 u=(dx*sy.y-dy*sx.y)/det;\n"
                "float3 v=(dy*sx.x-dx*sy.x)/det;\n"
                "float3 n=cross(u,v);\n"
                "float3 eye=Eye*rsqrt(max(1.e-6f,dot(Eye,Eye)));\n"
                "float incidence=abs(dot(n,eye))*rsqrt(max(dot(n,n),1.e-11f));\n"
                "focus*=smoothstep(.09f,.26f,incidence);\n"
                "float2 ray=float2(dot(u,eye),dot(v,eye))/max(float2(dot(u,u),dot(v,v)),.00001f);\n"
                "ray=clamp(ray/max(incidence,.21f),-91.f,91.f);\n"
                "// Intersect the back wall, partitions, ceiling and floor. At grazing\n"
                "// angles project the source side return into the gap, never another bay.\n"
                "float2 low=float2(1.7f,stop);\n"
                "float2 high=float2(width-.60f,67.f);\n"
                "float2 limits=lerp(q-low,high-q,step(0.f,ray));\n"
                "float2 hits=max(0.f,limits)/max(abs(ray),.0001f);\n"
                "float depth=1.55f;\n"
                "float t=min(depth,min(hits.x,hits.y));\n"
                "float2 hit=clamp(q+ray*t,low,high);\n"
                "float2 side=1.f-smoothstep(.005f,.14f,hits-t);\n"
                "float z=t/depth;\n"
                "float returnWidth=1.f-z;\n"
                "float ceiling=side.y*(1.f-step(0.f,ray.y));\n"
                "float lower=side.y-ceiling;\n"
                "float tucked=stop>9.f ? 1.f : 0.f;\n"
                "float under=ceiling*tucked;\n"
                "ceiling*=1.f-tucked;\n"
                "hit.x=lerp(hit.x,lerp(2.3f,width-1.f,step(0.f,ray.x)),side.x);\n"
                "hit.y=lerp(hit.y,8.7f-7.6f*returnWidth,ceiling);\n"
                "hit.y=lerp(hit.y,67.f+12.f*returnWidth,lower);\n"
                "// The cabinets are on the back wall. Sample the underside from the\n"
                "// hem itself and the floor from the unoccupied centre of the same bay.\n"
                "hit.y=lerp(hit.y,stop-1.45f,under);\n"
                "hit.x=lerp(hit.x,.51f*width,lower);\n"
                "// Keep the drawable roller at the mouth. The lamp, desk and cabinets\n"
                "// recede behind it. Tiny ribs and the rolled hem disappear before aliasing.\n"
                "float open=mask*(1.f-blind);\n"
                "float hem=(1.f-smoothstep(.16f,.56f+aa.y,abs(q.y-stop+.4f)))*tucked;\n"
                "float fine=1.f-smoothstep(.21f,.84f,px.y);\n"
                "float slats=sin(1.57079633f*(q.y-.6f));\n"
                "float cloth=1.f+fine*(.095f*slats-.32f*hem);\n"
                "float edge=1.f-smoothstep(0.f,2.75f,min(lip.x,lip.y));\n"
                "float reach=1.f-smoothstep(0.f,4.8f,q.y-stop);\n"
                "float border=1.f-.2f*edge-.22f*reach*tucked;\n"
                "float reveal=(1.f-.38f*side.x)*(1.f-.14f*lower-.44f*under);\n"
                "// The original sliver of desk projects slightly ahead of the wall.\n"
                "// Trim the lip, shade its underside and let it meet the reveals.\n"
                "float trim=1.f-smoothstep(.1f,.47f+aa.y,abs(hit.y-57.45f));\n"
                "float toe=1.f-smoothstep(.04f,.57f+aa.y,abs(hit.y-61.4f));\n"
                "float groove=1.f-smoothstep(.02f,.26f+aa.y,abs(hit.y-56.4f));\n"
                "float contact=1.f-smoothstep(0.f,2.2f,abs(hit.y-62.2f));\n"
                "reveal*=1.f-.22f*contact+fine*(.18f*trim-.2f*toe-.11f*groove);\n"
                "// Recessed fluorescent diffusers and the reveal at the pane. The lamp\n"
                "// gain never turns a room on. The night sample still controls emission.\n"
                "float box=max(abs(hit.x-20.5f)-13.5f,abs(hit.y-6.5f)-1.5f);\n"
                "float rim=1.f-smoothstep(.08f,.25f+max(aa.x,aa.y),abs(box-.28f));\n"
                "float cells=sin(6.283185f*hit.x);\n"
                "float lightbox=1.f-smoothstep(-.2f,.2f+aa.y,box);\n"
                "float grate=1.f-smoothstep(.18f,.69f,px.x);\n"
                "float diffuser=lamp*ceiling*grate*(lightbox*(.04f+.108f*cells)-.30f*rim);\n"
                "reveal*=1.f+diffuser;\n"
                "float strip=1.f-smoothstep(.0f,.25f+aa.x,abs(q.x-1.04f));\n"
                "float jamb=1.f-smoothstep(.04f,.32f+aa.x,abs(q.x-1.68f));\n"
                "border*=1.f+grate*(.32f*strip-.36f*jamb);\n"
                "float rail=1.f-smoothstep(.01f,.52f+aa.y,abs(q.y-stop+.82f));\n"
                "cloth*=1.f+.16f*fine*rail*tucked;\n"
                "\n"
                "float spread=1.f-smoothstep(8.f,31.f,hit.y);\n"
                "float lit=lamp*spread*(1.f-.40f*side.x);\n"
                "float day=lerp(cloth,(.84f+.12f*returnWidth+.095f*lit)*reveal,open)*border;\n"
                "float night=lerp(cloth,(.985f+.124f*lit)*reveal,open)*border;\n"
                "float2 offset=(hit-q)*open;\n"
                "return float4(offset*(focus/1024.f),lerp(float2(1.f,1.f),clamp(float2(day,night),.17f,1.29f),focus));"),-2240);
            Ray->OutputType=CMOT_Float4;
            Input(Ray,TEXT("Eye"),Eye);
            Input(Ray,TEXT("Amount"),Param(TEXT("OfficeDepth"),0,-2170));
            const TCHAR* Keys[]={TEXT("UpperA"),TEXT("UpperB"),TEXT("LowerA"),TEXT("LowerB")};
            for (int32 I=0;I<4;++I)
            {
                auto* Row=Node<UMaterialExpressionConstant4Vector>(M,-1140,-1870+I*180);
                Row->Constant=Office[I];
                Input(Ray,Keys[I],Row);
            }
            // Use the original gradients for each sheet. Differentiating a
            // change in visible wall would turn it into a blurred stripe.
            auto* X=Custom(TEXT("Office horizontal"),TEXT("return float4(ddx(Ribbon),ddx(RoadTag));"),-2740);
            auto* Y=Custom(TEXT("Office vertical"),TEXT("return float4(ddy(Ribbon),ddy(RoadTag));"),-2510);
            X->OutputType=Y->OutputType=CMOT_Float4;
            auto Pair=[&](UMaterialExpression* Value,bool bSecond,int32 H)
            {
                auto* Mask=Node<UMaterialExpressionComponentMask>(M,-150,H);
                Mask->Input.Connect(0,Value);
                Mask->R=Mask->G=!bSecond;
                Mask->B=Mask->A=bSecond;
                return Mask;
            };
            auto* Offset=Pair(Ray,false,-2010);
            auto Apply=[&](bool bNight,int32 H)
            {
                auto* Address=Node<UMaterialExpressionAdd>(M,90,H);
                Address->A.Connect(0,bNight ? Tag : UV);
                Address->B.Connect(0,Offset);
                auto* Tex=Sample(Layers.FindChecked(bNight ? TEXT("glow") : TEXT("albedo")),H);
                Tex->MaterialExpressionEditorX=340;
                Tex->Coordinates.Connect(0,Address);
                Tex->MipValueMode=TMVM_Derivative;
                Tex->CoordinatesDX.Connect(0,Pair(X,bNight,H+160));
                Tex->CoordinatesDY.Connect(0,Pair(Y,bNight,H+310));
                auto* Light=Node<UMaterialExpressionMultiply>(M,650,H);
                Light->A.Connect(0,Tex);
                if (bNight) Light->B.Connect(0,Glow);
                else Light->B.Connect(0,Base);
                auto* Gain=Node<UMaterialExpressionComponentMask>(M,340,H+310);
                Gain->Input.Connect(0,Ray);
                Gain->R=Gain->G=false;
                Gain->B=!bNight;
                Gain->A=bNight;
                auto* Result=Node<UMaterialExpressionMultiply>(M,920,H);
                Result->A.Connect(0,Light);
                Result->B.Connect(0,Gain);
                return Result;
            };
            Data->BaseColor.Connect(0,Apply(false,-1620));
            Data->EmissiveColor.Connect(0,Apply(true,-1020));
            M->PostEditChange();
            return;
        }
        if (bPanes)
        {
            // Only base landmark GLBs with verified window islands set this
            // parameter. Black retains the unmodified PBR material on base.
            auto* Grid=Node<UMaterialExpressionVectorParameter>(M,-850,2040);
            Grid->ParameterName=TEXT("PaneGrid");
            Grid->DefaultValue=FLinearColor::Black;
            Grid->UpdateParameterGuid(true,true);
            auto* Probe=Custom(TEXT("Pane sampling"),TEXT(
                "float2 px=fwidth(RoadTag);\n"
                "float span=max(px.x,px.y);\n"
                "float focus=1.-smoothstep(.054,.21,span);\n"
                "[branch] if (Grid.x<=0. || RoadTag.x<1. || focus<=0.) return float4(Ribbon,0.,Metal);\n"
                "// Narrow the painted bars at close range. All offsets are relative to\n"
                "// this bay. Far views use the original, mip-filtered window density.\n"
                "float2 uv=frac(RoadTag);\n"
                "// A painted crossbar divides the opening. Narrow each side\n"
                "// on its own, preserving the original light mask at the rail.\n"
                "float2 spanUV=float2(1.,1.);\n"
                "if (Divider>0. && Divider<1.) {\n"
                "    float low=uv.y<Divider ? 0. : Divider;\n"
                "    spanUV.y=uv.y<Divider ? Divider : 1.-Divider;\n"
                "    focus*=smoothstep(.012,.039+min(.05,px.y),abs(uv.y-Divider));\n"
                "    uv.y=(uv.y-low)/spanUV.y;\n"
                "}\n"
                "float2 edge=(.5-abs(uv-.5))*spanUV;\n"
                "float2 seal=float2(Grid.z,Band);\n"
                "float2 scale=float2(Grid.x,-Grid.y);\n"
                "float2 full=1.-smoothstep(.025,.14,px);\n"
                "float2 open=smoothstep(0.,float2(.048,.032)+min(px,.055),edge);\n"
                "float2 bias=(1.-2.*uv)*min(.30*spanUV,1.84*seal)*full*open;\n"
                "float2 border=Grid.xy*seal;\n"
                "float2 st=clamp(Ribbon+scale*bias,border,1.-border);\n"
                "float2 aa=clamp(px*.6,.002,.09);\n"
                "float2 face=smoothstep(float2(.024,.014)-aa,float2(.024,.014)+aa,edge);\n"
                "return float4(lerp(Ribbon,st,focus),focus,lerp(Metal,.018,focus*face.x*face.y));"),-1250);
            Probe->OutputType=CMOT_Float4;
            Input(Probe,TEXT("Grid"),Grid);
            Input(Probe,TEXT("Band"),Grid,4);
            Input(Probe,TEXT("Divider"),Param(TEXT("PaneRail"),0,2430));
            Input(Probe,TEXT("Metal"),Metallic);
            Data->Metallic.Connect(0,Half(Probe,true,700));
            auto* Pane=Half(Probe,false,-1010);
            auto* Address=Node<UMaterialExpressionComponentMask>(M,-1550,-1170);
            Address->Input.Connect(0,Probe);
            Address->R=Address->G=true;
            Address->B=Address->A=false;
            auto* Paint=Sample(Layers.FindChecked(TEXT("albedo")),-940);
            auto* Lamp=Sample(Layers.FindChecked(TEXT("glow")),410);
            Paint->Coordinates.Connect(0,Address);
            Lamp->Coordinates.Connect(0,Address);
            auto* Eye=Node<UMaterialExpressionWorldPosition>(M,-850,-1030);
            Eye->WorldPositionShaderOffset=WPT_CameraRelative;
            auto* Depth=Custom(TEXT("Pane depth"),TEXT(
                "float3 colour=Tint*Paint;\n"
                "float2 sx=ddx(RoadTag),sy=ddy(RoadTag);\n"
                "float3 dx=ddx(Eye)*.01,dy=ddy(Eye)*.01;\n"
                "float det=sx.x*sy.y-sx.y*sy.x;\n"
                "[branch] if (Pane.z<=0. || abs(det)<1.e-11) return float4(colour,1.);\n"
                "// Eye is camera-relative, in cm. Solve for actual metres per bay and\n"
                "// floor before projecting the recess. No dependence on the tile origin.\n"
                "float3 u=(dx*sy.y-dy*sx.y)/det;\n"
                "float3 v=(dy*sx.x-dx*sy.x)/det;\n"
                "float3 normal=cross(u,v);\n"
                "float3 look=-Eye*rsqrt(max(1.e-6,dot(Eye,Eye)));\n"
                "float cosine=abs(dot(normal,look))*rsqrt(max(1.e-9,dot(normal,normal)));\n"
                "float2 slope=float2(dot(look,u),dot(look,v))/max(float2(dot(u,u),dot(v,v)),.01);\n"
                "float2 ray=clamp(slope/max(cosine,.16),-2.5,2.5);\n"
                "float2 px=abs(sx)+abs(sy);\n"
                "float2 aa=clamp(.68*px,.002,.09);\n"
                "float2 uv=frac(RoadTag);\n"
                "float2 edge=.5-abs(uv-.5);\n"
                "float2 lip=float2(.024,.014);\n"
                "float2 bead=smoothstep(lip-aa,lip+aa,edge);\n"
                "float glass=bead.x*bead.y;\n"
                "float2 inside=.5-abs(uv-.5-.14*ray);\n"
                "float2 opening=smoothstep(lip-aa,lip+aa+.018,inside);\n"
                "float reveal=opening.x*opening.y;\n"
                "float contact=smoothstep(.0,.105,min(inside.x,inside.y));\n"
                "float2 shade=uv-ray*.32;\n"
                "// Deterministic blinds modulate the painted light. No new lamps or windows.\n"
                "float seed=frac(dot(floor(RoadTag),float2(.75487766,.56984029)));\n"
                "float slat=sin((shade.y*21.+seed)*6.2831853);\n"
                "float blind=(1.-smoothstep(.012,.025,px.y))*smoothstep(.24,.34,seed);\n"
                "blind*=smoothstep(.02,.06,shade.x)*(1.-smoothstep(.94,.98,shade.x));\n"
                "blind*=smoothstep(.16+.68*seed,.21+.68*seed,shade.y);\n"
                "float scrim=1.-(.18+.14*slat)*blind;\n"
                "float rim=lerp(.48,.86,smoothstep(.0,.025,min(edge.x,edge.y)));\n"
                "float gain=lerp(rim,lerp(.51,.93+.07*contact,reveal)*scrim,glass);\n"
                "float passage=lerp(.12,(.37+.63*reveal)*scrim,glass);\n"
                "return float4(colour*lerp(1.,gain,Pane.z),lerp(1.,passage,Pane.z));"),-720);
            Depth->OutputType=CMOT_Float4;
            Input(Depth,TEXT("Eye"),Eye);
            Input(Depth,TEXT("Pane"),Pane);
            Input(Depth,TEXT("Paint"),Paint);
            Data->BaseColor.Connect(0,Half(Depth,false,-620));
            auto* Finish=Custom(TEXT("Pane finish"),TEXT(
                "float2 px=fwidth(RoadTag);\n"
                "[branch] if (Pane.z<=0.) return float4(0.,0.,1.,Finish);\n"
                "float2 uv=frac(RoadTag),edge=.5-abs(uv-.5);\n"
                "float2 aa=clamp(.68*px,.002,.09);\n"
                "float2 lip=float2(.024,.014);\n"
                "float2 bead=smoothstep(lip-aa,lip+aa,edge);\n"
                "float glass=bead.x*bead.y;\n"
                "float seed=frac(dot(floor(RoadTag),float2(.41421356,.7320508)));\n"
                "float span=max(px.x,px.y);\n"
                "float sharp=1.-smoothstep(.012,.069,span);\n"
                "// Slight pane bow, a rolled seal at the perimeter, and a narrow highlight\n"
                "// at the contact edge. Tangent V runs downwards on the source texture.\n"
                "float2 slope=(.5-uv)*(.012+.015*seed);\n"
                "slope+=.0025*sin(float2(uv.y*17.,uv.x*13.)+seed*6.2831853);\n"
                "float2 roll=1.-smoothstep(0.,.016,abs(edge-lip));\n"
                "slope+=sign(.5-uv)*roll*.107*sharp;\n"
                "float wet=saturate(Wetness*.82+RainRate*.27);\n"
                "float detail=wet*(1.-smoothstep(.003,.017,span))*glass;\n"
                "float film=0.;\n"
                "[branch] if (detail>.001)\n"
                "{\n"
                "    // Sparse vertical runs. Reduce the high frequencies to a uniform wet\n"
                "    // film before they become smaller than a pixel.\n"
                "    float column=floor(uv.x*13.);\n"
                "    float phase=frac(column*.61803399+seed);\n"
                "    float time=frac(SecondsInScene*.125)*floor(2.+phase*4.)*step(.005,RainRate);\n"
                "    float2 st=float2(frac(uv.x*13.)-.28-.44*phase,frac(uv.y*6.+phase*7.+time)-.19);\n"
                "    st.x+=.035*sin(st.y*8.+phase*6.);\n"
                "    float2 beadUV=st*float2(9.,13.);\n"
                "    float head=1.-smoothstep(.12,1.,dot(beadUV,beadUV));\n"
                "    float trail=(1.-smoothstep(.016,.048,abs(st.x)))*smoothstep(-.06,.025,st.y)*(1.-smoothstep(.08,.68,st.y));\n"
                "    film=detail*max(head,trail*.62);\n"
                "    slope+=detail*(beadUV*head*.20+float2(st.x*trail,0.));\n"
                "}\n"
                "float coat=lerp(.168+.049*seed,.113+.032*seed,wet)+.042*(1.-sharp);\n"
                "float rough=lerp(.39,coat,glass)-.035*film;\n"
                "float2 n=slope*float2(1.,-1.)*Pane.z;\n"
                "return float4(normalize(float3(n,1.)),lerp(Finish,max(.095,rough),Pane.z));"),100);
            Finish->OutputType=CMOT_Float4;
            Input(Finish,TEXT("Pane"),Pane);
            Input(Finish,TEXT("Finish"),Roughness);
            Input(Finish,TEXT("RainRate"),Param(TEXT("RainRate"),0,2200));
            Data->Roughness.Connect(0,Half(Finish,true,160));
            Data->Normal.Connect(0,Half(Finish,false,510));
            auto* Light=Node<UMaterialExpressionMultiply>(M,-400,1340);
            Light->A.Connect(0,Lamp);
            Light->B.Connect(0,Glow);
            auto* Through=Node<UMaterialExpressionMultiply>(M,-120,1340);
            Through->A.Connect(0,Light);
            Through->B.Connect(0,Half(Depth,true,1050));
            Data->EmissiveColor.Connect(0,Through);
            M->PostEditChange();
            return;
        }
        UMaterialExpression *Paint=nullptr,*Radiance=nullptr;
        if (const auto* Layer = bLobby ? nullptr : Layers.Find(TEXT("albedo")))
        {
            auto* E = Custom(TEXT("Albedo"), TEXT("return Tint * ColourMap;"), -880);
            auto* Colour = Sample(*Layer, -950);
            if (Style==TEXT("brook"))
            {
                // Use the actual phase, including pauses. V runs in the
                // opposite direction in the textured KWM. Integer periods
                // keep the reflected current continuous at the wrap.
                auto* Flow=Custom(TEXT("Brook current"),TEXT(
                    "float2 st=Ribbon-float2(0.f,Phase);\n"
                    "float2 wave=6.2831853f*float2(4.f*st.x+7.f*st.y,2.f*st.x-5.f*st.y);\n"
                    "float span=max(length(ddx(st)),length(ddy(st)));\n"
                    "float2 slope=(1.f-smoothstep(.012f,.069f,span))*float2(.056f,.087f)*sin(wave);\n"
                    "return float4(st,slope);"),-1280);
                Flow->OutputType=CMOT_Float4;
                Input(Flow,TEXT("Phase"),Param(TEXT("BrookFlow"),0,-1520));
                auto* FlowUV=Node<UMaterialExpressionComponentMask>(M,-160,-1150);
                FlowUV->Input.Connect(0,Flow);
                FlowUV->R=FlowUV->G=true;
                FlowUV->B=FlowUV->A=false;
                Colour->Coordinates.Connect(0,FlowUV);
                auto* Ripples=Custom(TEXT("Brook ripples"),TEXT(
                    "return normalize(float3(Current.zw,1.f));"),10);
                Input(Ripples,TEXT("Current"),Flow);
                Data->Normal.Connect(0,Ripples);
            }
            Input(E, TEXT("ColourMap"), Colour);
            if (Opacity) Opacity->B.Connect(4,Colour);
            Data->BaseColor.Connect(0, E);
            Paint=Style==TEXT("tablet") ? static_cast<UMaterialExpression*>(Colour) : E;
        }
        if (const auto* Layer = Layers.Find(TEXT("normal")))
        {
            auto* E = Custom(TEXT("Tangent relief"),
                TEXT("return normalize(float3(NMap.xy*NormalScale,max(.0001,NMap.z)));"), 60);
            Input(E, TEXT("NMap"), Sample(*Layer, -610));
            Input(E, TEXT("NormalScale"), Param(TEXT("NormalScale"), 1, 1320));
            Data->Normal.Connect(0, E);
        }
        if (const auto* Layer = Layers.Find(TEXT("orm")))
        {
            auto* Packed = Sample(*Layer, -270);
            auto* R = Custom(TEXT("Roughness"), TEXT("return RM.g*Factor;"), 370);
            R->OutputType = CMOT_Float1;
            Input(R, TEXT("RM"), Packed);
            Input(R, TEXT("Factor"), Roughness);
            Data->Roughness.Connect(0, R);
            auto* Metal = Custom(TEXT("Metalness"), TEXT("return RM.b*Factor;"), 690);
            Metal->OutputType = CMOT_Float1;
            Input(Metal, TEXT("RM"), Packed);
            Input(Metal, TEXT("Factor"), Metallic);
            Data->Metallic.Connect(0, Metal);
        }
        if (const auto* Layer = Layers.Find(TEXT("ao")))
        {
            auto* AO = Custom(TEXT("Occlusion"), TEXT("return lerp(1.,OcclusionMap.r,Amount);"), 1010);
            AO->OutputType = CMOT_Float1;
            Input(AO, TEXT("OcclusionMap"), Sample(*Layer, 70));
            Input(AO, TEXT("Amount"), Param(TEXT("Occlusion"), 1, 1500));
            Data->AmbientOcclusion.Connect(0, AO);
        }
        if (const auto* Layer = bLobby ? nullptr : Layers.Find(TEXT("glow")))
        {
            auto* E = Custom(TEXT("Emission"), TEXT("return LensRGB * GlowMap;"), 1330);
            Input(E, TEXT("GlowMap"), Sample(*Layer, 410));
            Input(E, TEXT("LensRGB"), Glow);
            Data->EmissiveColor.Connect(0, E);
            Radiance=E;
        }
        if (Style==TEXT("roofTiles") && Paint)
        {
            auto* Clay=Custom(TEXT("Gate tiles"),TEXT(
                "// Unchanged roofs leave the cap swatch and painted underside alone.\n"
                "// UV1 follows the source runs, including the last clipped overlap.\n"
                "float endTile=step(248.f,RoadTag.x);\n"
                "float barrel=step(120.f,RoadTag.x)-endTile;\n"
                "float field=1.f-barrel-endTile;\n"
                "float2 q=RoadTag-float2(128.f*barrel+256.f*endTile,0.f);\n"
                "float2 px=fwidth(q);\n"
                "float width=max(px.x,px.y);\n"
                "ClayNormal=float3(0.f,0.f,1.f);\n"
                "ClayRough=Finish;\n"
                "ClayAO=1.f;\n"
                "[branch] if (RoadTag.x<.5f) return Paint;\n"
                "float wet=saturate(Wetness);\n"
                "float winter=saturate(SnowCover)*(1.f-endTile);\n"
                "float cover=1.f-smoothstep(.20f,.72f,width);\n"
                "[branch] if (cover<=0.f && wet+winter<.001f) return Paint;\n"
                "float x=frac(q.x+.5f)-.5f;\n"
                "float y=frac(q.y);\n"
                "float valley=field*smoothstep(.23f,.48f,abs(x));\n"
                "float run=saturate(wet*(1.f-.69f*endTile));\n"
                "float gather=.5f;\n"
                "float wash=0.f;\n"
                "float spread=0.f;\n"
                "float seam=0.f;\n"
                "float pore=0.f;\n"
                "float ring=0.f;\n"
                "float2 bump=0.f.xx;\n"
                "[branch] if (cover>0.f) {\n"
                "    // A stable fired-clay tint for every tile, shorter scales filtered\n"
                "    // before the ridges and speckles can flicker in motion.\n"
                "    float2 tile=floor(q+float2(.5f,0.f));\n"
                "    tile=lerp(tile,float2(1.f,1.f),endTile);\n"
                "    float3 s=frac(float3(tile.xyx)*float3(.1031f,.103f,.0973f));\n"
                "    s+=dot(s,s.yzx+33.33f);\n"
                "    float kiln=frac((s.x+s.y)*s.z)-.5f;\n"
                "    float2 curl=sin(float2(4.43f,3.2f)*q+q.yx*float2(2.81f,-4.7f));\n"
                "    float medium=1.f-smoothstep(.035f,.17f,width);\n"
                "    float close=1.f-smoothstep(.009f,.033f,width);\n"
                "    float fine=1.f-smoothstep(.0018f,.008f,width);\n"
                "    float3 stain=sin(float3(18.1f*q.x+1.4f*q.y,5.6f*q.x-24.3f*q.y,24.1f*q.x+22.f*q.y)+curl.xyx);\n"
                "    float t=abs(y-.026f);\n"
                "    seam=(1.f-endTile)*(1.f-smoothstep(.007f,.029f+.40f*px.y,t))*medium;\n"
                "    ring=endTile*(1.f-smoothstep(.005f,.048f+.43f*width,abs(length(q)-.70f)))*medium;\n"
                "    float groove=valley*.8f+barrel*smoothstep(.13f,.31f,abs(x));\n"
                "    float streak=sin(q.x*111.1f+.9f*stain.x+1.25f*curl.y);\n"
                "    float grain=sin(q.x*281.8f+q.y*333.2f+3.7f*stain.z);\n"
                "    float fleck=sin(q.x*438.5f-q.y*152.4f+1.9f*stain.y);\n"
                "    pore=fine*smoothstep(1.43f,1.93f,grain+fleck);\n"
                "    spread=kiln*.13f+.017f*curl.y+.013f*medium*(stain.x+stain.z)\n"
                "        +.021f*close*streak-.085f*pore-.093f*seam-.058f*ring;\n"
                "    wash=.52f*groove+.19f*medium*stain.x+.21f*close*streak+.08f*curl.x;\n"
                "    gather=saturate(.65f+.20f*groove-.61f*barrel*smoothstep(.09f,.31f,abs(x))\n"
                "        +.13f*stain.z*medium+.08f*curl.x+.17f*seam);\n"
                "    bump=.012f*medium*stain.xy+.026f*close*float2(streak,-stain.y)\n"
                "        +.038f*fine*float2(grain,fleck);\n"
                "    bump.y+=.047f*seam;\n"
                "}\n"
                "float snow=smoothstep(.04f,.68f,winter*lerp(.69f,gather,cover));\n"
                "float water=saturate(run*(.77f+.39f*wash*cover))*(1.f-snow);\n"
                "float rough=lerp(Finish,.565f+.071f*field+.035f*endTile+.12f*wash+.052f*pore,cover);\n"
                "ClayRough=clamp(lerp(lerp(rough,.216f,water),.87f,snow),.21f,.92f);\n"
                "ClayAO=1.f-cover*(.126f*seam+.061f*ring+.035f*valley)*(1.f-snow);\n"
                "ClayNormal=normalize(float3(bump*cover*(1.f-.67f*water-.53f*snow),1.f));\n"
                "float3 shell=Paint*(1.f+spread*cover)*(1.f-.37f*water);\n"
                "return saturate(lerp(shell,float3(.706f,.758f,.804f)*(1.f+.19f*spread*cover),snow));\n"),-300);
            Input(Clay,TEXT("Paint"),Paint);
            Input(Clay,TEXT("Finish"),Roughness);
            Output(Clay,TEXT("ClayNormal"),CMOT_Float3);
            Output(Clay,TEXT("ClayRough"),CMOT_Float1);
            Output(Clay,TEXT("ClayAO"),CMOT_Float1);
            Data->BaseColor.Connect(0,Clay);
            Data->Normal.Connect(1,Clay);
            Data->Roughness.Connect(2,Clay);
            Data->AmbientOcclusion.Connect(3,Clay);
        }
        if (Style==TEXT("tablet") && Paint && Radiance)
        {
            // Emission still uses the registered night map on UV0.
            auto* Leaf=Custom(TEXT("Gate lettering"),TEXT(
                "// The grain follows the original board, including the rotated south\n"
                "// gate. Vary the leaf at the millimetre scale without temporal noise.\n"
                "float2 q=Ribbon*1024.f;\n"
                "float2 pixel=fwidth(q);\n"
                "float footprint=max(pixel.x,pixel.y);\n"
                "float relief=1.f-smoothstep(1.8f,5.8f,footprint);\n"
                "LeafNormal=float3(0.f,0.f,1.f);\n"
                "LeafRough=Finish;\n"
                "LeafMetal=Metal;\n"
                "LeafAO=1.f;\n"
                "[branch] if (relief<=0.f) return Paint;\n"
                "float ink=saturate(RoadTag.x);\n"
                "float palace=step(1.5f,RoadTag.y);\n"
                "float rim=saturate(RoadTag.y-2.f*palace);\n"
                "float gilt=ink*max(palace,rim);\n"
                "// The base map already has a painted shadow on the brushwork.\n"
                "// Let the raised stroke catch the real light in close views.\n"
                "float3 coat=lerp(Tint,Paint,smoothstep(.01f,.75f,rim));\n"
                "float close=1.f-smoothstep(.12f,.63f,footprint);\n"
                "float3 curl=sin(float3(.114f*q.x+.061f*q.y,.32f*q.x-.57f*q.y,.47f*q.y));\n"
                "float run=q.y+.52f*curl.x+.22f*curl.y;\n"
                "float3 brush=sin(float3(run*4.4f,run*8.31f+.32f*curl.z,run*19.7f+.05f*q.x));\n"
                "float fine=1.f-smoothstep(.05f,.17f,footprint);\n"
                "float grain=close*(brush.x+.45f*brush.y+.25f*brush.z*fine);\n"
                "float2 wrinkle=sin(float2(7.7f*q.x+3.9f*run,5.1f*q.y-8.2f*q.x)+curl.yz);\n"
                "float2 seam=abs(frac((q+.075f*curl.xy)/8.3f)-.5f)*8.3f;\n"
                "float2 seamInk=(1.f-smoothstep(.012f,.088f+.42f*footprint,seam))*fine;\n"
                "float lap=max(seamInk.x,seamInk.y);\n"
                "float wood=1.f-ink;\n"
                "float damp=saturate(Wetness)*wood*.18f;\n"
                "float2 slope=wood*float2(.004f*curl.x,.016f*grain);\n"
                "slope+=ink*(fine*.043f*wrinkle+.009f*curl.yz);\n"
                "slope+=.052f*gilt*seamInk;\n"
                "LeafNormal=normalize(float3(slope*relief*(1.f-damp),1.f));\n"
                "float rough=.60f-.066f*ink-.231f*gilt+.046f*grain*wood+.044f*curl.y+.061f*gilt*lap;\n"
                "LeafRough=lerp(Finish,clamp(rough-.36f*damp,.24f,.85f),relief);\n"
                "LeafMetal=lerp(Metal,.92f*gilt,relief);\n"
                "LeafAO=1.f-relief*.123f*4.f*ink*(1.f-ink);\n"
                "float3 pigment=coat*(1.f+wood*(.038f*grain+.018f*curl.x-.52f*damp));\n"
                "float3 foil=lerp(coat,float3(.97f,.736f,.33f),.28f);\n"
                "pigment=lerp(pigment,foil*(1.f-.052f*lap+.026f*curl.x),gilt);\n"
                "return saturate(lerp(Paint,pigment,relief));\n"),-300);
            Input(Leaf,TEXT("Paint"),Paint);
            Input(Leaf,TEXT("Finish"),Roughness);
            Input(Leaf,TEXT("Metal"),Metallic);
            Output(Leaf,TEXT("LeafNormal"),CMOT_Float3);
            Output(Leaf,TEXT("LeafRough"),CMOT_Float1);
            Output(Leaf,TEXT("LeafMetal"),CMOT_Float1);
            Output(Leaf,TEXT("LeafAO"),CMOT_Float1);
            Data->BaseColor.Connect(0,Leaf);
            Data->Normal.Connect(1,Leaf);
            Data->Roughness.Connect(2,Leaf);
            Data->Metallic.Connect(3,Leaf);
            Data->AmbientOcclusion.Connect(4,Leaf);
        }
        if (Style==TEXT("turf") && Paint)
        {
            auto* Infield=Custom(TEXT("Ballpark turf"),TEXT(
                "// Local metres on the existing pitch. Texture coordinates and the\n"
                "// camera can turn independently. No world grid or frame noise.\n"
                "float2 p=RoadTag*.01f;\n"
                "float2 dx=ddx(p),dy=ddy(p);\n"
                "float2 ux=ddx(Ribbon),uy=ddy(Ribbon);\n"
                "float span=max(length(dx),length(dy));\n"
                "float3 base=Carpet;\n"
                "GroundNormal=float3(0.f,0.f,1.f);\n"
                "GroundGlow=Light;\n"
                "GroundRough=Finish;\n"
                "GroundAO=1.f;\n"
                "GroundSpec=Spec;\n"
                "float det=ux.x*uy.y-ux.y*uy.x;\n"
                "[branch] if (Detail<.5f || abs(det)<1.e-14f) return base;\n"
                "float cover=1.f-smoothstep(.049f,.18f,span);\n"
                "float wet=Detail<1.5f ? saturate(Wetness) : 0.f;\n"
                "float snow=Detail<1.5f ? saturate(SnowCover) : 0.f;\n"
                "[branch] if (cover<=0.f && wet+snow<=0.f) return base;\n"
                "// Preserve the source clay cutouts, team logo and painted lines.\n"
                "// The dome uses its own texture and a shorter, denser synthetic pile.\n"
                "float scale=max(.028f,Carpet.r+Carpet.g);\n"
                "float turf=smoothstep(.095f,.32f,(Carpet.g-max(Carpet.r,Carpet.b*.83f))/scale);\n"
                "float clay=smoothstep(.13f,.36f,(Carpet.r-Carpet.g)/scale);\n"
                "float mark=1.f-smoothstep(.25f,.67f,max(Carpet.r,max(Carpet.g,Carpet.b)));\n"
                "turf*=mark;\n"
                "clay*=mark;\n"
                "float crown=turf+clay;\n"
                "[branch] if (crown<.001f) return base;\n"
                "float2 row=(dx*uy.y-dy*ux.y)*(det<0.f ? -1.f : 1.f);\n"
                "row*=rsqrt(max(1.e-19f,dot(row,row)));\n"
                "float2 across=float2(-row.y,row.x);\n"
                "if (dot(across,(dy*ux.x-dx*uy.x))*det<0.f) across=-across;\n"
                "float2 slope=0.f.xx;\n"
                "float grass=0.f,dirt=0.f,shadow=0.f,patch=.5f;\n"
                "float dome=Detail>1.5f ? 1.f : 0.f;\n"
                "[branch] if (cover>0.f) {\n"
                "    // The source ground is planar. Only this shared relief repeats.\n"
                "    // Blend a second cut at a different angle to avoid a visible grid.\n"
                "    // SampleGrad keeps the footprint valid inside the close branch.\n"
                "    const float2 axis=float2(.6f,.8f);\n"
                "    const float2 side=float2(-.8f,.6f);\n"
                "    float2 bp=float2(dot(p,axis),dot(p,side));\n"
                "    float2 bx=float2(dot(dx,axis),dot(dx,side));\n"
                "    float2 by=float2(dot(dy,axis),dot(dy,side));\n"
                "    float2 lean=0.f.xx;\n"
                "    float strength=1.f-smoothstep(.003f,.038f,span);\n"
                "    [branch] if (turf>.0001f) {\n"
                "        float repeat=1.36f+dome*.51f;\n"
                "        float4 a=Pile.SampleGrad(PileSampler,p*repeat,dx*repeat,dy*repeat);\n"
                "        float4 b=Pile.SampleGrad(PileSampler,bp*.437f,bx*.437f,by*.437f);\n"
                "        float4 tuft=(a-float4(.5f,.5f,.5f,.39f))*strength;\n"
                "        float4 mow=b-float4(.5f,.5f,.5f,.39f);\n"
                "        slope+=tuft.xy*turf*(1.04f-.23f*dome);\n"
                "        lean+=mow.xy*turf*.43f;\n"
                "        grass=dot(tuft.zw,float2(.95f,.48f))+dot(mow.zw,float2(.54f,.27f));\n"
                "        shadow+=saturate(.39f+tuft.w+.36f*mow.w)*turf;\n"
                "        patch+=mow.z*turf;\n"
                "    }\n"
                "    [branch] if (clay>.0001f) {\n"
                "        float4 a=Earth.SampleGrad(EarthSampler,p*2.19f,dx*2.19f,dy*2.19f);\n"
                "        float4 b=Earth.SampleGrad(EarthSampler,bp*.32f,bx*.32f,by*.32f);\n"
                "        float4 silt=(a-float4(.5f,.5f,.5f,.56f))*strength;\n"
                "        float4 lump=b-float4(.5f,.5f,.5f,.56f);\n"
                "        slope+=silt.xy*clay*.74f;\n"
                "        lean+=lump.xy*clay*.38f;\n"
                "        dirt=dot(silt.zw,float2(.81f,.26f))+dot(lump.zw,float2(.57f,.17f));\n"
                "        shadow+=saturate(.56f+silt.w+.34f*lump.w)*clay;\n"
                "        patch+=lump.z*clay;\n"
                "    }\n"
                "    slope+=axis*lean.x+side*lean.y;\n"
                "    patch=saturate(patch);\n"
                "}\n"
                "float localWet=wet*lerp(.97f,1.06f,patch)*(1.f-snow);\n"
                "float powder=snow*lerp(.48f,.66f,patch)*crown;\n"
                "float3 pigment=base*(1.f+cover*(grass*turf*.49f+dirt*clay*.44f));\n"
                "pigment+=float3(.017f,.052f,.011f)*grass*turf*cover;\n"
                "pigment*=1.f-localWet*(.16f*turf+.36f*clay);\n"
                "float polished=saturate(localWet*(clay*.86f+turf*.62f));\n"
                "float close=cover*crown;\n"
                "GroundRough=lerp(Finish,.84f-.085f*dome*turf,close);\n"
                "GroundRough=lerp(GroundRough,.22f+.11f*patch,polished);\n"
                "GroundRough=lerp(GroundRough,.94f,powder);\n"
                "GroundSpec=lerp(Spec,.46f,close);\n"
                "GroundAO=saturate(1.f-.11f*close*(1.f-saturate(shadow))*(1.f-wet));\n"
                "float2 tangent=float2(dot(slope,row),dot(slope,across));\n"
                "GroundNormal=normalize(float3(tangent*cover*(1.f-.45f*polished)*(1.f-powder),1.f));\n"
                "GroundGlow=Light*(1.f+cover*(grass*turf*.19f+dirt*clay*.14f))*(1.f-.25f*polished);\n"
                "return max(0.f,lerp(pigment,float3(.73f,.78f,.84f),powder));\n"),1790);
            for (const TCHAR* Key : {TEXT("Pile"),TEXT("Earth")})
            {
                const FLayer& Layer=Layers.FindChecked(Key);
                auto* DetailMap=Node<UMaterialExpressionTextureObjectParameter>(M,-1470,
                    Key[0]==TEXT('P') ? 2040 : 2280);
                DetailMap->Texture=Layer.Texture;
                DetailMap->SamplerType=Layer.Sampler;
                DetailMap->ParameterName=FName(Key);
                DetailMap->UpdateParameterGuid(true,true);
                Input(Infield,Key,DetailMap);
            }
            Input(Infield,TEXT("Carpet"),Paint);
            Input(Infield,TEXT("Light"),Radiance ? Radiance : Glow);
            Input(Infield,TEXT("Detail"),Param(TEXT("FieldFinish"),0.f,2510));
            Input(Infield,TEXT("Finish"),Roughness);
            Input(Infield,TEXT("Spec"),Specular);
            Output(Infield,TEXT("GroundNormal"),CMOT_Float3);
            Output(Infield,TEXT("GroundGlow"),CMOT_Float3);
            Output(Infield,TEXT("GroundRough"),CMOT_Float1);
            Output(Infield,TEXT("GroundAO"),CMOT_Float1);
            Output(Infield,TEXT("GroundSpec"),CMOT_Float1);
            Data->BaseColor.Connect(0,Infield);
            Data->Normal.Connect(1,Infield);
            Data->EmissiveColor.Connect(2,Infield);
            Data->Roughness.Connect(3,Infield);
            Data->AmbientOcclusion.Connect(4,Infield);
            Data->Specular.Connect(5,Infield);
        }
        if (Style==TEXT("paper") && Paint && Radiance)
        {
            // UV1 is the continuous paper cylinder only on a fitted shell.
            // Original slips and stone apertures have a zero tag. Evaluate
            // derivatives on all lanes before selecting the local close-up.
            auto* Skin=Custom(TEXT("Paper fibres"),TEXT(
                "float2 st=RoadTag-float2(0.,1.);\n"
                "float2 m=st*float2(1.26,.36);\n"
                "float px=max(length(ddx(m)),length(ddy(m)));\n"
                "float focus=1.-smoothstep(.004,.028,px);\n"
                "[branch] if(RoadTag.y<.5 || focus<=0.) return float4(0.,0.,1.,1.);\n"
                "float u=st.x*6.28318530718;\n"
                "float edge=abs(st.y*2.-1.);\n"
                "float2 warp=sin(float2(3.,5.)*u+st.y*float2(5.,11.));\n"
                "float2 paper=float2(10.*u,6.2831853*(Ribbon.y*1024.-12.)/18.);\n"
                "float2 spine=cos(paper)*.5+.5;\n"
                "spine*=spine; spine*=spine; spine*=spine; spine*=spine;\n"
                "float fine=1.-smoothstep(.00042,.0019,px);\n"
                "float2 strands=sin(float2(227.,31.)*u+st.y*float2(18.,576.)+warp*6.);\n"
                "float mottling=.5*sin(16.*u+st.y*23.+warp.y)+.5*sin(37.*u-st.y*37.+warp.x);\n"
                "float grain=.036*mottling+.048*fine*strands.x*strands.y;\n"
                "float gate=1.-smoothstep(.002,.009,px);\n"
                "float2 slope=gate*(.045*sin(paper)*spine+fine*.056*strands);\n"
                "float foil=dot(spine,float2(.108,.067)) * gate;\n"
                "float trans=1.085-.185*edge*edge-foil+grain-.15*smoothstep(.91,1.,edge);\n"
                "float shade=1.+grain-.5*foil-.14*smoothstep(.925,1.,edge);\n"
                "return lerp(float4(0.,0.,1.,1.),float4(slope,trans,shade),focus);"),-1980);
            Skin->OutputType=CMOT_Float4;
            auto* Fibres=Custom(TEXT("Paper tangent"),TEXT("return normalize(float3(Sheet.xy,1.));"),-1660);
            Input(Fibres,TEXT("Sheet"),Skin);
            Data->Normal.Connect(0,Fibres);
            auto* Pigment=Custom(TEXT("Paper pigment"),TEXT("return Paint*Sheet.w;"),-1380);
            Input(Pigment,TEXT("Sheet"),Skin);
            Input(Pigment,TEXT("Paint"),Paint);
            Data->BaseColor.Connect(0,Pigment);
            auto* Lit=Custom(TEXT("Paper transmission"),TEXT("return Light*Sheet.z;"),1390);
            Input(Lit,TEXT("Sheet"),Skin);
            Input(Lit,TEXT("Light"),Radiance);
            Data->EmissiveColor.Connect(0,Lit);
        }
    }
    M->PostEditChange();
}
}
