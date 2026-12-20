#pragma once

#include "Engine/Texture2D.h"
#include "KoopArc.h"
#include "Materials/MaterialExpressionVectorParameter.h"
#include "Materials/Material.h"
#include "Materials/MaterialExpressionTextureSample.h"
#include "Materials/MaterialExpressionCustom.h"
#include "Materials/MaterialExpressionScalarParameter.h"
#include "Materials/MaterialExpressionTextureCoordinate.h"
#include "Materials/MaterialExpressionTime.h"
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

inline void Input(UMaterialExpressionCustom* Out, const TCHAR* Name, UMaterialExpression* Value)
{
    FCustomInput& Link = Out->Inputs.AddDefaulted_GetRef();
    Link.InputName = FName(Name);
    Link.Input.Connect(0, Value);
}

struct FLayer
{
    UTexture2D* Texture;
    int32 UV;
    EMaterialSamplerType Sampler;
};

inline void Create(UMaterial* M, const FString& Style, bool DoubleSided, const TMap<FString, FLayer>& Layers)
{
    M->PreEditChange(nullptr);
    M->SetShadingModel(MSM_DefaultLit);
    M->TwoSided = DoubleSided;
    M->bUsedWithInstancedStaticMeshes = true;
    M->bUsedWithNanite = true;
    auto* Data = M->GetEditorOnlyData();
    auto Param = [M](const TCHAR* Key, float Default, int32 Y)
    {
        auto* S = Node<UMaterialExpressionScalarParameter>(M, -850, Y);
        S->ParameterName = FName(Key);
        S->DefaultValue = Default;
        S->UpdateParameterGuid(true, true);
        return S;
    };
    auto* Base = Node<UMaterialExpressionVertexColor>(M, -850, -750);
    auto* Position = Node<UMaterialExpressionWorldPosition>(M, -850, -600);
    auto* UV = Node<UMaterialExpressionTextureCoordinate>(M, -850, -450);
    auto* Tag = Node<UMaterialExpressionTextureCoordinate>(M, -850, -300);
    Tag->CoordinateIndex = 1;
    auto* Clock = Node<UMaterialExpressionTime>(M, -850, -150);
    auto* Night = Param(TEXT("Night"), 0, 0);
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
        return E;
    };
    if (Style == TEXT("wall") || Style == TEXT("shop") || Style == TEXT("glass"))
    {
        // World-aligned glass and inset frames on proxy buildings. Lighting
        // is illustrative. It does not create residents or simulate rooms.
        const FString Grid = TEXT(
            "float3 p=Pcm*.01; float3 n=normalize(cross(ddx(p),ddy(p)));\n"
            "float2 xy=float2(abs(n.x)>abs(n.y)?p.y:p.x,p.z);\n"
            "float2 q=xy/float2(2.68,3.15); float2 d=abs(frac(q)-.5);\n"
            "float2 aa=clamp(fwidth(q)*.55,.001,.35); float2 size=float2(.315,.266);\n"
            "float2 pane=1-smoothstep(size-aa,size+aa,d);\n"
            "float glass=pane.x*pane.y*smoothstep(.006,.014+aa.x,d.x)*step(abs(n.z),.45);\n"
            "float rnd=frac(sin(dot(floor(q),float2(13.105,53.23)))*3928.453);\n");
        Data->BaseColor.Connect(0, Custom(TEXT("Facade"), Grid + TEXT(
            "float3 sky=lerp(float3(.036,.073,.11),float3(.20,.32,.43),rnd);\n"
            "return lerp(Tint*.86,sky,glass);"), -610));
        Data->EmissiveColor.Connect(0, Custom(TEXT("Evening windows"), Grid + TEXT(
            "return lerp(float3(1,.48,.20),float3(.9,.84,.67),frac(rnd*11))*"
            "glass*step(.64,rnd)*NightAmount*(.8+2*rnd);"), -290));
    }
    else if (Style == TEXT("road"))
    {
        Data->BaseColor.Connect(0, Custom(TEXT("Lane and crossing paint"), TEXT(
            "float2 uv=Ribbon; float tag=RoadTag.x; float3 c=Tint*.85;\n"
            "float aa=clamp(fwidth(uv.x),.004,1.2);\n"
            "if(tag>9.5){ float bits=floor(tag+.5); float h=max(.1,floor(bits/16)*.1);\n"
            "float x=uv.x*5; float a=abs(x); float j=smoothstep(.22,.63,RoadTag.y);\n"
            "bool one=fmod(bits,2)>.5 || floor(fmod(bits,8)/2)==2;\n"
            "float side=max(2.2,h-.5); float span=one?side*2:side;\n"
            "float k=floor((tag-bits)*32+.5); if(k<.5||k>11.5) k=max(1.,floor(span/3.15+.35));\n"
            "float pitch=span/k; float at=one?x+side:a;\n"
            "float d=abs(frac(at/pitch+.5)-.5)*pitch; float w=5*aa;\n"
            "float inner=step(.5*pitch,at)*step(at,span-.5*pitch)*step(.48,frac(uv.y*.65));\n"
            "float edge=1-smoothstep(.07-w,.07+w,abs(a-h+.32));\n"
            "float white=max(edge,inner*(1-smoothstep(.07-w,.07+w,d)));\n"
            "float yellow=one?0:1-smoothstep(.095-w,.095+w,a); j*=saturate(.14/w);\n"
            "c=lerp(Tint*.75,float3(.69,.69,.65),j*white); c=lerp(c,float3(.81,.5,.05),yellow*j); }\n"
            "else if(abs(tag-2)<.01){float h=fmod(RoadTag.y,32);\n"
            "float z=abs(frac(abs(uv.x)/.96+.5*floor((h-.275)/.48))-.5);\n"
            "float mark=(1-smoothstep(.24-aa,.24+aa,z))*step(uv.y,3.6);\n"
            "if(RoadTag.y>=64 && (uv.x>.24||RoadTag.y>=96))mark=max(mark,1-smoothstep(.20,.27,abs(uv.y-5.285)));\n"
            "c=lerp(c,float3(.68,.68,.65),mark*step(abs(uv.x),h-.5));} return c;"), -620));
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
        Data->BaseColor.Connect(0, Custom(TEXT("Alluvial bank"), Bank + TEXT(
            "float2 p=float2(Pcm.y,-Pcm.x)*.01; float px=length(fwidth(p));\n"
            "float close=1-smoothstep(.08,.46,px); float gravel=1-smoothstep(.01,.084,px);\n"
            "float band=edge*smoothstep(-.38,-.12,Ribbon.x);\n"
            "float speckle=frac(52.982*frac(dot(floor(p*20),float2(.06711,.00583))))-.5;\n"
            "float grain=.21*speckle*gravel+.063*sin(p.x*3.6+sin(p.y*4.1))*cos(p.y*2.1)*close;\n"
            "float3 sediment=lerp(Tint,float3(.24,.203,.154),band*.57);\n"
            "return sediment*(1+grain*band)*(1-.39*wet);"), -620));
        auto* Sheen = Custom(TEXT("Wet gravel"), Bank + TEXT("return lerp(.89,.36,wet);"), -310);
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
        auto* Ripples = Custom(TEXT("Moving ripple normal"), Stream + TEXT(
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
        if (const auto* Layer = Layers.Find(TEXT("albedo")))
        {
            auto* E = Custom(TEXT("Albedo"), TEXT("return Tint * ColourMap;"), -880);
            Input(E, TEXT("ColourMap"), Sample(*Layer, -950));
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
