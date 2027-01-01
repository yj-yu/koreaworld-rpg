#pragma once
#include "KoopMaterials.h"

namespace KoopJamsilFinish
{
// Use only the spare coordinates of the refined mesh. No new map, texture
// lookup or per-window uniform. All zeroes preserve the original material.
inline bool Bind(UMaterial* M)
{
    using namespace KoopMaterials;
    auto* Data=M->GetEditorOnlyData();
    if (!M->TwoSided || !Data->BaseColor.Expression || !Data->EmissiveColor.Expression ||
        !Data->Roughness.Expression || !Data->Metallic.Expression || !Data->Normal.Expression) return false;
    M->PreEditChange(nullptr);
    auto* Profile=Node<UMaterialExpressionTextureCoordinate>(M,-420,2820);
    Profile->CoordinateIndex=1;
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
    auto* Room=Custom(TEXT("Jamsil room"),TEXT(
        "// Recover the view in the local chart from screen derivatives as for\n"
        "// the office kit. No absolute city coordinates, new sheets or timers.\n"
        "// Rebase before interpolation in the bake. UV0 spans 1024 texels.\n"
        "// Here the x derivative uses at most nine, even above the atlas fold.\n"
        "float2 p=-Trim;\n"
        "float2 sx=ddx(p),sy=ddy(p),px=abs(sx)+abs(sy);\n"
        "float3 dx=ddx(Eye)*.01f,dy=ddy(Eye)*.01f;\n"
        "float det=sx.x*sy.y-sx.y*sy.x;\n"
        "float active=saturate(-Trim.x)*(1.f-smoothstep(.13f,.43f,max(px.x,px.y)));\n"
        "[branch] if (active<=.001f || p.x<1.f || p.y<0.f || abs(det)<1.e-9f) return float2(1,1);\n"
        "float3 u=(dx*sy.y-dy*sx.y)/det;\n"
        "float3 v=(dy*sx.x-dx*sy.x)/det;\n"
        "float3 n=cross(u,v);\n"
        "float3 eye=Eye*rsqrt(max(1.e-6f,dot(Eye,Eye)));\n"
        "float cosine=abs(dot(n,eye))*rsqrt(max(1.e-11f,dot(n,n)));\n"
        "active*=smoothstep(.1f,.28f,cosine);\n"
        "float rows=clamp(floor(p.y*.0625f),0.f,4.f);\n"
        "float2 q=p-float2(1.f,16.f*rows);\n"
        "float2 aa=clamp(.6f*px,.021f,.38f);\n"
        "float2 lo=float2(.93f,1.95f),hi=float2(7.98f,9.04f);\n"
        "float2 sides=smoothstep(-aa,.09f+aa,min(q-lo,hi-q));\n"
        "active*=sides.x*sides.y;\n"
        "[branch] if (active<=.001f) return float2(1,1);\n"
        "float2 ray=float2(dot(eye,u),dot(eye,v))/max(float2(dot(u,u),dot(v,v)),.00001f);\n"
        "ray=clamp(ray/max(.2f,cosine),-75.f,75.f);\n"
        "// The original blind covers two, three or four rows. Its hem sits\n"
        "// just behind the front glass, well in front of the back wall.\n"
        "float hem=lo.y+rows;\n"
        "float lifted=step(.5f,rows);\n"
        "float fabricY=q.y+.085f*ray.y;\n"
        "float cloth=lifted*(1.f-smoothstep(hem-aa.y,hem+aa.y,fabricY));\n"
        "float seam=lifted*(1.f-smoothstep(.025f,.09f+aa.y,abs(fabricY-hem+.07f)));\n"
        "float2 bounds=lerp(q-lo,hi-q,step(0.f,ray));\n"
        "float2 reach=max(0.f,bounds)/max(.00001f,abs(ray));\n"
        "float farWall=2.65f;\n"
        "float depth=min(farWall,min(reach.x,reach.y));\n"
        "float2 hit=clamp(q+depth*ray,lo,hi);\n"
        "float2 st=(hit-lo)/(hi-lo);\n"
        "float edge=.026f+.29f*max(px.x,px.y);\n"
        "float side=1.f-smoothstep(-edge,edge,reach.x-min(reach.y,farWall));\n"
        "float vertical=1.f-smoothstep(-edge,edge,reach.y-min(reach.x,farWall));\n"
        "float ceiling=vertical*step(ray.y,0.f);\n"
        "float floorMix=vertical-ceiling;\n"
        "float along=depth/farWall;\n"
        "float fade=smoothstep(.0f,.34f,along);\n"
        "float wall=.93f-.19f*side-.48f*floorMix-.14f*ceiling;\n"
        "float2 lampCoord=abs(float2(st.x,along)-float2(.5f,.56f));\n"
        "float diffuser=1.f-smoothstep(-edge,edge,max(lampCoord.x-.295f,lampCoord.y-.115f));\n"
        "float joints=1.f-smoothstep(.018f,.051f+edge,abs(along-.78f));\n"
        "wall*=.79f+.21f*fade;\n"
        "wall+=ceiling*(.46f*diffuser-.11f*joints);\n"
        "wall-=.092f*side*joints;\n"
        "float silk=.955f-.085f*seam;\n"
        "float gain=lerp(wall,silk,cloth)-.33f*seam;\n"
        "// Scale the sampled light only. An unlit original always stays unlit.\n"
        "return lerp(float2(1,1),float2(.86f+.14f*wall,clamp(gain,.16f,1.23f)),active);"),2820);
    Room->MaterialExpressionEditorX=170;
    Room->OutputType=CMOT_Float2;
    Input(Room,TEXT("Trim"),Profile);
    Input(Room,TEXT("Eye"),Eye);
    auto* Glazing=Custom(TEXT("Jamsil coating"),TEXT(
        "// Two independent coverage channels for the metal and gasket.\n"
        "// Nanite can blend them at a distance. Keep the mass at one.\n"
        "float2 w=saturate(Trim.xy);\n"
        "w/=max(1.f,w.x+w.y);\n"
        "float pane=saturate(1.f-w.x-w.y);\n"
        "float3 metalTint=float3(.405,.45,.485)+.13*min(1.f,Day.rgb);\n"
        "float3 rubber=float3(.018,.021,.025);\n"
        "SheetMetal=saturate(Coated*pane+dot(w,float2(.86,.018)));\n"
        "SheetRough=saturate(OriginalRough*pane+dot(w,float2(.29,.62)));\n"
        "SheetNormal=lerp(float3(0,0,1),Bump.xyz,pane);\n"
        "SheetLight=Light.rgb*(pane*Gain.y);\n"
        "return Day.rgb*(pane*Gain.x)+metalTint*w.x+rubber*w.y;"),2540);
    Input(Glazing,TEXT("Trim"),Profile);
    Input(Glazing,TEXT("Gain"),Room);
    Input(Glazing,TEXT("Day"),Data->BaseColor.Expression,Data->BaseColor.OutputIndex);
    Input(Glazing,TEXT("Light"),Data->EmissiveColor.Expression,Data->EmissiveColor.OutputIndex);
    Input(Glazing,TEXT("Coated"),Data->Metallic.Expression,Data->Metallic.OutputIndex);
    Input(Glazing,TEXT("OriginalRough"),Data->Roughness.Expression,Data->Roughness.OutputIndex);
    Input(Glazing,TEXT("Bump"),Data->Normal.Expression,Data->Normal.OutputIndex);
    Output(Glazing,TEXT("SheetMetal"),CMOT_Float1);
    Output(Glazing,TEXT("SheetRough"),CMOT_Float1);
    Output(Glazing,TEXT("SheetNormal"),CMOT_Float3);
    Output(Glazing,TEXT("SheetLight"),CMOT_Float3);
    Data->BaseColor.Connect(0,Glazing);
    Data->Metallic.Connect(1,Glazing);
    Data->Roughness.Connect(2,Glazing);
    Data->Normal.Connect(3,Glazing);
    Data->EmissiveColor.Connect(4,Glazing);
    M->PostEditChange();
    return true;
}
}
