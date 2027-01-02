#pragma once

#include "Engine/Texture2D.h"
#include "KoopArc.h"
#include "Materials/MaterialExpressionVectorParameter.h"
#include "Materials/MaterialExpressionConstant3Vector.h"
#include "Materials/Material.h"
#include "Materials/MaterialExpressionTextureSample.h"
#include "Materials/MaterialExpressionTextureObject.h"
#include "Materials/MaterialExpressionTextureObjectParameter.h"
#include "Materials/MaterialExpressionTextureSampleParameter2D.h"
#include "Materials/MaterialExpressionFresnel.h"
#include "Materials/MaterialExpressionAdd.h"
#include "Materials/MaterialExpressionMultiply.h"
#include "Materials/MaterialExpressionPerInstanceCustomData.h"
#include "Materials/MaterialExpressionLinearInterpolate.h"
#include "Materials/MaterialExpressionComponentMask.h"
#include "Materials/MaterialExpressionCustom.h"
#include "Materials/MaterialExpressionDepthFade.h"
#include "Materials/MaterialExpressionScalarParameter.h"
#include "Materials/MaterialExpressionTextureCoordinate.h"
#include "Materials/MaterialExpressionTime.h"
#include "Materials/MaterialExpressionLocalPosition.h"
#include "Materials/MaterialExpressionVertexInterpolator.h"
#include "Materials/MaterialExpressionVertexNormalWS.h"
#include "Materials/MaterialExpressionTwoSidedSign.h"
#include "Materials/MaterialExpressionVertexColor.h"
#include "Materials/MaterialExpressionViewProperty.h"
#include "Materials/MaterialExpressionWorldPosition.h"
#include "Materials/MaterialExpressionCameraVectorWS.h"
#include "Materials/MaterialExpressionCameraPositionWS.h"
#include "Materials/MaterialExpressionSkyAtmosphereViewLuminance.h"
#include "Materials/MaterialExpressionSkyAtmosphereLightDirection.h"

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

#include "KoopPasserMaterial.h"

struct FLayer
{
    UTexture2D* Texture;
    int32 UV;
    EMaterialSamplerType Sampler;
};

