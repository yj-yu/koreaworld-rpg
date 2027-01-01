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
    // Extend only the curtain graph. Reuse the site uniforms created for
    // the original material without changing the city-wide surface key.
    UMaterialExpressionScalarParameter *Wet=nullptr,*Snow=nullptr;
    UMaterialExpressionTime* Clock=nullptr;
    for (const auto& Item:M->GetExpressionCollection().Expressions)
    {
        if (auto* Scalar=Cast<UMaterialExpressionScalarParameter>(Item.Get()))
        {
            if (Scalar->ParameterName==TEXT("Wetness")) Wet=Scalar;
            if (Scalar->ParameterName==TEXT("SnowCover")) Snow=Scalar;
        }
        else if (auto* Time=Cast<UMaterialExpressionTime>(Item.Get())) Clock=Time;
    }
    if (!Wet || !Snow || !Clock) return false;
    M->PreEditChange(nullptr);
    auto* Rate=Node<UMaterialExpressionScalarParameter>(M,-840,3300);
    Rate->ParameterName=TEXT("RainRate");
    Rate->DefaultValue=0;
    Rate->UpdateParameterGuid(true,true);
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
        "// Raster bays keep the original small Y values and blind rows.\n"
        "p.x=Trim.x>1.5f ? Trim.x-1.f : p.x;\n"
        "float2 sx=ddx(p),sy=ddy(p),px=abs(sx)+abs(sy);\n"
        "float3 dx=ddx(Eye)*.01f,dy=ddy(Eye)*.01f;\n"
        "float det=sx.x*sy.y-sx.y*sy.x;\n"
        "float active=saturate(p.x)*(1.f-smoothstep(.13f,.43f,max(px.x,px.y)));\n"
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
        "float2 w=Trim.x>1.5f ? 0.f : saturate(Trim.xy);\n"
        "w/=max(1.f,w.x+w.y);\n"
        "// Authored raster LOD. Match the two light openings and the apron\n"
        "// in Bay(). Derivatives belong outside the per-bay branches.\n"
        "float2 local=float2(Trim.x-1.f,-Trim.y);\n"
        "float2 sx=ddx(local),sy=ddy(local),foot=abs(sx)+abs(sy);\n"
        "float3 dx=ddx(Eye)*.01f,dy=ddy(Eye)*.01f;\n"
        "float det=sx.x*sy.y-sx.y*sy.x;\n"
        "float visibility=1.f-smoothstep(.14f,.4f,max(foot.x,foot.y));\n"
        "float2 slopeOfTrim=0.f;\n"
        "[branch] if (Trim.x>1.5f && visibility>.001f && abs(det)>1.e-9f) {\n"
        "    float3 u=(dx*sy.y-dy*sx.y)/det;\n"
        "    float3 v=(dy*sx.x-dx*sy.x)/det;\n"
        "    float2 metres=clamp(float2(length(u),length(v)),.045f,.5f);\n"
        "    float2 unit=float2(max(.15f,metres.x),metres.y);\n"
        "    float3 n=cross(u,v);\n"
        "    float3 eye=Eye*rsqrt(max(1.e-6f,dot(Eye,Eye)));\n"
        "    float cosine=abs(dot(n,eye))*rsqrt(max(1.e-11f,dot(n,n)));\n"
        "    float bandId=floor((local.y+.5f)*.0625f);\n"
        "    float2 q=local-float2(1.f,16.f*bandId);\n"
        "    float2 upper=step(float2(4.5f,9.5f),q);\n"
        "    float2 lo=upper*float2(4.5f,9.5f);\n"
        "    float2 hi=lerp(float2(4.5f,9.5f),float2(8.f,14.f),upper);\n"
        "    // Intersect the near and recessed openings. At a grazing angle\n"
        "    // the near rail hides a strip of the back pane.\n"
        "    float2 ray=float2(dot(eye,u),dot(eye,v))/(metres*metres*max(cosine,.25f));\n"
        "    float2 shift=ray*lerp(.05f,.0135f,upper.y);\n"
        "    float2 left=(q-lo+min(shift,0.f))*unit;\n"
        "    float2 right=(hi-q-max(shift,0.f))*unit;\n"
        "    float2 dist=min(left,right);\n"
        "    float chooseY=step(dist.y,dist.x);\n"
        "    float edge=lerp(dist.x,dist.y,chooseY);\n"
        "    float2 radius=max(.001f,.56f*foot*unit);\n"
        "    float aa=lerp(radius.x,radius.y,chooseY);\n"
        "    float alloy=lerp(.0395f,.0165f,upper.y);\n"
        "    float seat=lerp(.051f,.029f,upper.y);\n"
        "    float metal=1.f-smoothstep(alloy-aa,alloy+aa,edge);\n"
        "    float rim=1.f-smoothstep(seat-aa,seat+aa,edge);\n"
        "    w=visibility*float2(metal,max(0.f,rim-metal));\n"
        "    float bevel=metal*smoothstep(alloy-.017f-aa,alloy-.003f+aa,edge);\n"
        "    slopeOfTrim=visibility*bevel*lerp(float2(1,0),float2(0,1),chooseY)*sign(right-left);\n"
        "    [branch] if (bandId==-1.f) {\n"
        "        float2 fromCentre=abs(q-float2(3.f+3.f*upper.x,6.f));\n"
        "        float2 fade=1.f-smoothstep(-.55f*foot-.001f,.55f*foot+.001f,fromCentre-float2(.84f,3.f));\n"
        "        float amount=fade.x*fade.y*visibility;\n"
        "        float fine=1.f-smoothstep(.09f,.27f,foot.y);\n"
        "        float phase=(9.f-q.y)*1.7333333f;\n"
        "        float blade=.56f+.38f*fine*cos(6.2831853f*(phase-.65f));\n"
        "        w=lerp(w,float2(blade,1.f-blade),amount);\n"
        "        slopeOfTrim.y+=amount*fine*(.75f*blade-.58f);\n"
        "    }\n"
        "}\n"
        "float pane=saturate(1.f-w.x-w.y);\n"
        "float3 metalTint=float3(.405,.45,.485)+.13*min(1.f,Day.rgb);\n"
        "float3 rubber=float3(.018,.021,.025);\n"
        "SheetMetal=saturate(Coated*pane+dot(w,float2(.86,.018)));\n"
        "SheetRough=saturate(OriginalRough*pane+dot(w,float2(.29,.62)));\n"
        "SheetNormal=lerp(float3(0,0,1),Bump.xyz,pane);\n"
        "[branch] if (Trim.x>1.5f && visibility>.001f)\n"
        "    SheetNormal=normalize(float3(SheetNormal.xy+slopeOfTrim,max(.01f,SheetNormal.z)));\n"
        "SheetLight=Light.rgb*(pane*Gain.y);\n"
        "float3 body=Day.rgb*(pane*Gain.x)+metalTint*w.x+rubber*w.y;\n"
        "// Reuse the original 8 x 14 chart. Atlas rows after 840 contain\n"
        "// the lobby, canopy and doors, all sheltered by separate geometry.\n"
        "float2 texel=Chart*1024.f;\n"
        "float2 pixel=fwidth(texel);\n"
        "float wet=saturate(Wetness+.18f*RainRate);\n"
        "float snow=saturate(SnowCover)*smoothstep(.42f,.88f,Upward);\n"
        "[branch] if (texel.y>840.5f || max(wet,snow)<=.0001f) return body;\n"
        "// Film darkens rubber more than the glass. At distance the whole\n"
        "// pane converges to a damp finish without any moving highlights.\n"
        "float coat=dot(float3(pane,w),float3(.72f,.85f,.48f))*wet;\n"
        "body*=1.f-coat*dot(float3(pane,w),float3(.031f,.096f,.37f));\n"
        "SheetRough=lerp(SheetRough,min(SheetRough,max(.093f,SheetRough*.56f)),coat);\n"
        "float span=max(pixel.x,pixel.y);\n"
        "float detail=pane*(1.f-smoothstep(.008f,.065f,span));\n"
        "float band=frac(texel.y/14.f)*14.f;\n"
        "float glass=detail*smoothstep(.04f,.53f,min(band,9.5f-band));\n"
        "[branch] if (glass*wet>.001f)\n"
        "{\n"
        "    // A stationary layer remains after rainfall. Cull the tiny\n"
        "    // beads first. Keep the longer runs until they are subpixel.\n"
        "    float2 slope=0.f;\n"
        "    float film=0.f;\n"
        "    float sharp=1.f-smoothstep(.002f,.016f,span);\n"
        "    [branch] if (sharp>.001f) {\n"
        "        float2 grain=texel*float2(21.f,28.f);\n"
        "        float3 h=frac(floor(grain).xyx*float3(.1031f,.103f,.0973f));\n"
        "        h+=dot(h,h.yzx+33.33f);\n"
        "        float3 s=frac((h.xxy+h.yzz)*h.zyx);\n"
        "        float2 bead=(frac(grain)-.24f-.52f*s.xy)*lerp(9.f,4.4f,s.z);\n"
        "        float cap=(1.f-smoothstep(.07f,1.f,dot(bead,bead)))*sharp;\n"
        "        slope+=bead*cap*.47f;\n"
        "        film+=cap;\n"
        "    }\n"
        "    [branch] if (RainRate>.001f) {\n"
        "        float2 lanes=texel*float2(2.3f,.47f);\n"
        "        float column=floor(lanes.x);\n"
        "        float phase=frac(column*.618034f);\n"
        "        // An integer count per loop keeps the head continuous at wrap.\n"
        "        float clock=frac(SecondsInScene*.0625f)*floor(4.f+phase*8.f);\n"
        "        float2 r=frac(lanes+float2(0.f,phase*61.f-clock))-float2(.3f+.4f*phase,.72f);\n"
        "        r.x+=.054f*sin(5.8f*r.y+phase*27.f);\n"
        "        float2 head=r*float2(14.f,48.f);\n"
        "        float drop=1.f-smoothstep(.12f,1.f,dot(head,head));\n"
        "        float tail=(1.f-smoothstep(.009f,.037f,abs(r.x)))*smoothstep(-.65f,-.18f,r.y)*(1.f-smoothstep(-.04f,0.f,r.y));\n"
        "        float flow=saturate(RainRate)*(1.f-smoothstep(.005f,.044f,span));\n"
        "        slope+=flow*(.55f*head*drop+float2(4.f*r.x*tail,0.f));\n"
        "        film+=flow*max(drop,.58f*tail);\n"
        "    }\n"
        "    SheetNormal=normalize(float3(SheetNormal.xy+glass*wet*slope*float2(1.f,-1.f),max(.01f,SheetNormal.z)));\n"
        "    SheetRough=max(min(.087f,SheetRough),SheetRough-.021f*saturate(film)*wet*glass);\n"
        "}\n"
        "// Only exposed, upward-facing ledges retain snow. The light in the\n"
        "// rooms behind the glass is independent of both rain and snow.\n"
        "SheetRough=lerp(SheetRough,.91f,snow);\n"
        "SheetMetal*=1.f-snow;\n"
        "return lerp(body,float3(.76f,.82f,.89f),snow);"),2540);
    Input(Glazing,TEXT("Trim"),Profile);
    Input(Glazing,TEXT("Gain"),Room);
    Input(Glazing,TEXT("Day"),Data->BaseColor.Expression,Data->BaseColor.OutputIndex);
    Input(Glazing,TEXT("Light"),Data->EmissiveColor.Expression,Data->EmissiveColor.OutputIndex);
    Input(Glazing,TEXT("Coated"),Data->Metallic.Expression,Data->Metallic.OutputIndex);
    Input(Glazing,TEXT("OriginalRough"),Data->Roughness.Expression,Data->Roughness.OutputIndex);
    Input(Glazing,TEXT("Bump"),Data->Normal.Expression,Data->Normal.OutputIndex);
    auto* Vertical=Node<UMaterialExpressionComponentMask>(M,-470,3540);
    Vertical->Input.Connect(0,Node<UMaterialExpressionVertexNormalWS>(M,-815,3540));
    Vertical->R=Vertical->G=Vertical->A=false;
    Vertical->B=true;
    auto* Upward=Node<UMaterialExpressionVertexInterpolator>(M,-150,3540);
    Upward->Input.Connect(0,Vertical);
    Input(Glazing,TEXT("Chart"),Node<UMaterialExpressionTextureCoordinate>(M,-470,3290));
    Input(Glazing,TEXT("Upward"),Upward);
    Input(Glazing,TEXT("Wetness"),Wet);
    Input(Glazing,TEXT("SnowCover"),Snow);
    Input(Glazing,TEXT("RainRate"),Rate);
    Input(Glazing,TEXT("SecondsInScene"),Clock);
    Input(Glazing,TEXT("Eye"),Eye);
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
