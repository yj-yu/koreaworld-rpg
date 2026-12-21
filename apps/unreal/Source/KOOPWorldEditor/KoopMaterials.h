#pragma once

#include "Engine/Texture2D.h"
#include "KoopArc.h"
#include "Materials/MaterialExpressionVectorParameter.h"
#include "Materials/Material.h"
#include "Materials/MaterialExpressionTextureSample.h"
#include "Materials/MaterialExpressionTextureSampleParameter2D.h"
#include "Materials/MaterialExpressionFresnel.h"
#include "Materials/MaterialExpressionAdd.h"
#include "Materials/MaterialExpressionMultiply.h"
#include "Materials/MaterialExpressionCustom.h"
#include "Materials/MaterialExpressionDepthFade.h"
#include "Materials/MaterialExpressionScalarParameter.h"
#include "Materials/MaterialExpressionTextureCoordinate.h"
#include "Materials/MaterialExpressionTime.h"
#include "Materials/MaterialExpressionVertexInterpolator.h"
#include "Materials/MaterialExpressionVertexColor.h"
#include "Materials/MaterialExpressionWorldPosition.h"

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

struct FLayer
{
    UTexture2D* Texture;
    int32 UV;
    EMaterialSamplerType Sampler;
};

inline void Create(UMaterial* M, const FString& Style, bool DoubleSided, const TMap<FString, FLayer>& Layers,
    const FString& Alpha)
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
            "float width = outer ? (flakes ? 160. : 96.) : (flakes ? 32. : 28.);\n"
            "float height = outer ? (flakes ? 68. : 54.) : 20.;\n"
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
    Data->Specular.Connect(0, Param(TEXT("SurfaceSpecular"), .5f, 580));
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
        Grazing->ConstExponent=3.f;
        Grazing->ConstBaseReflectFraction=0.f;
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
        "    float weight=octave==0?.52:(octave==1?.31:.17);\n"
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
            "return kind==1.0?.34:(kind==3.0||kind==8.0?.59:(kind==7.0?.26:.44));"),380);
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
        const FString Grid = TEXT(
            "float3 p=Pcm*.01; float3 g=cross(ddx(p),ddy(p)); float3 n=g*rsqrt(max(.0000000001,dot(g,g)));\n"
            "bool nativeCell=RoadTag.x>=.5; bool retail=RoadTag.y>1.5;\n"
            "float2 xy=float2(abs(n.x)>abs(n.y)?p.y:p.x,p.z);\n"
            "float2 q=nativeCell?Ribbon:xy/float2(2.68,3.15);\n"
            "int2 ij=int2(floor(q)); int tag=max(0,(int)round(RoadTag.x)-1);\n"
            "uint key=(uint)((tag>>1)+1)*73856093u;\n"
            "uint2 h=uint2(key^((uint)ij.x*19349663u)^((uint)ij.y*83492791u),key^((uint)(-17)*83492791u));\n"
            "h=(h^(h>>16u))*0x7feb352du; float2 seed=(float2)((h^(h>>15u))&65535u)/65536.;\n"
            "float rnd=seed.x; float2 d=abs(frac(q)-.5); float2 pixel=fwidth(q);\n"
            "bool office=(tag&1)!=0; float4 type=frac(seed.y*float4(51.4,72.84,3.52,9.72));\n"
            "float2 aa=clamp(pixel*.52,.001,.38); float2 size=retail?float2(.44,.39):\n"
            " (office?lerp(float2(.343,.292),float2(.475,.387),type.x):lerp(float2(.26,.234),float2(.375,.319),type.y));\n"
            "float2 pane=1-smoothstep(size-aa,size+aa,d);\n"
            "float facing=step(abs(n.z),.45)*step(-.1,RoadTag.y);\n"
            "float roof=smoothstep(.9,.998,abs(n.z)); float2 lod=smoothstep(.27,1.23,pixel);\n"
            "float filtered=max(lod.x,lod.y); float2 meanPane=(size-float2(.009,0))*2;\n"
            "pane.x*=smoothstep(.003,.013+aa.x,d.x); float glazing=pane.x*pane.y*facing;\n"
            "float2 aperture=lerp(pane,meanPane,lod); float glass=aperture.x*aperture.y*facing;\n"
            "float2 surrounds=1-smoothstep(size+.028-aa,size+.028+aa,d);\n"
            "float frame=lerp(saturate(surrounds.x*surrounds.y*facing-glazing),.069*facing,filtered);\n"
            "float shade=1-.45*smoothstep(.14,.22,frac(q.y)-frac(rnd*13.93)*1.3);\n");
        // The roof membrane and drainage seams repeat over 1 km origin shifts.
        // Fade joints and fine grain independently.
        Data->BaseColor.Connect(0, Custom(TEXT("Facade"), Grid + TEXT(
            "float3 sky=lerp(float3(.038,.074,.102),float3(.178,.287,.362),.35*type.z+.65*lerp(rnd,.5,filtered));\n"
            "float lintel=smoothstep(.31,.45,frac(q.y))*facing*(1-lod.y);\n"
            "float3 wall=lerp(Tint*(.82+.095*type.z-.09*lintel),Tint*.30+.033,frame);\n"
            "float3 facade=lerp(wall,sky*lerp(shade,.855,filtered),glass)*(1-.13*Wetness);\n"
            "float2 r=p.xy; float texel=max(length(ddx(r)),length(ddy(r)));\n"
            "float2 seam=abs(frac(r/float2(5,2.5)+.5)-.5)*float2(5,2.5);\n"
            "float ridge=1-smoothstep(.012,.06+.45*texel,min(seam.x,seam.y));\n"
            "float grit=sin(6.2831853*(r.x*.67+r.y*.31))*cos(6.2831853*(r.y*.72-r.x*.43));\n"
            "float flake=(.041*grit-.17*ridge)*(1-smoothstep(.15,1.28,texel));\n"
            "float drain=sin(6.2831853*(.04*r.x+.07*r.y))*.55+cos(6.2831853*r.x*.13)*.45;\n"
            "drain*=1-smoothstep(1.,5.,texel);\n"
            "float3 deck=Tint*(.83+flake+.074*drain)*(1-Wetness*(.265-.11*drain));\n"
            "deck=lerp(deck,float3(.79,.835,.894),saturate(SnowCover*(.9+.12*drain)));\n"
            "return lerp(facade,deck,roof);"), -610));
        auto* Finish=Custom(TEXT("Facade finish"), Grid + TEXT(
            "float coating=lerp(.79,.4,Wetness); float paneGloss=lerp(.21,.095,Wetness);\n"
            "float f=lerp(coating,paneGloss,glass);\n"
            "return lerp(f,lerp(coating,.94,SnowCover),roof);"), 130);
        Finish->OutputType=CMOT_Float1;
        Data->Roughness.Connect(0,Finish);
        // For a distant pane, integrate its projected area with the same
        // occupancy rate. The nearby grid still uses the web sample per cell.
        auto* Windows=Custom(TEXT("Evening windows"), Grid + TEXT(
            "float rate=retail?RetailRate:(office?OfficeRate:HomeBase+HomeSpread*seed.y);\n"
            "float lit=1-step(rate,rnd);\n"
            "float3 warm=lerp(float3(1,.395,.153),float3(.98,.745,.524),frac(rnd*11));\n"
            "float3 lamp=(office&&!retail)?lerp(warm,float3(.63,.799,1),.42+.4*type.w):warm;\n"
            "float3 close=lamp*glazing*lit*shade*(.23+.912*frac(rnd*33.71));\n"
            "float3 mean=(office&&!retail)?float3(.77,.712,.748):float3(.99,.57,.339);\n"
            "uint floorKey=key^((uint)ij.y*83492791u); floorKey=(floorKey^(floorKey>>16u))*0x7feb352du;\n"
            "float floorShade=((floorKey^(floorKey>>15u))&65535u)/65536.;\n"
            "float light=lerp(.084+.582*floorShade,.375,lod.y);\n"
            "float3 farLight=mean*glass*saturate(rate)*light;\n"
            "return lerp(close,farLight,filtered)*NightAmount;"), -290);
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
        const FString Fields = TEXT(
            "float valid=step(512.,LaneCode.y);\n"
            "float code=valid*(fmod(LaneCode.x,512.)+(LaneCode.y-512.)*512.);\n"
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
            "return float4(x,fmod(floor(code/128.),2.),offset,valid>0?0:LaneCode.x);\n"), -1770), -1770);
        auto* Breaks = Interpolate(Custom(TEXT("Road interruptions"), Fields + TEXT(
            "float low=valid*MarkCode.x,high=valid*(MarkCode.y+floor(LaneCode.x/512.)*2048.);\n"
            "float start=floor(low/256.)+8.*fmod(high,32.)-128.;\n"
            "float end=floor(high/32.)-64.;\n"
            "return float4(fmod(floor(low/float2(64.,128.)),2.),start,end);\n"), -1490), -1490);
        auto* Survey = Interpolate(Custom(TEXT("Road surveys"), Fields + TEXT(
            "float low=valid*MarkCode.x;\n"
            "float4 fields=fmod(floor(low/float4(32.,4.,8.,16.)),2.);\n"
            "fields.x+=.25*fmod(floor(.5*low),2.);\n"
            "return fields;\n"), -1210), -1210);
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
            "    float centre=0.,white=0.,blue=0.;\n"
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
            "        white=max(white,edgeF*(1.-smoothstep(.085-aa,.085+aa,abs(x-(hw-.52)))));\n"
            "        if(one<.5 || ring>.5 || (hw<6.5 && !sharedRoad))\n"
            "            white=max(white,edgeF*(1.-smoothstep(.085-aa,.085+aa,abs(x+(hw-.52)))));\n"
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
            "    c=lerp(c,float3(.81,.5,.05),saturate(centre*centreF*coverage));\n"
            "    c=lerp(c,float3(.055,.28,.65),saturate(blue*coverage));\n"
            "}\n"
            "else if(tag>=1.99 && tag<2.5) {\n"
            "    float h=fmod(RoadTag.y,32.),px=clamp(ax*.2,.016,.11);\n"
            "    float across=uv.x+(tag>2.1?Control.w:0.);\n"
            "    float z=abs(frac(abs(across)/.96+.5*floor((h-.275)/.48))-.5);\n"
            "    float mark=(1.-smoothstep(.24-px,.24+px,z))*smoothstep(0.,.05,uv.y)*(1.-smoothstep(3.55,3.6,uv.y))*step(abs(uv.x),h-.52);\n"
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
            "float patch=.93+.3*mottling;\n"
            "float snow=saturate(SnowCover*patch*(.77-.52*track));\n"
            "return lerp(c*(1.-.36*Wetness),float3(.76,.81,.86),snow);"), -620);
        Input(Markings,TEXT("Stroke"),Stroke);
        Input(Markings,TEXT("Control"),Control);
        Input(Markings,TEXT("Breaks"),Breaks);
        Input(Markings,TEXT("Survey"),Survey);
        Data->BaseColor.Connect(0,Markings);
        auto* Film = Custom(TEXT("Rain film"), Soil + Drops + TEXT(
            "float2 p=Pcm.xy*.01; float d=length(fwidth(p));\n"
            "float pool=smoothstep(.055,.24,mottling);\n"
            "float cover=Wetness*(.72+.28*pool*(1.-smoothstep(.15,1.4,d)));\n"
            "return lerp(lerp(.84,.12,cover)+.13*pool*length(puddleSlope),.92,SnowCover);"), 180);
        Input(Film,TEXT("RainRate"),Param(TEXT("RainRate"),0,2110));
        Film->OutputType = CMOT_Float1;
        Data->Roughness.Connect(0, Film);
        Data->EmissiveColor.Connect(0, Custom(TEXT("Street light pools"), TEXT(
            "float s=sin(Ribbon.y*.9)*.5+.5;return float3(1.,.59,.25)*NightAmount*"
            "(.018+.10*s*s)*smoothstep(400.,1100.,RoadTag.x);"), -310));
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
        Glow = Custom(TEXT("Lens"), TEXT("return float3(LensR,LensG,LensB)*lerp(.12,1.,NightAmount);"), -500);
        Input(Glow, TEXT("LensR"), Param(TEXT("LensR"), 0, 760));
        Input(Glow, TEXT("LensG"), Param(TEXT("LensG"), 0, 910));
        Input(Glow, TEXT("LensB"), Param(TEXT("LensB"), 0, 1060));
        Data->EmissiveColor.Connect(0, Glow);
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
        if (const auto* Layer = Layers.Find(TEXT("albedo")))
        {
            auto* E = Custom(TEXT("Albedo"), TEXT("return Tint * ColourMap;"), -880);
            auto* Colour = Sample(*Layer, -950);
            Input(E, TEXT("ColourMap"), Colour);
            if (Opacity) Opacity->B.Connect(4,Colour);
            Data->BaseColor.Connect(0, E);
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
        if (const auto* Layer = Layers.Find(TEXT("glow")))
        {
            auto* E = Custom(TEXT("Emission"), TEXT("return LensRGB * GlowMap;"), 1330);
            Input(E, TEXT("GlowMap"), Sample(*Layer, 410));
            Input(E, TEXT("LensRGB"), Glow);
            Data->EmissiveColor.Connect(0, E);
        }
    }
    M->PostEditChange();
}
}