inline void Create(UMaterial* M, const FString& Style, bool DoubleSided, const TMap<FString, FLayer>& Layers,
    const FString& Alpha, bool bWindTree=false, bool bFixtureTint=false)
{
    M->PreEditChange(nullptr);
    M->SetShadingModel(MSM_DefaultLit);
    M->TwoSided = DoubleSided;
    M->SetUsageByFlag(MATUSAGE_InstancedStaticMeshes,true);
    const bool bBlend = Alpha == TEXT("Blend");
    M->SetUsageByFlag(MATUSAGE_Nanite,!bBlend);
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
    if (Style==TEXT("nightSky") || Style==TEXT("star"))
    {
        // Use the engine atmosphere for scattering and the same moon
        // direction as the local simulation. City light is an estimate.
        M->SetShadingModel(MSM_Unlit);
        M->SetUsageByFlag(MATUSAGE_Nanite,false);
        auto SkyCustom=[M](const TCHAR* Title,const FString& Code,int32 Y)
        {
            auto* E=Node<UMaterialExpressionCustom>(M,-370,Y);
            E->Description=Title;
            E->Code=Code;
            E->OutputType=CMOT_Float3;
            E->Inputs.Reset();
            return E;
        };
        auto Vector=[M](const TCHAR* Name,int32 Y)
        {
            auto* Value=Node<UMaterialExpressionVectorParameter>(M,-850,Y);
            Value->ParameterName=FName(Name);
            Value->UpdateParameterGuid(true,true);
            return Value;
        };
        if (Style==TEXT("nightSky"))
        {
            M->bIsSky=true;
            auto* Field=SkyCustom(TEXT("Night horizon"),TEXT(
                "float3 V=-normalize(ToEye); float h=saturate(V.z);\n"
                "float dust=saturate(SkyState.y),cloud=saturate(SkyState.z);\n"
                "float lit=saturate(City); float high=smoothstep(.0,.38,h);\n"
                "float scatter=exp2(-h*(5.5-2.8*dust));\n"
                "float3 zenith=lerp(float3(.0026,.0063,.017),float3(.009,.019,.041),lit);\n"
                "float3 fringe=lerp(float3(.018,.027,.047),float3(.080,.067,.064),lit);\n"
                "float3 sky=lerp(zenith,fringe,scatter);\n"
                "sky=lerp(sky,sky.bgr*.7+.3*sky,(.24*dust+.18*cloud)*(1.-.5*high));\n"
                "sky*=1.+lit*cloud*.54;\n"
                "float3 lunar=0.;\n"
                "[branch] if(MoonRay.z>-.01){\n"
                " float3 target=normalize(MoonRay);\n"
                " float3 chord=V-target; float d=length(chord);\n"
                " float radius=.006545; // same apparent width as moon-disc.js\n"
                " float filter=max(.0001,fwidth(d))*.67;\n"
                " float veil=(1.-cloud*.88)*(1.-dust*.80)*smoothstep(-.01,.04,target.z);\n"
                " lunar=float3(.095,.129,.19)*saturate(SkyState.x)*exp2(-d*22.)*veil;\n"
                " [branch] if(d<radius+filter){\n"
                "  float3 off=(V-dot(V,target)*target)/radius;\n"
                "  float z=sqrt(saturate(1.-dot(off,off)));\n"
                "  float light=smoothstep(-.09,.09,dot(off-z*target,SunRay));\n"
                "  float edge=1.-smoothstep(radius-filter,radius+filter,d);\n"
                "  float3 body=lerp(float3(.035,.046,.068),float3(1.8,1.72,1.49)*(.88+.12*z),light);\n"
                "  lunar+=body*edge*veil;\n"
                " }\n"
                "}\n"
                "return max(0.,Scattered)+(sky+lunar)*Darkness;"),-280);
            Input(Field,TEXT("ToEye"),Node<UMaterialExpressionCameraVectorWS>(M,-850,-900));
            Input(Field,TEXT("Scattered"),Node<UMaterialExpressionSkyAtmosphereViewLuminance>(M,-850,-760));
            Input(Field,TEXT("MoonRay"),Vector(TEXT("MoonRay"),-620));
            Input(Field,TEXT("SunRay"),Vector(TEXT("SunRay"),-490));
            Input(Field,TEXT("SkyState"),Vector(TEXT("SkyState"),-340));
            Input(Field,TEXT("City"),Param(TEXT("City"),.5f,-210));
            Input(Field,TEXT("Darkness"),Param(TEXT("Darkness"),0.f,-90));
            Data->EmissiveColor.Connect(0,Field);
        }
        else
        {
            M->BlendMode=BLEND_Additive;
            M->bUseTranslucencyVertexFog=false;
            M->bEnableResponsiveAA=true;
            auto* Points=SkyCustom(TEXT("Visible stars"),TEXT(
                "float r2=dot(Ribbon,Ribbon);\n"
                "float profile=(1.-smoothstep(.08,1.,r2))*(.18+.82*exp2(-r2*5.));\n"
                "float twinkle=1.+.09*sin(SecondsInScene*(6.7+Phase.y*4.)+Phase.y*55.);\n"
                "return Tint*Phase.x*profile*twinkle*Visibility;"),-200);
            auto* UV=Node<UMaterialExpressionTextureCoordinate>(M,-850,-420);
            auto* Info=Node<UMaterialExpressionTextureCoordinate>(M,-850,-270);
            Info->CoordinateIndex=1;
            Input(Points,TEXT("Ribbon"),UV);
            Input(Points,TEXT("Phase"),Info);
            Input(Points,TEXT("Tint"),Node<UMaterialExpressionVertexColor>(M,-850,-580));
            Input(Points,TEXT("SecondsInScene"),Node<UMaterialExpressionTime>(M,-850,-100));
            Input(Points,TEXT("Visibility"),Param(TEXT("Visibility"),0.f,50));
            Data->EmissiveColor.Connect(0,Points);
            Data->Opacity.Connect(0,Param(TEXT("Coverage"),1.f,180));
        }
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
    auto* SurfaceSpecular=Param(TEXT("SurfaceSpecular"), .5f, 580);
    Data->Specular.Connect(0, SurfaceSpecular);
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
    // One texture object per map, even when normal, colour and roughness
    // read the same scan. The legacy pack still renders with the original
    // analytic path and neutral placeholders for its unconnected inputs.
    TMap<FString,UMaterialExpressionTextureObject*> Objects;
    UMaterialExpressionScalarParameter* Ready=nullptr;
    TSet<UMaterialExpressionCustom*> Bound;
    auto Bind=[&](UMaterialExpressionCustom* Expression,const TCHAR* Key)
    {
        auto*& Texture=Objects.FindOrAdd(Key);
        if (!Texture)
        {
            Texture=Node<UMaterialExpressionTextureObject>(M,-1730,Objects.Num()*220);
            if (const auto* Layer=Layers.Find(Key))
            {
                Texture->Texture=Layer->Texture;
                Texture->SamplerType=Layer->Sampler;
            }
            else
            {
                Texture->Texture=LoadObject<UTexture2D>(nullptr,
                    TEXT("/Engine/EngineResources/WhiteSquareTexture.WhiteSquareTexture"));
                Texture->SamplerType=SAMPLERTYPE_Color;
            }
        }
        if (!Ready) Ready=Param(TEXT("LibraryReady"),Layers.Contains(TEXT("ScanTint")) ? 1.f : 0.f,2620);
        if (!Bound.Contains(Expression))
        {
            Bound.Add(Expression);
            Input(Expression,TEXT("LibraryReady"),Ready);
        }
        Input(Expression,Key,Texture);
    };
    if (Style==TEXT("passers"))
    {
        BuildPassers(M,Base,UV,Tag);
        return;
    }
    if (Style==TEXT("vehicleTint"))
    {
        // The original traffic material multiplies only bright body paint.
        // The same mesh also contains dark trim, badges and bumper inserts.
        auto* Paint=Custom(TEXT("Traffic paint"),TEXT(
            "float3 PaintRGB=float3(PaintR,PaintG,PaintB);\n"
            "return min(Tint.r,min(Tint.g,Tint.b))>.4 ? Tint*PaintRGB : Tint;\n"),-980);
        const TCHAR* Channels[]={TEXT("PaintR"),TEXT("PaintG"),TEXT("PaintB")};
        for (int32 I=0;I<3;++I)
        {
            auto* Value=Node<UMaterialExpressionPerInstanceCustomData>(M,-1550,1760+I*210);
            Value->DataIndex=I;
            Value->ConstDefaultValue=1.f;
            auto* Transfer=Node<UMaterialExpressionVertexInterpolator>(M,-1170,1760+I*210);
            Transfer->Input.Connect(0,Value);
            Input(Paint,Channels[I],Transfer);
        }
        Data->BaseColor.Connect(0,Paint);
        M->PostEditChange();
        return;
    }
    if (Style==TEXT("windTurbine"))
    {
        // Original wind-farms.js PLACE and NORMAL. The baked rest pose
        // is 80 m / 42 m. Convert UE north, east, up to east, up, south
        // before rotating and back afterwards. Keep motion per vertex.
        M->SetUsageByFlag(MATUSAGE_Nanite,false);
        M->MaxWorldPositionOffsetDisplacement=18000.f;
        M->bTangentSpaceNormal=false;
        const FString TurbineAxes = TEXT(
            "float kind=round(Ribbon.x);\n"
            "int c=(int)clamp(round(RotorClass),0.,7.);\n"
            "float3 band=c<3?RotorA:c<6?RotorB:RotorC;\n"
            "float spin=band[c%3];\n"
            "float sy,cy,sr,cr;\n"
            "sincos(RotorC.z,sy,cy);\n"
            "sincos(RotorPhase-spin,sr,cr);\n");
        auto* Pose=Custom(TEXT("Turbine motion"),TurbineAxes+TEXT(
            "float3 o=TurbineLocal.yzx*float3(.01,.01,-.01),p=o;\n"
            "float k=HubHeight/80.;\n"
            "float away=length((TurbineEye-TurbineLocal)*.01+float3(0.,0.,HubHeight));\n"
            "float wide=away*3.2e-4;\n"
            "if (kind==0.) {\n"
            " p.xz*=max(k,wide/max(.1,length(p.xz)));\n"
            " if(p.y>0.)p.y*=k;\n"
            "} else if (kind<=2.) {\n"
            " p.y-=80.;\n"
            " if(kind==1.) p*=k;\n"
            " else {\n"
            "  p.z-=3.9; p*=BladeRadius/42.;\n"
            "  p.z*=max(1.,wide*.4/max(.1,BladeRadius*.01));\n"
            "  p.z+=3.9*k; p.xy=float2(cr*p.x-sr*p.y,sr*p.x+cr*p.y);\n"
            " }\n"
            " p.xz=float2(cy*p.x+sy*p.z,cy*p.z-sy*p.x); p.y+=HubHeight;\n"
            "} else if(kind==3.) {\n"
            " p-=float3(0.,82.6,-5.2);\n"
            " p*=RotorLight*max(.22,away*.0024)/.22;\n"
            " p+=k*float3(-5.2*sy,82.6,-5.2*cy);\n"
            "} else if (kind==4.) p*=Offshore;\n"
            "else {p.xz*=k;p*=1.-Offshore;}\n"
            "float3 d=p-o; return float3(-d.z,d.x,d.y)*100.;\n"),-1720);
        auto* Outward=Custom(TEXT("Turbine normal"),TurbineAxes+TEXT(
            "if(kind!=1. && kind!=2.) return TurbineFace;\n"
            "float3 p=TurbineFace.yzx*float3(1.,1.,-1.);\n"
            "if(kind==2.) p.xy=float2(cr*p.x-sr*p.y,sr*p.x+cr*p.y);\n"
            "return float3(sy*p.x-cy*p.z,cy*p.x+sy*p.z,p.y);\n"),-1300);
        auto* Local=Node<UMaterialExpressionLocalPosition>(M,-1740,-1970);
        Local->IncludedOffsets=EPositionIncludedOffsets::ExcludeOffsets;
        Local->LocalOrigin=ELocalPositionOrigin::Instance;
        auto* Eye=Node<UMaterialExpressionWorldPosition>(M,-1740,-1780);
        Eye->WorldPositionShaderOffset=WPT_CameraRelativeNoOffsets;
        Input(Pose,TEXT("TurbineLocal"),Local);
        Input(Pose,TEXT("TurbineEye"),Eye);
        Input(Outward,TEXT("TurbineFace"),Node<UMaterialExpressionVertexNormalWS>(M,-1740,-1600));
        const TCHAR* Fields[]={TEXT("HubHeight"),TEXT("BladeRadius"),TEXT("RotorPhase"),TEXT("RotorClass"),TEXT("Offshore")};
        for (int32 I=0;I<5;++I)
        {
            auto* Value=Node<UMaterialExpressionPerInstanceCustomData>(M,-1820,-1380+I*160);
            Value->DataIndex=I;
            Value->ConstDefaultValue=I==0?80.f:I==1?42.f:0.f;
            Input(Pose,Fields[I],Value);
            if (I==2 || I==3) Input(Outward,Fields[I],Value);
        }
        const TCHAR* Controls[]={TEXT("RotorA"),TEXT("RotorB"),TEXT("RotorC")};
        for (int32 I=0;I<3;++I)
        {
            auto* V=Node<UMaterialExpressionVectorParameter>(M,-1310,-1950+I*190);
            V->ParameterName=FName(Controls[I]);
            V->DefaultValue=FLinearColor::Black;
            V->UpdateParameterGuid(true,true);
            Input(Pose,Controls[I],V);
            Input(Outward,Controls[I],V);
        }
        // The aviation beacon is fixed on the nacelle. Do not let the
        // browser's zero dimension placeholder spin it with blade class 0.
        auto* Flash=Param(TEXT("RotorLight"),0,-2050);
        Input(Pose,TEXT("RotorLight"),Flash);
        auto* Beam=Custom(TEXT("Turbine beacon"),TEXT(
            "return abs(Ribbon.x-3.)<.25 ? RotorLight*float3(1.,.10,.05) : float3(0.,0.,0.);\n"),-810);
        Input(Beam,TEXT("RotorLight"),Flash);
        auto* Face=Node<UMaterialExpressionVertexInterpolator>(M,-140,-1280);
        Face->Input.Connect(0,Outward);
        Data->BaseColor.Connect(0,Base);
        Data->WorldPositionOffset.Connect(0,Pose);
        Data->Normal.Connect(0,Face);
        Data->EmissiveColor.Connect(0,Beam);
        Data->Roughness.Connect(0,Param(TEXT("TurbineRoughness"),.73f,720));
        M->PostEditChange();
        return;
    }
    if (Style==TEXT("turf"))
    {
        // The camera meadow sinks out of sight at 4.8 m. Keep this
        // additional opaque band below ground until then. The five
        // outer limits are staggered by density, with a 5 m guard for
        // the next snapped camera position and each clump's footprint.
        M->SetUsageByFlag(MATUSAGE_Nanite,false);
        M->TwoSided=true;
        M->bTangentSpaceNormal=false;
        M->MaxWorldPositionOffsetDisplacement=86.f;
        auto* Leaf=Custom(TEXT("Turf motion"),TEXT(
            "float d=length(TurfEye.xy)*.01;\n"
            "float show=(PlantKind>3.5?1.:smoothstep(4.8,6.4,d))*(1.-smoothstep(.7*TurfLimit,TurfLimit,d));\n"
            "float h=max(TurfLocal.z,0.)*PlantScale;\n"
            "float tip=saturate(Ribbon.x);\n"
            "float wave=sin(SecondsInScene*2.3+TurfPhase+dot(frac(Pcm.xy*.00001),float2(270.,135.))*6.2831853);\n"
            "float sway=show*tip*(.55+.084*h)*wave*(1.+.34*Wetness);\n"
            "return float3(.82*sway,.52*sway,-(1.-show)*(h+4.));\n"),-1680);
        auto* Local=Node<UMaterialExpressionLocalPosition>(M,-1710,-1840);
        Local->IncludedOffsets=EPositionIncludedOffsets::ExcludeOffsets;
        Local->LocalOrigin=ELocalPositionOrigin::Instance;
        auto* Eye=Node<UMaterialExpressionWorldPosition>(M,-1710,-1590);
        Eye->WorldPositionShaderOffset=WPT_CameraRelativeNoOffsets;
        Input(Leaf,TEXT("TurfEye"),Eye);
        Input(Leaf,TEXT("TurfLocal"),Local);
        auto* Pigment=Custom(TEXT("Turf pigment"),TEXT(
            "float tip=saturate(Ribbon.x), dry=.5+.5*sin(TurfPhase);\n"
            "float3 light=lerp(float3(.033,.049,.013),float3(.087,.118,.044),tip);\n"
            "float3 colour=Tint*lerp(float3(.72,.9,.85),float3(1.,.94,.78),dry)+light;\n"
            "colour*=PlantKind<1.5 ? .72 : .96+.08*dry;\n"
            "if(PlantKind>3.5) colour=lerp(Tint*.68,colour*.84,tip)+float3(.062,.032,.005)*dry*dry*tip;\n"
            "return colour*(1.-.29*Wetness)+SnowCover*tip*float3(.26,.28,.3);\n"),-1290);
        const TCHAR* Keys[]={TEXT("TurfLimit"),TEXT("TurfPhase"),TEXT("PlantScale"),TEXT("PlantKind")};
        for (int32 I=0;I<4;++I)
        {
            auto* Value=Node<UMaterialExpressionPerInstanceCustomData>(M,-1310,-1950+I*165);
            Value->DataIndex=I;
            Value->ConstDefaultValue=I==0?50.f:1.f;
            Input(Leaf,Keys[I],Value);
            if (I==1 || I==3) Input(Pigment,Keys[I],Value);
        }
        auto* Colour=Node<UMaterialExpressionVertexInterpolator>(M,-110,-1210);
        Colour->Input.Connect(0,Pigment);
        // As in public/app-ext/meadow.js, both faces receive skylight.
        // The narrow crossed blades of hill-cover can face downwards.
        auto* Up=Node<UMaterialExpressionConstant3Vector>(M,-900,-1050);
        Up->Constant=FLinearColor(0.f,0.f,1.f);
        Data->BaseColor.Connect(0,Colour);
        Data->WorldPositionOffset.Connect(0,Leaf);
        Data->Normal.Connect(0,Up);
        Data->Roughness.Connect(0,Param(TEXT("BladeRoughness"),.94f,780));
        M->PostEditChange();
        return;
    }
    if (Style==TEXT("meadow"))
    {
        // Keep the source phase at metre boundaries. Sink the tips into
        // the same DEM as the field, outside the close-up camera radius.
        auto* Phase=Node<UMaterialExpressionTextureCoordinate>(M,-900,-940);
        Phase->CoordinateIndex=2;
        auto* Grass=Custom(TEXT("Meadow wind"),TEXT(
            "float sink=smoothstep(230.,480.,length(MeadowEye.xy-Pcm.xy));\n"
            "return float3(0.,.9*Ribbon.x*sin(2.3*SecondsInScene+Phase.x),-14.*sink);\n"),-950);
        Input(Grass,TEXT("Phase"),Phase);
        Input(Grass,TEXT("MeadowEye"),Node<UMaterialExpressionCameraPositionWS>(M,-920,-1120));
        Data->WorldPositionOffset.Connect(0,Grass);
        Data->BaseColor.Connect(0,Base);
        Data->Roughness.Connect(0,Param(TEXT("BladeRoughness"),.94f,780));
        M->PostEditChange();
        return;
    }
    if (Style==TEXT("beacon"))
    {
        // Near-field shaft and distant lens are one depth-tested strip.
        // UV1.x is the cone width and is zero on the lens quad.
        M->SetShadingModel(MSM_Unlit);
        M->BlendMode=BLEND_Additive;
        Glow=Custom(TEXT("Beacon light"),TEXT(
            "float hit=saturate(RoadTag.y),energy=0.;\n"
            "if(RoadTag.x>.01){\n"
            " float y=Ribbon.y/RoadTag.x;\n"
            " float f=saturate(1.-y*y)*saturate(1.-Ribbon.x);\n"
            " energy=f*f*f*(.17+.30*Tint.g)*smoothstep(0.,.012,Ribbon.x)*(1.+1.5*hit);\n"
            "}else{\n"
            " float d=length(Ribbon.xy);\n"
            " energy=pow(saturate(1.-d),2.6)*(.30+1.6*hit)+(1.-smoothstep(.05,.16,d))*(.35+hit);\n"
            "}\n"
            "return float3(1.,.95,.82)*energy*Tint.r;\n"
            ),-1350);
        Data->EmissiveColor.Connect(0,Glow);
        Data->Opacity.Connect(0,Param(TEXT("BeaconOpacity"),1.f,-1680));
        M->PostEditChange();
        return;
    }
    if (Style==TEXT("powerWire"))
    {
        // UV0.x gives the two sides of a ribbon (initially vertical).
        // The PC producer stores its unit tangent in the normal channel.
        auto* WireEye=Node<UMaterialExpressionCameraPositionWS>(M,-940,-1080);
        auto* Size=Node<UMaterialExpressionViewProperty>(M,-960,-1300);
        auto* Fov=Node<UMaterialExpressionViewProperty>(M,-960,-1480);
        Size->Property=MEVP_ViewSize;
        Fov->Property=MEVP_TanHalfFieldOfView;
        auto* Bend=Custom(TEXT("Wire view"),TEXT(
            "float3 dir=WireEye-Pcm;\n"
            "float depth=max(1.,length(dir));\n"
            "float3 side=cross(WireAxis,dir/depth);\n"
            "side*=rsqrt(max(.000001,dot(side,side)));\n"
            "// A 34 mm strand should still cover a sample when playing at a\n"
            "// fractional screen percentage. A transition below adjusts opacity.\n"
            "float pixelCm=2.*depth*WireTan.y/max(1.,WireViewport.y);\n"
            "float halfWidth=clamp(.60*pixelCm,1.7,120.);\n"
            "return Ribbon.x*(side*halfWidth-float3(0.,0.,2.));\n"
            ),-950);
        Input(Bend,TEXT("WireEye"),WireEye);
        Input(Bend,TEXT("WireAxis"),Node<UMaterialExpressionVertexNormalWS>(M,-940,-1660));
        Input(Bend,TEXT("WireViewport"),Size);
        Input(Bend,TEXT("WireTan"),Fov);
        auto* Fade=Custom(TEXT("Wire opacity"),TEXT(
            "float depth=max(1.,length(WireEye-Pcm)*.01);\n"
            "float edge=saturate((1.-abs(Ribbon.x))/max(.001,fwidth(Ribbon.x))+.35);\n"
            "float fade600=smoothstep(560.,640.,depth);\n"
            "float fade1300=smoothstep(1260.,1340.,depth);\n"
            "int i=(int)round(RoadTag.y);\n"
            "float layer=(i==0||i==2)?1.-fade1300:i==1?1.-fade600+fade1300:i==3?1.-fade600:1.;\n"
            "return clamp(260./depth,.3,1.)*edge*layer;\n"
            ),-620);
        Input(Fade,TEXT("WireEye"),WireEye);
        Fade->OutputType=CMOT_Float1;
        Data->WorldPositionOffset.Connect(0,Bend);
        Data->BaseColor.Connect(0,Base);
        Data->Opacity.Connect(0,Fade);
        Data->Roughness.Connect(0,Param(TEXT("WireRoughness"),.78f,840));
        M->PostEditChange();
        return;
    }
    if (Style==TEXT("siteRoof"))
    {
        // Authored translucent vaulted arcade. Keep the lamp heads, ribs
        // and columns in their original opaque sections, even in snow.
        auto* Film=Custom(TEXT("Arcade sheet"),TEXT(
            "return saturate(lerp(RoadTag.y,.94,SnowCover));\n"),-1090);
        Film->OutputType=CMOT_Float1;
        Data->Opacity.Connect(0,Film);
        Data->BaseColor.Connect(0,Base);
        Data->Roughness.Connect(0,Param(TEXT("SheetRoughness"),.31f,780));
        M->PostEditChange();
        return;
    }
    if (Style==TEXT("localSite") || Style==TEXT("siteMask"))
    {
        // Local stone, giwa, grass and timber retain the original UVs,
        // surface type and per-vertex lamp falloff from the source site.
        // Relief is in centimetres in the engine's world coordinates.
        M->bTangentSpaceNormal=false;
        const FString SiteHead = TEXT(
            "float3 n=normalize(SiteOutward)*SiteFacing;\n"
            "float3 c=Tint;\n"
            "int kind=(int)round(RoadTag.x)-32;\n"
            "float2 u=Ribbon+((kind==27||kind==28||kind==31)?RailDelta:float2(0.,0.));\n"
            "SiteAlpha=1.;\n"
            "SiteMetal=0.;\n"
            "float dist=.01*distance(Pcm,SiteEye);\n"
            "float nearFade=1.-smoothstep(18.,70.,dist);\n"
            "float midFade=1.-smoothstep(60.,240.,dist);\n"
            "float2 fw=max(fwidth(u),.0001);\n"
            "float relief=0.,rough=.82;\n"
            "float3 dx=ddx(Pcm),dy=ddy(Pcm);\n"
            "float farGrain=saturate(1.-max(fw.x,fw.y)*.85);\n"
            "float2 tile=floor(u);\n"
            "float2 seed=frac(tile*float2(.1031,.1137));\n"
            "seed+=dot(seed,seed.yx+33.33);\n"
            "float tone=frac((seed.x+seed.y)*seed.x*7.)-.5;\n"
            "float2 g=u*float2(18.4,15.1);\n"
            "float2 cell=floor(g),t=frac(g);\n"
            "t=t*t*(3.-2.*t);\n"
            "float4 noise=frac(52.982*frac(.06711056*(cell.x+float4(0.,1.,0.,1.))+.00583715*(cell.y+float4(0.,0.,1.,1.))));\n"
            "float grit=lerp(lerp(noise.x,noise.y,t.x),lerp(noise.z,noise.w,t.x),t.y)-.5;\n"
            "grit*=nearFade*(1.-smoothstep(.018,.082,max(fw.x,fw.y)));\n"
            );
        // Only sections 59 and 60 use the two-sided site permutations.
        // Keep station windows, lamps and the platform out of other landmark draws.
        const FString StationDetails = TEXT(
            "// Surface units and aR ranges come from railways, rail-viaduct and depot-sheds.\n"
            "// Keep this code out of the other landmark permutations.\n"
            "struct RailFinish {\n"
            " float hash(float i){\n"
            "  float k=frac(i*.1031);\n"
            "  k*=k+33.33;\n"
            "  return frac(k*(k+k));\n"
            " }\n"
            " float grain(float i){\n"
            "  float j=floor(i),r=frac(i);\n"
            "  return lerp(hash(j),hash(j+1.),r*r*(3.-2.*r));\n"
            " }\n"
            " float band(float d,float r,float pixel){\n"
            "  float px=max(.0005,pixel);\n"
            "  return saturate(.5+(r-d)/px)*min(1.,2.*r/px);\n"
            " }\n"
            " float seam(float p,float pitch,float radius,float pixel){\n"
            "  return band(abs(frac(p/pitch+.5)-.5)*pitch,radius,pixel);\n"
            " }\n"
            " float grid(float2 p,float2 pitch,float2 radius,float2 px){\n"
            "  return max(seam(p.x,pitch.x,radius.x,px.x),seam(p.y,pitch.y,radius.y,px.y));\n"
            " }\n"
            "} rf;\n"
            "float3 lampLight=0.;\n"
            "float footprint=max(fw.x,fw.y);\n"
            "float detail=1.-smoothstep(.12,.7,footprint);\n"
            "float s=u.x;\n"
            "float v=u.y;\n"
            "float sideFacing=abs(n.z);\n"
            "float shelter=0.;\n"
            " // aR on the original railway strips gives longitudinal metres and\n"
            " // transverse metres on the ballast. Other ranges identify the steelwork.\n"
            " if(kind==28){\n"
            "  // The 5 x 20 cm welded mesh has 2.5 m posts. Below its projected\n"
            "  // wire pitch use a stable sparse mask rather than a solid grey wall.\n"
            "  float2 pitch=float2(.05,.20);\n"
            "  float2 fd=abs(frac(u/pitch+.5)-.5)*pitch;\n"
            "  float mesh=max(step(fd.x,.004+.3*fw.x),step(fd.y,.004+.5*fw.y));\n"
            "  float post=step(abs(frac(u.x*.4+.5)-.5)*2.5,max(.035,.5*fw.x));\n"
            "  float rail=step(8.02,u.y+max(.04,fw.y));\n"
            "  float2 q=floor(u/max(.04,2.*fw));\n"
            "  float speck=frac(52.982*frac(dot(q,float2(.06711056,.00583715))));\n"
            "  SiteAlpha=max(max(post,rail),lerp(mesh,step(.75,speck),smoothstep(.012,.03,fw.x)));\n"
            "  c*=.85+.15*post;\n"
            "  rough=.64;\n"
            "  SiteMetal=.47;\n"
            " }else if(abs(u.y)<5.){\n"
            "  float px=max(fw.x,fw.y);\n"
            "  float nearStone=1.-smoothstep(.008,.04,px);\n"
            "  float sl=lerp(step(frac(u.x/.6),.4),.4,saturate(fw.x*2.4-.30))*step(abs(u.y),1.3);\n"
            "  float mott=.62*grit+.29*tone*farGrain*midFade;\n"
            "  float brightness=1.,lump=0.;\n"
            "  [branch] if(nearStone>.01){\n"
            "   float2 q=u/.038;\n"
            "   float best=9.;\n"
            "   [unroll] for(int ii=0;ii<9;ii++){\n"
            "    float2 bin=floor(q)+float2(ii%3-1,ii/3-1);\n"
            "    float2 jitter=frac(bin*float2(.1031,.1137));\n"
            "    jitter+=dot(jitter,jitter.yx+33.33);\n"
            "    jitter=frac((jitter.x+jitter.y)*jitter);\n"
            "    float2 v=bin+jitter-q;\n"
            "    float r=dot(v,v)*(.7+.6*jitter.x);\n"
            "    if(r<best){best=r; brightness=.72+.75*frac(jitter.x*7.+jitter.y*3.);}\n"
            "   }\n"
            "   lump=1.-smoothstep(.03,.63,best);\n"
            "   sl*=1.-nearStone*step(1.11,brightness)*max(smoothstep(.12,.19,abs(frac(u.x/.6)-.2)),smoothstep(1.15,1.3,abs(u.y)));\n"
            "  }\n"
            "  float rust=1.-smoothstep(.12,.55,abs(abs(u.y)-.7175));\n"
            "  c=lerp(c*(1.+mott)*lerp(1.,brightness,nearStone),float3(.25,.255,.255)*(1.+.4*mott),sl);\n"
            "  c*=lerp(1.,float3(1.12,.84,.64),(1.-.6*sl)*rust);\n"
            "  relief=lerp(lump*nearStone*.91+.47*grit,.84+.11*grit,sl)*midFade;\n"
            "  rough=.88;\n"
            " }else if(u.y>9.05&&u.y<9.4){\n"
            "  float w=min(1.,fw.y*10.);\n"
            "  if(u.y<9.22){\n"
            "   float h=(u.y-9.1)*10.;\n"
            "   c=lerp(float3(.105,.062,.041),float3(.135,.088,.062),smoothstep(.7-w,.78+w,h));\n"
            "   c=lerp(float3(.15,.118,.09),c,smoothstep(.06,.2+w,h));\n"
            "   rough=.72;\n"
            "   SiteMetal=.32;\n"
            "  }else{\n"
            "   float polished=1.-smoothstep(.52-w,.72+w,abs(u.y-9.3)*20.);\n"
            "   c=lerp(float3(.135,.088,.062),float3(.43,.435,.44),polished);\n"
            "   SiteMetal=lerp(.35,.83,polished);\n"
            "   rough=lerp(.65,.26,polished);\n"
            "  }\n"
            "}else if(v>999.){\n"
            "  // Roof sheets, skylights, siding, clerestories and shutters on depots.\n"
            "  float bay=floor(v*.001);\n"
            "  float2 p=float2(s,v-1000.*bay-100.);\n"
            "  float variation=rf.hash(dot(floor(p*float2(.166,.09)),float2(7.,103.)));\n"
            "  if(bay<1.5){\n"
            "   float rib=rf.seam(s,.5,.055,fw.x),lap=rf.seam(p.y,9.,.03,fw.y);\n"
            "   float soil=rf.hash(floor(s*1.7))*smoothstep(2.,24.,p.y)*detail;\n"
            "   c*=(.93+.13*variation)*(1.-.34*rib)*(1.-.3*lap)*(1.-.16*soil);\n"
            "   rough=.56+.21*soil;\n"
            "   SiteMetal=.44;\n"
            "   relief=.8*rib-.35*lap;\n"
            "  }else if(bay<2.5){\n"
            "   float gap=rf.grid(p,float2(4.5,8.6),float2(.2,.16),fw);\n"
            "   float frame=rf.grid(p,float2(1.125,2.15),float2(.022,.022),fw);\n"
            "   c=lerp(c*(.9+.2*variation),c*2.2+.05,max(gap*.7,frame*.4));\n"
            "   relief=gap+.48*frame;\n"
            "   rough=.32+.29*frame;\n"
            "  }else if(bay<3.5){\n"
            "   float rib=rf.seam(s,.3,.045,fw.x),post=rf.seam(s,6.,.05,fw.x);\n"
            "   c*=(.95+.08*variation)*(1.-.26*rib)*(1.-.3*post)*(.80+.2*smoothstep(1.,4.,p.y));\n"
            "   relief=.51*rib+.87*post;\n"
            "   SiteMetal=.35;\n"
            "   rough=.61;\n"
            "  }else if(bay<4.5){\n"
            "   float m=rf.seam(s,1.5,.05,fw.x);\n"
            "   c=lerp(c*(.8+.5*variation),float3(.42,.44,.45),m);\n"
            "   lampLight=(1.-m)*NightAmount*step(.35,variation)*float3(.30,.31,.29);\n"
            "   relief=.81*m;\n"
            "   rough=.23+.33*m;\n"
            "  }else if(bay<5.5){\n"
            "   float slat=rf.seam(p.y,.22,.04,fw.y),leaf=rf.seam(s,1.18,.02,fw.x);\n"
            "   c*=(1.-.42*slat)*(1.-.35*leaf);\n"
            "   rough=.6;\n"
            "   SiteMetal=.26;\n"
            "   relief=-.52*slat-.44*leaf;\n"
            "  }else c*=.94+.1*variation;\n"
            " }else if(v>500.){\n"
            "  float a=v-100.*floor(v*.01);\n"
            "  if(v>=700.){\n"
            "   float seam=rf.seam(s,.45,.022,fw.x);\n"
            "   float sheet=rf.hash(floor(s/5.4)+11.);\n"
            "   float dirt=rf.grain(s*2.3+3.)*.6+rf.grain(s*.21)*.4;\n"
            "   c*=(.86+.18*sheet)*(1.-.22*dirt)*(1.-.30*seam);\n"
            "   relief=.86*seam+.05*grit;\n"
            "   SiteMetal=.41;\n"
            "   rough=.53+.26*dirt;\n"
            "  }else{\n"
            "   // The real roof casts its own shadow. Shelter attenuates only the\n"
            "   // weather film. The platform code already distinguishes each roof.\n"
            "   shelter=step(600.,v);\n"
            "   if(a>89.5){\n"
            "    float2 q=float2(s,a-90.),g=frac(q/.05)-.5;\n"
            "    float2 paving=floor(q/.3);\n"
            "    float fine=1.-smoothstep(.008,.028,footprint);\n"
            "    float stud=1.-smoothstep(.24,.36,length(g));\n"
            "    float joint=rf.grid(q,float2(.3,.3),float2(.003,.003),fw);\n"
            "    float dirt=rf.grain(s*.9+paving.y*7.)*.6+rf.grain(s*4.1+q.y*3.)*.4;\n"
            "    c=float3(.60,.41,.055)*(.82+.2*rf.hash(paving.x*1.7+paving.y*31.))*(1.-.34*dirt)*(1.-.5*joint);\n"
            "    c*=lerp(.93,.84+.22*stud,fine)+.16*grit;\n"
            "    relief=.46*stud*fine-.35*joint+.04*grit;\n"
            "    rough=.73-.23*stud*fine;\n"
            "   }else{\n"
            "    float2 slabs=floor(u/.6);\n"
            "    float tileSeed=slabs.x*3.1+fmod(slabs.y,97.)*17.3;\n"
            "    float joint=rf.grid(u,float2(.6,.6),float2(.004,.004),fw);\n"
            "    float wear=rf.grain(s*.23+fmod(slabs.y,97.)*.05)*.6+rf.grain(s*1.7+v*.9)*.4;\n"
            "    c*=(.90+.16*wear)*(1.+detail*(.12*(rf.hash(tileSeed)-.5)-.32*joint)+.27*grit);\n"
            "    relief=-.39*joint+.10*grit;\n"
            "    rough=.72-.14*wear+.13*joint;\n"
            "   }\n"
            "   lampLight=c*NightAmount*shelter*float3(.34,.32,.30);\n"
            "  }\n"
            " }else if(v< -16.){\n"
            "  float2 p=u+float2(0.,512.);\n"
            "  float rib=rf.grid(p,float2(1.5,3.),float2(.05,.09),fw);\n"
            "  float joint=rf.grid(p,float2(1.5,3.),float2(.018,.026),fw);\n"
            "  float2 pitch=float2(3.,6.);\n"
            "  float2 d=abs(frac((p+float2(.75,1.5))/pitch+.5)-.5)*pitch;\n"
            "  float recess=rf.band(d.x,.16,fw.x)*rf.band(d.y,1.02,fw.y);\n"
            "  float lamp=rf.band(d.x,.075,fw.x)*rf.band(d.y,.92,fw.y);\n"
            "  float wash=saturate(1.-.64*d.x)*saturate(1.-.36*d.y);\n"
            "  c*=.76+.22*rib-.37*joint-.34*recess;\n"
            "  lampLight=float3(1.,.91,.76)*((1.5+.72*NightAmount)*lamp+.088*wash*wash);\n"
            "  relief=-.65*recess+.42*rib-.61*joint;\n"
            "  rough=.56;\n"
            "  shelter=1.;\n"
            " }else if(v>12.){\n"
            "  if(v<32.){\n"
            "   float y=v-16.,side=min(s,.9-s);\n"
            "   float edge=1.-smoothstep(0.,.045,side);\n"
            "   float joint=rf.seam(y,.75,.009,fw.y);\n"
            "   float foot=1.-smoothstep(.29,.31,y),trim=rf.band(abs(y-.32),.022,fw.y);\n"
            "   c*=lerp(float3(.85,.86,.86),float3(.24,.27,.29),foot);\n"
            "   c*=(1.-.45*joint-.25*edge+.4*trim+.23*grit)*(.54+.46*smoothstep(0.,.46,y));\n"
            "   lampLight=c*NightAmount*(.046+.13*smoothstep(2.,9.,y));\n"
            "   relief=-.45*joint-.38*edge+.6*trim+.085*grit;\n"
            "   rough=.71-.33*trim;\n"
            "  }else if(v<64.){\n"
            "   float joint=rf.grid(u,float2(1.5,.5),float2(.009,.009),fw);\n"
            "   float stain=smoothstep(.5,.9,rf.grain(s*1.9+v*.22))*(.35+.65*rf.grain(s*.33));\n"
            "   float panel=rf.hash(floor(s/3.)),gap=rf.seam(s,3.,.016,fw.x);\n"
            "   c*=(.86+.09*panel-.28*joint+.2*grit)*(1.-.45*gap);\n"
            "   c*=lerp(1.,float3(.74,.71,.65),.75*stain);\n"
            "   relief=-.45*joint-.56*gap+.08*grit;\n"
            "   rough=.7;\n"
            "  }else{\n"
            "   float2 p=u-float2(0.,64.),f=frac(p),d=abs(f-.5);\n"
            "   float frame=rf.grid(p,float2(1.,1.),float2(.022,.038),fw);\n"
            "   float bar=rf.band(abs(f.y-.71),.012,fw.y);\n"
            "   float3 ray=normalize(SiteEye-Pcm);\n"
            "   float elevation=-ray.z;\n"
            "   float interior=f.y+.16*elevation/max(.24,abs(dot(ray,n)));\n"
            "   float zone=frac(dot(floor(p*float2(.25,1.)),float2(.618,.39))+.27);\n"
            "   float pier=rf.seam(s,6.,.155,fw.x);\n"
            "   float stone=max(pier,1.-rf.band(d.y,.328,fw.y));\n"
            "   float joint=rf.grid(p,float2(1.,1.),float2(.01,.006),fw);\n"
            "   float3 precast=float3(.54,.55,.53)*(.97-.51*joint-.20*rf.band(abs(d.y-.346),.014,fw.y));\n"
            "   float3 glass=float3(.044,.093,.129)*(.81+detail*(.30*f.y+.29*zone));\n"
            "   float mask=max(frame,bar)*detail;\n"
            "   c=lerp(lerp(glass,float3(.32,.34,.35),mask),precast,stone);\n"
            "   float shade=rf.band(abs(interior-.67),.058,fw.y);\n"
            "   float inside=rf.band(abs(interior-.742),.010,fw.y);\n"
            "   float glow=.07+.108*smoothstep(.22,.71,interior)+.29*inside-.032*shade;\n"
            "   float3 room=float3(.93,.97,1.)*(.86+.14*zone)*lerp(.28,2.4*glow,detail);\n"
            "   lampLight=room*NightAmount*(1.-mask)*(1.-stone);\n"
            "   relief=.75*mask+stone*(1.-.63*joint);\n"
            "   rough=lerp(.14+.26*mask,.74,stone);\n"
            "   SiteMetal=.63*mask*(1.-stone);\n"
            "  }\n"
            " }else if(v< -12.){\n"
            "  float y=v+15.95;\n"
            "  float post=rf.seam(s,2.,.075,fw.x),slat=rf.seam(y,.2,.016,fw.y);\n"
            "  float pane=smoothstep(1.-fw.y,1.+fw.y,y);\n"
            "  float brace=rf.band(abs(y-1.),.04,fw.y)+rf.band(abs(y-2.12),.05,fw.y);\n"
            "  float beam=saturate(post+brace);\n"
            "  float variation=rf.hash(floor(s*.5)+3.);\n"
            "  c=lerp(c*(.86+.1*variation)*(1.-.4*slat),float3(.31,.41,.45)*(.84+.2*variation+.08*y),pane);\n"
            "  c=lerp(c,float3(.33,.36,.38),beam);\n"
            "  relief=beam-.54*slat*(1.-pane);\n"
            "  rough=lerp(.61,.24,pane*(1.-beam));\n"
            "  SiteMetal=.35*(1.-pane)+.34*beam;\n"
            " }else if(v< -5.2){\n"
            "  // Cast concrete. h=0 at the top edge, h increases downwards.\n"
            "  // Negative s denotes horizontal courses on the original viaducts.\n"
            "  float h=max(0.,-5.4-v);\n"
            "  float run=smoothstep(.55,1.,rf.grain(s*3.7))*(.4+.6*rf.grain(s*.7))*exp(-1.1*h);\n"
            "  float broad=rf.grain(s*.31+7.);\n"
            "  float joint=s<0.?rf.seam(h,.6,.005,fw.y):rf.seam(s,5.,.022,fw.x);\n"
            "  float streak=rf.grain(s*8.7+.16*h)*rf.grain(s*1.8);\n"
            "  float face=1.-smoothstep(.52,.95,sideFacing);\n"
            "  float2 pq=float2(s,h);\n"
            "  float form=rf.grid(pq,float2(1.25,.9),float2(.004,.004),fw)*face;\n"
            "  float2 holes=abs(frac((pq+float2(.14,.17))/float2(.625,.45)+.5)-.5)*float2(.625,.45);\n"
            "  float tie=rf.band(length(holes),.013,footprint)*face;\n"
            "  // The game bakes darkness into the rear face. Use its cool tint with\n"
            "  // a diffuse floor under the roof. The shadow comes from the actual deck.\n"
            "  float3 gray=max(c,float3(.205,.211,.215)*face);\n"
            "  c=gray*(.88+.22*broad+.28*grit-.09*detail*streak);\n"
            "  c*=1.-detail*(.37*run+.39*joint+.13*form+.51*tie);\n"
            "  c*=lerp(1.,float3(.86,.82,.74),detail*.7*run);\n"
            "  relief=.17*grit-.91*joint-.28*form-.88*tie;\n"
            "  rough=.83-.14*run-.06*streak;\n"
            " }else if(v>9.4){\n"
            "  float y=v-9.6,at=abs(frac(s/5.)-.5)*5.;\n"
            "  float frame=rf.seam(s,1.25,.035,fw.x);\n"
            "  float leaf=rf.band(abs(at-1.),.06,fw.x);\n"
            "  float head=smoothstep(2.-fw.y,2.+fw.y,y),kick=1.-smoothstep(.22-fw.y,.22+fw.y,y);\n"
            "  float metal=saturate(max(max(frame*step(1.,at),leaf),max(head,kick)));\n"
            "  c=lerp(c*(.8+.3*y),float3(.60,.63,.65),metal);\n"
            "  float strip=rf.band(abs(y-2.12),.03,fw.y);\n"
            "  lampLight=float3(.95,.93,.85)*(strip*(.25+.6*NightAmount)+(1.-metal)*NightAmount*.05);\n"
            "  relief=.83*metal;\n"
            "  rough=.18+.26*metal;\n"
            "  SiteMetal=.59*metal;\n"
            " }else{\n"
            "  c*=1.+.14*grit;\n"
            "  relief=.14*grit;\n"
            "  rough=.79;\n"
            " }\n"
            );
        const bool bRailMask=DoubleSided && Style==TEXT("siteMask");
        const FString RailGuard=bRailMask ? TEXT(
            "// RailFocus and RailEye are the fitted, tile-local third-person view.\n"
            "// Restrict the aperture to the projected silhouette, between eye and actor.\n"
            "// Keep full occlusion in the shadow pass, unrelated views and reflections.\n"
            "#if !defined(SHADOW_DEPTH_SHADER) || !SHADOW_DEPTH_SHADER\n"
            "[branch] if(RailRadius>0. && (kind==28 || (kind==27 && v>=-16. && v<=-5.2))){\n"
            " float3 eyeDiff=SiteEye-RailEye;\n"
            " float3 axis=RailFocus-SiteEye, pixelRay=Pcm-SiteEye;\n"
            " float tRail=dot(pixelRay,axis)/max(1.,dot(axis,axis));\n"
            " if(tRail>0. && tRail<1. && dot(eyeDiff,eyeDiff)<25.){\n"
            "  float3 radial=pixelRay-tRail*axis;\n"
            "  radial.z*=RailRadius/max(1.,RailHeight);\n"
            "  float area=dot(radial,radial)/max(1.,tRail*tRail*RailRadius*RailRadius);\n"
            "  float fade=smoothstep(.64,1.,area);\n"
            "  float2 atPixel=floor(Parameters.SvPosition.xy);\n"
            "  float threshold=frac(52.9829189*frac(dot(atPixel,float2(.06711056,.00583715))));\n"
            "  SiteAlpha*=step(.0001+.9998*threshold,fade);\n"
            " }\n"
            "}\n"
            "#endif\n"
            ) : TEXT("");
        auto* Site=DoubleSided ? Custom(TEXT("Railway finish"),SiteHead+StationDetails+RailGuard+TEXT(
            "float wet=saturate(Wetness)*(1.-shelter)*(.52+.48*saturate(n.z));\n"
            "float snow=saturate(SnowCover)*(1.-shelter)*smoothstep(.25,.85,n.z);\n"
            "float3 tangent=cross(dy,n),bitangent=cross(n,dx);\n"
            "float det=dot(dx,tangent);\n"
            "float3 slope=ddx(relief)*tangent+ddy(relief)*bitangent;\n"
            "float3 shift=sign(det)*slope/max(.00001,abs(det));\n"
            "SiteNormal=normalize(n-shift*min(.72,.72/max(.001,length(shift)))*(1.-.8*snow));\n"
            "SiteRough=lerp(lerp(rough,max(.22,.45*rough),wet),.94,snow);\n"
            "SiteLight=lampLight*(1.-snow);\n"
            "SiteMetal*=1.-snow;\n"
            "return lerp(saturate(c*(1.-.22*wet)),float3(.7,.76,.83),snow);\n"
            ),-1300) :
            Custom(TEXT("Regional finish"),SiteHead+TEXT(
            "// road-covers.js. UV is measured along and across the road.\n"
            "// The section stays opaque. Traffic and collision still sample the source lane.\n"
            "bool coverPlate=kind==0 && RoadTag.y>95.5 && RoadTag.y<98.5;\n"
            "// small-parks and plaza-sites. Only non-light surfaces from park-craft\n"
            "// and park-ground use these binary fractions. Old zero-tag surfaces,\n"
            "// precinct lamp falloff and actual lamp heads keep their original path.\n"
            "float pc=RoadTag.y*4096.;\n"
            "bool park=(pc>=.99 && pc<=12.01) && (kind==2||kind==3||kind==5||kind==6);\n"
            "if(park){\n"
            " struct ParkFinish {\n"
            "  float field(float2 p){\n"
            "   float2 g=floor(p),w=frac(p);\n"
            "   w=w*w*(3.-2.*w);\n"
            "   float4 a=frac((g.x+float4(0.,1.,0.,1.))*.1031);\n"
            "   float4 b=frac((g.y+float4(0.,0.,1.,1.))*.11369);\n"
            "   float4 d=a*b*2.+33.33*(a+b);\n"
            "   float4 f=frac((a+b+2.*d)*(a+d));\n"
            "   return lerp(lerp(f.x,f.y,w.x),lerp(f.z,f.w,w.x),w.y)-.5;\n"
            "  }\n"
            "  float joint(float x,float spacing,float r,float px){\n"
            "   float d=spacing*abs(frac(x/spacing+.5)-.5);\n"
            "   float w=max(px,.0006);\n"
            "   return saturate(.5+(r-d)/w)*saturate(2.*r/w);\n"
            "  }\n"
            " } pf;\n"
            " int trim=(int)round(pc);\n"
            " if(kind==3 || kind==5){\n"
            "  // The vector u to the source hub interpolates on both DEM halves.\n"
            "  // Use physical, rotated scales for the grass, not the metre grid.\n"
            "  float2 g0=Pcm.xy*.01;\n"
            "  float2 g1=float2(.8*g0.x+.6*g0.y,.8*g0.y-.6*g0.x);\n"
            "  float px=.01*max(length(dx.xy),length(dy.xy));\n"
            "  float patch=pf.field(g1*.43)*midFade;\n"
            "  float nap=pf.field(g0*2.71+1.8*patch)*(1.-smoothstep(.09,.45,px))*midFade;\n"
            "  float tuft=pf.field(g1*10.7+nap*.62)*(1.-smoothstep(.025,.11,px))*nearFade;\n"
            "  float blade=pf.field(g0*float2(55.,23.)+1.33*tuft)*(1.-smoothstep(.006,.029,px))*nearFade;\n"
            "  float fine=1.-smoothstep(.003,.017,px);\n"
            "  float leaf=pf.field(g1*float2(84.,19.)+float2(1.1*tuft,blade))*fine*nearFade;\n"
            "  float straw=smoothstep(.21,.48,.94*patch+.55*nap+.25*tuft+.22*leaf);\n"
            "  float inner=length(u)+.26*nap+.22*tuft+.12*blade;\n"
            "  float lawn=kind==3?smoothstep(4.76-px,5.24+px,inner):0.;\n"
            "  float edge=smoothstep(.80,1.,saturate(pc-1.+.18*nap+.12*tuft));\n"
            "  float3 soil=kind==5?Tint:float3(.325037,.237251,.133209);\n"
            "  float3 sod=Tint*(1.+.29*patch+.25*nap+.37*tuft+.38*blade);\n"
            "  sod+=float3(.038,.022,.004)*saturate(1.9*nap+.79*tuft+.25*patch);\n"
            "  sod=lerp(sod,sod*float3(1.36,.84,.78)+float3(.077,.025,.013),straw*(1.-.6*saturate(Wetness)));\n"
            "  sod*=1.+.65*leaf-.22*abs(blade);\n"
            "  soil*=1.+.13*patch+.24*nap+.31*tuft+.31*blade;\n"
            "  c=lerp(soil,sod,lawn);\n"
            "  c=lerp(c,.48*soil,.42*edge);\n"
            "  relief=lerp(.25*nap+.20*tuft+.13*blade,.49*nap+.76*tuft+.44*blade+.39*leaf,lawn)-.34*edge;\n"
            "  rough=lerp(.85,.965,lawn);\n"
            " }else if(kind==6){\n"
            "  // Deck boards, vertical posts, beams, hull and oars. The deck keeps\n"
            "  // the 17-board pitch from the park-props illustrative pavilion.\n"
            "  float2 w=trim==4?u.yx:u;\n"
            "  float px=trim==4?fw.x:fw.y;\n"
            "  float spacing=trim==9?.22:4.2/17.;\n"
            "  float joint=(trim==3||trim==9)?pf.joint(w.y,spacing,.0038,px)*nearFade:0.;\n"
            "  float band=pf.field(w*float2(.83,5.6));\n"
            "  float fibre=pf.field(w*float2(1.9,59.)+float2(0.,1.45*band));\n"
            "  fibre*=nearFade*(1.-smoothstep(.006,.033,px));\n"
            "  float ring=sin(w.y*354.+17.*band+2.*fibre)*(1.-smoothstep(.004,.016,px))*nearFade;\n"
            "  c*=(1.+.32*band+.28*fibre+.068*ring)*(1.-.66*joint);\n"
            "  relief=.055*fibre+.018*ring-.37*joint;\n"
            "  rough=.63+.1*band+.18*joint;\n"
            " }else if(trim==6){\n"
            "  // Fired clay courses between the real 3D ridge tiles and end caps.\n"
            "  float px=max(fw.x,fw.y);\n"
            "  float wave=.5+.5*cos(u.x*25.132741);\n"
            "  float lip=pf.joint(u.y,.21,.009,fw.y)*nearFade;\n"
            "  float depth=(wave-.5)*(1.-smoothstep(.06,.20,px))*midFade;\n"
            "  c*=(1.+.68*depth+.15*pf.field(u*4.))*(1.-.46*lip);\n"
            "  relief=1.35*depth-.49*lip;\n"
            "  rough=.59-.13*depth;\n"
            " }else if(trim==8){\n"
            "  // Estimated plates on the arched back, in metres of arc length.\n"
            "  float2 grid=u*1.68,repeat=float2(1.,1.73205);\n"
            "  float2 a=frac(grid/repeat)*repeat-.5*repeat;\n"
            "  float2 b=frac(grid/repeat+.5)*repeat-.5*repeat;\n"
            "  float2 d=abs(dot(a,a)<dot(b,b)?a:b);\n"
            "  float edge=.5-max(d.x,dot(d,float2(.5,.8660254)));\n"
            "  float px=1.68*max(fw.x,fw.y);\n"
            "  float seam=(1.-smoothstep(.012-px,.024+px,edge))*(1.-smoothstep(.09,.4,px))*midFade;\n"
            "  c*=(1.22+.16*pf.field(u*3.))*(1.-.57*seam);\n"
            "  relief=-.73*seam;\n"
            "  rough=.54+.22*seam;\n"
            "  SiteMetal=.27;\n"
            " }else{\n"
            "  bool metal=trim==10 || trim==11;\n"
            "  c*=1.+.16*pf.field(u*4.);\n"
            "  rough=metal?.42:.65;\n"
            "  SiteMetal=metal?.52:0.;\n"
            " }\n"
            "}else if(coverPlate){\n"
            " int geometry=(int)round(RoadTag.y)-96;\n"
            " float2 span=geometry==0?float2(.9,.9):(geometry==1?float2(.9,.42):float2(.75,.75));\n"
            " float2 q=(u-.5)*span,A=abs(q);\n"
            " float px=length(fw*span),sm=max(.0012,px*.7);\n"
            " float rimD=min(span.x*.5-A.x,span.y*.5-A.y);\n"
            " float3 iron=float3(.085,.080,.075),worn=float3(.25,.24,.225);\n"
            " float3 oxidized=float3(.2,.11,.06),gap=float3(.02,.02,.02);\n"
            " float mottle=saturate(.5+.85*grit+.12*sin(23.*q.x+13.*q.y));\n"
            " float oxidation=.35*smoothstep(.42,.81,mottle);\n"
            " float fine=1.-smoothstep(.007,.028,px);\n"
            " float raised=0.,hole=0.,ironwork=1.,indent=0.;\n"
            " if(geometry==0){\n"
            "  float r=length(q);\n"
            "  float outside=smoothstep(.333-sm,.333+sm,r);\n"
            "  float joint=1.-smoothstep(.004-sm,.005+sm,abs(r-.295));\n"
            "  float frame=smoothstep(.267-sm,.267+sm,r);\n"
            "  float row=floor(r/.034),rn=max(6.,floor(row*6.5));\n"
            "  float angle=atan2(q.y,q.x+.000003)/6.2831853;\n"
            "  float2 disc=abs(frac(float2(r/.034,angle*rn+row*.5))-.5);\n"
            "  float bar=1.-smoothstep(.38-sm*24.,.38+sm*24.,max(disc.x,disc.y));\n"
            "  raised=max(lerp(.54,bar,fine),frame);\n"
            "  float hook=1.-smoothstep(-sm,sm,max(abs(A.x-.25)-.017,A.y-.009));\n"
            "  hole=max(joint,hook)*fine;\n"
            "  ironwork=1.-outside;\n"
            "  float edge=min(.435-r,r-.333);\n"
            "  indent=outside*(1.-smoothstep(.0,.013+sm,edge));\n"
            "  c=float3(.072,.069,.065)*(.72+.55*mottle)*(1.-.68*indent);\n"
            " }else if(geometry==1){\n"
            "  float frame=1.-smoothstep(.045-sm,.045+sm,rimD);\n"
            "  float middle=1.-smoothstep(.008-sm,.008+sm,abs(A.x-.012));\n"
            "  float bar=1.-smoothstep(.17-sm*27.,.17+sm*27.,abs(frac(q.x*27.)-.5));\n"
            "  float rod=1.-smoothstep(.005-sm,.005+sm,abs(A.y-.06));\n"
            "  raised=max(max(lerp(.36,bar,fine),rod*.7),max(frame,middle));\n"
            "  hole=1.-raised;\n"
            "  ironwork=smoothstep(.024-sm,.024+sm,rimD);\n"
            "  c=float3(.20,.195,.185)*(.75+.50*mottle);\n"
            " }else{\n"
            "  float frame=1.-smoothstep(.035-sm,.035+sm,rimD);\n"
            "  float joint=1.-smoothstep(.003,.003+sm,min(abs(rimD-.035),A.y));\n"
            "  float2 grid=q*24.,g2=frac(grid)-.5;\n"
            "  if(frac(dot(floor(grid),float2(.5,.5)))>.25) g2=g2.yx;\n"
            "  g2=abs(float2(g2.x+g2.y,g2.x-g2.y))*.707107;\n"
            "  float ridge=1.-smoothstep(-sm*24.,sm*24.,max(g2.x-.42,g2.y-.11));\n"
            "  raised=max(lerp(.3,ridge,fine),frame);\n"
            "  float hook=1.-smoothstep(-sm,sm,max(abs(A.x-.22)-.022,abs(A.y-.27)-.008));\n"
            "  hole=max(joint,hook)*fine;\n"
            " }\n"
            " float3 metal=lerp(iron,worn*(.8+.4*mottle),raised);\n"
            " metal=lerp(metal,oxidized,oxidation*(1.-.55*raised));\n"
            " c=lerp(c,lerp(metal,gap,hole),ironwork);\n"
            " rough=lerp(.88,lerp(.69,.38,raised)+.18*hole,ironwork);\n"
            " SiteMetal=ironwork*(1.-hole)*(.69-.32*oxidation);\n"
            " relief=lerp(-.29*indent+.07*grit,.31*raised-.57*hole+.035*grit,ironwork)*fine;\n"
            "}else if(kind==1){\n"
            " float2 edge=abs(frac(u)-.5);\n"
            " float2 seam=smoothstep(float2(.40,.36)-fw*.3,.5+fw*.3,edge);\n"
            " float joint=max(seam.x,seam.y)*midFade*farGrain;\n"
            " c*=(1.-.55*joint)*(1.+.15*tone*midFade+.50*grit);\n"
            " relief=-1.25*joint+.10*grit;\n"
            " rough=.78+.1*tone;\n"
            "}else if(kind==2){\n"
            " float r=abs(frac(u.x)-.5)*2.;\n"
            " float wave=smoothstep(.25,.75,r);\n"
            " float seamY=frac(u.y/.24)-.5;\n"
            " float lip=seamY*nearFade*(1.-smoothstep(.025,.15,fw.y));\n"
            " c*=lerp(1.15,lerp(.55,1.75,wave),midFade*farGrain)*(1.+.35*lip+.12*grit);\n"
            " relief=(1.65*wave*farGrain+.65*lip)*midFade;\n"
            " rough=.55+.1*wave;\n"
            "}else if(kind==3||kind==5){\n"
            " float spread=.5*(sin(dot(u,float2(.41,.86)))+sin(dot(u,float2(.73,-.52))));\n"
            " c*=1.+.11*spread+.13*tone*midFade*farGrain+.70*grit;\n"
            " relief=grit*(kind==3?.36:.19);\n"
            " rough=kind==3?.96:.84;\n"
            "}else if(kind==4){\n"
            " float row=floor(u.y/.34);\n"
            " float2 q=float2(u.x/.6+frac(row*7.731)*7.,u.y/.34);\n"
            " float2 p=floor(q);\n"
            " float2 h=frac((p.x+p.y*float2(2.51,3.77))*float2(.4751,.8243))-.5;\n"
            " float2 f=frac(q)-.5+h*.16;\n"
            " float stone=1.-smoothstep(.43,.54,length(f*float2(1.05,1.15))+.1*h.x);\n"
            " float grout=lerp(.6,stone,midFade*farGrain);\n"
            " c=lerp(c,float3(.33,.31,.28)*(1.+.7*h.y),grout)*(1.+.3*grit);\n"
            " relief=grout*1.9+.16*grit;\n"
            "}else if(kind==6){\n"
            " float rib=step(.5,frac(u.x));\n"
            " c*=lerp(.8,.45+1.1*rib,midFade*farGrain)*(1.+.18*grit);\n"
            " relief=.24*rib*midFade*farGrain;\n"
            " rough=.72;\n"
            "}\n"
            "// Reference ground shader in public/props/beaches.js. Periodic waves\n"
            "// keep their phase when the map origin moves in kilometre increments.\n"
            "if(kind==7||kind==8){\n"
            " float2 p=float2(Pcm.y,-Pcm.x)*.01;\n"
            " float2 cycle=6.2831853*p*.001;\n"
            " float broad=.5+.26*sin(dot(cycle,float2(49.,31.)))+.20*sin(dot(cycle,float2(186.,-117.)));\n"
            " float ragged=.5+.27*sin(dot(cycle,float2(588.,395.)))+.18*sin(dot(cycle,float2(2950.,-899.)));\n"
            " float2 pebbles=p*2.4;\n"
            " float2 j=floor(pebbles),f=frac(pebbles);\n"
            " // Fold the lattice before hashing so rebasing cannot slide the surface.\n"
            " float2 j0=frac(j/2400.)*2400.;\n"
            " float2 j1=frac((j+1.)/2400.)*2400.;\n"
            " float4 a=frac((float4(j0.x,j1.x,j0.x,j1.x)*.042731+float4(j0.y,j0.y,j1.y,j1.y)*.12137)*18.3);\n"
            " a=frac(a*a*54.78);\n"
            " f=f*f*(3.-2.*f);\n"
            " float tread=lerp(lerp(a.x,a.y,f.x),lerp(a.z,a.w,f.x),f.y);\n"
            " float detail=1.-smoothstep(14.,60.,dist);\n"
            " if(kind==7){\n"
            "   float d=u.x,up=smoothstep(4.,12.,-d);\n"
            "   float alpha=smoothstep(.2,3.6,u.y-2.2*ragged)*(1.-smoothstep(-2.5,2.5,d+3.*(ragged-.5)));\n"
            "   float grain=frac(sin(dot(floor(frac(p)*90.),float2(14.7,27.9)))*3565.);\n"
            "   float ripple=sin(dot(cycle,float2(334.,891.))+3.2*ragged);\n"
            "   float broken=smoothstep(.62,.8,grain)*smoothstep(.45,.7,ragged)*smoothstep(3.,4.,-d)*(1.-smoothstep(8.,13.,-d));\n"
            "   float nearGrain=1.-smoothstep(.5,2.5,max(length(dx),length(dy)));\n"
            "   c*=.86+.24*broad;\n"
            "   c*=1.+detail*(up*(tread-.5)*.34+(1.-up)*ripple*.025+(grain-.5)*.12*nearGrain);\n"
            "   c=lerp(c,Tint*float3(.34,.32,.26),broken*.6*detail*nearGrain);\n"
            "   c*=.72+.28*up;\n"
            "   rough=lerp(.33,.89,up);\n"
            "   relief=detail*(.2*(1.-up)*ripple+2.1*up*tread);\n"
            "   SiteAlpha=alpha>.005?saturate(alpha+.5-grain):0.;\n"
            " }else{\n"
            "   float crevice=min(abs(tread-.5),abs(ragged-.5)*1.5);\n"
            "   float cracks=smoothstep(0.,.07,crevice);\n"
            "   float3 rock=lerp(float3(.022,.021,.021),float3(.125,.115,.105),.4*broad+.4*tread+.2*ragged);\n"
            "   rock*=lerp(1.,cracks*.75+.25,detail);\n"
            "   float damp=1.-smoothstep(.35,1.1,Pcm.z*.01+.35*tread);\n"
            "   c=lerp(rock,float3(.022,.026,.02),damp*.7)*(.7+.6*ragged);\n"
            "   rough=lerp(.89,.37,damp);\n"
            "   relief=detail*(1.4*cracks+3.2*tread);\n"
            " }\n"
            "}else if(kind==9){\n"
            " SiteAlpha=step(.01,NightAmount);\n"
            "}\n"
            "if(kind==10){\n"
            " // Local granite and dark setts. Ribbon.x follows the path in metres.\n"
            " float metric=max(.0005,length(fw));\n"
            " float mid=abs(u.y);\n"
            " float band=1.-smoothstep(.20,.20+metric,abs(mid-2.35));\n"
            " float across=1.-smoothstep(.15,.15+metric,abs(frac(u.x/12.)*12.-6.));\n"
            " float dark=max(band,across*step(mid,2.35));\n"
            " float2 block=lerp(float2(.6,.3),float2(.1,.1),step(.5,dark));\n"
            " float2 q=u.yx/block;\n"
            " q.x+=.5*frac(.5*floor(q.y))*2.;\n"
            " float2 edge=min(frac(q),1.-frac(q))*block;\n"
            " float j=1.-smoothstep(.004,.009+.7*metric,min(edge.x,edge.y));\n"
            " float closeUp=1.-smoothstep(.03,.16,metric);\n"
            " float slab=frac(sin(dot(floor(q),float2(41.39,23.71)))*1856.);\n"
            " float3 lo=lerp(float3(.225,.220,.208),float3(.105,.103,.100),dark);\n"
            " float3 hi=lerp(float3(.315,.308,.290),float3(.165,.160,.152),dark);\n"
            " float dirt=sin(u.x*.46+sin(u.y*.87))*sin(.54*u.y+sin(u.x*.53));\n"
            " c=lerp(lo,hi,.25+.5*slab*lerp(.6,1.,closeUp))*(1.-.34*j*closeUp);\n"
            " c*=(1.+.22*grit)*(.976+.09*dirt);\n"
            " c=lerp(c,float3(.085,.08,.072),(1.-smoothstep(0.,.5,RoadTag.y+.3*grit))*.4);\n"
            " relief=-.48*j*closeUp+.14*grit;\n"
            " rough=.79+.06*dirt;\n"
            "}else if(kind==11){\n"
            " // Eunhaeng-ro is dry during winter. The same source date governs\n"
            " // both the shallow flow and the finish of the stones on the bed.\n"
            " float dry=saturate(RoadTag.y);\n"
            " float ripple=sin(u.x*6.17-SecondsInScene*1.5+sin(8.*u.y));\n"
            " float wave=sin(u.x*13.1-SecondsInScene*2.6+sin(17.*u.y));\n"
            " float caustic=smoothstep(.62,1.1,.7*ripple+.45*wave);\n"
            " float3 bed=lerp(float3(.15,.143,.13),float3(.25,.238,.215),.5+.6*grit+.25*tone);\n"
            " c=lerp(bed*float3(.42,.52,.52)+float3(.16,.19,.20)*caustic,bed,dry);\n"
            " relief=lerp(.46*ripple+.17*wave,grit,dry)*nearFade;\n"
            " rough=lerp(.12,.95,dry);\n"
            "}else if(kind==12){\n"
            " float3 brush=Pcm*.38;\n"
            " float2 leaf=floor(float2(brush.x+brush.y,brush.z+.7*brush.x));\n"
            " float dapple=frac(52.982*frac(dot(leaf,float2(.06711056,.00583715))));\n"
            " c*=1.+.9*(dapple-.5)*nearFade;\n"
            " relief=.24*nearFade*dapple;\n"
            " rough=.94;\n"
            "}else if(kind==14){\n"
            " // Fabric panels, UV0 in stripe widths. Filter the alternating\n"
            " // cloth instead of baking 12 separate strips per shop.\n"
            " float a=smoothstep(.25-fw.x*.25,.25+fw.x*.25,abs(frac(u.x*.5+.25)-.5));\n"
            " a=lerp(a,.5,smoothstep(.5,1.5,fw.x));\n"
            " float3 other=RoadTag.y<.5?c*1.5:RoadTag.y<1.5?float3(.84,.79,.69):c;\n"
            " c=lerp(c*.86,other*.56,a)*u.y*(1.+.12*grit);\n"
            " rough=.91;\n"
            "}else if(kind>=15 && kind<=26){\n"
            " // Farmland cross sections use local metres. A separate end face has\n"
            " // U biased by -100, so the door stays centred on every tunnel width.\n"
            " float fine=(1.-smoothstep(.05,.22,fw.x+fw.y))*midFade;\n"
            " bool cap=u.x < -50.;\n"
            " float across=cap?u.x+100.:u.x;\n"
            " float level=u.y;\n"
            " if(kind==15||kind==22){\n"
            "  bool glass=kind==22;\n"
            "  float pitch=glass?2.:.9;\n"
            "  float rib=(1.-smoothstep(.023,.056,abs(frac(across/pitch)-.5)*pitch))*fine;\n"
            "  float rail=(1.-smoothstep(.035,.088,abs(level-(glass?3.:1.02))))*fine;\n"
            "  float frame=max(rib,rail);\n"
            "  if(cap&&!glass){\n"
            "   float2 edges=abs(float2(across,level))-float2(1.05,2.05);\n"
            "   float door=max(edges.x,edges.y);\n"
            "   c=lerp(c,float3(.36,.39,.40),1.-smoothstep(-.04,.04,door));\n"
            "   frame=(1.-smoothstep(.022,.055,abs(door)))*fine;\n"
            "  }\n"
            "  c=lerp(c*(1.+.1*grit),glass?float3(.62,.64,.65):float3(.23,.26,.27),frame*.76);\n"
            "  relief=.24*frame+.025*grit;\n"
            "  rough=lerp(glass?.19:.34,.63,frame);\n"
            " }else if(kind==16){\n"
            "  float curl=cap?sin(46.*length(float2(across,level-.55))):sin(level*33.+grit);\n"
            "  c*=1.+.10*curl*fine+.06*grit;\n"
            "  relief=.09*curl*fine;\n"
            "  rough=.41;\n"
            " }else if(kind==17){\n"
            "  if(cap||abs(n.z)<.25){\n"
            "   float pitch=cap?4.:5.;\n"
            "   float post=1.-smoothstep(.088,.15,abs(frac(across/pitch)-.5)*pitch);\n"
            "   float bar=smoothstep(.76,.87,frac(level/.45))*step(.5,level)*step(level,1.5);\n"
            "   float frame=max(post*midFade,bar*fine);\n"
            "   c=lerp(c,float3(.40,.41,.42),frame);\n"
            "   relief=.45*frame;\n"
            "  }else{\n"
            "   float flute=cos(across*12.5664)*fine;\n"
            "   float clearstory=(1.-smoothstep(.041,.059,abs(frac(across*.1)-.5)))*midFade;\n"
            "   c=lerp(c*(1.+.07*flute+.12*grit),float3(.62,.66,.64),clearstory);\n"
            "   relief=.36*flute;\n"
            "   rough=.48;\n"
            "  }\n"
            " }else if(kind==18){\n"
            "  float rack=(1.-smoothstep(.03,.07,abs(frac(u.x/1.8)-.5)*1.8))*fine;\n"
            "  c=lerp(c*(1.+.25*grit),float3(.16,.13,.09),rack*.7);\n"
            "  relief=.19*rack+.13*grit;\n"
            " }else if(kind==20){\n"
            "  float hole=1.-smoothstep(.03,.055,length((frac(u/float2(.22,.24)+float2(0.,.5))-.5)*float2(.22,.24)));\n"
            "  float plant=hole*fine;\n"
            "  c=lerp(c*(1.+.18*grit),float3(.07,.15,.035),plant);\n"
            "  relief=-.32*plant+.12*grit;\n"
            "  rough=lerp(.33,.88,plant);\n"
            " }else if(kind==24){\n"
            "  float ripple=sin(dot(u,float2(4.3,12.2))+SecondsInScene*.8);\n"
            "  c*=1.+.07*ripple*fine+.21*grit;\n"
            "  relief=.04*ripple*fine+.12*grit;\n"
            "  rough=lerp(.83,.23,smoothstep(.84,.99,n.z));\n"
            " }else if(kind==25){\n"
            "  float pitch=abs(n.z)<.3?.28:.8;\n"
            "  float panel=across/pitch;\n"
            "  float board=frac(52.982*frac(.06711*floor(panel)))-.5;\n"
            "  float joint=smoothstep(.43,.49,abs(frac(panel)-.5))*fine;\n"
            "  c*=1.+.53*board*fine-.31*joint+.16*grit;\n"
            "  if(cap)c*=lerp(1.,.37,step(abs(across),1.3)*step(level,2.4));\n"
            "  relief=-.29*joint+.13*grit;\n"
            " }else{\n"
            "  c*=1.+.39*grit+.22*tone*farGrain*midFade;\n"
            "  relief=.29*grit;\n"
            "  rough=.92;\n"
            " }\n"
            "}else if(kind==31 && RoadTag.y>.5){\n"
            " // The original pedestrian street runs continuously across slab edges.\n"
            " // Offset alternate rows only on the wide stones. Dark seams fade with\n"
            " // the footprint so the narrow bands hold up in a moving street shot.\n"
            " struct Paving {\n"
            "  float grainAt(float2 v) {\n"
            "   v=frac(v*float2(.1031,.1130));\n"
            "   v+=dot(v,v.yx+33.33);\n"
            "   return frac((v.x+v.y)*v.x);\n"
            "  }\n"
            " } paving;\n"
            " float span=RoadTag.y>1.5?.3:.6;\n"
            " float row=floor(u.y/.3);\n"
            " float2 st=float2(u.x/span+(RoadTag.y>1.5?0.:frac(.5*row)),u.y/.3);\n"
            " float2 inside=(.5-abs(frac(st)-.5))*float2(span,.3);\n"
            " float footprint=max(.0015,length(fw));\n"
            " float gapMask=1.-smoothstep(.004,.004+footprint,min(inside.x,inside.y));\n"
            " float joint=gapMask*min(1.,.008/footprint);\n"
            " float visible=1.-smoothstep(.04,.14,footprint);\n"
            " float stone=paving.grainAt(floor(st));\n"
            " float grain=paving.grainAt(floor(u*160.))-.5;\n"
            " float2 g=u/2.7,g0=floor(g),blend=frac(g);\n"
            " blend*=blend*(3.-2.*blend);\n"
            " float worn=lerp(lerp(paving.grainAt(g0),paving.grainAt(g0+float2(1.,0.)),blend.x),\n"
            "  lerp(paving.grainAt(g0+float2(0.,1.)),paving.grainAt(g0+1.),blend.x),blend.y);\n"
            " float fleck=grain*(1.-smoothstep(.004,.012,footprint));\n"
            " c*=(.86+.16*worn)*lerp(.95,(.84+.22*stone+.10*fleck)*(1.-.5*joint),visible);\n"
            " relief=(-.43*joint+.09*fleck+.12*grit)*visible;\n"
            " rough=lerp(.72,.58,worn)+.12*joint+.11*fleck;\n"
            "}else if(kind==30){\n"
            " SiteMetal=.35;\n"
            " rough=.60;\n"
            "}\n"
            "float wet=saturate(Wetness)*(.52+.48*saturate(n.z));\n"
            "float snow=saturate(SnowCover)*smoothstep(.25,.85,n.z);\n"
            "float3 tangent=cross(dy,n),bitangent=cross(n,dx);\n"
            "float det=dot(dx,tangent);\n"
            "float3 slope=ddx(relief)*tangent+ddy(relief)*bitangent;\n"
            "float3 shift=sign(det)*slope/max(.00001,abs(det));\n"
            "SiteNormal=normalize(n-shift*min(.72,.72/max(.001,length(shift)))*(1.-.8*snow));\n"
            "SiteRough=lerp(lerp(rough,max(.22,.45*rough),wet),.94,snow);\n"
            "SiteLight=max(0.,RoadTag.y)*NightAmount*c*float3(1.,.60,.26);\n"
            "if(kind==0 && abs(RoadTag.y-8.)<.01) SiteLight=8.*NightAmount*float3(1.,.84,.66);\n"
            "if(kind==0 && abs(RoadTag.y-9.)<.01) SiteLight=9.*NightAmount*float3(1.,.82,.64);\n"
            "if(kind==0 && abs(RoadTag.y-1.4)<.01) SiteLight=1.4*NightAmount*float3(1.,.86,.6);\n"
            "if(kind==9) SiteLight=NightAmount*RoadTag.y*Tint;\n"
            "if(kind==10) SiteLight=NightAmount*c*(float3(.30,.25,.19)+float3(.6,.42,.22)*exp(-.45*RoadTag.y)*(.82+.35*tone));\n"
            "if(kind==11||kind==12) SiteLight=NightAmount*c*float3(.34,.27,.18);\n"
            "if(kind==14) SiteLight=.045*NightAmount*c*float3(1.,.86,.68);\n"
            "if(kind==15||kind==22) SiteLight=RoadTag.y*NightAmount*float3(1.,.72,.34);\n"
            "if(kind>=27||coverPlate||park) SiteLight=0.;\n"
            "SiteMetal*=1.-snow;\n"
            "return lerp(saturate(c*(1.-.22*wet)),float3(.7,.76,.83),snow);\n"
            ),-1300);
        Input(Site,TEXT("SiteEye"),Node<UMaterialExpressionCameraPositionWS>(M,-850,-1640));
        Input(Site,TEXT("SiteOutward"),Node<UMaterialExpressionVertexNormalWS>(M,-850,-1430));
        Input(Site,TEXT("SiteFacing"),Node<UMaterialExpressionTwoSidedSign>(M,-850,-1840));
        auto* Delta=Node<UMaterialExpressionTextureCoordinate>(M,-850,-2020);
        Delta->CoordinateIndex=2;
        Input(Site,TEXT("RailDelta"),Delta);
        if (bRailMask)
        {
            auto Lens=[&](const TCHAR* Key,const TCHAR* Size,int32 Y)
            {
                auto* V=Node<UMaterialExpressionVectorParameter>(M,-850,Y);
                V->ParameterName=FName(Key);
                V->DefaultValue=FLinearColor::Transparent;
                V->UpdateParameterGuid(true,true);
                Input(Site,Key,V);
                Input(Site,Size,V,4);
            };
            Lens(TEXT("RailFocus"),TEXT("RailRadius"),-2200);
            Lens(TEXT("RailEye"),TEXT("RailHeight"),-2380);
        }
        auto SiteOutput=[&](const TCHAR* Name,ECustomMaterialOutputType Type)
        {
            auto& Output=Site->AdditionalOutputs.AddDefaulted_GetRef();
            Output.OutputName=FName(Name);
            Output.OutputType=Type;
        };
        SiteOutput(TEXT("SiteNormal"),CMOT_Float3);
        SiteOutput(TEXT("SiteRough"),CMOT_Float1);
        SiteOutput(TEXT("SiteLight"),CMOT_Float3);
        SiteOutput(TEXT("SiteAlpha"),CMOT_Float1);
        SiteOutput(TEXT("SiteMetal"),CMOT_Float1);
        Site->RebuildOutputs();
        Data->BaseColor.Connect(0,Site);
        Data->Normal.Connect(1,Site);
        Data->Roughness.Connect(2,Site);
        Data->EmissiveColor.Connect(3,Site);
        if (Style==TEXT("siteMask")) Data->OpacityMask.Connect(4,Site);
        Data->Metallic.Connect(5,Site);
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
    auto Half=[&](UMaterialExpression* From,bool bLast,int32 Y)
    {
        auto* Mask=Node<UMaterialExpressionComponentMask>(M,-170,Y);
        Mask->Input.Connect(0,From);
        Mask->R=Mask->G=Mask->B=!bLast;
        Mask->A=bLast;
        return Mask;
    };
    if (Style==TEXT("sign1"))
    {
        // KSG1 preserves the browser's linear paint in UV2 and UV3.
        // UV0 points into the live R8 texture. Never apply a second V flip.
        // UV1 carries signed emission and age. Vertex R is the original
        // flicker phase, G distinguishes printed faces from solid plates.
        M->bTangentSpaceNormal=false;
        auto* RG=Node<UMaterialExpressionTextureCoordinate>(M,-850,-1850);
        auto* BH=Node<UMaterialExpressionTextureCoordinate>(M,-850,-1650);
        RG->CoordinateIndex=2;
        BH->CoordinateIndex=3;
        auto* Eye=Node<UMaterialExpressionWorldPosition>(M,-850,-1040);
        Eye->WorldPositionShaderOffset=WPT_CameraRelative;
        auto* Face=Node<UMaterialExpressionVertexNormalWS>(M,-850,-1470);
        const auto& Source=Layers.FindChecked(TEXT("lettering"));
        auto* Atlas=Node<UMaterialExpressionTextureObjectParameter>(M,-1240,-1460);
        Atlas->ParameterName=FName(TEXT("Lettering"));
        Atlas->Texture=Source.Texture;
        Atlas->SamplerType=Source.Sampler;
        Atlas->UpdateParameterGuid(true,true);
        auto* Ink=Custom(TEXT("Sign ink"),TEXT(
            "// One 64 px R8 cell per glyph. A text run can cross four cells.\n"
            "// The sign reader already corrected V for the actual texture height.\n"
            "float2 extent=float2(4096.,max(64.,SignBH.y));\n"
            "float2 sx=ddx(Ribbon),sy=ddy(Ribbon);\n"
            "[branch] if(Tint.g<.5) return float4(0.,0.,0.,1.);\n"
            "float span=max(length(sx*extent),length(sy*extent));\n"
            "bool outline=RoadTag.x<-.5, guide=abs(RoadTag.x-.7)<.001;\n"
            "float2 at=Ribbon*extent;\n"
            "float2 inset=(.5-abs(frac(at/64.)-.5))*64.;\n"
            "// Limit the footprint at grazing angles. Even under 8:1 reduction the\n"
            "// side taps cannot wander across the blank guard into a neighbouring name.\n"
            "float edge=min(inset.x,inset.y);\n"
            "float limit=min(1.,clamp(edge*.92-.5,.5,6.)/max(span,.01));\n"
            "float2 gx=sx*limit,gy=sy*limit;\n"
            "// Trilinear filtering also reads the coarser mip. Keep every tap at\n"
            "// least half one of those texels inside its own cell.\n"
            "float mipSpan=min(span*limit,6.);\n"
            "float guard=(mipSpan>4.f?4.f:mipSpan>2.f?2.f:mipSpan>1.f?1.f:.5f)+.03;\n"
            "float2 room=max(inset-guard,0.);\n"
            "float radius=min(1.12,.63+.16*span);\n"
            "float2 stepUV=min(room,radius)/extent;\n"
            "float2 x=float2(stepUV.x,0.),y=float2(0.,stepUV.y);\n"
            "float2 centre=floor(at/64.)*64.+32.;\n"
            "float2 uv=clamp(at,centre-32.+guard,centre+32.-guard)/extent;\n"
            "float core=Texture2DSampleGrad(Lettering,LetteringSampler,uv,gx,gy).r;\n"
            "float coverage=core,lip=0.; float2 bevel=0.;\n"
            "[branch] if(span<6.){\n"
            " float l=Texture2DSampleGrad(Lettering,LetteringSampler,uv-x,gx,gy).r;\n"
            " float h=Texture2DSampleGrad(Lettering,LetteringSampler,uv+x,gx,gy).r;\n"
            " float b=Texture2DSampleGrad(Lettering,LetteringSampler,uv-y,gx,gy).r;\n"
            " float t=Texture2DSampleGrad(Lettering,LetteringSampler,uv+y,gx,gy).r;\n"
            " coverage=lerp(core,(l+h+b+t)*.25,(guide?.34f:.61f)*(1.-smoothstep(3.,6.,span)));\n"
            " if(!guide){\n"
            "  bevel=float2(h-l,b-t)*(1.-smoothstep(.8,3.,span));\n"
            "  // The acrylic lip lives inside the stroke. Do not dilate the ink.\n"
            "  float fill=.20*(l+h+b+t+core);\n"
            "  lip=(1.-smoothstep(.22,.92,fill))*(1.-smoothstep(.65,2.25,span));\n"
            " }\n"
            "}\n"
            "[branch] if(outline){\n"
            " // A printed outline is a separate face. Only that face samples its rim.\n"
            " float2 o=min(room,3.)/extent;\n"
            " float2 rx=float2(o.x,0.),ry=float2(0.,o.y);\n"
            " float2 d=o*.70710678, e=float2(d.x,-d.y);\n"
            " coverage=max(coverage,Texture2DSampleGrad(Lettering,LetteringSampler,uv+rx,gx,gy).r);\n"
            " coverage=max(coverage,Texture2DSampleGrad(Lettering,LetteringSampler,uv-rx,gx,gy).r);\n"
            " coverage=max(coverage,Texture2DSampleGrad(Lettering,LetteringSampler,uv+ry,gx,gy).r);\n"
            " coverage=max(coverage,Texture2DSampleGrad(Lettering,LetteringSampler,uv-ry,gx,gy).r);\n"
            " [branch] if(span<4.){\n"
            "  coverage=max(coverage,Texture2DSampleGrad(Lettering,LetteringSampler,uv+d,gx,gy).r);\n"
            "  coverage=max(coverage,Texture2DSampleGrad(Lettering,LetteringSampler,uv-d,gx,gy).r);\n"
            "  coverage=max(coverage,Texture2DSampleGrad(Lettering,LetteringSampler,uv+e,gx,gy).r);\n"
            "  coverage=max(coverage,Texture2DSampleGrad(Lettering,LetteringSampler,uv-e,gx,gy).r);\n"
            " }\n"
            "}\n"
            "// Preserve the original .42 test at reading distance with a .50 mask.\n"
            "// Thin characters become a fraction of a texel in the lower mips.\n"
            "float cut=.42-.065*smoothstep(2.,9.,span);\n"
            "return float4(bevel,lip,saturate(coverage+.5-cut));\n"),-1360);
        Ink->OutputType=CMOT_Float4;
        Input(Ink,TEXT("Lettering"),Atlas);
        Input(Ink,TEXT("SignBH"),BH);
        Data->OpacityMask.Connect(0,Half(Ink,true,-1390));

        // Compute the aged paint, specular response and light together.
        // The depth pass needs only the glyph coverage above.
        const FString SignNoise = TEXT(
            "#ifndef KOOP_SIGN_INK_NOISE\n"
            "#define KOOP_SIGN_INK_NOISE\n"
            "// lettering.0.glsl, shared by the aged acrylic, the light box and the frame.\n"
            "float KoopInkHash(float2 p){\n"
            " float3 q=frac(p.xyx*float3(.1031,.1030,.0973));\n"
            " q+=dot(q,q.yzx+33.33);\n"
            " return frac((q.x+q.y)*q.z);\n"
            "}\n"
            "float KoopInkNoise(float2 p){\n"
            " float2 a=floor(p),t=frac(p); t=t*t*(3.-2.*t);\n"
            " return lerp(lerp(KoopInkHash(a),KoopInkHash(a+float2(1.,0.)),t.x),\n"
            "             lerp(KoopInkHash(a+float2(0.,1.)),KoopInkHash(a+1.),t.x),t.y);\n"
            "}\n"
            "#endif\n");
        auto* Finish=Custom(TEXT("Sign finish"),TEXT(
            "// The source stores the face material in signed aSgEm. Thickness,\n"
            "// physical board corners and bevels come from the original sign geometry.\n"
            "float em=RoadTag.x, phase=Tint.r;\n"
            "bool letter=Tint.g>.5,guide=abs(em-.7)<.001,pole=abs(em-.55)<.001;\n"
            "int sheet=abs(em-.461)<.002?1:(abs(em-.472)<.002?2:0);\n"
            "float old=guide||pole?0.f:saturate(RoadTag.y);\n"
            "float3 n=Face*rsqrt(max(dot(Face,Face),.00001));\n"
            "float3 axis=float3(n.y,-n.x,0.);\n"
            "float2 panel=float2(dot(Pcm,axis),Pcm.z)*.01;\n"
            "float3 px=ddx(Eye)*.01,py=ddy(Eye)*.01;\n"
            "float foot=max(length(px),length(py)), detail=1.-smoothstep(.006,.037,foot);\n"
            "float2 size=float2(4096.,max(64.,SignBH.y)),at=Ribbon*size;\n"
            "float2 tx=ddx(at),ty=ddy(at);\n"
            "float det=abs(tx.x*ty.y-tx.y*ty.x);\n"
            "float3 paint=float3(SignRG,SignBH.x);\n"
            "float rim=0.,grime=0.,lamp=0.,run=0.,rust=0.,worn=0.,cap=0.;\n"
            "float patina=phase,streak=.5,dust=0.;\n"
            "[branch] if(foot<.20){\n"
            " float fade=1.-smoothstep(.07,.20,foot);\n"
            " patina=lerp(phase,KoopInkNoise(panel*float2(.63,.82)),fade);\n"
            " streak=lerp(.5,KoopInkNoise(panel*float2(19.,1.9)),1.-smoothstep(.025,.08,foot));\n"
            " dust=(KoopInkHash(floor(panel*380.))-.5)*(1.-smoothstep(.001,.004,foot));\n"
            "}\n"
            "float aged=.65*patina+.35*streak;\n"
            "float grain=(streak-.5)*detail;\n"
            "bool board=!letter && max(at.x,at.y)<64. && det>1.e-9;\n"
            "[branch] if(board){\n"
            " // The white patch covers texels 17..47 on both axes. Invert its\n"
            " // Jacobian against camera-relative derivatives to recover metres.\n"
            " float2 frame=30.*float2(length(px*ty.y-py*tx.y),length(py*tx.x-px*ty.x))/max(det,1.e-9);\n"
            " float2 p=saturate((at-17.)/30.)*frame,dist=min(p,frame-p);\n"
            " float edge=min(dist.x,dist.y),soft=max(.7*foot,.002),seen=min(1.,.045/soft);\n"
            " rim=(1.-smoothstep(.028-soft,.028+soft,edge))*seen*(sheet==0&&!pole?1.f:0.f);\n"
            " float close=1.-smoothstep(.012,.05,soft), low=frame.y-p.y;\n"
            " if(pole){\n"
            "  float s=frac((at.x-17.)/30.+p.y*2.6-SecondsInScene*.35)*4.;\n"
            "  float3 stripe=s<1.?float3(.62,.03,.04):s<2.||s>=3.?float3(.86,.85,.82):float3(.03,.09,.42);\n"
            "  paint=lerp(float3(.5925,.455,.525),stripe,1.-smoothstep(.03,.13,foot));\n"
            " }\n"
            " if(sheet==1){\n"
            "  float r=abs(frac(p.x/.09)-.5)*2.;\n"
            "  paint*=lerp(.86,.62+.5*smoothstep(.18,.42,r)-.12*smoothstep(.8,.98,r),close);\n"
            " }else if(sheet==2){\n"
            "  float row=p.y/.17,i=floor(row),g=KoopInkNoise(float2(p.x*2.2+i*7.,p.y*46.));\n"
            "  paint*=(.84+.3*KoopInkHash(float2(i,floor(frame.x*9.))))*lerp(1.,(.8+.36*g)*smoothstep(.0,.07,.5-abs(frac(row)-.5)),close);\n"
            " }\n"
            " if(sheet>0){paint*=1.-.35*(1.-smoothstep(.0,.03+soft,edge));lamp=exp(-p.y*1.5);}\n"
            " grime=.5*(1.-smoothstep(.03,.05+soft,edge))*seen;\n"
            " grime+=.30*exp(-p.y*3.2)*smoothstep(.3,.75,streak)+.22*exp(-low*9.);\n"
            " cap=saturate((.013-p.y)/soft+.5)*min(1.,.013/soft)*step(.22,frame.y);\n"
            " [branch] if(old>.03 && foot<.09){\n"
            "  float runs=KoopInkNoise(float2(p.x*13.+phase*50.,p.y*.55));\n"
            "  run=smoothstep(.60-.38*old,.92-.30*old,runs)*(.35+.65*exp(-low*2.2));\n"
            "  [branch] if(sheet!=2 && old>.35){\n"
            "   float spot=KoopInkNoise(panel*float2(9.,5.)+31.)*.6+streak*.4;\n"
            "   rust=smoothstep(.66-.16*old,.80-.10*old,spot)*exp(-edge*(sheet==1?2.5f:15.f))*smoothstep(.35,.8,old);\n"
            "   rust=max(rust,.8*smoothstep(.75,.95,KoopInkNoise(float2(p.x*7.+3.,1.)))*exp(-low*3.2)*(.4+.6*runs)*smoothstep(.45,.9,old));\n"
            "  }\n"
            "  worn=.16*exp(-edge*9.);\n"
            " }\n"
            "}\n"
            "float inkFace=letter && em>0.?1.f:0.f;\n"
            "float coat=guide?1.f:lerp(.42,1.,smoothstep(.20,.99,saturate(Ink.w-.08)))*(1.-.21*Ink.z);\n"
            "paint=lerp(paint,float3(.32,.30,.263),lerp(.022,.095,aged));\n"
            "paint*=float3(1.,.986,.95)*(.965-.14*aged+.088*grain+.087*dust);\n"
            "paint*=lerp(1.,coat*(guide?1.f:.88f),inkFace);\n"
            "float3 response=float3(.3,.59,.11);\n"
            "[branch] if(old>.0){\n"
            " float tone=dot(paint,response),bleach=old*(.36+.34*patina);\n"
            " paint=lerp(paint,tone*float3(1.04,1.,.93)+.035,bleach*(paint.b>max(paint.r,paint.g)?.85f:1.f));\n"
            " paint=lerp(paint,float3(.21,.195,.165),old*(.16+.30*smoothstep(.35,.75,.6*patina+.4*streak)));\n"
            " paint*=lerp(float3(1.,1.,1.),float3(.90,.81,.62),old*smoothstep(.25,.6,tone)*(.55+.45*patina));\n"
            " [branch] if(foot<.09){\n"
            "  float fade=1.-smoothstep(.035,.09,foot);\n"
            "  if(!board)run=(letter?.42f:1.f)*smoothstep(.72-.35*old,.98-.25*old,streak);\n"
            "  if(!letter && sheet==0 && old>.35){\n"
            "   worn+=KoopInkNoise(panel*4.1+7.)*.62+KoopInkNoise(panel*17.)*.38;\n"
            "   float gone=.90-.20*smoothstep(.55,1.,old),aa=.02+foot*3.;\n"
            "   float bared=smoothstep(gone-aa,gone+aa,worn)*fade;\n"
            "   paint*=1.-.5*smoothstep(gone-.05-aa,gone,worn)*(1.-bared)*fade;\n"
            "   paint=lerp(paint,float3(.34,.33,.30)*(.8+.4*streak),bared);\n"
            "  }\n"
            "  paint=lerp(paint,float3(.085,.078,.066),min(.82,run*(.32+.62*old))*fade);\n"
            "  paint=lerp(paint,float3(.17,.066,.026)*(.7+.6*streak),min(.85,rust)*fade);\n"
            " }\n"
            " grime*=1.+1.6*old;\n"
            "}\n"
            "paint*=1.-min(grime,.72);\n"
            "float tarnish=smoothstep(.55,.8,.5*streak+.5*patina+.3*old-.12)*smoothstep(.4,.9,old);\n"
            "paint=lerp(paint,lerp(float3(.40,.415,.43)*(.86+.2*patina),float3(.20,.10,.055),tarnish),rim);\n"
            "// The source uses 0.04 to 1.15 for shop glow and an extra 1.15 for signs.\n"
            "float power=1.15*lerp(.04,1.15,saturate(NightAmount));\n"
            "float night=smoothstep(.12,.79,power),sgE=sheet>0?0.f:max(em,0.)*(1.-rim);\n"
            "if(sgE>1.5)sgE=(sgE-1.)*(.3+.7*step(.28,frac(SecondsInScene*.55+phase)));\n"
            "[branch] if(old>.3){\n"
            " if(letter)sgE*=1.-.92*step(KoopInkHash(floor(at/64.)+floor(phase*90.)),.16*old);\n"
            " else sgE*=1.-old*.85*smoothstep(.45,.75,KoopInkNoise(float2(panel.x*1.5+phase*40.,3.)));\n"
            " sgE*=1.-.35*old;\n"
            "}\n"
            "float front=saturate(abs(dot(n,Eye))*rsqrt(max(dot(Eye,Eye),.00001)));\n"
            "float diffuser=.92+.18*patina-.22*aged;\n"
            "if(letter && !guide)diffuser*=1.+(.14*(streak-.5)+.12*dust)*detail;\n"
            "float gain=guide?.15+.38*pow(front,5.):lerp(.95,lerp(1.75,lerp(2.4,5.,smoothstep(.03,.25,min(paint.r,min(paint.g,paint.b)))),night),inkFace);\n"
            "if(!letter && !guide && sgE<.6)gain=lerp(gain,2.3,night*smoothstep(.15,.5,dot(paint,response)));\n"
            "GlowTint=paint*sgE*power*gain*diffuser;\n"
            "if(!letter && !guide && sgE>.1)GlowTint+=(paint*1.1+float3(.019,.018,.015))*(1.-rim)*night*max(0.,1.-3.*max(paint.r,max(paint.g,paint.b)));\n"
            "if(letter && sgE==0.)GlowTint+=paint*night*(.12+.37*Ink.z);\n"
            "if(sheet>0)GlowTint=paint*float3(1.,.8,.54)*lamp*night*1.5;\n"
            "float r=clamp(lerp(.59,.39,inkFace)+.13*aged+.072*grain,.28,.8);\n"
            "r=lerp(lerp(r,.42,rim),.74,inkFace*(1.-smoothstep(.04,.14,dot(paint,response))));\n"
            "r=lerp(r,.86,.75*old);\n"
            "float film=Wetness*(.57+.33*streak+.1*rim);\n"
            "float frost=saturate(SnowCover*max(smoothstep(.25,.82,n.z),cap));\n"
            "InkRough=lerp(lerp(r,max(.18,.51*r),film),.89,frost);\n"
            "InkMetal=lerp(.16,.035,inkFace)*(1.-frost);\n"
            "float3 relief=n-.19*(axis*Ink.x+float3(0.,0.,Ink.y));\n"
            "MicroNormal=relief*rsqrt(max(dot(relief,relief),.00001));\n"
            "// Limit the whole RGB triplet together so a pale neon face keeps its hue.\n"
            "GlowTint*=(1.-frost)*4.8/max(4.8,max(GlowTint.r,max(GlowTint.g,GlowTint.b)));\n"
            "return saturate(lerp(paint*(1.-.1*film),float3(.79,.835,.894),frost));\n"),-720);
        Finish->Preamble=SignNoise;
        Input(Finish,TEXT("Ink"),Ink);
        Input(Finish,TEXT("SignRG"),RG);
        Input(Finish,TEXT("SignBH"),BH);
        Input(Finish,TEXT("Face"),Face);
        Input(Finish,TEXT("Eye"),Eye);
        auto Output=[&](const TCHAR* Name,ECustomMaterialOutputType Type)
        {
            auto& Extra=Finish->AdditionalOutputs.AddDefaulted_GetRef();
            Extra.OutputName=FName(Name);
            Extra.OutputType=Type;
        };
        Output(TEXT("GlowTint"),CMOT_Float3);
        Output(TEXT("MicroNormal"),CMOT_Float3);
        Output(TEXT("InkRough"),CMOT_Float1);
        Output(TEXT("InkMetal"),CMOT_Float1);
        Finish->RebuildOutputs();
        Data->BaseColor.Connect(0,Finish);
        Data->EmissiveColor.Connect(1,Finish);
        Data->Normal.Connect(2,Finish);
        Data->Roughness.Connect(3,Finish);
        Data->Metallic.Connect(4,Finish);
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
    if (Style == TEXT("det") && DoubleSided)
    {
        // UV1 is zero on the original practice bank. New Han River meshes
        // carry species and flexibility, independent of the collision mesh.
        auto* Motion=Custom(TEXT("Bank wind"),TEXT(
            "float bend=saturate(RoadTag.y)*(1.-.66*SnowCover);\n"
            "float2 p=frac(Pcm.xy*.00001)*6.2831853;\n"
            "float wash=sin(dot(p,float2(32.,17.))-SecondsInScene*1.31);\n"
            "float flutter=sin(dot(p,float2(198.,107.))-SecondsInScene*3.32);\n"
            "float sway=(2.1+4.2*wash+1.3*flutter)*(1.+.48*Wetness)*bend;\n"
            "return float3(.82*sway,.52*sway+1.15*bend*flutter,-.023*sway*sway);"),-1240);
        Data->WorldPositionOffset.Connect(0,Motion);
        auto* Dye=Custom(TEXT("Bank colour"),TEXT(
            "if(RoadTag.x<.5) return Tint;\n"
            "float2 ground=frac(Pcm.xy*.00001)*6.2831853;\n"
            "float patch=sin(dot(ground,float2(67.,83.)))*cos(dot(ground,float2(123.,-26.)));\n"
            "float stone=step(2.5,RoadTag.x), blade=saturate(Ribbon.y);\n"
            "float3 tint=Tint*(1.+.19*patch)*lerp(1.,.66+.37*Ribbon.x,blade);\n"
            "tint*=lerp(1.,1.-.35*Wetness-.07*stone,1.-.41*blade);\n"
            "// The source hill-cover fans bake darker roots into each blade.\n"
            "// Preserve that contact and the warm tip as the sun goes round.\n"
            "if(RoadTag.x<1.5 && blade>.5){\n"
            "    float exposed=smoothstep(.014,.095,Tint.g);\n"
            "    float foot=1.-smoothstep(.08,.44,Ribbon.x);\n"
            "    tint*=1.-.14*foot+float3(1.04,.94,.56)*(.11*exposed*(1.-NightAmount));\n"
            "}\n"
            "float frost=SnowCover*(.38*stone+.28*blade*Ribbon.x);\n"
            "return lerp(tint,float3(.64,.69,.73),saturate(frost));"),-870);
        Data->BaseColor.Connect(0,Dye);
        // Approximate the wrapped diffuse light in hill-cover.js using
        // the existing directional light. Only the thin blades use it.
        // Other double sided geometry keeps the signed mesh normal.
        M->bTangentSpaceNormal=false;
        auto* BankNormal=Custom(TEXT("Bank normal"),TEXT(
            "float3 facing=BankOutward*BankSide;\n"
            "if(RoadTag.x<.5 || RoadTag.x>=1.5 || Ribbon.y<.5) return facing;\n"
            "float wrap=lerp(.53,.35,saturate(Ribbon.x));\n"
            "return normalize(float3(facing.xy*wrap,.68+.32*abs(facing.z)));"),-470);
        Input(BankNormal,TEXT("BankOutward"),Node<UMaterialExpressionVertexNormalWS>(M,-870,-420));
        Input(BankNormal,TEXT("BankSide"),Node<UMaterialExpressionTwoSidedSign>(M,-870,-260));
        Data->Normal.Connect(0,BankNormal);
        auto* Finish=Custom(TEXT("Bank roughness"),TEXT(
            "float damp=lerp(.16,.37,step(2.5,RoadTag.x))*Wetness;\n"
            "return lerp(clamp(Dry-damp,.23,1.),.91,SnowCover);"),170);
        Finish->OutputType=CMOT_Float1;
        Input(Finish,TEXT("Dry"),Roughness);
        Data->Roughness.Connect(0,Finish);
    }
    else if (Style == TEXT("rail"))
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
        // KWP1 and the street rigs carry sRGB, the original roughness and
        // rest coordinates in cm. Keep grain on the skin or cloth through
        // animation and world shifts. The browser's people/materials.js
        // separates weave, soft grazing light, and the shadow of a seam.
        // A 180 cm walker can fill 360 pixels with all the fine bands
        // already filtered out (5 mm/px). Use the curvature of the posed
        // surface for wider folds, the warm edge of ears and fingers,
        // and protect the painted creases from a flat specular wash.
        // KWP and KGF have no guide tangents. Estimate locks in rest space
        // and fade each band before it aliases. The eye's soft sky window
        // stays on the painted iris under the animated eyelids.
        auto* Pigment=Custom(TEXT("Portrait pigment"),TEXT(
            "float kind=round(RoadTag.y);\n"
            "float3 p=float3(Ribbon,RoadTag.x)*10.f;\n"
            "float width=max(length(ddx(p)),length(ddy(p)));\n"
            "float3 c=lerp(Tint/12.92f,pow(max((Tint+.055f)/1.055f,0.f),2.4f),step(.04045f,Tint));\n"
            "float3 nrm=Outward*rsqrt(max(.0001f,dot(Outward,Outward)));\n"
            "float side=1.f-saturate(abs(dot(nrm,ToViewer)));\n"
            "float edge=side*side*sqrt(side);\n"
            "float fine=1.f-smoothstep(.12f,.62f,width);\n"
            "float medium=1.f-smoothstep(.48f,2.6f,width);\n"
            "float broad=1.f-smoothstep(4.f,22.f,width);\n"
            "float3 px=ddx(Pcm),py=ddy(Pcm);\n"
            "float bend=dot(px,ddx(nrm))+dot(py,ddy(nrm));\n"
            "bend=clamp(3.6f*bend/max(.001f,dot(px,px)+dot(py,py)),-1.f,1.f)*broad;\n"
            "float cavity=saturate(-bend);\n"
            "float gloss=SourceFinish,shine=.4f;\n"
            "float2 tilt=float2(0.f,0.f);\n"
            "if(kind==7.f){\n"
            " float nap=.14f+.24f*smoothstep(.45f,.92f,SourceFinish);\n"
            " float fold=0.f,thread=0.f;\n"
            " if(broad>0.f){\n"
            "  float2 s=float2(.044f*p.x+.029f*p.y,.091f*p.z-.013f*p.y);\n"
            "  float phase=sin(s.x+.27f*s.y)+.63f*sin(1.39f*s.y-.36f*s.x);\n"
            "  fold=broad*sin(s.y+phase)*cos(.51f*s.x-.38f*s.y);\n"
            "  if(medium>0.f){\n"
            "   float u=.56f*p.y+.77f*p.x+phase,v=p.z+.27f*p.y;\n"
            "   thread=medium*sin(2.11f*(u+v))*sin(1.62f*v);\n"
            "   thread+=fine*.78f*sin(9.6f*u)*sin(10.5f*v);\n"
            "  }\n"
            " }\n"
            " float seam=1.f-.7f*cavity+.22f*min(0.f,fold);\n"
            " c*=1.f+.105f*thread+.083f*fold+nap*edge+.045f*bend-.175f*cavity;\n"
            " gloss+=.04f*thread-.04f*fold+.08f*cavity;\n"
            " shine=(.36f-.37f*nap)*seam;\n"
            " tilt=float2(.065f*thread+.036f*fold,.067f*fold-.03f*thread);\n"
            "}else if(kind==1.f || kind==2.f){\n"
            " float lip=kind==2.f ? 1.f : 0.f;\n"
            " float pore=0.f,wave=0.f;\n"
            " if(medium>0.f){\n"
            "  wave=medium*sin(dot(p,float3(.64f,1.31f,2.22f)))*cos(dot(p,float3(-.96f,2.1f,.83f)));\n"
            "  if(fine>0.f){\n"
            "   float3 q=p*2.47f,n=frac(floor(q)*float3(.1031f,.103f,.0973f));\n"
            "   n+=dot(n,n.yzx+33.33f);\n"
            "   float3 d=frac(q)-.5f-.36f*(frac((n.xxy+n.yzz)*n.zyx)-.5f);\n"
            "   pore=fine*saturate(1.f-8.f*dot(d,d)); tilt=.17f*pore*d.yz;\n"
            "  }\n"
            " }\n"
            " float warmth=broad*sin(.081f*p.y+.13f*p.z)*cos(.118f*p.x-.033f*p.z);\n"
            " c*=1.f+float3(.035f,-.013f,-.021f)*warmth+float3(.096f,.037f,.019f)*edge-.14f*pore;\n"
            " c*=1.f+float3(.085f,.022f,.008f)*saturate(bend)*side-float3(.14f,.21f,.24f)*cavity;\n"
            " gloss=lerp(.495f,.318f,lip)+.16f*pore+.044f*wave-.035f*warmth+.07f*cavity;\n"
            " shine=(.34f+.08f*lip)*(1.f-.59f*cavity); tilt+=.022f*wave*float2(1.f,-.63f);\n"
            "}else if(kind==4.f || kind==5.f){\n"
            " float strand=0.f,locks=0.f,lobe=0.f;\n"
            " if(medium>0.f) strand=medium*sin(.93f*p.x+1.45f*p.y+.28f*sin(p.z*.52f));\n"
            " if(kind==4.f && broad>0.f){\n"
            "  float across=.117f*p.x+.138f*p.y+.91f*sin(.035f*p.z+.046f*p.x);\n"
            "  locks=.62f*broad*sin(.55f*across-.041f*p.x);\n"
            "  locks+=.38f*(1.f-smoothstep(3.f,12.f,width))*sin(1.5f*across+.021f*p.z);\n"
            "  float sky=saturate(reflect(-ToViewer,nrm).z+.16f*locks);\n"
            "  lobe=broad*sky*sky*(1.f-.65f*cavity);\n"
            " }\n"
            " c*=1.f+.06f*strand+.16f*edge+.19f*locks-.17f*cavity+.13f*lobe;\n"
            " gloss=(kind==5.f ? .72f : .47f)+.073f*strand+.081f*locks-.067f*lobe;\n"
            " tilt=float2(.072f*strand+.073f*locks,.012f*strand-.044f*locks);\n"
            " shine=(.32f+.13f*edge+.095f*lobe)*(1.f-.44f*cavity);\n"
            "}else if(kind==3.f || kind==8.f){\n"
            " gloss=kind==3.f ? .142f : .19f; shine=.57f;\n"
            " if(kind==3.f && broad>0.f){\n"
            "  float sky=smoothstep(.5f,.95f,dot(reflect(-ToViewer,nrm),float3(-.36f,.17f,.917f)));\n"
            "  float window=broad*sky*(1.f-saturate(NightAmount));\n"
            "  c+=float3(.061f,.073f,.085f)*window; shine+=.13f*window;\n"
            " }\n"
            "}\n"
            "PortraitNormal=normalize(float3(tilt,1.f));\n"
            "PortraitRough=clamp(gloss,.1f,1.f); PortraitSpec=shine;\n"
            "PortraitMetal=kind==6.f ? .79f : 0.f;\n"
            "return saturate(c);"),-1250);
        Input(Pigment,TEXT("SourceFinish"),Base,4);
        Input(Pigment,TEXT("Outward"),Node<UMaterialExpressionVertexNormalWS>(M,-850,-1420));
        Input(Pigment,TEXT("ToViewer"),Node<UMaterialExpressionCameraVectorWS>(M,-850,-1640));
        auto Pin=[&](const TCHAR* Name,ECustomMaterialOutputType Type)
        {
            auto& Extra=Pigment->AdditionalOutputs.AddDefaulted_GetRef();
            Extra.OutputName=FName(Name);
            Extra.OutputType=Type;
        };
        Pin(TEXT("PortraitNormal"),CMOT_Float3);
        Pin(TEXT("PortraitRough"),CMOT_Float1);
        Pin(TEXT("PortraitSpec"),CMOT_Float1);
        Pin(TEXT("PortraitMetal"),CMOT_Float1);
        Pigment->RebuildOutputs();
        Data->BaseColor.Connect(0,Pigment);
        Data->Normal.Connect(1,Pigment);
        Data->Roughness.Connect(2,Pigment);
        Data->Specular.Connect(3,Pigment);
        Data->Metallic.Connect(4,Pigment);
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
        // Nanite compute passes can replace derivatives with scalar zero.
        // Resolve derivatives before any per-pixel exits. A roof needs no
        // window lookup and a vertical face need not shade the roof coating.
        const FString Aspect = TEXT(
            "float3 eyeDx=ddx(Eye),eyeDy=ddy(Eye);\n"
            "float3 p=Pcm*.01; float3 g=cross(eyeDx,eyeDy); float3 n=g*rsqrt(max(1.e-10f,dot(g,g)));\n"
            "n*=1.-2.*step(0.,dot(n,Eye)); float3 way=Eye*rsqrt(max(.0001,dot(Eye,Eye)));\n"
            "bool nativeCell=RoadTag.x>=.5; bool retail=KOOP_SHOP_PASS!=0 && RoadTag.y>1.5;\n"
            "float2 xy=float2(lerp(p.x,p.y,step(abs(n.y),abs(n.x))),p.z);\n"
            "float2 q=lerp(xy/float2(2.68,3.15),Ribbon,step(.5,RoadTag.x));\n"
            "float2 qx=ddx(q),qy=ddy(q); float2 pixel=max(abs(qx)+abs(qy),.00001);\n"
            "float roof=smoothstep(.90,.998,abs(n.z));\n");
        const FString Deck = TEXT(
            "float3 wallAxis=normalize(WallNormal); FacadeNormal=wallAxis; FacadeAO=1.f; WindowGlow=0.f;\n"
            "float4 capFinish=0.;\n"
            "[branch] if(roof>0.){\n"
            " float2 r=p.xy; float texel=max(length(eyeDx.xy),length(eyeDy.xy))*.01;\n"
            " float2 lap=abs(frac(r/float2(5,2.5)+.5)-.5)*float2(5,2.5);\n"
            " float ridge=1.-smoothstep(.012,.06+.45*texel,min(lap.x,lap.y));\n"
            " float grit=sin(6.2831853*(r.x*.67+r.y*.31))*cos(6.2831853*(r.y*.72-r.x*.43));\n"
            " grit*=1.-smoothstep(.15,.68,texel);\n"
            " float flake=.041*grit-.17*ridge*(1.-smoothstep(.15,1.28,texel));\n"
            " float drain=sin(6.2831853*(.04*r.x+.07*r.y))*.55+cos(6.2831853*r.x*.13)*.45;\n"
            " drain*=1.-smoothstep(1.,5.,texel);\n"
            " float pooled=Wetness*smoothstep(.33,.88,Wetness*.64-drain*.51+.09*grit);\n"
            " float3 deck=Tint*(.83+flake+.074*drain)*(1.-.18*Wetness-.22*pooled);\n"
            " float frost=saturate(SnowCover*(.9+.12*drain));\n"
            " capFinish=float4(lerp(deck,float3(.79,.835,.894),frost),lerp(.79-.29*Wetness-.38*pooled,.94,frost));\n"
            " if(roof>=.999) return capFinish;\n"
            "}\n"
            "// Original parapet colours and the worker's separate balcony glass have no bays.\n"
            "[branch] if(RoadTag.y<-.1 && ClassCode>.92){\n"
            " bool balcony=ClassCode<.99; float rough=balcony?lerp(.12,.08,Wetness):lerp(.79,.4,Wetness);\n"
            " float3 render=Tint*(balcony?.88f:.93f); float span=max(length(eyeDx),length(eyeDy))*.01;\n"
            " [branch] if(!balcony && span<.22 && abs(n.z)<.45){\n"
            "  // Estimate concrete wear as in cementWear. The two horizontal periods repeat at a 1 km origin shift.\n"
            "  float2 lattice=xy*float2(3.072,.512); float2 phase=frac(lattice); phase*=phase*(3.-2.*phase);\n"
            "  int2 idx=int2(floor(lattice)); uint2 ix=uint2((uint)idx.x,(uint)(idx.x+1))&1023u;\n"
            "  uint2 iy=uint2((uint)idx.y,(uint)(idx.y+1)); uint4 patch=(ix.xyxy*19349663u)^(iy.xxyy*83492791u);\n"
            "  patch=(patch^(patch>>16u))*0x7feb352du; float4 sample4=(float4)((patch^(patch>>15u))&65535u)/65536.;\n"
            "  float2 blend=lerp(sample4.xz,sample4.yw,phase.x); float patina=lerp(blend.x,blend.y,phase.y);\n"
            "  float2 d=abs(frac(xy*float2(.556,1.112)+float2(.50,.8))-.5)*float2(1.8,.9);\n"
            "  float joint=(1.-smoothstep(.002,.008+span,min(d.x,d.y)))*min(1.,.012/max(.001,span));\n"
            "  float wear=(1.-smoothstep(.05,.22,span))*(1.-.6*smoothstep(.55,.68,Tint.b));\n"
            "  render*=1.+wear*(.12*(patina-.5)-.32*joint-(.14+.12*Wetness)*smoothstep(.59,.9,patina));\n"
            "  rough=saturate(rough+wear*(.14*(patina-.5)+.10*joint));\n"
            "  [branch] if(LibraryReady>.5 && span<.066){\n"
            "   // Exterior cell 6 is the plaster scan. Match the 4 px guard of the source atlas.\n"
            "   float2 tex=(float2(516.,516.)+frac(xy*.25)*248.)/1024.;\n"
            "   float2 gx=float2(lerp(eyeDx.x,eyeDx.y,step(abs(n.y),abs(n.x))),eyeDx.z)*.00060546875;\n"
            "   float2 gy=float2(lerp(eyeDy.x,eyeDy.y,step(abs(n.y),abs(n.x))),eyeDy.z)*.00060546875;\n"
            "   float2 plaster=Texture2DSampleGrad(ExteriorFinish,ExteriorFinishSampler,tex,gx,gy).rg;\n"
            "   float amount=1.-smoothstep(.022,.066,span); render*=1.+.72*(plaster.r-.502)*amount;\n"
            "   rough=lerp(rough,plaster.g,.52*amount*(1.-Wetness));\n"
            "  }\n"
            " }\n"
            " return lerp(float4(render*(1.-.13*Wetness),rough),capFinish,roof);\n"
            "}\n");
        const FString Grid = TEXT(
            "int2 ij=int2(floor(q)); int tag=max(0,(int)round(RoadTag.x)-1);\n"
            "// The two 4-bit room kinds in shop-rooms.mjs follow original bay parity.\n"
            "int trade=(max(0,(int)round(RoadTag.y)-2)>>((ij.x&1)*4))&15;\n"
            "uint key=(uint)((tag>>1)+1)*73856093u;\n"
            "uint4 h=uint4(key^((uint)ij.x*19349663u)^((uint)ij.y*83492791u),key^((uint)(-17)*83492791u),\n"
            " key^((uint)(-53)*19349663u)^((uint)(-59)*83492791u),key^((uint)ij.x*19349663u)^((uint)(ij.y+203)*83492791u));\n"
            "h=(h^(h>>16u))*0x7feb352du; float4 seed=(float4)((h^(h>>15u))&65535u)/65536.;\n"
            "float rnd=seed.x;\n"
            "bool office=(tag&1)!=0; float4 type=frac(seed.y*float4(51.4,72.84,3.52,9.72));\n"
            "int code=ClassCode>.99?-1:(int)floor(ClassCode*32.);\n"
            "int kind=code<0?1+4*(tag&1):(code>>2); int skin=code&3;\n"
            "// The original tower slot holds plain piers or metal curtain wall.\n"
            "// Additional slots between the old quantized colours carry the apartment pattern.\n"
            "int tint8=(int)round(ClassCode*255.); int low=tint8&7;\n"
            "bool estate=nativeCell && !retail && tint8>=225 && tint8<=249 && (low==1 || low==6);\n"
            "int plan=((tint8-224)>>3)*2+(low==6?1:0); int column=ij.x&3;\n"
            "bool wide=column==0 || column==3;\n"
            "if(kind==7 && skin!=3) kind=9; if(estate){kind=8; skin=3;} if(retail) kind=10;\n"
            "bool curtain=kind==9;\n"
            "// opening from x to 1-x and from y to z, recess in metres\n"
            "const float4 holes[11]={float4(.07,.16,.90,.12),float4(.21,.23,.80,.18),float4(.02,.24,.79,.16),\n"
            " float4(.12,.41,.82,.17),float4(.24,.23,.79,.20),float4(.09,.20,.84,.15),float4(.12,.24,.76,.14),\n"
            " float4(.18,.24,.92,.24),float4(.10,.26,.82,.16),float4(.025,.17,.985,.05),float4(.06,.11,.89,.12)};\n"
            "// outer frame, gap of the bars from the middle, height of the rail (0 = below the sash) and joinery: 1 sashes, 2 bars, 4 rail\n"
            "const float4 frames[11]={float4(.045,0.,0.,6.),float4(.094,0.,.64,7.),float4(.094,0.,0.,7.),float4(.094,.13,0.,3.),\n"
            " float4(.094,0.,0.,3.),float4(.045,.1667,0.,6.),float4(.094,0.,0.,7.),float4(.045,0.,0.,4.),\n"
            " float4(.094,0.,0.,3.),float4(.03,0.,0.,0.),float4(.045,0.,0.,0.)};\n"
            "float4 hole=holes[kind]; float4 make=frames[kind]; if(estate && !wide) hole.x=.27;\n"
            "float2 lo=hole.xy; float2 hi=float2(1.-hole.x,hole.z);\n"
            "float service=kind==5?4.:fmod(kind*2.+1.,5.);\n"
            "bool louvre=nativeCell && kind!=3 && kind!=4 && kind!=6 && kind<7 && ij.y>=20+(int)service &&\n"
            " fmod(ij.y-20.-service,22.+service)<.5;\n"
            "// metres along the wall and up, from the camera-relative position, exact at any distance from the origin\n"
            "float3 side=normalize(float3(-n.y,n.x,0.)+float3(.00001,0.,0.));\n"
            "float2 dx=float2(dot(eyeDx,side),eyeDx.z)*.01; float2 dy=float2(dot(eyeDy,side),eyeDy.z)*.01;\n"
            "float2 per=(dx*qx+dy*qy)/max(dx*dx+dy*dy,.0000000001);\n"
            "float2 turn=2.*step(0.,per)-1.; per=clamp(abs(per),.05,3.);\n"
            "float2 px=max(abs(dx)+abs(dy),.0001);\n"
            "// Reach in metres from shop-frames.js and facade-relief.js. Keep narrow\n"
            "// profiles off pixels too coarse to resolve them, even at a grazing angle.\n"
            "float reachSq=dot(Eye,Eye)*.0001f;\n"
            "float fineShop=(1.f-smoothstep(676.f,2116.f,reachSq))*(1.f-smoothstep(.030f,.08f,max(px.x,pixel.y*4.2f)));\n"
            "float fineWall=(1.f-smoothstep(2304.f,7056.f,reachSq))*(1.f-smoothstep(.026f,.070f,max(px.x,px.y)));\n"
            "float shopClose=retail?fineShop*saturate(ShopDetail):0.f;\n"
            "float paneClose=(retail?fineShop:fineWall)*saturate(PaneDetail);\n"
            "float sashClose=(nativeCell && !retail && ij.y<12 && ij.y>=0)?fineWall*saturate(SashDetail):0.f;\n"
            "// Ground floors use the original 4.2 m shop canvas. The chunk worker\n"
            "// compresses it under low roofs. Preserve its boundaries and orientation.\n"
            "float2 at=frac(q);\n"
            "float bayWidth=clamp(1./per.x,1.2,40.);\n"
            "float2 storefront=float2((turn.x>0.?1.-at.x:at.x)*bayWidth,at.y*4.2);\n"
            "float oddBay=(float)(ij.x&1),along=lerp(bayWidth-storefront.x,storefront.x,oddBay);\n"
            "float4 choice=0.,fitting=0.;\n"
            "float hR=0.,wellWidth=0.,wellHeight=0.,wallTo=0.;\n"
            "bool lobby=false,stair=false,well=false,folding=false,closed=false;\n"
            "float dusk=smoothstep(.20,.92,NightAmount); dusk*=dusk;\n"
            "[branch] if(retail){\n"
            " uint byBay=key^((uint)ij.x*19349663u);\n"
            " uint4 shops=byBay^(uint4(7u,13u,19u,31u)*83492791u);\n"
            " shops=(shops^(shops>>16u))*0x7feb352du; choice=(float4)((shops^(shops>>15u))&65535u)/65536.;\n"
            " uint4 fitted=byBay^(uint4(29u,83u,89u,97u)*83492791u);\n"
            " fitted=(fitted^(fitted>>16u))*0x7feb352du; fitting=(float4)((fitted^(fitted>>15u))&65535u)/65536.;\n"
            " uint street=key^((uint)(-23)*19349663u)^(37u*83492791u); street=(street^(street>>16u))*0x7feb352du;\n"
            " hR=frac((float)((street^(street>>15u))&65535u)/65536.+ij.x*.618034);\n"
            " lobby=trade==0 && hR>=.72;\n"
            " stair=lobby && hR>=.80 && 1./per.y>4.1;\n"
            " bool leaf=fitting.w<=.45;\n"
            " wellWidth=leaf?.95f:1.3f; wellHeight=leaf?2.12f:2.42f;\n"
            " wallTo=bayWidth<3.8?bayWidth:2.4f; well=stair && along<wallTo;\n"
            " folding=bayWidth>=3.65 && fitting.y<.30 && !stair;\n"
            " // shuttered() in shop-frames.js. A registered all-night shop never closes.\n"
            " float shutShare=.22-.17*smoothstep(.80,.92,RetailRate);\n"
            " closed=trade!=14 && !well && (NightAmount>.85?(fitting.x<=shutShare || rnd>RetailRate*(.26+.74*dusk)):fitting.x<=.05);\n"
            " bool door=!stair && along>=.325 && along<=1.275;\n"
            " float skirt=door?.026f:folding?.065f:.295f;\n"
            " lo=float2(.203/bayWidth,skirt/4.2);\n"
            " hi=float2(1.-lo.x,2.99/4.2);\n"
            " if(stair){\n"
            "  // Match stairOf, including narrow fronts where the stair takes the entire bay.\n"
            "  float a=well?.325f:wallTo, b=well?.325+wellWidth:bayWidth-.203;\n"
            "  bool reverse=(turn.x>0.)==(oddBay>.5);\n"
            "  lo.x=(reverse?bayWidth-b:a)/bayWidth; hi.x=(reverse?bayWidth-a:b)/bayWidth;\n"
            "  if(well){lo.y=.02/4.2;hi.y=wellHeight/4.2;}\n"
            " }\n"
            "}\n"
            "float facing=step(abs(n.z),.45)*step(-.1,RoadTag.y)*(louvre||closed?0.f:1.f);\n"
            "float2 lod=smoothstep(.27,1.23,pixel);\n"
            "float filtered=max(lod.x,lod.y); float2 meanPane=hi-lo;\n"
            "float2 rim=min(at-lo,hi-at)/per;\n"
            "// shop-frames.js boardCode and boardParts. The face is behind the actual\n"
            "// KSG lettering. Never infer a word or a previous tenant from an empty box.\n"
            "float boardKind=-1.f,boardLamp=0.f,boardSeed=0.f,boardReach=0.f;\n"
            "float boardPad=max(.12f,bayWidth*.026f),boardSpan=max(.10f,bayWidth-2.f*boardPad);\n"
            "float2 boardAt=storefront-float2(boardPad,3.22f);\n"
            "float2 boardGap=min(boardAt,float2(boardSpan,.84f)-boardAt);\n"
            "float2 boardAA=max(float2(px.x,pixel.y*4.2f),.0008f);\n"
            "float boardCover=saturate(.5f+min(boardGap.x/boardAA.x,boardGap.y/boardAA.y));\n"
            "[branch] if(shopClose>0.f && !lobby && storefront.y>2.92f){\n"
            " uint4 selectBoard=key^((uint)ij.x*19349663u)^(uint4(47u,53u,59u,61u)*83492791u);\n"
            " selectBoard=(selectBoard^(selectBoard>>16u))*0x7feb352du;\n"
            " float4 profile=(float4)((selectBoard^(selectBoard>>15u))&65535u)/65536.f;\n"
            " boardKind=choice.z>=.88f?3.f:profile.z<.50f?0.f:profile.z<.72f?1.f:profile.z<.88f?2.f:3.f;\n"
            " boardLamp=(choice.z>=.88f || boardSpan+.06f<1.8f || profile.x>=.45f)?0.f:profile.x<.22f?1.f:2.f;\n"
            " boardSeed=floor(profile.w*250.f);\n"
            " boardReach=.10f+.08f*profile.y;\n"
            "}\n"
            "float2 cover=saturate(rim/px+.5); float opening=cover.x*cover.y*facing;\n");
        // UV and joinery for one exact hit, shared by colour, light, normal and shelter.
        const FString Recess = TEXT(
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
            "float handle=0.,transom=0.,seal=0.,vinyl=0.,poster=0.; float3 paperTint=0.;\n"
            "float profileShade=1.f,profileEdge=0.f,trackShade=1.f; float2 profileSlope=0.f;\n"
            "[branch] if(retail && opening>0.){\n"
            " // Refine the existing shop pane. Match bayBars and the shop shader's 4.2 m reference height.\n"
            " float shopX=(turn.x>0.?1.-f.x:f.x)*bayWidth; float shopY=f.y*4.2;\n"
            " float odd=(float)(ij.x&1); float doorX=lerp(bayWidth-1.275,.325,odd);\n"
            " float leafX=shopX-doorX; float door=step(0.,leafX)*step(leafX,.95);\n"
            " float jambGap=abs(abs(leafX-.475)-.455);\n"
            " float centre=abs(shopX-(bayWidth-1.05)*.5-odd*1.05);\n"
            " float stile=saturate((.020-jambGap)/px.x+.5)*min(1.,.040/px.x);\n"
            " float split=step(3.65,bayWidth)*saturate((.024-centre)/px.x+.5)*min(1.,.048/px.x);\n"
            " float py=pixel.y*4.2; float barY=abs(shopY-lerp(2.355,2.09,door));\n"
            " transom=saturate((.030-barY)/py+.5)*min(1.,.060/py);\n"
            " handle=saturate((.0135-abs(leafX-.132))/px.x+.5)*min(1.,.027/px.x)*saturate((.34-abs(shopY-1.09))/py+.5);\n"
            " [branch] if(shopClose>0.f && !stair){\n"
            "  // Project the 45 mm posts and 55 mm transom toward the observer.\n"
            "  // Separate the brushed front from the darker return at glancing angles.\n"
            "  float3 stiles=float3(leafX-.02f,leafX-.93f,shopX-(bayWidth-1.05f)*.5f-odd*1.05f);\n"
            "  float4 signedBar=float4(stiles,shopY-lerp(2.355f,2.09f,door));\n"
            "  float2 toFace=clamp(float2(turn.x*slope.x,-slope.y*per.y*4.2f),-3.f,3.f);\n"
            "  float4 lift=toFace.xxxy*float4(.050f,.050f,.045f,.055f);\n"
            "  float4 profileWidth=float4(.020f,.020f,.025f,.030f);\n"
            "  float4 aa=float4(px.xxx,py);\n"
            "  float4 gap=abs(signedBar+lift)-profileWidth;\n"
            "  float4 extent=abs(signedBar+.5f*lift)-(.5f*abs(lift)+profileWidth);\n"
            "  float4 fit=step(float4(0.f,0.f,3.65f,0.f),bayWidth);\n"
            "  float4 coverage=saturate(.5f-extent/aa)*fit*min(1.f,(2.f*profileWidth+abs(lift))/aa);\n"
            "  float4 faces=saturate(.5f-gap/aa)*fit*min(1.f,2.f*profileWidth/aa);\n"
            "  float barBody=max(max(coverage.x,coverage.y),max(coverage.z,coverage.w));\n"
            "  float barFace=max(max(faces.x,faces.y),max(faces.z,faces.w));\n"
            "  float4 polish=saturate(.5f+(.005f-abs(gap+.005f))/aa)*fit*min(1.f,.010f/aa);\n"
            "  float ridge=max(max(polish.x,polish.y),polish.z);\n"
            "  float4 outside=abs(signedBar)-profileWidth;\n"
            "  float rubber=min(min(outside.x,outside.y),min(outside.z+1.f-fit.z,outside.w));\n"
            "  float strip=saturate(.5f+(.009f-rubber)/max(px.x,py))*min(1.f,.009f/max(px.x,py));\n"
            "  float perimeter=saturate(.5f+(.038f-abs(shopY-2.96f))/py)*min(1.f,.076f/py);\n"
            "  joinery=max(joinery,max(barBody,perimeter)*shopClose);\n"
            "  profileShade=1.f-.58f*shopClose*saturate(barBody-barFace);\n"
            "  profileEdge=shopClose*max(ridge,polish.w);\n"
            "  trackShade=1.f-.56f*shopClose*strip;\n"
            "  float bevel=dot(sign(signedBar.xyz+lift.xyz),polish.xyz);\n"
            "  profileSlope=shopClose*float2(-.24f*bevel,.25f*polish.w*sign(signedBar.w+lift.w));\n"
            " }\n"
            " // The paired aluminium leaves and their central seal match windowParts.\n"
            " if(folding && door<.5){\n"
            "  float paneWidth=bayWidth-1.50;\n"
            "  float leaves=max(2.,2.*floor(paneWidth/1.4+.5));\n"
            "  float pitch=paneWidth/leaves;\n"
            "  float fromSide=lerp(shopX,bayWidth-shopX,odd)-.205;\n"
            "  float seam=(.5-abs(frac(fromSide/pitch)-.5))*pitch;\n"
            "  float fold=saturate((.05-seam)/px.x+.5)*min(1.,.1/px.x);\n"
            "  float topLeaf=saturate((.0675-abs(shopY-2.3175))/py+.5)*min(1.,.135/py);\n"
            "  float kick=saturate((.345-shopY)/py+.5);\n"
            "  float inside=step(0.,fromSide)*step(fromSide,paneWidth);\n"
            "  split=max(split,inside*max(max(topLeaf,kick),fold*step(shopY,2.25)));\n"
            "  seal=inside*saturate((.006-seam)/px.x+.5)*min(1.,.012/px.x)*step(shopY,2.25);\n"
            "  // The short pull on the second folding leaf and the inset kick plate.\n"
            "  float pullX=shopX-lerp(.205f,1.295f,odd)-pitch-.027f;\n"
            "  float pull=saturate((.009f-abs(pullX))/px.x+.5f)*min(1.f,.018f/px.x)*saturate((.080f-abs(shopY-1.06f))/py+.5f);\n"
            "  handle=max(handle,pull*shopClose);\n"
            "  profileShade*=1.f-.28f*shopClose*inside*step(.065f,shopY)*step(shopY,.235f);\n"
            "  profileEdge=max(profileEdge,shopClose*saturate((.006f-abs(seam-.044f))/px.x+.5f)*min(1.f,.012f/px.x)*inside*step(shopY,2.25f));\n"
            " }\n"
            " if(stair){\n"
            "  handle*=well && fitting.w<=.45?1.f:0.f;\n"
            "  stile=0.;split=0.;if(well)transom=0.;\n"
            " }\n"
            " float sideStrip=step(1.30,lerp(bayWidth-shopX,shopX,odd));\n"
            " float stripe=saturate((.019-abs(shopY-1.125))/py+.5)*min(1.,.038/py);\n"
            " vinyl=well?0.f:.50*door*stripe;\n"
            " if(!lobby){\n"
            "  uint signFilm=key^((uint)ij.x*19349663u)^(43u*83492791u);\n"
            "  signFilm=(signFilm^(signFilm>>16u))*0x7feb352du;\n"
            "  float coverKind=frac(7.13*(float)((signFilm^(signFilm>>15u))&65535u)/65536.);\n"
            "  float edgeY=coverKind>.24?.97f:.62f;\n"
            "  vinyl=max(vinyl,step(.66,choice.y)*.46*saturate((.045-abs(shopY-1.101))/py+.5)*min(1.,.09/py));\n"
            "  if(coverKind<.36)vinyl=max(vinyl,sideStrip*saturate((edgeY-shopY)/py+.5)*(coverKind<.12?.86f:.55f));\n"
            " // The original A2 window sheets, including the plain picture and\n"
            " // coloured header, have no readable words. Leave the door clear.\n"
            " float gx=lerp(shopX,bayWidth-shopX,odd);\n"
            " float hV=(float)((signFilm^(signFilm>>15u))&65535u)/65536.;\n"
            " bool market=trade==3 || trade==14;\n"
            " if((market || hV<.38) && trade!=15 && max(px.x,py)<.11){\n"
            "  float range=market || bayWidth<3.65?bayWidth-1.4:(bayWidth-1.05)*.5-.06;\n"
            "  float count=floor((range-.29)/.47); if(!market)count=min(count,floor(1.+hV*7.));\n"
            "  float i=floor((gx-.29)/.47);\n"
            "  if(i>=0. && i<count){\n"
            "   uint sheet=key^((uint)(ij.x*4+(int)i)*19349663u)^(47u*83492791u);\n"
            "   sheet=(sheet^(sheet>>16u))*0x7feb352du; float hs=(float)((sheet^(sheet>>15u))&65535u)/65536.;\n"
            "   float2 note=float2(gx-.29-(i+.5)*.47,shopY-1.34-.03*(hs-.5));\n"
            "   float2 coverPaper=saturate((float2(.205,.292)-abs(note))/float2(px.x,py)+.5);\n"
            "   poster=coverPaper.x*coverPaper.y*(1.-smoothstep(.05,.11,max(px.x,py)));\n"
            "   float3 hue=hs<.3?float3(.50,.36,.06):hs<.55?float3(.33,.063,.046):hs<.78?float3(.16,.136,.21):float3(.03,.13,.30);\n"
            "   bool meals=trade==1 || trade==2 || trade==9 || trade==12 || market;\n"
            "   float2 grid=float2(.35,.23)/(hs<.3 || !meals?float2(1.,1.):hs<.65?float2(2.,2.):float2(3.,2.));\n"
            "   float2 nearPic=float2(note.x+.175,note.y+.08);\n"
            "   float2 paper=frac(nearPic/grid)-.5;\n"
            "   float aa=max(px.x,py);\n"
            "   float image=saturate((.175-abs(note.x))/px.x+.5)*saturate((.115-abs(note.y-.035))/py+.5);\n"
            "   float dish=1.-smoothstep(.34,.42+aa/grid.y,length(paper));\n"
            "   float tint=frac(hs*17.+floor(nearPic.x/grid.x)*.31+floor(nearPic.y/grid.y)*.52);\n"
            "   float3 photo=meals?lerp(hue*.34,lerp(float3(.71,.49,.29),float3(.33,.148,.071),tint),dish):lerp(hue,hue*.38+.11,step(.0,paper.y+.25*paper.x));\n"
            "   float lines=(1.-smoothstep(.004,.015,py))*step(.17,frac(nearPic.y*47.))*step(abs(note.x),.166)*step(abs(note.y+.18),.068);\n"
            "   paperTint=lerp(float3(.60,.585,.54),hue,saturate((note.y-.18)/py+.5))*(1.-.42*lines);\n"
            "   paperTint=lerp(paperTint,photo,image);\n"
            "   if(market){\n"
            "    float sticker=length(note-float2(hs<.5?.07f:-.07f,-.04));\n"
            "    float rim=1.-smoothstep(.105-aa,.105+aa,sticker);\n"
            "    float fill=1.-smoothstep(.085-aa,.085+aa,sticker);\n"
            "    paperTint=lerp(paperTint,lerp(float3(.56,.05,.04),float3(.74,.64,.08),fill),rim);\n"
            "   }\n"
            "  }\n"
            " }\n"
            " }\n"
            " joinery=max(joinery,max(max(stile,split),max(handle,transom)));\n"
            "}\n"
            "float sash=(float)(parts&1); float behind=sash*saturate(((.5-f.x)*turn.x-make.y)/per.x/px.x+.5);\n"
            "[branch] if(sashClose>0.f && sashes && opening>0.f && reveal<1.f){\n"
            " // jSash from facade-relief.js. The back sash is 55 mm behind the\n"
            " // outer track, the sliding one 20 mm. The smaller transom is fixed.\n"
            " float2 span=(hi-lo)/per,paneAt=(f-lo)/per;\n"
            " float F=min(.04f,.10f*min(span.x,span.y)),h=.026f;\n"
            " float crossY=(level-lo.y)/per.y;\n"
            " float startY=cross1>0.f && crossY<span.y*.5f?crossY+h:F;\n"
            " float endY=cross1>0.f && crossY>=span.y*.5f?crossY-h:span.y-F;\n"
            " float left=(.5f-make.y-lo.x)/per.x;\n"
            " bool triple=make.y>0.f;\n"
            " float right=triple?span.x-left:span.x-F-h;\n"
            " float2 sl=clamp(slope,-2.5f,2.5f);\n"
            " float2 innerAt=paneAt+.055f*sl;\n"
            " float2 slidingAt=paneAt+.020f*sl;\n"
            " float innerGap=min(innerAt.x-F,left+h-innerAt.x);\n"
            " if(triple)innerGap=max(innerGap,min(innerAt.x-right+h,span.x-F-innerAt.x));\n"
            " float2 dA=float2(innerGap,min(innerAt.y-startY,endY-innerAt.y));\n"
            " float2 dB=float2(min(slidingAt.x-left+h,right+h-slidingAt.x),min(slidingAt.y-startY,endY-slidingAt.y));\n"
            " float4 d=float4(dA,dB),aa=px.xyxy;\n"
            " float4 outerMask=saturate(d/aa+.5f),clearMask=saturate((d-float4(.052f,.060f,.052f,.060f))/aa+.5f);\n"
            " float outer=outerMask.z*outerMask.w;\n"
            " float rear=(outerMask.x*outerMask.y-clearMask.x*clearMask.y)*(1.f-outer);\n"
            " float slider=outer-clearMask.z*clearMask.w;\n"
            " float railGap=min(edge.x,edge.y)-F;\n"
            " if(cross1>0.f) railGap=min(railGap,abs(paneAt.y-crossY)-h);\n"
            " float size=max(px.x,px.y);\n"
            " float rimCover=saturate(.5f-railGap/size);\n"
            " float channel=saturate((.007f-railGap)/size+.5f)-rimCover;\n"
            " float casing=saturate(rimCover+channel*.90f);\n"
            " // Sash overlap blocks the rear rail. Keep the screen on the outer\n"
            " // side only, with the same bay selector as the original window.\n"
            " joinery=lerp(joinery,lerp(saturate(rear+slider),1.f,casing),sashClose);\n"
            " behind=lerp(behind,saturate((left-h+.012f-paneAt.x)/px.x+.5f)*step(startY,paneAt.y)*step(paneAt.y,endY),sashClose);\n"
            " float trail=left-h-paneAt.x;\n"
            " if(triple) trail=max(trail,paneAt.x-right-h);\n"
            " float shadow=.50f*saturate(trail/px.x+.5f)*(1.f-smoothstep(0.f,.09f,trail));\n"
            " trackShade=1.f-sashClose*shadow;\n"
            " profileShade=1.f-sashClose*saturate((.38f*rear+.14f*slider)*(1.f-casing)+.78f*channel);\n"
            " float2 shoulder=min(paneAt,span-paneAt)-F;\n"
            " float2 chamfer=saturate((.005f-abs(shoulder+.006f))/px+.5f)*min(1.f,.010f/px);\n"
            " profileEdge=sashClose*max(chamfer.x,chamfer.y);\n"
            " profileSlope=.21f*sashClose*sign(paneAt-span*.5f)*chamfer*turn;\n"
            "}\n"
            "float groove=(1.-smoothstep(.004,.006+px.x,abs(min(edge.x,edge.y)-.042)))*min(1.,.012/px.x)*sash;\n"
            "float glazing=opening*(1.-reveal)*(1.-joinery);\n"
            "// shop.1.1.glsl assigns a slightly different plane to each pane and\n"
            "// transom. Use the real door and post lines for both light and normals.\n"
            "float2 paneTilt=(seed.xw-.5f)*.011f+(f-.5f)*.006f;\n"
            "float2 shopPoint=float2((turn.x>0.f?1.f-f.x:f.x)*bayWidth,f.y*4.2f);\n"
            "float doorPane=0.f;\n"
            "[branch] if(retail && paneClose>0.f && opening>0.f){\n"
            " float x0=lerp(bayWidth-1.275f,.325f,oddBay);\n"
            " doorPane=step(x0,shopPoint.x)*step(shopPoint.x,x0+.95f);\n"
            " float middle=(bayWidth-1.05f)*.5f+oddBay*1.05f;\n"
            " float section=doorPane>.5f?2.f:step(3.65f,bayWidth)*step(middle,shopPoint.x);\n"
            " if(shopPoint.y>lerp(2.355f,2.09f,doorPane))section+=3.f;\n"
            " paneTilt=(frac(choice.xw*float2(31.,37.)+section*float2(.318,.731))-.5f)*float2(.034,.022)+(f-.5f)*.014f;\n"
            "}\n"
            "// Integrate repeated openings over the pixel independently on each axis.\n"
            "// Averaging both at a glancing angle erased floors that were still resolved.\n"
            "float2 coverA=at-.5*pixel,coverB=at+.5*pixel;\n"
            "float2 paneArea=(floor(coverB)-floor(coverA))*meanPane;\n"
            "paneArea+=clamp(frac(coverB)-lo,0.,meanPane)-clamp(frac(coverA)-lo,0.,meanPane);\n"
            "float2 paneCov=lerp(saturate(paneArea/pixel),meanPane,smoothstep(1.1,2.2,pixel));\n"
            "float projectedPane=paneCov.x*paneCov.y*facing;\n"
            "float glass=lerp(glazing,projectedPane*.86,filtered);\n"
            "float head=(1.-smoothstep(.02,.34,(hi.y-f.y)/per.y))*step(.002,depth);\n"
            "float open=1.-smoothstep(.06,.24,max(pixel.x,pixel.y));\n");
        const FString Room = TEXT(
            "// Same per-bay samples as the source wall. Furnishings are illustrative.\n"
            "float3 fabric=float3(.46,.46,.43),interior=.52; float blind=0.,net=0.,frosted=0.;\n"
            "float display=0.,film=0.;\n"
            "[branch] if(glazing>0. && open>0.){\n"
            "[branch] if(well){\n"
            " // shop.1.1.glsl stair flight. One ray against the slope, then\n"
            " // resolve either the horizontal tread or the face of its riser.\n"
            " float s0=turn.x*slope.x*(oddBay*2.-1.),s1=-slope.y;\n"
            " float cw=wellWidth+.24,q0=along-.205,y0=max(0.,f.y*4.2-.02);\n"
            " float dWall=(s0>0.?q0:cw-q0)/max(abs(s0),.0001),dTop=99.,dStep=99.,tread=0.,nose=0.;\n"
            " float aa=max(px.x,px.y);\n"
            " if(s1>-.62){\n"
            "  float plane=(y0+.29375)/(.625+s1),rise=max(floor((plane-.75)/.28),-1.)+1.;\n"
            "  dStep=.75+rise*.28;\n"
            "  if(y0-dStep*s1<=rise*.175){\n"
            "   float edge=dStep;dStep=(y0-rise*.175)/max(s1,.0001);tread=1.;\n"
            "   nose=step(.5,rise)*(1.-smoothstep(.055,.062+aa,dStep-edge+.28));\n"
            "  }\n"
            " }\n"
            " if(s1<0.){\n"
            "  dTop=(2.62-y0)/max(-s1,.0001);\n"
            "  if(dTop>1.1)dTop=s1<-.63?(1.9325-y0)/max(.001,-s1-.625):99.f;\n"
            " }\n"
            " float depthHit=max(0.,min(min(dWall,dTop),min(dStep,3.83)));\n"
            " float hx=q0-depthHit*s0,hy=y0-depthHit*s1,riseAt=hy-max(0.,depthHit-.75)*.625;\n"
            " float3 paint=lerp(float3(.60,.58,.52),float3(.54,.58,.55),step(.5,choice.y));\n"
            " float3 dado=choice.x<.4?float3(.24,.33,.29):choice.x<.7?float3(.40,.35,.27):float3(.36,.38,.40);\n"
            " float3 stairPaint=lerp(dado,paint,smoothstep(-.01-aa,.01+aa,riseAt-1.12))*(.55+.45*smoothstep(.08,.10+aa,riseAt));\n"
            " if(depthHit==dWall){\n"
            "  float handrail=smoothstep(.55,.70,depthHit)*saturate((.021-abs(riseAt-.88))/aa+.5)*min(1.,.042/aa);\n"
            "  stairPaint=lerp(stairPaint,float3(.62,.64,.66),handrail)*.86;\n"
            " }else if(depthHit==dTop){\n"
            "  stairPaint=paint*.72+2.2*saturate((.055-abs(hx-cw*.5))/aa+.5)*step(.35,depthHit)*step(depthHit,1.05);\n"
            " }else if(depthHit==dStep){\n"
            "  stairPaint=lerp(float3(.40,.39,.365)*lerp(.62,1.,tread),float3(.13,.11,.075),nose*.85);\n"
            "  stairPaint*=.72+.28*smoothstep(.0,.16,min(hx,cw-hx));\n"
            " }\n"
            " stairPaint*=.42+.58*(1.-smoothstep(1.,3.9,depthHit))+.22*(1.-NightAmount)*(1.-smoothstep(.0,1.1,depthHit));\n"
            " interior=lerp(stairPaint,float3(.27,.265,.25),smoothstep(.05,.16,aa));\n"
            " display=open;\n"
            "}else if(retail && LibraryReady>.5){\n"
            " // Room choices from the original sign planner. Unknown tenants use the estimated mix.\n"
            " bool odd=(ij.x&1)!=0; int picture=trade-1;\n"
            " if(stair) hR=frac(hR-(oddBay*2.-1.)*turn.x*.618034);\n"
            " if(trade==0) picture=hR<.17?8:hR<.29?0:hR<.39?9:hR<.45?2:hR<.51?6:hR<.55?4:hR<.60?7:hR<.65?10:hR<.69?11:hR<.72?5:hR<.84?13:14;\n"
            " else if(trade==14) picture=2;\n"
            " else if(trade==9) picture=odd?1:8;\n"
            " else if(trade==8 || trade==15) picture=odd?13:7;\n"
            " else if(trade==11) picture=odd?10:7;\n"
            " // Trace a finite shop behind the pane. The sides, floor and soffit stop the ray before the display.\n"
            " // The shelf behind the door shares the same vertical datum as the display beyond the plinth.\n"
            " float2 size=float2(1./per.x,3.08); float2 uv=float2(turn.x>0.?1.-f.x:f.x,f.y*(4.2/3.08));\n"
            " float2 ray=float2(-turn.x*slope.x,slope.y); float2 vectorUV=ray/size;\n"
            " float2 span=lerp(uv,1.-uv,step(0.,ray))/max(abs(vectorUV),.0001);\n"
            " float back=clamp(.43*size.x,1.25,2.48); float travel=min(back,min(span.x,span.y));\n"
            " float2 hit=saturate(uv+vectorUV*travel); float footprint=max(px.x,px.y);\n"
            " float closeUp=1.-smoothstep(.036,.115,footprint); float wallHit=closeUp*(1.-smoothstep(back-.14,back,travel));\n"
            " float sideHit=wallHit*(1.-smoothstep(-.08,.08,span.x-span.y));\n"
            " float floorHit=(wallHit-sideHit)*step(ray.y,0.); float ceiling=wallHit-sideHit-floorHit;\n"
            " // Flip Y at import. Sample only the 276 x 148 picture inside each 288 x 160 padded cell.\n"
            " float2 portrait=(uv-.5)*float2(.751+.116*choice.x,.848+.056*choice.z)+.5;\n"
            " portrait+=clamp(vectorUV*.65,float2(-.18,-.12),float2(.18,.12))*4.*portrait*(1.-portrait);\n"
            " float2 local=lerp(saturate(portrait),clamp(hit,.035,.965),closeUp*.84); if(odd) local.x=1.-local.x;\n"
            " float2 tile=float2(picture%3,4-picture/3); float2 dimensions=float2(864.,800.);\n"
            " float2 coord=(tile*float2(288.,160.)+6.5+local*float2(275.,147.))/dimensions;\n"
            " float2 scale=float2(275.*turn.x*(odd?1.f:-1.f),147.*(4.2/3.08))/dimensions;\n"
            " float2 guard=5./dimensions; float2 gx=clamp(qx*scale,-guard,guard); float2 gy=clamp(qy*scale,-guard,guard);\n"
            " float3 displayRGB=Texture2DSampleGrad(ShopRooms,ShopRoomsSampler,coord,gx,gy).rgb;\n"
            " float3 plaster=lerp(float3(.127,.12,.116),float3(.32,.29,.25),choice.w);\n"
            " float2 gap=abs(frac(float2(hit.x*size.x,travel)/.6+.5)-.5)*.6;\n"
            " float grout=(1.-smoothstep(.003,.01+footprint,min(gap.x,gap.y)))*min(1.,.012/footprint);\n"
            " float3 tiles=plaster*(.46-.22*grout+.19*saturate(travel))*(1.+(1.-NightAmount)*(2.4-2.1*smoothstep(.1,1.7,travel)));\n"
            " float3 lining=plaster*(.44+.34*hit.y)*(.29+.71*smoothstep(.03,.06,hit.y));\n"
            " lining*=.74+.26*smoothstep(.07,.73,travel);\n"
            " lining*=1.-.26*(1.-smoothstep(.015,.09,abs(hit.y-.315)));\n"
            " float strip=saturate((.065-abs(travel-.88))/footprint+.5)*smoothstep(.18,.34,min(hit.x,1.-hit.x)*size.x);\n"
            " float3 lid=plaster*.69+float3(1.,.87,.69)*strip;\n"
            " interior=displayRGB*(1.-wallHit)+lining*sideHit+tiles*floorHit+lid*ceiling;\n"
            " float3 paint=lerp(float3(1.06,.97,.86),float3(.86,.96,1.04),choice.z)*(.84+.30*choice.y);\n"
            " interior*=paint*(.69+.37*choice.x)*(.66+.34*smoothstep(.0,.36,travel));\n"
            " // The jambs, ceiling lip and window seat shelter the shelves from\n"
            " // street light. Keep the display readable under both exposure presets.\n"
            " [branch] if(paneClose>0.f){\n"
            "  float width=min(shopPoint.x,bayWidth-shopPoint.x);\n"
            "  float skirt=lerp(folding?.065f:.295f,.026f,doorPane);\n"
            "  float rimLight=(.54f+.46f*smoothstep(.20f,.55f,width))*(.47f+.53f*smoothstep(.04f,.86f,shopPoint.y-skirt));\n"
            "  rimLight*=1.f-.56f*smoothstep(2.34f,3.04f,shopPoint.y);\n"
            "  float angle=1.f-saturate(-dot(way,n)); angle*=angle;\n"
            "  float transmission=(1.f-.68f*angle*angle)*rimLight;\n"
            "  float hot=smoothstep(.17f,.72f,dot(interior,float3(.30,.59,.11)));\n"
            "  interior*=lerp(1.f,transmission*(1.f-.26f*hot*NightAmount),paneClose);\n"
            " }\n"
            " film=closeUp*(.46*(1.-smoothstep(.0,.09,uv.y))+.14*Wetness*smoothstep(.22,.89,uv.y));\n"
            " display=open;\n"
            "}else{\n"
            "uint2 mixKey=uint2(key^((uint)ij.x*19349663u)^((uint)(ij.y-83)*83492791u),\n"
            " key^((uint)(-71)*19349663u)^((uint)ij.y*83492791u));\n"
            "mixKey=(mixKey^(mixKey>>16u))*0x7feb352du;\n"
            "float2 pick=(float2)((mixKey^(mixKey>>15u))&65535u)/65536.;\n"
            "float cloth=frac(pick.x*7.31+seed.w*3.7); float y=saturate((f.y-lo.y)/(hi.y-lo.y));\n"
            "float2 view=slope*per; float innerY=y+.071*view.y/(hi.y-lo.y);\n"
            "float drop=lerp(.86,.25,frac(cloth*1.67)); float fold=max(.004,px.y*per.y/(hi.y-lo.y));\n"
            "blind=step(cloth,curtain?.30f:office?.61f:.34f)*smoothstep(drop-fold,drop+fold,innerY)*(retail?0.:1.);\n"
            "net=behind*step(pick.x,.78);\n"
            "float slats=(1.-smoothstep(.15,.50,fold*23.))*step(.82,frac(innerY*23.));\n"
            "float hem=(1.-smoothstep(.005,.017+fold,abs(innerY-drop)))*min(1.,.02/fold);\n"
            "float dye=frac(pick.y*7.31);\n"
            "fabric=office?(dye<.36?float3(.62,.62,.59):dye<.62?float3(.56,.50,.40):dye<.84?float3(.36,.38,.39):float3(.13,.18,.23)):\n"
            " lerp(float3(.34,.37,.37),float3(.61,.55,.46),frac(seed.w*5.3));\n"
            "fabric*=1.-.24*slats*(office?step(frac(pick.y*13.7),.45):1.)-.48*hem;\n"
            "// In homes a drape or diffusing film may sit just behind the pane.\n"
            "if(!office && !retail && (kind==1 || kind==3 || kind==4) && cloth>.34 && cloth<.80){\n"
            " float part=frac(cloth*17.3); float x=f.x+.05*view.x;\n"
            " if(cloth<.56){\n"
            "  float gap=(.5-lo.x)*.75*part*smoothstep(.2,.4,part);\n"
            "  blind=smoothstep(gap-pixel.x,gap+.006+pixel.x,abs(x-.5));\n"
            "  float pleat=sin(x*155.+3.*sin(x*21.+seed.w*9.))*(1.-smoothstep(.012,.05,pixel.x));\n"
            "  fabric=lerp(float3(.57,.56,.53),float3(.31,.33,.35),part)*(1.+.16*pleat);\n"
            " }else{\n"
            "  frosted=part<.62?1.:1.-smoothstep(.5-fold,.5+fold,y); blind=frosted;\n"
            "  fabric=lerp(float3(.30,.345,.335),float3(.40,.425,.42),seed.w);\n"
            " }\n"
            "}\n"
            "// a room behind the glass: the ray ends on the back wall, a side wall, the floor or the ceiling\n"
            "float top=max(.95,hi.y+.01); float2 cell=f; float2 span=lerp(cell,float2(1.,top)-cell,step(0.,view))/max(abs(view),.0001);\n"
            "float back=retail?clamp(.43/per.x,1.25,2.48):3.+2.2*seed.w; float end=min(back,min(span.x,span.y)); float2 hit=saturate(cell+view*end);\n"
            "float far=end/back; bool ceiling=span.y<=end && view.y>0.; bool ground=span.y<=end && view.y<=0.;\n"
            "float3 lampAt=float3(hit.x-.35-.3*seed.w,(hit.y-top)*.9,(far-.42)*1.3);\n"
            "float pool=1.2/(1.+5.*dot(lampAt,lampAt)); float bulb=ceiling?1.-smoothstep(.10,.13,max(abs(lampAt.x),abs(lampAt.z))):0.;\n"
            "if(ceiling && office && pick.y<.40){\n"
            " // A tenant fits the same square panels or tubes across one floor.\n"
            " float2 lightUV=float2(hit.x,(end*.52+pick.y*9.)); float2 lamp=pick.y<.14?float2(.10,.09):float2(.34,.06);\n"
            " float2 blur=.012+float2(pixel.x+pixel.y*abs(view.x),pixel.y*.52)/max(.08,view.y);\n"
            " float2 box=saturate((lamp-abs(frac(lightUV)-.5))/blur+.5)*min(1.,2.*lamp/blur);\n"
            " bulb=box.x*box.y;\n"
            "}\n"
            "interior=(ground?float3(.40,.30,.21):ceiling?float3(.84,.83,.80):lerp(float3(.82,.79,.72),float3(.66,.71,.72),step(.5,frac(rnd*9.7))))\n"
            " *(span.x<=end&&!ground&&!ceiling?.80:1.)*pool+2.*bulb;\n"
            "// Adapt wall.1.1's estimated chair and monitor silhouettes to the original bay seed.\n"
            "// They sit behind the pane, disappear behind its jamb and never cover a sign.\n"
            "float footprint=max(px.x,px.y);\n"
            "[branch] if(office && !retail && y<.61 && blind<1. && end>.34 && footprint<.065){\n"
            " uint item=key^((uint)ij.x*19349663u)^((uint)(ij.y+777)*83492791u);\n"
            " item=(item^(item>>16u))*0x7feb352du; float what=(float)((item^(item>>15u))&65535u)/65536.;\n"
            " if(what<.34){\n"
            "  float vary=frac(what*977.3); float2 obj=(f-float2(.5,lo.y))/per+.34*slope;\n"
            "  obj.x-=(vary-.5)*1.3;\n"
            "  float chair=length(max(abs(obj)-float2(.13,.18+.10*vary),0.))-.09;\n"
            "  float monitor=min(max(abs(obj.x)-.27,abs(obj.y-.29)-.165),max(abs(obj.x)-.035,obj.y-.2));\n"
            "  float mask=saturate(.5-(what<.20?chair:monitor)/footprint);\n"
            "  mask*=1.-smoothstep(.028,.065,footprint); interior*=1.-.86*mask;\n"
            " }\n"
            "}\n"
            "// A far wall at a shallow angle often sees the side of the room.\n"
            "// Keep the change of plane apparent in daylight, with a baseboard,\n"
            "// an inner return and office ceiling channels. These are estimates.\n"
            "[branch] if(!retail && max(px.x,px.y)<.09){\n"
            " float softFace=max(px.x,px.y),part=1.-smoothstep(.034,.09,softFace);\n"
            " float x=(span.x<=end && !ground && !ceiling)?end:hit.x/per.x;\n"
            " float height=hit.y/per.y;\n"
            " float baseTrim=saturate((.10-height)/softFace+.5)*step(.01,height);\n"
            " float edgeShadow=.52+.48*smoothstep(.0,.16,min(end,max(0.,back-end))+.035);\n"
            " if(!ground && !ceiling){\n"
            "  float edgePanel=abs(frac(x/1.26+.5)-.5)*1.26;\n"
            "  float joint=saturate((.009-edgePanel)/softFace+.5)*min(1.,.018/softFace);\n"
            "  float jambShade=1.-.22*(1.-smoothstep(.04,.13,min(hit.x,1.-hit.x)));\n"
            "  interior*=lerp(1.,edgeShadow*jambShade*(1.-.48*baseTrim-.21*joint),part);\n"
            "  float cubicle=step(.38,pick.y)*saturate((.46-abs(height-1.41))/softFace+.5);\n"
            "  float tint=step(.34,frac(x*.72+pick.x))*.16;\n"
            "  if(office)interior=lerp(interior,float3(.13,.145,.152)+tint,cubicle*part*.60);\n"
            " }else if(office && ceiling){\n"
            "  float2 seam=abs(frac(float2(hit.x/per.x,end)/.60+.5)-.5)*.60;\n"
            "  interior*=1.-.45*part*saturate((.008-min(seam.x,seam.y))/softFace+.5)*min(1.,.016/softFace);\n"
            " }\n"
            " interior*=lerp(1.,.85+.48*seed.w,part);\n"
            "}\n"
            "blind*=open; net*=open; frosted*=open;\n"
            "}\n"
            "}\n");
        // Match the relief of each edge to the joint in the colour pass.
        // Round the repeat count first, then recover the actual pitch in metres.
        const FString Cladding = TEXT(
            "bool plain=skin==3 && kind!=4; bool assembled=!plain && kind<7 && !louvre;\n"
            "float2 unit=kind==4?float2(.20,.067):skin==0?float2(.10,.10):skin==1?float2(.90,.60):float2(1.35,1.55);\n"
            "float2 fit=max(1.,round(1./(per*unit))); unit=1./(per*fit);\n"
            "float2 m=at*fit; float row=floor(m.y); int course=(int)row+ij.y*(int)fit.y;\n"
            "if(kind==4) m.x+=.5*(course&1);\n"
            "float2 pace=max(pixel*fit,.0001);\n"
            "float gap=kind==4?.010f:skin==0?.004f:.007f;\n");
        // Surfaces in the opening and on the wall itself.
        const FString Coat = TEXT(
            "float finish=skin==0?.5f:skin==1?.72f:skin==2?.42f:(kind==4?.90f:.79f);\n"
            "float joint=0.,grain=0.;\n"
            "[branch] if(assembled){\n"
            " // Integrate the width of every joint under this pixel, including partial courses.\n"
            " float2 fill=gap/unit; float2 a=m+.5*(fill-pace),b=a+pace;\n"
            " float2 lines=saturate(((floor(b)-floor(a))*fill+min(frac(b),fill)-min(frac(a),fill))/pace);\n"
            " if(kind==4) lines.x=lerp(lines.x,fill.x,smoothstep(.35,1.,pace.y));\n"
            " joint=1.-(1.-lines.x)*(1.-lines.y);\n"
            " uint2 id=uint2(int2(floor(m.x)+ij.x*(int)fit.x,course)); uint v=(id.x*19349663u)^(id.y*83492791u)^key;\n"
            " v=(v^(v>>16u))*0x7feb352du; grain=(((v^(v>>15u))&1023u)/1023.-.5)*(1.-smoothstep(.25,.9,max(pace.x,pace.y)));\n"
            "}\n");
        // The roof membrane and drainage seams repeat over 1 km origin shifts.
        // Fade joints and fine grain independently.
        const FString Wall = TEXT(
            "float3 body=curtain?float3(.10,.115,.125):Tint*(plain||retail?.93:1.);\n"
            "// Same pier shadow and four-bay rhythm as estateTone in facade-relief.js.\n"
            "if(kind==7){float pier=saturate((.18-min(at.x,1.-at.x))/pixel.x+.5);\n"
            " body=lerp(Tint*.34+float3(.018,.020,.022),Tint*(1.-.10*smoothstep(.12,.18,min(at.x,1.-at.x))),pier);}\n"
            "if(estate){\n"
            " int accent=(plan-1)%3; float3 stripe=accent==0?float3(.088,.093,.10):accent==1?float3(.118,.102,.09):float3(.074,.086,.108);\n"
            " if(ij.y<3) body=lerp(Tint,float3(.23,.215,.195),.8);\n"
            " else if(plan==0){ body=wide?Tint:Tint*.6; if((ij.y%5)==3) body=lerp(body,Tint,1.-smoothstep(.13,.13+pixel.y,at.y)); }\n"
            " else if(plan<=3) body=wide?stripe*1.35:Tint; else body=column==1?stripe:Tint;\n"
            "}\n"
            "body*=1.+grain*(kind==4?.30f:skin==1?.13f:skin==2?.05f:.10f);\n"
            "// The source street atlas stores relative brightness and roughness. Keep each building's colour.\n"
            "float foot=max(px.x,px.y);\n"
            "[branch] if(LibraryReady>.5 && foot<.065 && opening<1. && kind<9 && !louvre){\n"
            " // Cladding types and padded cells follow exteriorCell in wall.0.1 and wall.1.1.\n"
            " int tile=kind==4?(seed.y<.64?0:1):skin==0?(Tint.r>1.35*Tint.b?3:2):skin==1?7:(skin==2||kind==6)?8:seed.y<.33?9:6;\n"
            " // Match the actual number of courses in the scan to the bevels. Slabs use bare stone without a second grid.\n"
            " float2 repeats=tile==0?float2(8.,20.):tile==1?float2(6.,21.):tile==2?float2(10.,10.):float2(4.,10.);\n"
            " float2 rate=tile<4?fit/repeats:round(1./per*(tile==6?.25f:tile==7?.84375f:1.f)*4.)*.25;\n"
            " rate=max(rate,.125); float2 tex=q*rate; if(tile==2 || tile==3) tex+=.05;\n"
            " float2 atlas=float2(tile%4,3-tile/4); float2 coord=(atlas*256.+4.+frac(tex)*248.)/1024.;\n"
            " float2 grad=rate*.2421875; float2 gx=clamp(qx*grad,-.0038,.0038),gy=clamp(qy*grad,-.0038,.0038);\n"
            " float2 layers=Texture2DSampleGrad(ExteriorFinish,ExteriorFinishSampler,coord,gx,gy).rg;\n"
            " float amount=1.-smoothstep(.012,.065,foot); float light=layers.r-.502;\n"
            " float gain=skin==0?1.f:tile<2?2.35f:tile==8?.77f:1.55f;\n"
            " float3 pigment=body*max(.40,1.+light*gain);\n"
            " if(tile<2) pigment=lerp(pigment,float3(.45,.414,.374),smoothstep(.17,.31,light));\n"
            " body=lerp(body,pigment,amount); finish=lerp(finish,layers.g,amount*(tile==8?.26f:.72f));\n"
            " if(tile<4) joint*=1.-.85*amount;\n"
            " // Original rain, efflorescence and crack masks. Keep them below one storey and off the glass.\n"
            " if(ij.y==0 && nativeCell){\n"
            "  float selection=frac(seed.z*7.31+ij.x*.618034); int mark=10+(int)floor(selection*6.);\n"
            "  float stretch=1.+.55*frac(selection*19.); float2 stain=float2(at.x,at.y*stretch);\n"
            "  float fade=amount*(1.-smoothstep(.38,.49,abs(at.x-.5)))*(1.-smoothstep(.74,.89,stain.y));\n"
            "  float2 layer=float2(mark%4,3-mark/4); float2 st=(layer*256.+4.+saturate(stain)*248.)/1024.;\n"
            "  float2 sc=.2421875*float2(1.,stretch);\n"
            "  float mask=Texture2DSampleGrad(ExteriorFinish,ExteriorFinishSampler,st,clamp(qx*sc,-.0038,.0038),clamp(qy*sc,-.0038,.0038)).r*fade;\n"
            "  body=mark==11?lerp(body,float3(.55,.53,.48),.18*mask):body*(1.-mask*float3(.36,.31,.39));\n"
            " }\n"
            "}\n"
            "body=lerp(body,kind==4?float3(.24,.22,.20):body*(skin==2?.45:.66),joint*(kind==4?.62:.8));\n"
            "// Projecting sills are confined to the six classes that have them in faceWindows.\n"
            "float3 stone=kind==4?float3(.27,.245,.215):kind==0||kind==5||kind==6?float3(.20,.21,.225):float3(.46,.45,.43);\n"
            "float runoff=0.,snowLip=0.;\n"
            "[branch] if(kind>0 && kind<7 && facing>0. && filtered<1.){\n"
            " float below=(lo.y-at.y)/per.y; float beside=saturate((rim.x+.028)/px.x+.5);\n"
            " float ledge=saturate((.028-abs(below-.028))/px.y+.5)*min(1.,.056/px.y)*beside*(1.-filtered);\n"
            " float under=smoothstep(.025,.058,below)*(1.-smoothstep(.065,.17,below))*beside;\n"
            " // Runoff collects at the ends. Its reach varies by pane and the joint absorbs more than the slab.\n"
            " float streak=(1.-smoothstep(.006,.058+px.x,abs(rim.x+.009)))*min(1.,.07/px.x);\n"
            " float track=frac(seed.w*11.32+step(.5,at.x)*(.26+.49*seed.x));\n"
            " runoff=(.06+.86*track)*streak*smoothstep(.015,.055,below)*(1.-smoothstep(.06,.18+.64*track*track,below))*(1.-filtered);\n"
            " body*=1.-.35*under*(1.-filtered)-runoff*float3(.31,.34,.37);\n"
            " if(kind==1 || kind==5 || kind==6){\n"
            "  float seam=(1.-smoothstep(.004,.018+pixel.y,abs(at.y-.055)))*min(1.,.024/pixel.y);\n"
            "  body*=1.-.29*seam*(1.-filtered);\n"
            " }\n"
            " if(kind==4){\n"
            "  // The .6 bay stone header sits between the lintel and .87 of the storey.\n"
            "  float2 arch=saturate((float2(.30,.04)-abs(at-float2(.50,.83)))/pixel+.5)*min(1.,float2(.6,.08)/pixel);\n"
            "  body=lerp(body,stone*(.96+.06*seed.w),arch.x*arch.y*(1.-filtered));\n"
            " }\n"
            " snowLip=SnowCover*ledge; body=lerp(lerp(body,stone*1.1,ledge),float3(.76,.81,.86),snowLip);\n"
            "}\n"
            "// Storey zero locates the estimated splash zone. No ground survey is inferred from a roof or a trim.\n"
            "float splash=0.;\n"
            "if(nativeCell && !retail && q.y<.42 && pixel.x<.16){\n"
            " float damp=sin(21.*q.x+seed.z*15.)*sin(47.*q.x+seed.y*26.)*(1.-smoothstep(.018,.085,pixel.x));\n"
            " splash=(1.-smoothstep(.06,.39+.18*damp,q.y/per.y))*(1.-smoothstep(.08,.16,pixel.x));\n"
            " body=lerp(body,body*float3(.68,.65,.61)+.016,splash);\n"
            "}\n"
            "if(louvre){ float slat=frac(at.y*22.); float blur=saturate(pixel.y*22.); body=float3(.15,.165,.19)*lerp(.62+.6*slat,.92,blur); }\n"
            "// shop.1.1.glsl and shop-frames.js use the source colour only as an\n"
            "// accent. The frame, plinth, fascia and shutter are separate finishes.\n"
            "[branch] if(retail){\n"
            " float x=storefront.x,y=storefront.y,dist=min(x,bayWidth-x),py=max(pixel.y*4.2,.001);\n"
            " float3 ledge=lerp(float3(.24,.234,.217),float3(.44,.416,.368),choice.x);\n"
            " float course=abs(frac(y/.6)-.5)*.6;\n"
            " body=ledge*(.93+.12*frac(floor(y/.6)*.738+choice.x));\n"
            " body*=1.-.27*saturate((.009-course)/py+.5)*min(1.,.018/py);\n"
            " finish=.69;\n"
            " if(lobby && (y>2.92 || well)){\n"
            "  uint material=key^((uint)(-29)*19349663u)^(41u*83492791u);\n"
            "  material=(material^(material>>16u))*0x7feb352du;\n"
            "  float stoneKind=(float)((material^(material>>15u))&65535u)/65536.;\n"
            "  float pw=bayWidth/max(1.,floor(bayWidth/1.35+.5));\n"
            "  float2 pc=float2(x/pw,(y-3.)/.6);\n"
            "  float2 pj=(.5-abs(frac(pc)-.5))*float2(pw,.60);\n"
            "  if(stoneKind>.6)pj.y=.30;\n"
            "  float panelEdge=min(pj.x,pj.y),fw=max(px.x,py);\n"
            "  body=stoneKind<.34?float3(.33,.31,.275):stoneKind<.6?float3(.155,.15,.146):stoneKind<.82?float3(.27,.28,.285):float3(.115,.122,.13);\n"
            "  body*=.93+.14*frac(choice.y+floor(pc.x)*.317+floor(pc.y)*.11);\n"
            "  body*=1.+(.16*saturate((.005-abs(panelEdge-.016))/fw+.5)-.62*saturate((.007-panelEdge)/fw+.5))*min(1.,.014/fw);\n"
            "  finish=stoneKind>.6?.39f:.67f;\n"
            " }else if(y>2.92){\n"
            "  // Board is 3.22 to 4.06 m above the reference foot. Its metal\n"
            "  // cap, dark extrusion and drip edge continue behind the lettering.\n"
            "  float h5=choice.z,h8=choice.w;\n"
            "  float3 board=h5<.18?float3(.042,.048,.058):h5<.33?float3(.095,.058,.036):h5<.48?float3(.032,.058,.102):\n"
            "   h5<.61?float3(.034,.082,.060):h5<.72?float3(.125,.048,.040):h5<.81?float3(.068,.080,.060):h5<.88?float3(.115,.090,.064):float3(.60,.57,.505);\n"
            "  board*=.90+.20*frac(h5*19.3);\n"
            "  float margin=max(.12,bayWidth*.026),dxBoard=dist-margin,dyBoard=min(y-3.22,4.06-y);\n"
            "  float2 inset=float2(dxBoard,dyBoard)/float2(px.x,py);\n"
            "  float panel=saturate(.5+min(inset.x,inset.y));\n"
            "  float rimPanel=saturate(.5+min((dxBoard+.05)/px.x,(dyBoard+.045)/py));\n"
            "  float phase=(y-3.22)*126.; float ribs=1.-smoothstep(.28,1.05,py*126.);\n"
            "  float seam=abs(frac(x/1.5)-.5)*1.5;\n"
            "  board*=1.+sin(phase)*.062*ribs-.15*saturate((.012-seam)/px.x+.5)*min(1.,.024/px.x);\n"
            "  float cap=1.-smoothstep(3.97,4.06,y);\n"
            "  board*=(.72+.28*cap)*(.86+.14*smoothstep(0.,.05,min(dxBoard,dyBoard)))*(.90+.14*saturate((y-3.22)/.84));\n"
            "  float3 accent=h8<.30?float3(.70,.48,.18):h8<.56?float3(.26,.46,.68):h8<.78?float3(.10,.52,.34):float3(.62,.28,.18);\n"
            "  float track=step(.36,h8)*saturate((dxBoard-.20)/px.x+.5)*saturate((.013-abs(y-3.304))/py+.5)*min(1.,.026/py);\n"
            "  board=lerp(board,lerp(accent,Tint,.12),track*.79);\n"
            "  float run=sin(44.*x+h5*39.)*sin(21.*x+h8*13.)*(1.-smoothstep(.012,.067,px.x));\n"
            "  float dirt=(.35+.65*frac(h5*53.7))*(.14+.26*smoothstep(.34,.75,run)*smoothstep(3.45,4.06,y)+.18*(1.-smoothstep(3.22,3.34,y)));\n"
            "  board=lerp(board,h5>.88?float3(.175,.163,.14):board*1.6+.024,dirt);\n"
            "  float edgeTrim=saturate((.012-abs(dyBoard+.036))/py+.5)*min(1.,.024/py);\n"
            "  body=lerp(lerp(float3(.052,.056,.062),float3(.028,.032,.038)+.18*edgeTrim,rimPanel),board,panel);\n"
            "  body*=.52+.48*smoothstep(.0,.025,dist);\n"
            "  finish=.42+.18*dirt;\n"
            "  [branch] if(boardKind>=0.f){\n"
            "   // Folded sheets, ribbed sheet, vertical battens and smooth light boxes.\n"
            "   // The metal trim returns .028 m in from the edge. A fixed drip edge\n"
            "   // casts a short shadow on the actual face, without moving the lettering.\n"
            "   float2 pB=boardAt; float size=max(boardAA.x,boardAA.y);\n"
            "   float returnEdge=min(boardGap.x,boardGap.y);\n"
            "   float trim=1.f-smoothstep(.028f-size,.028f+size,returnEdge);\n"
            "   float jointEdge=saturate((.004f-abs(returnEdge-.028f))/size+.5f)*min(1.f,.008f/size);\n"
            "   float finishGain=1.f;\n"
            "   if(boardKind<.5f){\n"
            "    float pw=boardSpan/max(2.f,floor(boardSpan/1.2f+.5f));\n"
            "    float sheet=floor(pB.x/pw),ux=pB.x-pw*sheet;\n"
            "    float2 gap=abs(float2(min(ux,pw-ux),ux-.016f));\n"
            "    float2 seam=saturate((.007f-gap)/px.x+.5f)*min(1.f,.014f/px.x);\n"
            "    float tint=frac(sin(fmod(sheet+boardSeed,289.f)*12.9898f)*4375.5453f);\n"
            "    finishGain=(.93f+.14f*tint+.06f*sin((ux-.5f*pw)*5.f+boardSeed+pB.y*3.f))*(1.f-.52f*seam.x+.28f*seam.y);\n"
            "   }else if(boardKind<1.5f){\n"
            "    float k=1.f-smoothstep(.25f,.8f,py*14.f);\n"
            "    finishGain=1.f+.20f*k*sin(pB.y*88.f);\n"
            "   }else if(boardKind<2.5f){\n"
            "    float w=frac(pB.x/.11f); float visible=1.f-smoothstep(.25f,.8f,px.x/.11f);\n"
            "    finishGain=1.f+visible*(.15f*(w-.5f)-.60f*(1.f-smoothstep(.06f,.16f,min(w,1.f-w))));\n"
            "   }else finishGain=.92f+.12f*saturate(pB.y/.84f);\n"
            "   float overhead=.70f+.30f*smoothstep(.0f,.036f+boardReach*.52f,.84f-pB.y);\n"
            "   float plate=finishGain*(1.f+.16f*trim-.55f*jointEdge)*overhead;\n"
            "   float lip=saturate((.0175f-abs(dyBoard+.0175f))/py+.5f)*min(1.f,.035f/py)*step(-.03f,dxBoard);\n"
            "   float3 metal=choice.x<.45f?float3(.30,.305,.31):choice.x<.80f?float3(.10,.105,.112):float3(.23,.19,.145);\n"
            "   body=lerp(body,lerp(body*lerp(1.f,plate,panel),metal*(y>3.64f?1.f:.58f),lip),shopClose);\n"
            "   finish=lerp(finish,lerp(.34f+.19f*dirt,.25f,lip),shopClose);\n"
            "  }\n"
            " }else if(!well && dist>.203){\n"
            "  float base=fitting.z;\n"
            "  float3 plinth=base<.24?float3(.20,.195,.185):base<.44?float3(.085,.088,.092):base<.58?float3(.30,.285,.255):\n"
            "   base<.70?float3(.15,.075,.05):base<.82?float3(.135,.085,.05):base<.92?float3(.06,.085,.075):float3(.36,.355,.34);\n"
            "  plinth*=.88+.24*frac(base*23.7);\n"
            "  body=folding?float3(.072,.078,.085):plinth;\n"
            "  body*=.72+.28*smoothstep(.0,.17,y);\n"
            "  finish=.55;\n"
            " }\n"
            " if(closed && y<2.99){\n"
            "  // Original 8 cm rolled slats, housing, runners, bottom rail and lock.\n"
            "  float hz=frac(y*12.5),wave=1.-smoothstep(.30,.9,py*12.5);\n"
            "  float slat=.80+wave*(.17*sin(hz*3.141593)-.08)-.42*saturate((.005-(.5-abs(hz-.5))*.08)/py+.5)*min(1.,.010/py);\n"
            "  float h1=choice.x;\n"
            "  float3 enamel=h1<.46?float3(.33,.34,.35):h1<.74?float3(.39,.365,.31):h1<.9?float3(.17,.20,.215):float3(.13,.19,.17);\n"
            "  enamel*=.92+.16*frac(fitting.x*23.);\n"
            "  float runner=saturate((.335-dist)/px.x+.5),housing=saturate((y-2.62)/py+.5);\n"
            "  body=enamel*slat*(.70+.30*smoothstep(.05,.75,y))*(1.-.5*smoothstep(2.36,2.62,y));\n"
            "  body=lerp(body,enamel*.62,saturate((.13-y)/py+.5));\n"
            "  body=lerp(body,float3(.035,.035,.035),saturate((.075-abs(x-bayWidth*.5))/px.x+.5)*saturate((.022-abs(y-.085))/py+.5));\n"
            "  body=lerp(lerp(body,enamel*.72,runner),enamel*(.86+.20*smoothstep(2.62,2.95,y)),housing);\n"
            "  finish=.46;\n"
            " }\n"
            " body*=(.74+.26*smoothstep(.0,.40,y))*(1.-.24*smoothstep(2.26,3.08,y)*(1.-smoothstep(3.08,3.20,y)));\n"
            "}\n"
            "float absorb=saturate((finish-.40)*2.2); float wet=Wetness*saturate(.40+.25*seed.y+.42*joint+.63*runoff+.54*splash);\n"
            "float darken=(.15+.22*absorb)*wet*(1.-snowLip);\n"
            "float coating=lerp(saturate(finish+.12*joint+.09*grain),.28+.22*absorb,wet); coating=lerp(coating,.94,snowLip);\n");
        // Solid surfaces exit here, before any glazing or interior lookup.
        const FString Solid = TEXT(
            "bool fineNormal=max(pixel.x,pixel.y)<1.23f;\n"
            "float recess=0.f; float2 tileLean=0.f;\n"
            "[branch] if(fineNormal && retail && opening==0.){\n"
            " float y=storefront.y,aa=max(pixel.y*4.2,.001);\n"
            " float bend=closed && y<2.62?.21*sin(y*78.53982):!lobby && y>3.22 && y<4.06?.16*cos((y-3.22)*126.):0.f;\n"
            " bend*=1.-smoothstep(.005,.024,aa);\n"
            " float2 curve=float2(0.f,bend);\n"
            " [branch] if(boardKind>=0.f && boardCover>0.f){\n"
            "  float2 slopeB=0.f;\n"
            "  if(boardKind<.5f){\n"
            "   float pw=boardSpan/max(2.f,floor(boardSpan/1.2f+.5f));\n"
            "   float seam=(frac(boardAt.x/pw+.5f)-.5f)*pw;\n"
            "   slopeB.x=-.29f*sign(seam)*saturate((.013f-abs(seam))/boardAA.x+.5f)*min(1.f,.026f/boardAA.x);\n"
            "  }else if(boardKind<1.5f)slopeB.y=.17f*cos(boardAt.y*88.f)*(1.f-smoothstep(.25f,.8f,boardAA.y*14.f));\n"
            "  else if(boardKind<2.5f)slopeB.x=.22f*(1.f-smoothstep(.25f,.8f,boardAA.x/.11f))*(1.f-frac(boardAt.x/.11f)*2.f);\n"
            "  slopeB.x*=-1.f;\n"
            "  curve=lerp(curve,slopeB,boardCover*shopClose);\n"
            " }\n"
            " FacadeNormal=normalize(wallAxis+side*curve.x+float3(0.f,0.f,curve.y));\n"
            " FacadeAO=1.f-.16f*(1.f-smoothstep(.0f,.19f,y));\n"
            "}\n"
            "[branch] if(fineNormal && assembled && opening<1. && min(px.x,px.y)<.078){\n"
            " float2 dist=(frac(m+.5)-.5)*unit;\n"
            " float2 shoulder=abs(dist)-.5*gap; float lip=kind==4?.005f:skin==2?.009f:.003f;\n"
            " float2 bevel=saturate(shoulder/px+.5)-saturate((shoulder-lip)/px+.5);\n"
            " bevel*=1.-smoothstep(.18,.75,pace); if(kind==4) bevel.x*=1.-smoothstep(.25,.72,pace.y);\n"
            " tileLean-=sign(dist)*turn*bevel*(skin==2?.31f:.22f)*(1.-opening);\n"
            " float2 indent=saturate(.5-shoulder/px)*min(1.,gap/px);\n"
            " recess=.24*max(indent.x,indent.y)*(1.-opening);\n"
            " if(opening==0.f){\n"
            "  FacadeNormal=normalize(wallAxis+side*tileLean.x+float3(0.f,0.f,tileLean.y));\n"
            "  FacadeAO=1.f-saturate(recess);\n"
            " }\n"
            "}\n"
            "// Use the source board lamps only on open, lit bays. Restrict the glow\n"
            "// to the painted metal or backlit sheet. No additional scene lights.\n"
            "[branch] if(boardKind>=0.f && boardCover>0.f && !closed && facing>0.f && NightAmount>=.16f &&\n"
            "   (trade==14 || rnd<=RetailRate*(.26f+.74f*dusk))){\n"
            " float3 lamp=lerp(float3(1.,.78,.53),float3(1.,.936,.873),choice.w);\n"
            " float level=smoothstep(.30f,.95f,NightAmount)*shopClose*boardCover;\n"
            " float3 reflected=float3(.0026,.0031,.0037);\n"
            " float cap=max(0.f,.84f-boardAt.y);\n"
            " if(boardLamp>.5f){\n"
            "  float lamps=boardLamp>1.5f?max(2.f,floor((boardSpan+.06f)/1.4f+.5f)):1.f;\n"
            "  float w=boardSpan/lamps,x=(frac(boardAt.x/w)-.5f)*w;\n"
            "  if(boardLamp<1.5f)x=max(0.f,abs(x)-.33f*boardSpan);\n"
            "  float falloff=x/(.17f+.5f*cap);\n"
            "  reflected+=float3(.045,.037,.028)*exp2(-1.442695f*falloff*falloff)*smoothstep(-.02f,.10f,cap)/(1.f+3.2f*cap*cap);\n"
            " }\n"
            " if(boardKind>2.5f){\n"
            "  float cover=smoothstep(.0f,.05f,min(boardGap.x,boardGap.y));\n"
            "  reflected+=lamp*(choice.z>=.88f?.053f:.019f)*cover*(.80f+.2f*cos((boardAt.y/.84f-.5f)*3.f));\n"
            " }\n"
            " WindowGlow=reflected*level;\n"
            "}\n"
            "[branch] if((opening==0. && filtered==0.) || facing==0.) return lerp(float4(body*(1.-darken),coating),capFinish,roof);\n");
        // Opposite reveals face each other. The lintel faces downward, the sill upward.
        const FString Reveal = TEXT(
            "[branch] if(fineNormal && opening>0.f){\n"
            " float3 cheek=jamb?side*turn.x*(slope.x>0.?-1.:1.):float3(0.,0.,slope.y>0.?-1.:1.);\n"
            " float2 lean=(seed.xw-.5)*.011+(f-.5)*.006;\n"
            " if(retail){\n"
            "  // In the source each panel leans independently in its silicone bed.\n"
            "  float section=step(.50,f.x)+2.*step(.56,f.y);\n"
            "  lean=(frac(choice.xw*float2(31.,37.)+section*float2(.318,.731))-.5)*float2(.034,.022)+(f-.5)*.014;\n"
            "  lean=lerp(lean,paneTilt,paneClose);\n"
            " }\n"
            " lean*=glazing*(1.-filtered);\n"
            " lean+=profileSlope*opening*(1.f-reveal)*(1.f-filtered);\n"
            " lean+=tileLean;\n"
            " float3 bent=normalize(wallAxis+side*lean.x+float3(0.,0.,lean.y));\n"
            " float corner=1.-smoothstep(0.,.22,min(edge.x,edge.y));\n"
            " float shut=lerp(.30*corner+.42*head,.10+.30*inner,reveal)*step(.002,depth);\n"
            " FacadeNormal=normalize(lerp(bent,cheek,reveal*opening*(1.-filtered)*.98));\n"
            " FacadeAO=1.f-saturate(shut*opening*(1.-filtered)+recess);\n"
            "}\n");
        const FString LitRoom = TEXT(
            "[branch] if(NightAmount>=.16f && (opening>0.f || filtered>0.f)){\n"
            " // r11Lit groups offices by suite and homes by pairs of bays. A shared\n"
            " // floor sample changes occupancy between floors of the very same wall.\n"
            " float rate=retail?RetailRate:(office?OfficeRate:HomeBase+HomeSpread*seed.y);\n"
            " if(retail && trade==14) rate=1.; // source all-night convenience store flag\n"
            " float lit=step(rnd,rate*(.26+.74*dusk));\n"
            " float3 lamp=lerp(float3(1.,.78,.53),float3(1.,.936,.873),choice.w);\n"
            " if(retail){\n"
            "  if(trade==14 || well){rate=1.;lit=1.;}\n"
            "  if(closed){rate=0.;lit=0.;}\n"
            " }else{\n"
            "  int suite=office?(int)floor(ij.x/3.):(ij.x>>1);\n"
            "  int4 bay=office?int4(-11,suite,-19,suite):int4(-7,suite,suite,ij.x);\n"
            "  int4 row=office?int4(0,73,0,157):int4(0,41,131,211);\n"
            "  uint4 keys=key^((uint4)bay*19349663u)^((uint4)(row+ij.y)*83492791u);\n"
            "  keys=(keys^(keys>>16u))*0x7feb352du; float4 roomCode=(float4)((keys^(keys>>15u))&65535u)/65536.;\n"
            "  float floorPick=roomCode.x,unitPick=roomCode.y,colour=roomCode.z;\n"
            "  float fade=smoothstep(.40,.88,NightAmount);\n"
            "  if(office){\n"
            "   float bias=floorPick<.26?.14f:floorPick<.66?.91f:1.78f;\n"
            "   rate=min(.92,rate*(.78+.44*seed.y)*(.22+.78*dusk)*bias);\n"
            "   lit=unitPick<rate?step(rnd,.86):step(rnd,rate*.22);\n"
            "   if(roomCode.w>=.68)colour=frac(colour+.73*roomCode.w);\n"
            "   lamp=lerp(float3(1.,.86,.64),colour<.52?float3(.90,.95,1.):colour<.82?float3(1.,.89,.70):float3(1.,.74,.44),fade);\n"
            "  }else{\n"
            "   rate=min(.88,rate*(.70+.60*floorPick)*(.28+.72*dusk));\n"
            "   lit=unitPick<rate?step(rnd,.82):step(rnd,rate*.20);\n"
            "   if(roomCode.w>=.72)colour=frac(colour+roomCode.w);\n"
            "   lamp=lerp(float3(1.,.80,.52),colour<.34?float3(.92,.95,1.):colour<.64?float3(1.,.82,.56):colour<.93?float3(1.,.64,.30):float3(.68,.80,1.)*.62,fade);\n"
            "  }\n"
            " }\n"
            " // the lit room, or its lamp through the blind\n"
            " float3 inside=lerp(float3(.52,.52,.52),interior*1.1,open); inside=lerp(inside,fabric*(1.10+.62*frosted),blind*.85)*(1.-.6*net);\n"
            " if(retail)inside=lerp(inside*(1.-.76*vinyl),paperTint*.21,poster);\n"
            " float3 close=lamp*glazing*lit*inside*(.35+1.1*frac(rnd*33.71));\n"
            " close*=trackShade;\n"
            " close+=lamp*opening*(1.-glazing)*lit*reveal*.045;\n"
            " // A bright display should still resolve the back shelves and side wall.\n"
            " if(retail)close*=.62-.12*smoothstep(.14,.88,max(close.r,max(close.g,close.b)));\n"
            " WindowGlow=close*NightAmount;\n"
            " // At distance integrate the original coverage of the occupied windows.\n"
            " [branch] if(filtered>0.f){\n"
            " float3 mean=(office&&!retail)?float3(.77,.712,.748):float3(.99,.57,.339);\n"
            " uint floorKey=key^((uint)ij.y*83492791u); floorKey=(floorKey^(floorKey>>16u))*0x7feb352du;\n"
            " float floorShade=((floorKey^(floorKey>>15u))&65535u)/65536.;\n"
            " float light=lerp(.084+.582*floorShade,.375,lod.y);\n"
            " float3 farLight=mean*glass*saturate(rate)*light*(retail?.58f:1.f);\n"
            " WindowGlow=lerp(close,farLight,filtered)*NightAmount;\n"
            " }\n"
            "}\n");
        auto* Skin=Custom(TEXT("Facade"), Aspect + Deck + Grid + Cladding + Coat + Wall + Solid + Recess + Reveal + Room + LitRoom + TEXT(
            "// the sides of the opening are the wall itself, darker towards the glass\n"
            "float3 tone=!sashes?(seed.z<.3?float3(.36,.37,.38):float3(.05,.053,.058)):\n"
            " (kind==2||kind==6)?(seed.z<.25?float3(.70,.69,.66):seed.z<.6?float3(.36,.37,.38):float3(.05,.053,.058)):\n"
            " seed.z<.5?float3(.70,.69,.66):seed.z<.68?float3(.36,.37,.38):seed.z<.9?float3(.105,.068,.045):float3(.05,.053,.058);\n"
            "if(retail)tone=lerp(float3(.046,.053,.058),float3(.26,.25,.233),step(.61,choice.w))*(.71+.37*smoothstep(.13,2.90,storefront.y))*(1.-.90*seal);\n"
            "tone+=float3(.31,.326,.34)*(handle*1.46+.37*transom);\n"
            "tone=tone*profileShade+float3(.15,.16,.17)*profileEdge;\n"
            "float3 lining=(jamb?body:slope.y<0.?stone:body*.86)*lerp(1.,.72,inner);\n"
            "float3 deepTone=frac(seed.y*7.7)<.13?float3(.040,.085,.080):frac(seed.y*7.7)<.25?float3(.066,.055,.043):float3(.043,.050,.057);\n"
            "if(curtain) deepTone=lerp(deepTone,Tint*.22,.7);\n"
            "float front=saturate(-dot(way,n));\n"
            "// Add daylight transmitted through the same glass, including the\n"
            "// back of the room. A pane at a grazing angle shows more sky.\n"
            "float viewH=saturate(.48+way.z*1.42);\n"
            "float3 sky=lerp(float3(.115,.105,.086),float3(.31,.46,.62),viewH)*(1.-.92*NightAmount);\n"
            "float grazing=(1.-front)*(1.-front);\n"
            "float3 daylight=sky*(.068+.31*grazing*grazing)*(1.-.55*film);\n"
            "float3 pane=lerp(deepTone,deepTone*(.59+.64*seed.w)+interior*(retail?.25f:.157f)*(1.-.5*head)+daylight,open);\n"
            "[branch] if(display>0.){\n"
            " float outside=.25+.49*front;\n"
            " float3 goods=deepTone*.29+interior*outside*(1.-.42*film)+.029*film;\n"
            " if(!well || fitting.w<=.45)goods+=daylight*(1.12+.33*choice.w);\n"
            " pane=lerp(pane,goods,display);\n"
            "}\n"
            "if(retail){\n"
            " float3 ink=choice.w<.3?float3(.25,.065,.05):choice.w<.56?float3(.05,.10,.19):choice.w<.78?float3(.055,.14,.095):float3(.33,.215,.07);\n"
            " pane=lerp(pane,lerp(float3(.285,.315,.326),ink,step(.82,vinyl)),vinyl);\n"
            " pane=lerp(pane,paperTint*(.82-.30*NightAmount)+daylight,poster);\n"
            "}\n"
            "pane=lerp(pane,fabric*(.55+.25*saturate((f.y-lo.y)/(hi.y-lo.y))),blind*.80);\n"
            "pane=lerp(pane,float3(.075,.080,.085),.45*net);\n"
            "// Approximate the light, sky and opposing frames in the original\n"
            "// shop shader's 4.6 m reflection plane. The engine supplies the true\n"
            "// specular reflection. Do not sample scene colour or project signage.\n"
            "float sediment=0.f;\n"
            "[branch] if(paneClose>0.f && glazing>0.f && (!well || fitting.w<=.45f)){\n"
            " float2 ray=float2(-turn.x*slope.x,slope.y)*max(.10f,front)/max(.54f,front);\n"
            " ray+=2.f*paneTilt;\n"
            " float2 plate=float2(shopPoint.x-turn.x*float(ij.x)*bayWidth,retail?shopPoint.y:q.y/per.y);\n"
            " float2 reflected=plate+ray*4.6f;\n"
            " float aa=max(px.x,px.y);\n"
            " float seam=1.f-smoothstep(.024f,.104f+px.x,abs(frac(reflected.x*.69f)-.5f));\n"
            " float skyline=clamp(.29f+way.z*.8f,.06f,.72f);\n"
            " float skyGap=smoothstep(.138f,.31f,way.z+.19f*(1.f-smoothstep(.27f,.43f,abs(frac(reflected.x*.21f)-.5f))));\n"
            " float streak=1.f-smoothstep(.10f,.62f+aa,abs(reflected.y-1.06f));\n"
            " float fresnel=grazing*grazing;\n"
            " float3 sheen=float3(.34,.455,.58)*(skyline*.38f+.26f*skyGap+.072f*seam)*(.26f+.74f*fresnel+.09f*doorPane);\n"
            " sheen+=float3(.26,.235,.195)*((.025f+.19f*seam)*streak+.018f*seam);\n"
            " float retained=1.f;\n"
            " if(retail){\n"
            "  float sill=lerp(folding?.065f:.295f,.026f,doorPane);\n"
            "  uint mark=key^((uint)floor(shopPoint.x*14.f)*19349663u)^((uint)ij.x*83492791u);\n"
            "  mark=(mark^(mark>>16u))*0x7feb352du;\n"
            "  float dirt=(float)((mark^(mark>>15u))&65535u)/65536.f;\n"
            "  sediment=(.51f*(1.f-smoothstep(.018f,.19f,shopPoint.y-sill))+(.20f+.46f*Wetness)*dirt*\n"
            "     smoothstep(1.2f,3.f,shopPoint.y)*(1.f-smoothstep(.015f,.057f,px.x)))*paneClose;\n"
            "  retained=(1.f-.54f*vinyl-.19f*poster)*(1.f-.39f*sediment);\n"
            " }else if(blind>0.f){\n"
            "  // The pleats or slats behind the glass receive a softer sky gradient.\n"
            "  pane*=1.f-paneClose*blind*.26f*(1.f-smoothstep(.14f,.89f,f.y));\n"
            " }\n"
            " float daylightWeight=(1.f-.87f*NightAmount)*retained*paneClose;\n"
            " pane=pane*(1.f-.22f*fresnel*paneClose)+sheen*daylightWeight+float3(.043,.037,.031)*sediment;\n"
            "}\n"
            "float border=min(min(edge.x,edge.y)-width,min(abs(off)-.028+1.-bar,abs(f.y-level)/per.y-.026+1.-cross1));\n"
            "float fine=max(px.x,px.y); float gasket=saturate((.012-border)/fine+.5)*min(1.,.012/fine);\n"
            "pane*=(1.-.5*head)*(1.-.61*gasket); float3 bars=tone*(1.-.55*groove)*lerp(1.,.74,behind)*(1.-.4*head);\n"
            "pane*=trackShade;\n"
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
            "float3 away=lerp(body,lerp(deepTone*1.25+.012,float3(.25,.25,.24),office?.24:.13),projectedPane*.9);\n"
            "float3 facade=saturate(lerp(near,away,filtered)*(1.-darken*(1.-glass)));\n"
            "float paneGloss=lerp((curtain?.06f:.093f)+.055*(seed.w-.5)*open,.055+.02*seed.y,Wetness)+.16*film;\n"
            "paneGloss+=.14f*sediment;\n"
            "float gloss=lerp(coating,.5,opening*joinery*(1.-filtered)); gloss=lerp(gloss,lerp(paneGloss,.62,.2*blind+.53*frosted),glass);\n"
            "return lerp(float4(facade,gloss),capFinish,roof);"), -610);
        // All five channels share one room ray and one sample of the original display.
        Skin->OutputType=CMOT_Float4;
        auto SurfacePort=[&](const TCHAR* Name,ECustomMaterialOutputType Type)
        {
            auto& Extra=Skin->AdditionalOutputs.AddDefaulted_GetRef();
            Extra.OutputName=FName(Name);
            Extra.OutputType=Type;
        };
        SurfacePort(TEXT("FacadeNormal"),CMOT_Float3);
        SurfacePort(TEXT("FacadeAO"),CMOT_Float1);
        SurfacePort(TEXT("WindowGlow"),CMOT_Float3);
        Skin->RebuildOutputs();
        Data->BaseColor.Connect(0,Half(Skin,false,-610));
        Data->Roughness.Connect(0,Half(Skin,true,130));
        Data->Normal.Connect(1,Skin);
        Data->AmbientOcclusion.Connect(2,Skin);
        Data->EmissiveColor.Connect(3,Skin);
        auto* Eye=Node<UMaterialExpressionWorldPosition>(M,-850,-1040);
        Eye->WorldPositionShaderOffset=WPT_CameraRelative;
        auto* Direction=Node<UMaterialExpressionVectorParameter>(M,-850,2800);
        Direction->ParameterName=TEXT("RecessSun");
        Direction->DefaultValue=FLinearColor::Black;
        Direction->UpdateParameterGuid(true,true);
        Input(Skin,TEXT("SunRay"),Direction);
        Bind(Skin,TEXT("ExteriorFinish"));
        Bind(Skin,TEXT("ShopRooms"));
        // Keep the storefront branch out of the wall and glass permutations.
        auto& ShopPass=Skin->AdditionalDefines.AddDefaulted_GetRef();
        ShopPass.DefineName=TEXT("KOOP_SHOP_PASS");
        ShopPass.DefineValue=Style==TEXT("shop") ? TEXT("1") : TEXT("0");
        Input(Skin,TEXT("Eye"),Eye);
        Input(Skin,TEXT("ClassCode"),Base,4);
        Input(Skin,TEXT("WallNormal"),Node<UMaterialExpressionVertexNormalWS>(M,-850,-900));
        Input(Skin,TEXT("HomeBase"),Param(TEXT("HomeBase"),.36f,2080));
        Input(Skin,TEXT("HomeSpread"),Param(TEXT("HomeSpread"),0,2260));
        Input(Skin,TEXT("OfficeRate"),Param(TEXT("OfficeRate"),.36f,2440));
        Input(Skin,TEXT("RetailRate"),Param(TEXT("RetailRate"),.36f,2620));
        Input(Skin,TEXT("ShopDetail"),Param(TEXT("ShopDetail"),1.f,3040));
        Input(Skin,TEXT("PaneDetail"),Param(TEXT("PaneDetail"),1.f,3220));
        Input(Skin,TEXT("SashDetail"),Param(TEXT("SashDetail"),1.f,3400));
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
        const FString Paving = TEXT(
            "// Original street classes and units. A footway has metre UVs. An\n"
            "// adjoining track tapers continuously with its surveyed width in UV1.\n"
            "float surfaceTag=RoadTag.x;\n"
            "// A board walk is an estimated finish on a path already in the source.\n"
            "// Ribbon*5 is measured in metres. W preserves the longitudinal residual.\n"
            "bool waterWalk=surfaceTag<=-15.99 && surfaceTag>=-18.01;\n"
            "float2 deckUV=float2(Ribbon.x,Ribbon.y+Control.w)*5.;\n"
            "float2 deckPx=max(fwidth(deckUV),.0001);\n"
            "float3 deckColour=Tint;\n"
            "float deckHeight=0.,deckRough=.77;\n"
            "[branch] if(waterWalk){\n"
            " float top=step(-16.5,surfaceTag),bracket=1.-step(-17.5,surfaceTag);\n"
            " float plank=deckUV.y/.145;\n"
            " float panel=floor(plank);\n"
            " float2 key=frac(float2(panel,panel+47.)*float2(.1031,.1137));\n"
            " key+=dot(key,key.yx+33.33);\n"
            " float2 grain=frac((key.x+key.y)*key);\n"
            " float across=abs(deckUV.x),edge=abs(across-1.20);\n"
            " float fine=1.-smoothstep(.045,.14,deckPx.y);\n"
            " float dist=abs(frac(plank+.5)-.5)*.145;\n"
            " float groove=saturate(.5+(.0035-dist)/deckPx.y)*min(1.,.007/deckPx.y);\n"
            " float ring=deckUV.y*62.+.24*sin(deckUV.x*3.4+grain.x*11.)+grain.y;\n"
            " float thread=sin(6.2831853*ring)*(1.-smoothstep(.001,.009,deckPx.y));\n"
            " float safety=saturate(.5+(.023-edge)/deckPx.x)*min(1.,.046/deckPx.x);\n"
            " float2 offset=float2(abs(across-1.071),abs(frac(plank)-.5)*.145);\n"
            " float footprint=max(deckPx.x,deckPx.y);\n"
            " float screw=top*saturate(.5+(.007-length(offset))/footprint)*min(1.,.014/footprint);\n"
            " float3 timber=Tint*(1.+fine*(grain.x-.5)*.32+.095*thread+.17*mottling);\n"
            " // Water-walks are the existing 2.6 m footways, 65 mm off the\n"
            " // channel. The damp toe uses stream-banks WOOD in linear RGB.\n"
            " // Integrate narrow edges into a weathered finish as boards\n"
            " // go below a pixel. Keep safety strips and hardware separate.\n"
            " float worn=smoothstep(.08,.78,footprint);\n"
            " float dampEdge=1.-smoothstep(.024,.24+.34*deckPx.x,1.30-across);\n"
            " float soak=lerp(.88,lerp(.34*dampEdge,.69,worn),top);\n"
            " timber=lerp(timber,float3(.1122,.0734,.0414)*(.94+.28*mottling),soak);\n"
            " float grey=dot(timber,float3(.213,.715,.072));\n"
            " timber=lerp(timber,grey*float3(.94,1.,.97),.48*soak);\n"
            " timber=lerp(timber,float3(.74,.62,.32)*(.90+.16*mottling),safety*top*.91);\n"
            " timber*=1.-.58*groove-.22*(1.-top);\n"
            " float3 metal=float3(.185,.195,.195)*(.9+.22*mottling);\n"
            " deckColour=lerp(timber,metal,max(screw,bracket));\n"
            " deckHeight=(-.56*groove+.055*thread-.13*screw)*(1.-bracket);\n"
            " deckRough=lerp(.74+.10*groove-.06*safety*top+.07*worn-.15*(1.-top),.37,max(screw,bracket));\n"
            "}\n"
            "bool paving=surfaceTag>=.5 && surfaceTag<1.5 && Ribbon.x>=-8.;\n"
            "bool carriageway=surfaceTag>=9.5 || (abs(surfaceTag)<.005 && (Ribbon.y< -8. || Tint.r-Tint.b<.05));\n"
            "bool kerbFace=abs(surfaceTag+1.)<.01 && Ribbon.x>=-.01 && Ribbon.x<=1.01 &&\n"
            "    Tint.g>.37 && Tint.g<.51 && abs(Tint.r-1.030385*Tint.g)<.006 && abs(Tint.b-.911812*Tint.g)<.006;\n"
            "float2 gu=ddx(Ribbon),gv=ddy(Ribbon);\n"
            "float2 walkStep=max(.0001,abs(gu)+abs(gv));\n"
            "float2 st=float2(Pcm.y,-Pcm.x)*.01;\n"
            "float2 sx=ddx(st),sy=ddy(st);\n"
            "float closeUp=1.-smoothstep(.038,.19,extent);\n"
            "float radius=max(.0001,max(length(sx),length(sy)));\n"
            "float2 scanStep=float2(.5*float(paving),0.)+.015625+frac(st*.25)*.46875;\n"
            "float mip=.46875*min(.25,.032/radius);\n"
            "float2 walkSlope=0.;\n"
            "float seam=0.,rim=0.,guide=0.,edgeBand=0.,bike=0.,stripe=0.,rib=0.,border=0.,grainMask=1.;\n"
            "float kind=0.,stone=.96;\n"
            "if(paving){\n"
            "    // A stable block palette, repeating across whole-kilometre rebases.\n"
            "    float2 district=floor(frac(st*.001)*4.);\n"
            "    kind=floor(frac(52.982*frac(dot(district+float2(6.,2.),float2(.06711,.00583))))*2.999);\n"
            "    float cw=Ribbon.x,cl=Ribbon.y,soft=clamp(.5*walkStep.x,.003,.13);\n"
            "    float2 size=kind<.5?float2(.1,.1):float2(.3,kind>1.5?.6:.3);\n"
            "    float2 grid=Ribbon/size;\n"
            "    if(kind>1.5) grid.y+=.5*frac(floor(grid.x)*.5)*2.;\n"
            "    float2 cell=floor(grid),local=frac(grid),span=1.;\n"
            "    if(kind<.5){\n"
            "        float k=round(4.*frac((cell.x-cell.y)*.25));\n"
            "        if(k<1.5){ local.x+=k;cell.x-=k;span.x=2.; }\n"
            "        else{ span.y=2.; if(k<2.5){local.y+=1.;cell.y-=1.;} }\n"
            "    }\n"
            "    float2 dist=min(local,span-local)*size;\n"
            "    float2 joint=(1.-smoothstep(.001,.007+.5*walkStep,dist))*saturate(.012/walkStep);\n"
            "    seam=max(joint.x,joint.y);\n"
            "    float h=frac(52.982*frac(dot(cell+3.,float2(.06711,.00583))));\n"
            "    stone=1.+(.26*h-.13)*(1.-smoothstep(.08,.42,length(walkStep)));\n"
            "    walkSlope=.13*joint*sign(.5*span-local);\n"
            "    edgeBand=1.-smoothstep(.22-soft,.22+soft,cw);\n"
            "    guide=1.-smoothstep(.15-soft,.15+soft,abs(cw-2.35));\n"
            "    border=(1.-guide)*(1.-smoothstep(.35-soft,.35+soft,abs(cw-2.35)));\n"
            "    float section=edgeBand>.5?1.:guide>.5?.3:.4;\n"
            "    float gap=(.5-abs(frac(cl/section)-.5))*section;\n"
            "    float grout=(1.-smoothstep(.002,.009+.5*walkStep.y,gap))*saturate(.015/walkStep.y);\n"
            "    rim=(1.-smoothstep(.003,.012+soft,abs(cw-.22)))*saturate(.017/walkStep.x);\n"
            "    seam=lerp(seam,grout,saturate(edgeBand+guide+border));\n"
            "    float ridge=(frac((cw-2.2)/.075)-.5)*.075;\n"
            "    rib=(1.-smoothstep(.009,.018,abs(ridge)))*(1.-smoothstep(.009,.041,walkStep.x));\n"
            "    walkSlope.x+=.23*sign(ridge)*rib*guide;\n"
            "    if(RoadTag.y>4. && Control.w>.25){\n"
            "        float fromKerb=cw-RoadTag.y+8.,toSide=Control.w-fromKerb;\n"
            "        bike=smoothstep(-soft,soft,fromKerb)*smoothstep(-soft,soft,toSide)*smoothstep(.23,.25+soft,cw);\n"
            "        float sideGap=min(abs(toSide-.07),RoadTag.y>8.3?abs(fromKerb-.07):12.);\n"
            "        stripe=(1.-smoothstep(.05-soft*.5,.05+soft,sideGap))*saturate(.1/walkStep.x);\n"
            "        seam*=1.-bike; walkSlope*=1.-bike;\n"
            "    }\n"
            "    grainMask=1.-.64*edgeBand-.74*guide;\n"
            "}\n");
        auto* Markings = Custom(TEXT("Lane and crossing paint"), Soil + Paving + TEXT(
            "float2 uv=Ribbon; float tag=RoadTag.x; float3 c=Tint*.85;\n"
            "float ax=fwidth(uv.x)*5.,az=fwidth(uv.y)*5.;\n"
            "float aa=clamp(ax,.015,.16);\n"
            "float coverage=1.-smoothstep(.16,1.25,ax);\n"
            "float track=0.,seamLine=0.;\n"
            "RoadFinish=0.;\n"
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
            "// Distances in metres to the two wheel paths and to the pour joint.\n"
            "    // Fade below the projected pixel width and off the public road ribbon.\n"
            "    float strip=frac(lane);\n"
            "    float centreDist=abs(strip-.5)*pitch;\n"
            "    float treadDist=abs(centreDist-min(.82,.296*pitch));\n"
            "    float endFade=smoothstep(1.2,5.2,jd);\n"
            "    float turnFade=lerp(endFade,1.,ring)*keep*smoothstep(.03,.22,hw-a);\n"
            "    float inLane=step(.0,lane)*(1.-step(count,lane));\n"
            "    float resolved=(1.-smoothstep(.075,.51,ax))*inLane*turnFade;\n"
            "    track=(1.-smoothstep(.075,.39+aa,treadDist))*resolved*(1.-.17*smoothstep(8.,24.,jd));\n"
            "    float dJoint=min(strip,1.-strip)*pitch;\n"
            "    seamLine=(1.-smoothstep(.009,.034+aa,dJoint))*min(1.,.065/aa)*resolved;\n"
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
            "// Reuse the PC grain, wear, scan and age atlases. Sample in metres with\n"
            "// unwrapped gradients so narrow stripes never pull in another atlas cell.\n"
            "float3 aggregate=1.,grit=0.,age=0.,wear=0.;\n"
            "if(LibraryReady>.5 && (carriageway||paving||kerbFace) && extent<.55){\n"
            "    float aura=1.-smoothstep(.1,.55,extent);\n"
            "// The game's three asphalt channels represent different physical scales.\n"
            "    // Keep 31, 333 and 479 periods per km across a floating-origin change.\n"
            "    float2 ageUV=st*.031;\n"
            "    float3 weathered=Texture2DSampleGrad(RoadAge,RoadAgeSampler,ageUV,sx*.031,sy*.031).rgb;\n"
            "    age=(weathered-float3(.502,0.,.502))*aura;\n"
            "    if(closeUp>.001){\n"
            "        grit=(Texture2DSampleGrad(StreetGrain,StreetGrainSampler,st*.5,sx*.5,sy*.5).rgb-.502)*closeUp;\n"
            "        if(carriageway) {\n"
            "            // Read the sealant, oil and cracked surface from the original\n"
            "            // photo masks. A broad, independent field breaks up repeats.\n"
            "            float2 oilUV=float2(.137*st.x+.089*st.y,-.089*st.x+.137*st.y);\n"
            "            float2 oilX=float2(.137*sx.x+.089*sx.y,-.089*sx.x+.137*sx.y);\n"
            "            float2 oilY=float2(.137*sy.x+.089*sy.y,-.089*sy.x+.137*sy.y);\n"
            "            wear=Texture2DSampleGrad(StreetWear,StreetWearSampler,oilUV,oilX,oilY).rgb*closeUp;\n"
            "            // Break up parallel repeats. Wrap every spatial frequency\n"
            "            // at the same kilometre as the map, including the warp.\n"
            "            float2 bend=6.2831853*float2(dot(st,float2(.029,.011)),dot(st,float2(-.017,.037)));\n"
            "            float2 crackUV=float2(dot(st,float2(.316,.097)),dot(st,float2(-.097,.316)))+.41*sin(bend);\n"
            "            float2 crackX=float2(dot(sx,float2(.316,.097)),dot(sx,float2(-.097,.316)));\n"
            "            float2 crackY=float2(dot(sy,float2(.316,.097)),dot(sy,float2(-.097,.316)));\n"
            "            float split=Texture2DSampleGrad(RoadAge,RoadAgeSampler,crackUV,crackX,crackY).g;\n"
            "            float spots=Texture2DSampleGrad(RoadAge,RoadAgeSampler,st*.479,sx*.479,sy*.479).b-.502;\n"
            "            age.g=split*closeUp*smoothstep(-.03,.19,age.b+.52*mottling-.34*age.r);\n"
            "            age.b=lerp(age.b,spots,closeUp*.78);\n"
            "            wear.rg*=smoothstep(-.095,.12,age.r-.46*mottling);\n"
            "        } else {\n"
            "            wear=Texture2DSampleGrad(StreetWear,StreetWearSampler,st*.062,sx*.062,sy*.062).rgb*closeUp;\n"
            "        }\n"
            "        float3 scan=Texture2DSampleGrad(ScanTint,ScanTintSampler,scanStep,sx*mip,sy*mip).rgb;\n"
            "        aggregate=lerp(1.,clamp(scan*1.99219,.24,1.95),closeUp*.76);\n"
            "    }\n"
            "}\n"
            "if(paving){\n"
            "    float3 granite=RoadTag.y>4.?float3(.4009,.3619,.325):Tint;\n"
            "    float3 tile=granite*(kind>1.5?float3(.76,.80,.86):float3(.65,.685,.735));\n"
            "    tile*=stone*(1.-.56*seam)*(1.+.48*age.r+.27*age.b+.51*grit.g+.14*mottling);\n"
            "    tile*=1.-.26*(1.-smoothstep(.19,.74,Ribbon.x+age.b))-.17*wear.b;\n"
            "    tile=lerp(tile,granite*float3(.58,.62,.65)*(1.-.46*seam),border);\n"
            "    float3 curb=float3(.402,.395,.372)*(.92+.11*stone+.36*grit.b-.62*seam);\n"
            "    tile=lerp(tile,curb,edgeBand)*(1.-.35*rim);\n"
            "    float3 tactile=float3(.56,.38,.035)*(.89+.24*rib)*(1.-.42*seam);\n"
            "    tile=lerp(tile,tactile,guide);\n"
            "    float3 route=(kind<.5?float3(.135,.14,.147):float3(.205,.074,.05))*(.92+.42*grit.r);\n"
            "    tile=lerp(tile,lerp(route,float3(.56,.55,.52),stripe*.88),bike);\n"
            "    c=tile*lerp(1.,aggregate,.7*grainMask);\n"
            "} else if(kerbFace){\n"
            "    float cut=(1.-smoothstep(.002,.009+.5*walkStep.y,.5-abs(frac(Ribbon.y)-.5)))*saturate(.015/walkStep.y);\n"
            "    c=Tint*(.79+.44*grit.b-.42*cut-.15*wear.b);\n"
            "} else if(carriageway){\n"
            "// Wear follows the same lane centres, taper, median, stops and gaps as\n"
            "    // the road paint. It cannot add arrows or make a new traffic lane.\n"
            "    float ink=smoothstep(.24,.52,max(c.r,max(c.g,c.b)));\n"
            "    float mature=saturate(.56+1.17*mottling+.65*age.r);\n"
            "    float scuff=track*lerp(.50,1.17,mature)*saturate(1.+age.r+.54*age.b);\n"
            "    float joint=seamLine*saturate(.31+1.1*mottling+age.r-.73*age.b);\n"
            "    float oil=wear.g*saturate(.45+1.55*mottling+.71*scuff);\n"
            "    float seal=wear.r;\n"
            "    float shade=clamp(.965+.57*age.r+.40*age.b+.62*grit.r+.37*mottling,.48,1.37);\n"
            "    float binder=saturate(.19*scuff+.19*joint+.53*oil+.70*age.g+.44*seal);\n"
            "    float3 dry=c*aggregate*(shade*(1.-binder));\n"
            "    // Let old tar and wheel ruts affect specular width as well as colour.\n"
            "    // A few mm of relief, never an offset to the driving surface.\n"
            "    float rubbed=saturate((.51-grit.r*2.3)*(.44+.8*mature)+.47*wear.r+.68*age.g);\n"
            "    float chip=smoothstep(.60,.94,rubbed+age.r-.67*age.b+.14*track)*closeUp;\n"
            "    float loss=saturate(.035+.63*chip+.51*age.g+.3*seal+.055*scuff);\n"
            "    float3 faded=lerp(c*(1.-.22*age.g-.095*scuff),Tint*.68*aggregate*shade,loss);\n"
            "    c=lerp(dry,faded,ink);\n"
            "    float enamel=ink*(1.-loss);\n"
            "    RoadFinish=float3(.115*enamel+.19*seal-.49*age.g-.16*joint-.14*scuff-.045*oil,\n"
            "        .043*age.b-.119*scuff-.22*oil-.18*seal-.085*enamel+.061*age.g,\n"
            "        saturate(.20*joint+.15*scuff+.55*oil+.48*age.g));\n"
            "}\n"
            "if(waterWalk)c=deckColour;\n"
            "float patch=.93+.3*mottling;\n"
            "float snow=saturate(SnowCover*patch*(.77-.52*track));\n"
            "return lerp(c*(1.-.36*Wetness),float3(.76,.81,.86),snow);"), -620);
        Input(Markings,TEXT("Stroke"),Stroke);
        Input(Markings,TEXT("Control"),Control);
        Input(Markings,TEXT("Breaks"),Breaks);
        Input(Markings,TEXT("Survey"),Survey);
        Bind(Markings,TEXT("ScanTint"));
        Bind(Markings,TEXT("StreetGrain"));
        Bind(Markings,TEXT("StreetWear"));
        Bind(Markings,TEXT("RoadAge"));
        auto& FinishOut=Markings->AdditionalOutputs.AddDefaulted_GetRef();
        FinishOut.OutputName=TEXT("RoadFinish");
        FinishOut.OutputType=CMOT_Float3;
        Markings->RebuildOutputs();
        Data->BaseColor.Connect(0,Markings);
        // The slope is expressed in world XY, including on sloping ribbons
        // and at crossings whose UV axes need not match the asphalt below.
        M->bTangentSpaceNormal=false;
        auto* Film = Custom(TEXT("Rain film"), Soil + Paving + Drops + TEXT(
            "float pool=smoothstep(.055,.24,mottling);\n"
            "float cover=Wetness*(.72+.28*pool*(1.-smoothstep(.15,1.4,extent)));\n"
            "float rough=lerp(.84,.12,cover)+.13*pool*length(puddleSlope);\n"
            "float3 n=dot(SurfaceNormal,SurfaceNormal)>.00001?normalize(SurfaceNormal):float3(0.,0.,1.);\n"
            "if(HighDetail>.5 && n.z>.5 && SnowCover<1.){\n"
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
            "    float standing=Wetness*pool*smoothstep(.994,.9998,n.z)*(1.-smoothstep(.15,1.4,extent));\n"
            "    float2 tilt=grit*(1.-.54*Wetness)*(1.-.96*standing);\n"
            "    tilt+=puddleSlope*Wetness*(.022+.082*standing);\n"
            "    rough=lerp(.80+.14*mottling,.32+.12*mottling,Wetness);\n"
            "    rough=lerp(rough,.085+.08*length(puddleSlope),standing);\n"
            "    if(LibraryReady>.5 && closeUp>.001 && (carriageway||paving)){\n"
            "        float3 stoneData=Texture2DSampleGrad(ScanRelief,ScanReliefSampler,scanStep,sx*mip,sy*mip).rgb-.502;\n"
            "        float3 grainData=Texture2DSampleGrad(StreetPBR,StreetPBRSampler,st*.5,sx*.5,sy*.5).rgb-.502;\n"
            "        float2 slopes=stoneData.xy*.93*grainMask+grainData.xy*(carriageway?.76:.18);\n"
            "        tilt+=float2(-slopes.y,slopes.x)*closeUp*(1.-.94*standing);\n"
            "        rough+=(stoneData.b*.31+grainData.b*.24)*closeUp*(1.-standing);\n"
            "    }\n"
            "    if(paving){\n"
            "        // Reorient brick bevels and raised guidance ribs along each street.\n"
            "        float det=sx.x*sy.y-sx.y*sy.x;\n"
            "        float2 texGradient=float2(dot(walkSlope,gu),dot(walkSlope,gv));\n"
            "        float2 s=float2(dot(texGradient,float2(sy.y,-sx.y)),dot(texGradient,float2(-sy.x,sx.x)));\n"
            "        if(abs(det)>.00000001) tilt+=clamp(float2(-s.y,s.x)/det,-.23,.23)*(1.-standing);\n"
            "        rough=clamp(rough+.042*seam-.085*guide-.067*edgeBand,.08,.98);\n"
            "    }\n"
            "    float3 delta=float3(tilt,0.);\n"
            "    n=normalize(n+(delta-n*dot(n,delta))*(1.-SnowCover));\n"
            "}\n"
            "float2 tyreH=float2(ddx(RoadFinish.x),ddy(RoadFinish.x));\n"
            "float3 roadX=ddx(Pcm),roadY=ddy(Pcm);\n"
            "[branch] if(carriageway && HighDetail>.5 && n.z>.5 && SnowCover<1.){\n"
            "    float3 u=cross(roadY,n),v=cross(n,roadX);\n"
            "    float det=dot(u,roadX);\n"
            "    float3 slope=sign(det)*(u*tyreH.x+v*tyreH.y)/max(.0001,abs(det));\n"
            "    float film=saturate(Wetness*(pool+RoadFinish.z))*(1.-SnowCover);\n"
            "    float gain=(1.-film*.91)*(1.-SnowCover)*(1.-smoothstep(.046,.21,extent));\n"
            "    n=normalize(n-slope*min(.47,.33/max(.001,length(slope)))*gain);\n"
            "    rough=clamp(rough+RoadFinish.y*(1.-.68*Wetness)-.12*film*RoadFinish.z,.073,.97);\n"
            "}\n"
            "float2 deckH=float2(ddx(deckHeight),ddy(deckHeight));\n"
            "float3 deckX=ddx(Pcm),deckY=ddy(Pcm);\n"
            "[branch] if(waterWalk){\n"
            " float3 dx=deckX,dy=deckY;\n"
            " float3 u=cross(dy,n),v=cross(n,dx);\n"
            " float det=dot(u,dx);\n"
            " float3 slope=sign(det)*(u*deckH.x+v*deckH.y)/max(.00001,abs(det));\n"
            " n=normalize(n-slope*min(.54,.54/max(.001,length(slope)))*(1.-SnowCover));\n"
            " rough=lerp(deckRough,max(.18,.37*deckRough),Wetness);\n"
            "}\n"
            "return float4(n,saturate(lerp(rough,.92,SnowCover)));"),180);
        auto* RoadNormal=Node<UMaterialExpressionVertexInterpolator>(M,-1030,-970);
        RoadNormal->Input.Connect(0,Node<UMaterialExpressionVertexNormalWS>(M,-1380,-970));
        Input(Film,TEXT("RainRate"),Param(TEXT("RainRate"),0,2110));
        Input(Film,TEXT("SurfaceNormal"),RoadNormal);
        Input(Film,TEXT("Control"),Control);
        Input(Film,TEXT("RoadFinish"),Markings,1);
        auto* RoadDetail=Param(TEXT("RoadDetail"),0,2270);
        Input(Film,TEXT("HighDetail"),RoadDetail);
        Bind(Film,TEXT("ScanRelief"));
        Bind(Film,TEXT("StreetPBR"));
        Film->OutputType=CMOT_Float4;
        Data->Normal.Connect(0,Half(Film,false,530));
        Data->Roughness.Connect(0,Half(Film,true,180));
        // With physical lamps, the asphalt reflects the source instead
        // of emitting a second row of regularly spaced orange pools.
        auto* Pools=Custom(TEXT("Street light pools"), TEXT(
            "if(HighDetail>.5) return 0.;\n"
            "float s=sin(Ribbon.y*.9)*.5+.5;return float3(1.,.59,.25)*NightAmount*"
            "(.018+.10*s*s)*smoothstep(400.,1100.,RoadTag.x);"), -310);
        Input(Pools,TEXT("HighDetail"),RoadDetail);
        Data->EmissiveColor.Connect(0,Pools);
    }
    else if (Style == TEXT("terrain"))
    {
        M->bTangentSpaceNormal=false;
        // Signed vertical distance from the same triangles that are visible.
        // Negative values are dry. Do not wet roads or the distant relief.
        const FString Bank = TEXT(
            "float edge=smoothstep(.05,.94,Ribbon.y);\n"
            "float wet=edge*smoothstep(-.095,.012,Ribbon.x);\n"
            "// Regional open water is drawn on the existing ground triangles.\n"
            "// The source reserves blue above both red and green for water.\n"
            "float blue=Tint.b-max(Tint.r,Tint.g);\n"
            "float water=smoothstep(.004,.078,blue);\n"
            "float sea=smoothstep(.15,.93,RoadTag.y)*(1.-smoothstep(160.,280.,Pcm.z));\n"
            "float milk=saturate(RoadTag.y-1.);\n"
            "float2 shore=Pcm.xy*.01; float phase=SecondsInScene;\n"
            "float coast=max(0.,RoadTag.x);\n"
            "// UV2 carries the source distance in m and wave reach. UV3.y\n"
            "// is zero on old tiles, 1 on land or fresh water, 2 at sea.\n"
            "float mapped=step(.5,SeaAir.z)*step(.0001,SeaBed.x)*step(.95,Beach.y);\n"
            "float offshore=saturate(Beach.y-1.)*mapped*(1.-smoothstep(160.,280.,Pcm.z));\n"
            "float sandy=smoothstep(.35,.70,Beach.x)*offshore;\n"
            "float reach=lerp(1.,saturate(SurfDepth.y)*SeaBed.y,mapped);\n"
            "float distanceToLand=lerp(coast,SurfDepth.x,mapped);\n"
            "sea=lerp(sea,offshore,mapped);\n"
            "milk=lerp(milk,SeaBed.z,mapped);\n"
            "float2 burst=frac(shore*.001)*6.2831853;\n"
            "float gust=.5+.24*sin(dot(burst,float2(4.,3.))+phase*.091)+.16*cos(dot(burst,float2(13.,-11.))-phase*.17);\n"
            "float windPower=saturate(.075*length(SeaAir.xy));\n");
        auto* SurfDepth=Node<UMaterialExpressionTextureCoordinate>(M,-1930,-1130);
        auto* Beach=Node<UMaterialExpressionTextureCoordinate>(M,-1930,-970);
        SurfDepth->CoordinateIndex=2;
        Beach->CoordinateIndex=3;
        auto CoastVector=[&](const TCHAR* Key,int32 Y)
        {
            auto* V=Node<UMaterialExpressionVectorParameter>(M,-1920,Y);
            V->ParameterName=FName(Key);
            V->DefaultValue=FLinearColor::Black;
            V->UpdateParameterGuid(true,true);
            return V;
        };
        auto* Profile=CoastVector(TEXT("SeaBed"),-800);
        auto* Flow=CoastVector(TEXT("SeaAir"),-560);
        auto* CoverSeason=CoastVector(TEXT("CoverSeason"),-1360);
        auto* GroundNormal=Node<UMaterialExpressionVertexInterpolator>(M,-1040,-990);
        GroundNormal->Input.Connect(0,Node<UMaterialExpressionVertexNormalWS>(M,-1380,-990));
        auto* GroundEye=Node<UMaterialExpressionWorldPosition>(M,-890,-1040);
        GroundEye->WorldPositionShaderOffset=WPT_CameraRelative;
        auto BindSea=[&](UMaterialExpressionCustom* E)
        {
            Input(E,TEXT("LandCover"),Base,4);
            Input(E,TEXT("CoverSeason"),CoverSeason);
            Input(E,TEXT("GroundEye"),GroundEye);
            Input(E,TEXT("SurfaceNormal"),GroundNormal);
            Input(E,TEXT("SurfDepth"),SurfDepth);
            Input(E,TEXT("Beach"),Beach);
            Input(E,TEXT("SeaBed"),Profile);
            Input(E,TEXT("SeaAir"),Flow);
        };
        const FString SoilDetail = TEXT(
            "// The original linear scan cells have a 32 texel wrap guard. World axes\n"
            "// are north/east in centimetres. Keep derivatives outside all masks.\n"
            "float2 groundUV=float2(Pcm.y,-Pcm.x)*.01;\n"
            "float2 dxGround=ddx(groundUV),dyGround=ddy(groundUV);\n"
            "float pixel=max(.0001,max(length(dxGround),length(dyGround)));\n"
            "float detailWeight=(1.-smoothstep(.04,.25,pixel))*(1.-water)*(1.-SnowCover)*LibraryReady;\n"
            "float grassMix=smoothstep(.013,.092,Tint.g-max(Tint.r,Tint.b))*(1.-wet);\n"
            "float forest=grassMix*(1.-smoothstep(.355,.438,Tint.g))*(1.-smoothstep(1.55,1.86,Tint.r/max(.01,Tint.b)));\n"
            "float tar=(1.-smoothstep(.155,.194,Tint.r))*smoothstep(.94,1.,Tint.b/max(.01,Tint.r));\n"
            "// Bend and rotate the survey scans over natural cover. Integer cycles\n"
            "// on each 1 km tile preserve phase when Unreal moves its local origin.\n"
            "float2 layerWind=frac(groundUV*.001)*6.2831853;\n"
            "float2 bend=sin(float2(dot(layerWind,float2(8.,11.)),dot(layerWind,float2(-9.,5.))))*1.34;\n"
            "bend+=sin(float2(dot(layerWind,float2(43.,-28.)),dot(layerWind,float2(26.,34.))))*.39;\n"
            "float2 grown=groundUV+bend;\n"
            "float2 plot=float2(dot(grown,float2(.8,.6)),dot(grown,float2(-.6,.8)));\n"
            "float2 grainUV=lerp(groundUV,plot,step(.5,grassMix));\n"
            "float2 scanUV=frac(grainUV*.25)*.46875+.015625;\n"
            "float2 stepX=dxGround*min(.25,.032/pixel)*.46875;\n"
            "float2 stepY=dyGround*min(.25,.032/pixel)*.46875;\n"
            "float2 tiles=scanUV+float2(.5*float(tar<.5),0.);\n"
            "float2 lawn=scanUV+float2(0.,.5);\n"
            "float2 leaves=scanUV+float2(.5,.5);\n"
            "float2 bladeUV=grown*.5;\n"
            "float leafBed=forest*smoothstep(-.14,.73,.49+.31*sin(dot(layerWind,float2(103.,66.)))+.27*cos(dot(layerWind,float2(28.,-74.))));\n");
        const FString Forecourt = TEXT(
            "// Neutral urban ground and the marked stone plaza. The angles here\n"
            "// describe scan variation only. The land and plaza markers still\n"
            "// choose the finish, and the original paving retains its joints.\n"
            "float lotHard=smoothstep(.191,.211,Tint.r)*(1.-smoothstep(.012,.035,abs(Tint.g-Tint.r)));\n"
            "lotHard*=smoothstep(.78,.909,Tint.b/max(.01,Tint.r))*smoothstep(.82,.96,abs(SurfaceNormal.z));\n"
            "lotHard*=(1.-grassMix)*(1.-wet)*(1.-water)*(1.-SnowCover)*LibraryReady*(1.-smoothstep(.24,1.35,pixel));\n"
            "float lotDamp=smoothstep(.22,.78,.5+.21*bend.x+.18*bend.y);\n"
            "float lotTurn=1.; float2 lotUV=tiles,lotDx=stepX,lotDy=stepY;\n"
            "float2 lotU=float2(1.,0.),lotV=float2(0.,1.);\n"
            "[branch] if(lotHard>.075 && detailWeight>.001){\n"
            "    // 250 four-metre patches per kilometre. Use the same cell\n"
            "    // after a change of origin, including negative coordinates.\n"
            "    float2 sheet=groundUV*.25;\n"
            "    uint2 blockID=uint2(int2(floor(sheet))+250000)%250u;\n"
            "    uint hLot=(blockID.x+blockID.y*7283u+59u)*0x7feb352du;\n"
            "    hLot^=hLot>>15; hLot*=0x846ca68bu; hLot^=hLot>>16;\n"
            "    float signLot=1.-2.*float(hLot&1u);\n"
            "    lotU=(hLot&2u)!=0u?float2(0.,signLot):float2(signLot,0.);\n"
            "    lotV=float2(-lotU.y,lotU.x);\n"
            "    float2 q=frac(sheet)-.5;\n"
            "    float2 phaseLot=float2(float((hLot>>2)&3u),float((hLot>>4)&3u))*.25;\n"
            "    lotUV=frac(float2(dot(q,lotU),dot(q,lotV))+.5+phaseLot)*.46875+float2(.515625,.015625);\n"
            "    lotDx=float2(dot(stepX,lotU),dot(stepX,lotV));\n"
            "    lotDy=float2(dot(stepY,lotU),dot(stepY,lotV));\n"
            "    // Each side returns to the identical original scan near its\n"
            "    // boundary. Blend sampled values, never wrapped coordinates.\n"
            "    lotTurn=smoothstep(.075,.42,lotHard)*smoothstep(.014,.156+.52*pixel,4.*(.5-max(abs(q.x),abs(q.y))));\n"
            "}\n");
        const FString TreeField = TEXT(
            "// Alpha contains WorldCover classes on PC terrain only. A legacy\n"
            "// alpha of one has no selection. Slope guards preserve steep rock.\n"
            "float source=255.*LandCover;\n"
            "float dryLand=CoverSeason.x*(1.-water)*(1.-wet)*(1.-smoothstep(232.,249.,source));\n"
            "float groundSlopeZ=saturate(abs(SurfaceNormal.z));\n"
            "float woods=saturate((128.-source)/96.)*dryLand*smoothstep(.38,.79,groundSlopeZ);\n"
            "float crops=saturate((source-128.)/96.)*dryLand*smoothstep(.976,.998,groundSlopeZ);\n"
            "float away=.01*length(GroundEye);\n"
            "float crowns=woods*smoothstep(400.,760.,away);\n"
            "float crisp=(1.-smoothstep(.2,.75,length(abs(dxGround)+abs(dyGround))/7.5));\n"
            "float3 dome=float3(0.,0.,.62);\n"
            "float2 pick=.5;\n"
            "// The game's 7.5 m canopy field, wrapped over the local km origin.\n"
            "// Keep fractional tree centres and discard subpixel crown normals.\n"
            "[branch] if(crowns*crisp>.002){\n"
            "    float2 q=frac(groundUV*.001)*133.;\n"
            "    int2 origin=int2(q);\n"
            "    float best=9.;\n"
            "    [unroll] for(int k=0;k<9;k++){\n"
            "        int2 nb=int2(k%3-1,k/3-1);\n"
            "        uint2 cell=uint2(origin+nb+133)%133u;\n"
            "        uint h=(cell.x+cell.y*7283u+59u)*0x7feb352du;\n"
            "        h^=h>>15; h*=0x846ca68bu; h^=h>>16;\n"
            "        float2 off=float2(h&1023u,(h>>10)&1023u)/1024.;\n"
            "        float2 delta=(frac(q)-float2(nb)-.12-.76*off)/(.62+.30*(float(h>>20)/4096.));\n"
            "        float d=dot(delta,delta);\n"
            "        if(d<best){\n"
            "            best=d; dome.xy=delta;\n"
            "            pick=frac(float2(dot(off,float2(7.3,1.)),dot(off,float2(3.1,5.7))));\n"
            "        }\n"
            "    }\n"
            "    dome.xy*=rsqrt(max(1.,best));\n"
            "    dome.z=sqrt(max(0.,1.-best));\n"
            "}\n");
        const FString Inland = TEXT(
            "// Inland water shares the regional terrain. UV1.x crosses zero\n"
            "// on the first 10 m land/water interval. A missing channel is\n"
            "// identically zero, including its derivatives. Leave separate\n"
            "// water meshes, low shore, offshore and dry cells unchanged.\n"
            "float bankD=RoadTag.x; float bankStep=fwidth(bankD);\n"
            "float2 rise=.01*float2(ddx(Pcm.z),ddy(Pcm.z));\n"
            "float bankMix=0.,bankWet=0.,bankHerb=0.,bankStone=0.;\n"
            "float2 bankSlope=0.;\n"
            "float bankReserved=max(max(RoadTag.y,Ribbon.y),Beach.y-1.);\n"
            "[branch] if(abs(bankD)<5. && abs(bankD)+bankStep>.0001 && bankReserved<=0.\n"
            "    && min(Pcm.z-580.,.72-pixel)>0. && water<1.){\n"
            "    // terrain.1.glsl gives the actual face three times the weight\n"
            "    // of the smoothed vertex normal on an estimated steep bank.\n"
            "    float3 face=cross(float3(dxGround,rise.x),float3(dyGround,rise.y));\n"
            "    float level=lerp(groundSlopeZ,abs(face.z)/max(length(face),1e-9),.75);\n"
            "    float bluff=1.-smoothstep(.925,.955,level);\n"
            "    float2 group=sin(6.2831853*plot*float2(.53,.29)+float2(3.7,0.));\n"
            "    float clump=.5+.28*group.x+.22*group.y;\n"
            "    float fade=smoothstep(580.,720.,Pcm.z)*(1.-smoothstep(.16,.72,pixel));\n"
            "    float width=smoothstep(-5.,-2.5,bankD)*(1.-smoothstep(3.5,5.,bankD));\n"
            "    bankWet=max(smoothstep(0.,.65,water),.74*smoothstep(-.5,3.4,bankD+.86*(clump-.5)));\n"
            "    bankMix=width*fade*max(max(bluff,bankWet),.72*smoothstep(.025,.11,Tint.r-Tint.b));\n"
            "    bankHerb=bluff*smoothstep(.36,.56,clump)*(1.-bankWet);\n"
            "    // A broken gravel toe, using the palette of stream-banks.js.\n"
            "    // The stone pattern is illustrative. Whole cycles per local\n"
            "    // kilometre keep the facets stationary across a rebase.\n"
            "    float fineBank=1.-smoothstep(.035,.16,pixel);\n"
            "    float2 bed=frac((groundUV+.46*bend)*.001)*float2(2720.,3380.);\n"
            "    bed+=float2(.72,-.58)*Pcm.z*.01+.37*group.yx;\n"
            "    float2 tile=floor(bed);\n"
            "    float3 rnd=frac(tile.xyx*float3(.1031,.1030,.0973));\n"
            "    rnd+=dot(rnd,rnd.yzx+33.33);\n"
            "    float2 seed=frac((rnd.xx+rnd.yz)*rnd.zy)-.5;\n"
            "    float2 chip=frac(bed)-.5+.22*seed;\n"
            "    float cap=1.-smoothstep(.032,.126+.044*seed.x,dot(chip,chip));\n"
            "    float pebble=fineBank*(1.-.67*bankHerb);\n"
            "    bankStone=pebble*((.46+.42*seed.y)*cap-.19);\n"
            "    bankSlope=pebble*cap*float2(-chip.y,chip.x);\n"
            "}\n");
        auto* BankColor = Custom(TEXT("Alluvial bank"), Bank + Soil + SoilDetail + Forecourt + TreeField + Inland + TEXT(
            "float2 p=float2(Pcm.y,-Pcm.x)*.01; float px=length(fwidth(p));\n"
            "float close=1-smoothstep(.08,.46,px); float gravel=1-smoothstep(.01,.084,px);\n"
            "float band=edge*smoothstep(-.38,-.12,Ribbon.x);\n"
            "float speckle=frac(52.982*frac(dot(floor(p*48),float2(.06711,.00583))))-.5;\n"
            "float grain=.22*speckle*gravel+.052*sin(p.x*3.6+sin(p.y*4.1))*cos(p.y*2.1)*close;\n"
            "float green=smoothstep(.018,.116,Tint.g-max(Tint.r,Tint.b));\n"
            "float field=max(crops,smoothstep(1.7,1.91,min(Tint.r,Tint.g)/max(.01,Tint.b)));\n"
            "float furrow=sin(dot(p,float2(4.2286,9.1483))+.18*mottling);\n"
            "float3 pasture=Tint*float3(.49,.54,.396)*(.99+.43*mottling+grain);\n"
            "pasture*=1.+field*furrow*.065*(1.-smoothstep(.1,.48,px));\n"
            "float3 soil=lerp(Tint*.79,pasture,green);\n"
            "// Reuse the continuous damp and dry variation between the scans.\n"
            "soil*=1.+lotHard*(.38*mottling+.142*(.5-lotDamp)-.078*Wetness*lotDamp);\n"
            "// The broad pattern survives the walk-to-aerial transition. Use the\n"
            "// game's grass photograph at two scales to split up the tiled scans.\n"
            "if(LibraryReady>.5 && grassMix>.001 && water<.999 && pixel<9.){\n"
            "    float2 large=grown.x*float2(.014,.019)+grown.y*float2(-.019,.014);\n"
            "    float2 mid=grown.x*float2(.057,-.041)+grown.y*float2(.041,.057);\n"
            "    float tone=Texture2DSampleGrad(Turf,TurfSampler,large,dxGround*.024,dyGround*.024).g-.502;\n"
            "    float hue=Texture2DSampleGrad(Turf,TurfSampler,mid,dxGround*.07,dyGround*.07).g-.502;\n"
            "    float straw=smoothstep(.065,.29,tone+.71*hue+.39*mottling);\n"
            "    float3 clump=lerp(float3(.92,1.,.97),float3(1.32,1.08,.79),straw);\n"
            "    float grade=clamp(.97+.64*tone+.51*hue,.61,1.37);\n"
            "    soil*=lerp(1.,clump*grade,grassMix*(1.-smoothstep(2.,9.,pixel)));\n"
            "}\n"
            "if(detailWeight>.001){\n"
            "    float3 pigment=1.;\n"
            "    if(grassMix<.999){\n"
            "        pigment=Texture2DSampleGrad(ScanTint,ScanTintSampler,lotUV,lotDx,lotDy).rgb*1.99219;\n"
            "        float2 broom=float2(dot(groundUV,lotU),dot(groundUV,lotV))*.5;\n"
            "        float2 bx=float2(dot(dxGround,lotU),dot(dxGround,lotV))*.5;\n"
            "        float2 by=float2(dot(dyGround,lotU),dot(dyGround,lotV))*.5;\n"
            "        float t=Texture2DSampleGrad(StreetGrain,StreetGrainSampler,broom,bx,by).b-.502;\n"
            "        [branch] if(lotTurn<.999){\n"
            "            float3 still=Texture2DSampleGrad(ScanTint,ScanTintSampler,tiles,stepX,stepY).rgb*1.99219;\n"
            "            float bed=Texture2DSampleGrad(StreetGrain,StreetGrainSampler,groundUV*.5,dxGround*.5,dyGround*.5).b-.502;\n"
            "            pigment=lerp(still,pigment,lotTurn); t=lerp(bed,t,lotTurn);\n"
            "        }\n"
            "        pigment*=1.+t*.73;\n"
            "    }\n"
            "    if(grassMix>.001){\n"
            "        float3 moss=Texture2DSampleGrad(ScanTint,ScanTintSampler,lawn,stepX,stepY).rgb*1.99219;\n"
            "        if(leafBed>.01){\n"
            "            float3 fall=Texture2DSampleGrad(ScanTint,ScanTintSampler,leaves,stepX,stepY).rgb*1.99219;\n"
            "            moss=lerp(moss,fall*float3(.86,.57,.52),leafBed);\n"
            "        }\n"
            "        float bladeClose=(1.-smoothstep(.012,.089,pixel))*(1.-leafBed);\n"
            "        if(bladeClose>.001){\n"
            "            // Short parallax through the upper blades. No offset is ever\n"
            "            // applied to the collision mesh or to the actual river edge.\n"
            "            float2 toward=float2(-GroundEye.y,GroundEye.x)/max(150.,abs(GroundEye.z));\n"
            "            float gust=sin(dot(layerWind,float2(101.,76.))-phase*1.89);\n"
            "            float2 high=bladeUV+clamp(toward,-2.,2.)*.019+.004*gust;\n"
            "            float a=Texture2DSampleGrad(Turf,TurfSampler,bladeUV,dxGround*.5,dyGround*.5).g;\n"
            "            float b=Texture2DSampleGrad(Turf,TurfSampler,high,dxGround*.5,dyGround*.5).g;\n"
            "            float tips=smoothstep(.51,.72,b)*.86;\n"
            "            moss*=1.+bladeClose*clamp((a-.502)*1.24+tips*.62-.086,-.51,.92);\n"
            "        }\n"
            "        pigment=lerp(pigment,moss,grassMix);\n"
            "    }\n"
            "    float atten=1.-smoothstep(.017,.114,pixel);\n"
            "    soil*=lerp(1.,clamp(pigment,.23,1.96),detailWeight*(.29+.59*atten));\n"
            "}\n"
            "// Subtle joint cuts only on the game's neutral granite square marker.\n"
            "float plaza=(1.-smoothstep(.003,.01,abs(Tint.g-1.012*Tint.r)))*smoothstep(.266,.294,Tint.r);\n"
            "if(plaza>.01 && pixel<.16){\n"
            "    float2 at=groundUV*float2(1.25,2.5);\n"
            "    at.x+=.5*frac(floor(at.y)*.5)*2.;\n"
            "    float2 dist=(.5-abs(frac(at)-.5))*float2(.8,.4);\n"
            "    float cut=(1.-smoothstep(.002,.009+.5*pixel,min(dist.x,dist.y)))*saturate(.014/pixel);\n"
            "    soil*=1.-.52*cut*plaza;\n"
            "}\n"
            "[branch] if(bankMix>.001){\n"
            "    float3 greenBank=lerp(float3(.046,.066,.026),float3(.092,.1,.046),saturate(.5+1.8*mottling));\n"
            "    greenBank=lerp(greenBank,float3(.143,.104,.046),.78*CoverSeason.z);\n"
            "    float3 earthBank=lerp(float3(.148,.122,.084),float3(.190,.194,.186),saturate(.5+bankStone+.63*mottling));\n"
            "    float3 mat=lerp(earthBank,greenBank,bankHerb);\n"
            "    mat=lerp(mat,lerp(float3(.056,.045,.031),float3(.038,.048,.034),water),bankWet);\n"
            "    soil=lerp(soil,mat*(1.+bankStone+.35*grain+.32*mottling),.83*bankMix);\n"
            "}\n"
            "float3 sediment=lerp(soil,float3(.116,.102,.075),band*.83);\n"
            "// Waterline deposits and gravel share the same metre-scale field across tiles.\n"
            "float strand=edge*(1.-smoothstep(.035,.16+px,abs(Ribbon.x+.11+.17*mottling)));\n"
            "float aggregate=0.;\n"
            "if(band>.01 && px<.105){\n"
            "    float2 cell=p*6.2+float2(mottling*3.,mottling)+.22*sin(p.yx*3.1);\n"
            "    float2 base=floor(cell); float dist=1.; float albedo=0.;\n"
            "    [unroll] for(int i=0;i<9;i++){\n"
            "        float2 neighbour=float2(i%3-1,i/3-1);\n"
            "        float3 h=frac((base+neighbour).xyx*float3(.1031,.1030,.0973));\n"
            "        h+=dot(h,h.yzx+33.33);float2 seed=frac((h.xx+h.yz)*h.zy);\n"
            "        float2 o=frac(cell)-neighbour-.1-.8*seed;\n"
            "        float d=dot(o,o)*(.77+.41*seed.y)+.22*o.y*o.y;\n"
            "        if(d<dist){ dist=d; albedo=seed.x-.34; }\n"
            "    }\n"
            "    aggregate=(albedo*(1.-smoothstep(.03,.19+px,dist))-.06)*(1.-smoothstep(.022,.105,px));\n"
            "}\n"
            "float damp=max(wet,.72*Wetness); float3 dry=sediment*(.87+grain*(.43+.57*band)+.38*mottling+.56*aggregate*band)*(1-.39*damp-.24*strand);\n"
            "// Local season, height and the pre-existing stand mask determine\n"
            "// needleleaf share. Keep the original ground exposed near the camera.\n"
            "[branch] if(woods>.002){\n"
            "    float fall=CoverSeason.y, bare=CoverSeason.z;\n"
            "    float cover=smoothstep(-.22,.28,mottling+.09*sin(dot(layerWind,float2(6.,-3.))));\n"
            "    float under=woods*(1.-smoothstep(300.,690.,away))*(1.-bare);\n"
            "    dry*=lerp(1.,float3(.57,.69,.60)*(1.-.46*cover),under);\n"
            "    float stand=smoothstep(.5,.66,.52+.19*sin(dot(layerWind,float2(5.,-3.)))+.15*cos(dot(layerWind,float2(2.,7.)))+.1*(groundSlopeZ-.9)+.000002*Pcm.z);\n"
            "    float share=lerp(.07,.72,stand);\n"
            "    float pine=lerp(share,step(pick.y,share),crisp);\n"
            "    float v=.65*lerp(.5,pick.x,crisp)+.35*cover;\n"
            "    float3 oak=lerp(float3(.03,.056,.016),float3(.07,.104,.03),v);\n"
            "    float3 gold=lerp(lerp(float3(.118,.041,.016),float3(.158,.078,.023),smoothstep(.2,.55,v)),float3(.066,.074,.026),smoothstep(.58,.8,v));\n"
            "    oak=lerp(oak,gold,fall);\n"
            "    oak=lerp(oak,lerp(float3(.056,.046,.038),float3(.1,.081,.065),v),bare);\n"
            "    float3 tree=lerp(oak,lerp(float3(.02,.04,.021),float3(.036,.062,.03),v),pine);\n"
            "    float gap=lerp(.36,.58,bare*(1.-pine));\n"
            "    tree*=lerp(.86,lerp(gap,1.16,smoothstep(0.,.85,dome.z)),crisp)*(.86+.28*cover);\n"
            "    float shelter=(1.-smoothstep(.03,.78,dome.z))*crisp;\n"
            "    tree*=lerp(1.,float3(.69,.76,.82),shelter);\n"
            "    dry=lerp(dry,tree*(1.-.28*damp),crowns);\n"
            "}\n"
            "float snowHold=lerp(1.,.51*lerp(.8,smoothstep(.35,.95,dome.z),crisp),crowns);\n"
            "dry=lerp(dry,float3(.78,.84,.91),saturate(SnowCover*snowHold*(1.-wet)*(.87+.36*mottling)));\n"
            "ShoreFilm=0.; ShoreFoam=0.;\n"
            "if(water<.001 && (sandy<.001 || distanceToLand < -12.)) return dry;\n"
            "// The original sea tone blends across the peninsula. Retain the pale\n"
            "// sand in clear shallows and mute transmission in silty harbours.\n"
            "float shallows=(1.-smoothstep(1.,15.,coast+2.*mottling))*sea;\n"
            "float3 deep=lerp(float3(.006,.043,.085),float3(.071,.093,.067),milk*milk);\n"
            "float3 bed=lerp(float3(.061,.279,.265),float3(.116,.097,.058),smoothstep(.0,.67,milk));\n"
            "float3 colour=lerp(float3(.015,.063,.061),lerp(deep,bed,shallows*.81),sea);\n"
            "float surf=coast*.88+phase*1.42+sin(dot(shore,float2(.12,-.19)))+.83*mottling;\n"
            "float wash=pow(saturate(.5+.5*cos(surf)),6.)*shallows*(1.-smoothstep(2.,8.,coast));\n"
            "float foam=saturate(wash*(.41+1.74*mottling+.8*speckle*gravel)*(1.-milk));\n"
            "[branch] if(offshore>.001){\n"
            "    // The source map estimates the slope of rock and sand and the\n"
            "    // attenuation of each colour over a round trip to the bed.\n"
            "    float d=distanceToLand;\n"
            "    float bank=smoothstep(.05,.95,Beach.x);\n"
            "    float depth=max(0.,d+.8)*SeaBed.x*(1.+.35*(gust-.5))*exp2(2.4*(1.-bank));\n"
            "    depth+=.00012*d*d;\n"
            "    float3 beach=float3(.46,.39,.25)*(.93+.38*mottling+.12*grain);\n"
            "    float3 bottom=lerp(float3(.075,.078,.060)*(.97+.57*mottling),lerp(float3(.56,.52,.41),beach*.8,smoothstep(0.,.2,milk)),sandy);\n"
            "    float3 waterBody=SeaDeep*(.84+.34*gust)*(.98+.34*mottling);\n"
            "    waterBody=lerp(waterBody,float3(.17,.21,.17),milk*(1.-smoothstep(10.,150.,d))*sandy*(.55+.45*SurfDepth.y));\n"
            "    // The lit surface already reflects the sky. Only transmit the\n"
            "    // part that can leave the water. Use the same grazing limit\n"
            "    // as terrain.1.glsl and a refracted return path to the sand.\n"
            "    float air=saturate(abs(GroundEye.z)/max(1.,length(GroundEye)));\n"
            "    float under=rsqrt(.4375+.5625*air*air);\n"
            "    float grazing=1.-air;\n"
            "    float reflectance=min(.72,.0204+.9796*grazing*grazing*grazing*grazing*grazing);\n"
            "    float3 through=exp(-SeaFade*depth*(1.+under));\n"
            "    float3 emerging=(1.-reflectance)*lerp(waterBody,.5625*bottom,through);\n"
            "    colour=lerp(colour,emerging,offshore);\n"
            "    float move=phase*.13+.23*sin(dot(burst,float2(13.,-7.)))+.087*sin(dot(burst,float2(-41.,61.)))+.29*mottling;\n"
            "    float beat=frac(move),amp=(1.2+5.*reach)*(.80+.4*gust);\n"
            "    float lip=d+amp*(smoothstep(0.,.24,beat)*(1.-smoothstep(.22,1.,beat))-.40)+.72*mottling;\n"
            "    float film=smoothstep(-.12-.7*px,.12+.7*px,lip);\n"
            "    float dampSand=(1.-smoothstep(.55*amp,.8*amp+1.2,-d))*sandy;\n"
            "    dry=lerp(dry,beach,sandy*smoothstep(-9.,0.,d))*(1.-.42*dampSand*(1.-.5*film));\n"
            "    water=lerp(water,film,sandy*(1.-smoothstep(12.,18.,abs(d))));\n"
            "    float late=(1.-smoothstep(.05,.3+px,abs(lip-.12)))*(1.-.7*smoothstep(.35,1.,beat));\n"
            "    float chop=frac(d*.086+move+.32*mottling);\n"
            "    float breaker=(1.-smoothstep(.03,.15+.04*px,abs(chop-.48)))*(1.-smoothstep(1.,27.,d));\n"
            "    foam=saturate((late*sandy+breaker*reach)*(.61+1.6*mottling+speckle*.48*gravel)/(1.+.20*px));\n"
            "}\n"
            "// Keep the original open-water and inland fallback. On mapped\n"
            "// shores foam occludes the bed and scatters the reflection.\n"
            "ShoreFilm=saturate(water*offshore);\n"
            "ShoreFoam=ShoreFilm*foam;\n"
            "float3 seaLight=colour*(.94+.31*mottling)*(1.-offshore*foam);\n"
            "return lerp(dry,seaLight+float3(.56,.61,.59)*foam,water);"), -620);
        for (const TCHAR* Name:{TEXT("ShoreFilm"),TEXT("ShoreFoam")})
        {
            auto& Extra=BankColor->AdditionalOutputs.AddDefaulted_GetRef();
            Extra.OutputName=FName(Name);
            Extra.OutputType=CMOT_Float1;
        }
        BankColor->RebuildOutputs();
        BindSea(BankColor);
        Input(BankColor,TEXT("SeaDeep"),CoastVector(TEXT("SeaDeep"),-310));
        Input(BankColor,TEXT("SeaFade"),CoastVector(TEXT("SeaFade"),-70));
        Bind(BankColor,TEXT("ScanTint"));
        Bind(BankColor,TEXT("StreetGrain"));
        Bind(BankColor,TEXT("Turf"));
        Data->BaseColor.Connect(0,BankColor);
        auto* SeaSpecular=Node<UMaterialExpressionLinearInterpolate>(M,-150,590);
        SeaSpecular->A.Connect(0,SurfaceSpecular);
        SeaSpecular->B.Connect(0,Param(TEXT("InterfaceSpecular"),.255f,760));
        SeaSpecular->Alpha.Connect(1,BankColor);
        Data->Specular.Connect(0,SeaSpecular);
        auto* Relief = Custom(TEXT("Coastal relief"), Bank + Drops + SoilDetail + Forecourt + TreeField + Inland + TEXT(
            "float3 n=normalize(SurfaceNormal);float field=length(fwidth(shore));\n"
            "float fine=1.-smoothstep(.025,.18,field);\n"
            "float rough=lerp(lerp(.87,.36,max(wet,.65*Wetness)),.94,SnowCover*(1.-wet));\n"
            "// The original porous forecourt darkens in low spots when wet.\n"
            "rough=lerp(rough,lerp(.87,lerp(.69,.49,lotDamp),Wetness),lotHard);\n"
            "float2 grit=frac(shore*42.);float3 h=frac(floor(shore*42.).xyx*float3(.1031,.1030,.0973));\n"
            "h+=dot(h,h.yzx+33.33);float2 slopes=frac((h.xx+h.yz)*h.zy)-.5;\n"
            "float2 bump=.16*slopes*grit*(1.-grit)*6.*fine*(1.-SnowCover);\n"
            "n=normalize(n+float3(bump,0.));\n"
            "if(detailWeight>.001){\n"
            "    float3 groundSlope=0.;\n"
            "    if(grassMix<.999){\n"
            "        groundSlope=Texture2DSampleGrad(ScanRelief,ScanReliefSampler,lotUV,lotDx,lotDy).rgb-.502;\n"
            "        groundSlope.xy=lotU*groundSlope.x+lotV*groundSlope.y;\n"
            "        [branch] if(lotTurn<.999) groundSlope=lerp(\n"
            "            Texture2DSampleGrad(ScanRelief,ScanReliefSampler,tiles,stepX,stepY).rgb-.502,groundSlope,lotTurn);\n"
            "    }\n"
            "    if(grassMix>.001){\n"
            "        float3 sprouts=Texture2DSampleGrad(ScanRelief,ScanReliefSampler,lawn,stepX,stepY).rgb-.502;\n"
            "        if(leafBed>.01) sprouts=lerp(sprouts,\n"
            "            Texture2DSampleGrad(ScanRelief,ScanReliefSampler,leaves,stepX,stepY).rgb-.502,leafBed);\n"
            "        if(pixel<.089 && leafBed<.99){\n"
            "            float2 blades=Texture2DSampleGrad(Turf,TurfSampler,bladeUV,dxGround*.5,dyGround*.5).rb-.502;\n"
            "            if(grassMix>=.5) sprouts.xy=float2(dot(sprouts.xy,float2(.8,-.6)),dot(sprouts.xy,float2(.6,.8)));\n"
            "            sprouts.xy+=blades*(1.-leafBed)*(1.-smoothstep(.012,.089,pixel));\n"
            "        }\n"
            "        groundSlope=lerp(groundSlope,sprouts,grassMix);\n"
            "    }\n"
            "    float3 relief=float3(-groundSlope.y,groundSlope.x,0.)*detailWeight*(1.-.72*wet);\n"
            "    n=normalize(n+(relief-n*dot(relief,n))*(.84+.24*grassMix));\n"
            "    rough=clamp(rough+detailWeight*(groundSlope.z*.31-.085*grassMix),.14,.96);\n"
            "}\n"
            "float2 crownSlope=float2(-dome.y,dome.x)*crisp*crowns*lerp(.95,.6,CoverSeason.z);\n"
            "float2 rows=float2(-.908,.42)*crops*(1.-smoothstep(.045,.27,pixel))*.082*cos(dot(groundUV,float2(4.2286,9.1483)));\n"
            "float coat=bankMix*(1.-SnowCover);\n"
            "rough=lerp(rough,lerp(.87,.39,max(bankWet,.81*Wetness)),coat);\n"
            "float3 lift=float3(crownSlope+rows*(1.-SnowCover)+.78*coat*bankSlope,0.);\n"
            "n=normalize(n+lift-n*dot(n,lift));\n"
            "if(water>.001){\n"
            "    float foot=sqrt(max(.000001,abs(dxGround.x*dyGround.y-dxGround.y*dyGround.x)));\n"
            "    float calm=smoothstep(-5.,30.,distanceToLand)*lerp(.25,1.,reach);\n"
            "    float tall=(.35+.9*gust)*(.78+.65*windPower)*lerp(.40,1.,sea);\n"
            "    // Quantise the source 8192 m swell to whole cycles per 1 km\n"
            "    // so shifting the regional origin never changes wave phase.\n"
            "    float2 k0=float2(-9.,14.),k1=float2(18.,9.),k2=float2(-20.,28.);\n"
            "    float2 slope=.62*k0*cos(dot(burst,k0)+.95*phase);\n"
            "    slope+=.46*k1*cos(dot(burst,k1)+1.11*phase)+.30*k2*cos(dot(burst,k2)+1.42*phase);\n"
            "    slope*=.0081681*sea*calm*smoothstep(.25,.75,gust)*(1.-smoothstep(3.,14.,foot))*(1.-smoothstep(10.,45.,field));\n"
            "    float2 dir=SeaAir.xy/max(1.,length(SeaAir.xy));\n"
            "    float lost=0.;\n"
            "    [unroll] for(int l=0;l<4;l++){\n"
            "        float2 f=l==0?float2(141.,93.):l==1?float2(310.,390.):l==2?float2(1170.,1310.):float2(4700.,3900.);\n"
            "        float2 go=l==0?float2(-.09,.13):l==1?float2(.26,.21):l==2?float2(-.55,-.70):float2(-1.50,1.10);\n"
            "        float width=l==0?9.:l==1?2.8:l==2?.8:.22;\n"
            "        float fade=(1.-smoothstep(.28*width,width,foot))*(1.-smoothstep(1.5*width,4.*width,field));\n"
            "        lost+=(1.-fade)*.25;\n"
            "        [branch] if(fade>.001){\n"
            "            // Periodic value noise and its analytic slope. Four\n"
            "            // independent scales break up regular crossed ripples.\n"
            "            float2 at=frac(shore*.001+phase*(go/f))*f;\n"
            "            uint2 c=uint2(floor(at)),d=(c+1u)%uint2(f);\n"
            "            uint4 ix=uint4(c.x,d.x,c.x,d.x),iy=uint4(c.y,c.y,d.y,d.y);\n"
            "            uint4 seed=(ix+iy*5231u+uint(l)*37517029u+1u)*0x7feb352du;\n"
            "            seed^=seed>>15;seed*=0x846ca68bu;seed^=seed>>16;\n"
            "            float4 taps=float4(seed&65535u)/65535.;\n"
            "            float2 xy=frac(at),a=xy*xy*(3.-2.*xy),delta=6.*xy*(1.-xy);\n"
            "            float2 dif=taps.yz-taps.xx; float crossTerm=taps.x-taps.y-taps.z+taps.w;\n"
            "            float h0=taps.x+dot(a,dif)+crossTerm*a.x*a.y;\n"
            "            float2 grad=delta*(dif+crossTerm*a.yx);\n"
            "            float crest=2.*h0-1.;\n"
            "            if(l<2)grad*=-2.*sign(crest)*smoothstep(0.,.12,abs(crest))*f*.001;\n"
            "            float gain=l==0?.42*(.35+.65*calm):l==1?.13*(.5+.5*calm):l==2?.075:.034;\n"
            "            grad+=.54*windPower*dir*dot(grad,dir);\n"
            "            slope-=grad*fade*tall*gain;\n"
            "        }\n"
            "    }\n"
            "    n=normalize(lerp(n,float3(slope+.09*puddleSlope,1.),water));\n"
            "    rough=lerp(rough,.105+.144*lost+.062*RainRate+.04*milk+.036*windPower,water);\n"
            "}\n"
            "return float4(n,rough);"),-310);
        BindSea(Relief);
        Input(Relief,TEXT("RainRate"),Param(TEXT("RainRate"),0,2110));
        Bind(Relief,TEXT("ScanRelief"));
        Bind(Relief,TEXT("Turf"));
        Relief->OutputType=CMOT_Float4;
        Data->Normal.Connect(0,Half(Relief,false,480));
        auto* Breaker=Node<UMaterialExpressionLinearInterpolate>(M,-90,190);
        Breaker->A.Connect(0,Half(Relief,true,90));
        Breaker->ConstB=.85f;
        Breaker->Alpha.Connect(2,BankColor);
        Data->Roughness.Connect(0,Breaker);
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
            "float3 body=float3(.011,.038,.047)*(.87+.16*light);\n"
            "// Refracted light fades with depth and pixel footprint.\n"
            "float2 wave=p*float2(3.4,4.7)+sin(p.yx*2.1+t*.72)+cos(p*.8-t*.47);\n"
            "float focus=saturate(1.-abs(sin(wave.x)+cos(wave.y))*3.2);\n"
            "grit*=1.+.37*focus*focus*(1.-smoothstep(.04,.24,px))*(1.-NightAmount);\n"
            "return lerp(body,grit,exp(-depth*float3(7.,4.8,3.9)));"), -620));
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
            "return .095+.14*(1-smoothstep(.006,.12,depth))+.08*smoothstep(.13,1.6,px);"), 40);
        Clarity->OutputType = CMOT_Float1;
        Data->Roughness.Connect(0, Clarity);
        Data->Specular.Connect(0, Param(TEXT("InterfaceSpecular"), .255f, 760));
    }
    else
    {
        Data->BaseColor.Connect(0, Base);
        auto* Off = Node<UMaterialExpressionPerInstanceCustomData>(M,-1510,1640);
        Off->DataIndex=0;
        Off->ConstDefaultValue=0.f;
        auto* LensOff = Node<UMaterialExpressionVertexInterpolator>(M,-1080,1640);
        LensOff->Input.Connect(0,Off);
        Glow = Custom(TEXT("Lens"), TEXT("return float3(LensR,LensG,LensB)*lerp(.12,1.,NightAmount)*lerp(1.,Tint,VertexLight)*(1.-saturate(LensOff));"), -500);
        Input(Glow, TEXT("LensOff"), LensOff);
        Input(Glow, TEXT("VertexLight"), Param(TEXT("LensTint"), 0, 1510));
        Input(Glow, TEXT("LensR"), Param(TEXT("LensR"), 0, 760));
        Input(Glow, TEXT("LensG"), Param(TEXT("LensG"), 0, 910));
        Input(Glow, TEXT("LensB"), Param(TEXT("LensB"), 0, 1060));
        Data->EmissiveColor.Connect(0, Glow);
    }
    if (bWindTree && Style==TEXT("prop"))
    {
        // src/tree-wind.js, in UE centimetres. The matched wood and twigs
        // sway together above the first 30 percent of their shared pivot.
        // Bound includes the tallest 17 m survey tree at the 20 m/s cap.
        M->MaxWorldPositionOffsetDisplacement=156.f;
        auto* Local=Node<UMaterialExpressionLocalPosition>(M,-1500,-1100);
        Local->IncludedOffsets=EPositionIncludedOffsets::ExcludeOffsets;
        Local->LocalOrigin=ELocalPositionOrigin::Instance;
        auto* Eye=Node<UMaterialExpressionWorldPosition>(M,-1500,-1280);
        Eye->WorldPositionShaderOffset=WPT_CameraRelativeNoOffsets;
        auto* Oscillation=Custom(TEXT("Tree wind"),TEXT(
            "#if defined(SHADOW_DEPTH_SHADER) && SHADOW_DEPTH_SHADER\n"
            "return float3(0.f,0.f,0.f);\n"
            "#else\n"
            "float sy=max(TreeLocal.z*.01f-.3f,0.f);\n"
            "float pixels=TreeSpan*TreeLens/max(1.f,length(TreeEye));\n"
            "float blend=smoothstep(110.f,178.f,pixels);\n"
            "float motion=.825f+.175f*sin(SecondsInScene*2.5f+TreePhase);\n"
            "float shift=sy*sy*motion*TreeSpan*blend;\n"
            "return float3(TreeNorth*shift,TreeEast*shift,0.f);\n"
            "#endif\n"),-1300);
        Input(Oscillation,TEXT("TreeLocal"),Local);
        Input(Oscillation,TEXT("TreeEye"),Eye);
        for (uint32 I=0;I<2;++I)
        {
            auto* TreeData=Node<UMaterialExpressionPerInstanceCustomData>(M,-1500,-1450-int32(I)*150);
            TreeData->DataIndex=I;
            TreeData->ConstDefaultValue=0.f;
            Input(Oscillation,I==0 ? TEXT("TreeSpan") : TEXT("TreePhase"),TreeData);
        }
        Input(Oscillation,TEXT("TreeNorth"),Param(TEXT("TreeNorth"),0,-1800));
        Input(Oscillation,TEXT("TreeEast"),Param(TEXT("TreeEast"),0,-1980));
        Input(Oscillation,TEXT("TreeLens"),Param(TEXT("TreeLens"),0,-2160));
        Data->WorldPositionOffset.Connect(0,Oscillation);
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
            if (bWindTree && Style==TEXT("prop") && Alpha==TEXT("Mask300000") &&
                !DoubleSided && !bFixtureTint && Opacity && Layers.Num()==1)
            {
                // tree-art.mjs already duplicates each spray with the same
                // crown normal. Preserve those faces and the existing mask.
                // sprayUv flipped to glTF puts bare twigs in cells 0..2,
                // leaves in 3..10, pine in 11 and dry remnants in 12..15.
                M->SetShadingModel(MSM_TwoSidedFoliage);
                auto* LeafScatter=Custom(TEXT("Tree transmission"),TEXT(
                    "float cell=floor(Ribbon.x*4.)+4.*floor(Ribbon.y*4.);\n"
                    "float blade=step(3.,cell)*(1.-step(12.,cell));\n"
                    "float thin=blade*smoothstep(.002,.032,LeafColour.g-LeafColour.b);\n"
                    "float vein=saturate(LeafColour.g*5.5+.45*(1.-saturate(LeafAlpha)));\n"
                    "LeafSpecular=DrySpecular*lerp(1.,.22,thin);\n"
                    "float day=smoothstep(0.,.10,LeafSun.z);\n"
                    "return saturate(LeafColour*float3(1.42,1.15,.45)*(.42+.58*vein)*(.8*thin*day));"),-585);
                // misc.fol.2.1.glsl supplies the colour and vein response.
                // UE evaluates incidence, directional scatter and shadow.
                // The .8 gain estimates the match between the two lobes.
                auto& Gloss=LeafScatter->AdditionalOutputs.AddDefaulted_GetRef();
                Gloss.OutputName=TEXT("LeafSpecular");
                Gloss.OutputType=CMOT_Float1;
                Input(LeafScatter,TEXT("LeafColour"),E);
                Input(LeafScatter,TEXT("LeafAlpha"),Opacity);
                Input(LeafScatter,TEXT("DrySpecular"),SurfaceSpecular);
                Input(LeafScatter,TEXT("LeafSun"),Node<UMaterialExpressionSkyAtmosphereLightDirection>(M,-1320,-630));
                LeafScatter->RebuildOutputs();
                Data->SubsurfaceColor.Connect(0,LeafScatter);
                Data->Specular.Connect(1,LeafScatter);
            }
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
    if (Style==TEXT("prop") && Layers.Contains(TEXT("ShopRooms")) && Glow)
    {
        M->bTangentSpaceNormal=false;
        auto* Front=Custom(TEXT("Landmark frontage"),TEXT(
            "// UV0 still reads the original one-row glow / roughness atlas.\n"
            "// UV1 has a constant category and coordinates along the source rectangle.\n"
            "FrontGlow=SourceLight;\n"
            "FrontRough=Dry;\n"
            "float3 N=normalize(Outward);\n"
            "FrontAxis=N;\n"
            "float2 q=float2((frac(RoadTag.x)-.125)*(4./3.),RoadTag.y);\n"
            "float2 qx=ddx(RoadTag)*float2(4./3.,1.),qy=ddy(RoadTag)*float2(4./3.,1.);\n"
            "float3 px=ddx(Pcm)*.01,py=ddy(Pcm)*.01;\n"
            "float det=qx.x*qy.y-qx.y*qy.x;\n"
            "float3 delta=(FrontEye-Pcm)*.01;\n"
            "float dist=length(delta);\n"
            "int kind=int(floor(RoadTag.x));\n"
            "[branch] if(kind<1 || kind>6 || abs(det)<1.e-14 || dist>460. || LibraryReady<.5) return Tint;\n"
            "float3 U=(px*qy.y-py*qx.y)/det,V=(py*qx.x-px*qy.x)/det;\n"
            "float2 extent=float2(length(U),length(V));\n"
            "[branch] if(any(extent<float2(.3,.29)) || any(extent>210.))return Tint;\n"
            "U/=extent.x; V/=extent.y;\n"
            "q=saturate(q);\n"
            "float2 pos=q*extent;\n"
            "float2 gx=qx*extent,gy=qy*extent;\n"
            "float aa=clamp(max(length(gx),length(gy)),.0008,.45);\n"
            "float nearFade=1.-smoothstep(.055,.205,aa);\n"
            "float3 eye=delta/max(.01,dist);\n"
            "float face=abs(dot(N,eye));\n"
            "float2 press=min(q,1.-q)*extent;\n"
            "float edge=min(press.x,press.y);\n"
            "float2 tex=pos*.5;\n"
            "float3 grain=Texture2DSampleGrad(StreetGrain,StreetGrainSampler,tex,gx*.5,gy*.5).rgb-.502;\n"
            "float3 relief=Texture2DSampleGrad(StreetPBR,StreetPBRSampler,tex,gx*.5,gy*.5).rgb-.502;\n"
            "float fade=1.-smoothstep(235.,455.,dist);\n"
            "float3 base=Tint;\n"
            "float rough=Dry;\n"
            "float3 lit=SourceLight;\n"
            "float2 shift=0.;\n"
            "[branch] if(kind<=2){\n"
            " bool stall=kind==2;\n"
            " // Each fitted bay stops at its jambs, floor and soffit. Tall curtain\n"
            " // walls repeat vertically within the same lit / unlit source rectangle.\n"
            " float2 grid=stall?float2(1.,1.):max(1.,round(extent/float2(5.25,3.19)));\n"
            " float2 size=extent/grid;\n"
            " float2 cell=min(grid-1.,floor(q*grid));\n"
            " float2 local=saturate(q*grid-cell);\n"
            " float2 rim=min(local,1.-local)*size;\n"
            " float lip=min(rim.x,rim.y);\n"
            " // Avoid quantisation seams by keying the room on its local bay number,\n"
            " // the authored tint and the single light bucket, not the camera origin.\n"
            " float3 salt=frac(float3(cell.x+Tint.b*19.,cell.y+Tint.g*23.,Ribbon.x*35.+Tint.r*17.)*float3(.1031,.11369,.13787));\n"
            " salt+=dot(salt,salt.yzx+19.19);\n"
            " float3 rnd=frac((salt.xxy+salt.yzz)*salt.zyx);\n"
            " float2 velocity=-float2(dot(eye,U),dot(eye,V))/max(face,.065);\n"
            " float2 normalized=velocity/size;\n"
            " float2 bounds=lerp(local,1.-local,step(0.,velocity))/max(abs(normalized),.0001);\n"
            " float back=stall?1.92:clamp(size.x*.65,1.45,3.7);\n"
            " float travel=min(back,min(bounds.x,bounds.y));\n"
            " float2 hit=saturate(local+normalized*travel);\n"
            " float side=1.-smoothstep(back-.15,back,travel);\n"
            " float floorCeiling=side*smoothstep(-.09,.09,bounds.x-bounds.y);\n"
            " float ceiling=floorCeiling*step(0.,velocity.y);\n"
            " float ground=floorCeiling-ceiling;\n"
            " float wall=side-floorCeiling;\n"
            " // The source atlas (bake-shop-rooms.py). No signs or brands in these\n"
            " // illustrations. Use the market, foyer, workroom, reception or lounge.\n"
            " int pic=stall?2:(rnd.z<.19?7:(rnd.z<.45?10:(rnd.z<.76?14:13)));\n"
            " float2 tile=float2(pic%3,4-pic/3);\n"
            " float2 picture=lerp(saturate(local+normalized*.64),hit,.82*nearFade);\n"
            " float flip=rnd.y>.5?-1.:1.;\n"
            " picture.x=(picture.x-.5)*flip+.5;\n"
            " picture=clamp(picture,.014,.986);\n"
            " float2 mapSize=float2(864.,800.);\n"
            " float2 span=float2(275.,147.);\n"
            " float2 sampleAt=(tile*float2(288.,160.)+6.5+picture*span)/mapSize;\n"
            " float2 scale=span*grid*float2(flip,1.)/mapSize;\n"
            " float2 guard=5./mapSize;\n"
            " float3 display=Texture2DSampleGrad(ShopRooms,ShopRoomsSampler,sampleAt,clamp(qx*scale,-guard,guard),clamp(qy*scale,-guard,guard)).rgb;\n"
            " float2 landing=float2(hit.x*size.x,travel);\n"
            " float2 joints=abs(frac(landing/.62+.5)-.5)*.62;\n"
            " float grout=saturate((.004-min(joints.x,joints.y))/aa+.5)*min(1.,.016/aa);\n"
            " float3 plaster=lerp(float3(.176,.152,.129),float3(.36,.355,.327),rnd.y);\n"
            " float3 lining=plaster*(.36+.35*hit.y)*(.5+.5*smoothstep(.012,.16,hit.y));\n"
            " float3 tiles=plaster*(.47-.28*grout+.15*saturate(travel));\n"
            " float strip=saturate((.043-abs(travel-.81))/aa+.5)*smoothstep(.18,.29,min(hit.x,1.-hit.x)*size.x);\n"
            " float3 lid=plaster*.58+float3(1.,.935,.78)*strip;\n"
            " float3 room=display*(1.-side)+lining*wall+tiles*ground+lid*ceiling;\n"
            " room*=lerp(float3(1.04,.95,.866),float3(.89,.96,1.025),rnd.x)*(.78+.35*rnd.z);\n"
            " float seal=(1.-smoothstep(.017,.03+aa,lip))*min(1.,.052/aa);\n"
            " float shadow=.62+.38*smoothstep(.02,.28,lip);\n"
            " float2 frame=min(abs(frac(local*float2(3.,1.)+.5)-.5)*size/float2(3.,1.),rim);\n"
            " float rail=stall?saturate((.021-min(frame.x,frame.y))/aa+.5)*min(1.,.048/aa):0.;\n"
            " float blind=0.;\n"
            " if(!stall && rnd.y<.56) {\n"
            "  float reach=(1.-local.y)*size.y;\n"
            "  float sp=frac(reach/.057);\n"
            "  blind=(1.-smoothstep(.16+.8*rnd.z,.17+.8*rnd.z+aa,reach))*(.56+.34*(sp-.5)*(1.-smoothstep(.006,.042,aa)));\n"
            " }\n"
            " float edgeLight=saturate(.34+face*.82);\n"
            " float3 slats=float3(.28,.263,.245);\n"
            " room=lerp(room,slats,blind)*shadow;\n"
            " room=lerp(room,float3(.16,.15,.13),.87*(1.-nearFade));\n"
            " float border=max(rail,seal);\n"
            " float3 body=lerp(Tint*.74,room,edgeLight*(stall?.85:.53));\n"
            " base=lerp(body,float3(.065,.068,.074),border);\n"
            " rough=lerp(stall?.235:clamp(Dry*.73,.096,.24),.43,border)-.025*Wetness;\n"
            " shift=grain.xy*.028*nearFade;\n"
            " lit=SourceLight*(.05+room*(stall?1.26:1.53))*edgeLight*(1.-.975*border);\n"
            "}else if(kind==3){\n"
            " // Existing corrugated closed shutters. Leave their two reinforcing ribs\n"
            " // and lettering as separate, original geometry.\n"
            " float v=pos.y/.083, t=frac(v), seam=min(t,1.-t)*.083;\n"
            " float band=1.-smoothstep(.003,.005+aa,seam);\n"
            " float ribs=1.-smoothstep(.014,.087,aa);\n"
            " float phase=6.2831853*t;\n"
            " float metal=.95+.066*cos(phase)*ribs-.34*band*ribs;\n"
            " float oxide=exp(-pos.y*6.)*(.35+.32*grain.z);\n"
            " float latch=(1.-smoothstep(.016,.026+aa,abs(pos.x-.5*extent.x)))*saturate((.19-pos.y)/aa+.5);\n"
            " base=lerp(Tint*metal*(1.+.245*grain.z),float3(.109,.06,.037),oxide)*(1.-.77*latch);\n"
            " shift=float2(.03*relief.r,.16*sin(phase)*ribs);\n"
            " rough=.46+.27*relief.b-.11*Wetness;\n"
            "}else if(kind==4){\n"
            " // Canvas tucks and reinforced edge on the original sloping sheet.\n"
            " float panels=max(2.,round(extent.x/.815));\n"
            " float t=frac(q.x*panels),hem=min(t,1.-t)*extent.x/panels;\n"
            " float thread=(1.-smoothstep(.007,.011+aa,hem))*min(1.,.026/aa);\n"
            " float cord=1.-smoothstep(.024,.047+aa,edge);\n"
            " float rip=sin(pos.x*16.+sin(pos.y*4.))*.044+sin(pos.x*9.3)*.086;\n"
            " base=Tint*(.84+.27*q.y+.25*grain.b+.08*rip-.23*cord+.14*thread);\n"
            " shift=float2(rip*(1.-.47*q.y)+.075*sin(6.283*t),cord*.065)*nearFade;\n"
            " rough=.82+.19*relief.b-.29*Wetness;\n"
            "}else{\n"
            " // Read the same street grain and packed surface relief as the paving,\n"
            " // with joints following each facade's actual bottom and side.\n"
            " bool limestone=kind==6;\n"
            " float2 size=extent/max(1.,round(extent/(limestone?float2(1.04,.59):float2(2.45,1.22))));\n"
            " float2 unit=pos/size;\n"
            " float2 gap=abs(frac(unit+.5)-.5)*size;\n"
            " float jointDist=min(gap.x,gap.y);\n"
            " float seam=(1.-smoothstep(.003,.006+aa,jointDist))*min(1.,.031/aa);\n"
            " float speck=frac(dot(floor(unit),float2(.3049,.4639)))*.047;\n"
            " float wash=exp(-pos.y*2.2)*(.29+.26*grain.z);\n"
            " float3 finish=(1.-wash)*Tint*(.988-speck+grain.z*.43+relief.b*.16-.34*seam);\n"
            " base=finish*(.85+.15*smoothstep(.008,.112,edge));\n"
            " float2 slope=sign(frac(unit)-.5)*saturate(1.-gap/.016);\n"
            " shift=(slope*.123+relief.rg*.24)*nearFade;\n"
            " rough=clamp(Dry+.15*grain.g-.14*Wetness,.38,.94);\n"
            "}\n"
            "FrontRough=lerp(Dry,saturate(rough),fade);\n"
            "FrontGlow=lerp(SourceLight,lit,fade);\n"
            "FrontAxis=normalize(N+(U*shift.x+V*shift.y)*fade);\n"
            "return saturate(lerp(Tint,base,fade));\n"),-740);
        auto OutputFront=[&](const TCHAR* Name,ECustomMaterialOutputType Type)
        {
            auto& Output=Front->AdditionalOutputs.AddDefaulted_GetRef();
            Output.OutputName=FName(Name);
            Output.OutputType=Type;
        };
        OutputFront(TEXT("FrontAxis"),CMOT_Float3);
        OutputFront(TEXT("FrontRough"),CMOT_Float1);
        OutputFront(TEXT("FrontGlow"),CMOT_Float3);
        Front->RebuildOutputs();
        Input(Front,TEXT("SourceLight"),Data->EmissiveColor.Expression);
        Input(Front,TEXT("Dry"),Data->Roughness.Expression);
        Input(Front,TEXT("Outward"),Node<UMaterialExpressionVertexNormalWS>(M,-1450,-1820));
        Input(Front,TEXT("FrontEye"),Node<UMaterialExpressionCameraPositionWS>(M,-1450,-1980));
        Bind(Front,TEXT("StreetGrain"));
        Bind(Front,TEXT("StreetPBR"));
        Bind(Front,TEXT("ShopRooms"));
        Data->BaseColor.Connect(0,Front);
        Data->Normal.Connect(1,Front);
        Data->Roughness.Connect(2,Front);
        Data->EmissiveColor.Connect(3,Front);
    }
    if (Style==TEXT("terrain") || Style==TEXT("road"))
    {
        // These two procedural surfaces lack distance fields. Attenuate
        // indirect light only, preserving direct shadows and markings.
        auto* Window=Node<UMaterialExpressionVectorParameter>(M,-1520,3780);
        Window->ParameterName=TEXT("CanopyAnchor");
        Window->DefaultValue=FLinearColor::Black;
        Window->UpdateParameterGuid(true,true);
        auto* Image=Node<UMaterialExpressionTextureObjectParameter>(M,-1520,4010);
        Image->ParameterName=FName(TEXT("CanopyData"));
        Image->Texture=LoadObject<UTexture2D>(nullptr,
            TEXT("/Engine/EngineResources/WhiteSquareTexture.WhiteSquareTexture"));
        Image->SamplerType=SAMPLERTYPE_Color;
        Image->UpdateParameterGuid(true,true);
        auto* CoverAO=Custom(TEXT("Sky access"),TEXT(
            "[branch] if(CanopyAmount<=0.) return 1.;\n"
            "float3 q=float3(Pcm.y,-Pcm.x,Pcm.z)*.01-CanopyAnchor;\n"
            "float radial=dot(q.xy,q.xy);\n"
            "[branch] if(radial>=3969. || abs(q.z)>=15.) return 1.;\n"
            "float4 probe=Texture2DSampleLevel(CanopyData,CanopyDataSampler,.5+q.xy*(1./128.),0.);\n"
            "float ground=(probe.g-.5)*40.;\n"
            "float above=q.z-ground;\n"
            "float fade=1.-smoothstep(2500.,3969.,radial);\n"
            "float contact=1.-smoothstep(.95,2.45,abs(above));\n"
            "float under=1.-smoothstep(max(.51,probe.b*32.-1.),max(1.5,probe.b*32.),above);\n"
            "return 1.-saturate(CanopyAmount)*probe.r*probe.a*contact*under*fade;\n"
            ),3790);
        CoverAO->OutputType=CMOT_Float1;
        Input(CoverAO,TEXT("CanopyAmount"),Param(TEXT("CanopyAmount"),0.f,4220));
        Input(CoverAO,TEXT("CanopyAnchor"),Window);
        Input(CoverAO,TEXT("CanopyData"),Image);
        Data->AmbientOcclusion.Connect(0,CoverAO);
    }
    if (bFixtureTint && Data->BaseColor.Expression)
    {
        auto* Age=Node<UMaterialExpressionPerInstanceCustomData3Vector>(M,40,3120);
        Age->DataIndex=0;
        Age->ConstDefaultValue=FLinearColor::White;
        auto* Tinted=Node<UMaterialExpressionMultiply>(M,230,3000);
        Tinted->A.Connect(Data->BaseColor.OutputIndex,Data->BaseColor.Expression);
        Tinted->B.Connect(0,Age);
        Data->BaseColor.Connect(0,Tinted);
    }
    M->PostEditChange();
}
}
