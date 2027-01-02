#pragma once
#include "KoopMaterials.h"
#include "Materials/MaterialExpressionPreSkinnedNormal.h"

namespace KoopPalaceFinish
{
inline bool Bind(UMaterial* M,int32 Profile,UTexture2D* Map)
{
    using namespace KoopMaterials;
    auto* Data=M->GetEditorOnlyData();
    if (Profile<1 || Profile>5 || !M->TwoSided || !Data->BaseColor.Expression ||
        !Data->EmissiveColor.Expression) return false;
    if (Map && (Profile!=2 || !Data->Metallic.Expression || !Data->Roughness.Expression ||
        Map->Source.GetSizeX()!=1024 || Map->Source.GetSizeY()!=256 || Map->SRGB ||
        Map->CompressionSettings!=TC_Masks || Map->AddressX!=TA_Clamp || Map->AddressY!=TA_Clamp)) return false;
    M->PreEditChange(nullptr);
    auto* Kind=Node<UMaterialExpressionConstant>(M,-990,4480);
    Kind->R=float(Profile-1);
    auto* Local=Node<UMaterialExpressionVertexInterpolator>(M,-990,4010);
    Local->Input.Connect(0,Node<UMaterialExpressionPreSkinnedPosition>(M,-1460,4010));
    auto* Face=Node<UMaterialExpressionVertexInterpolator>(M,-990,4250);
    Face->Input.Connect(0,Node<UMaterialExpressionPreSkinnedNormal>(M,-1460,4250));
    auto Custom=[&](const TCHAR* Title,const TCHAR* Code,int32 Y)
    {
        auto* E=Node<UMaterialExpressionCustom>(M,-210,Y);
        E->Description=Title;
        E->Code=Code;
        E->OutputType=CMOT_Float3;
        E->Inputs.Reset();
        return E;
    };
    auto* Palace=Custom(TEXT("Injeongjeon pigments"),TEXT(
        "// Reconstruct vRoyal in the authored frame. KWM positions are decoded once.\n"
        "float3 p=float3(LocalCm.y,LocalCm.z,-LocalCm.x)*.01f;\n"
        "float3 n=abs(float3(LocalN.y,LocalN.z,-LocalN.x));\n"
        "float u=n.x>n.z?p.z:p.x;\n"
        "float fine=1.f-smoothstep(.035f,.145f,fwidth(u));\n"
        "float grain=1.f-smoothstep(.014f,.062f,max(fwidth(u),fwidth(p.y)));\n"
        "float upper=step(10.2f,p.y);\n"
        "float bay=lerp(4.75f,3.87f,upper);\n"
        "float pool=.5f+.5f*cos(6.2831853f*u/bay);\n"
        "float eaves=abs(p.y-lerp(7.8f,14.9f,upper));\n"
        "float wall=1.f/(1.f+.62f*eaves*eaves);\n"
        "float3 colour=Day.rgb;\n"
        "float power=.092f;\n"
        "if (Kind==4.f)\n"
        "{\n"
        "    bool paper=(p.y>3.75f && p.y<7.6f)||(p.y>11.54f && p.y<14.7f);\n"
        "    if (paper)\n"
        "    {\n"
        "        float2 cells=float2(u+p.y*.72f,u-p.y*.72f)*4.6f;\n"
        "        float2 edge=abs(frac(cells)-.5f);\n"
        "        float lattice=fine*smoothstep(.35f,.49f,max(edge.x,edge.y));\n"
        "        float lantern=.18f+.19f*pool+.1f*cos(.8f*u+upper);\n"
        "        colour*=1.f-.71f*lattice;\n"
        "        PalaceLight=Light.rgb*float3(1.f,.77f,.52f)*lantern*(1.f-.92f*lattice);\n"
        "    }\n"
        "    else PalaceLight=Light.rgb*(p.y<2.f?.68f:.105f);\n"
        "    return colour;\n"
        "}\n"
        "if (Kind==0.f)\n"
        "{\n"
        "    float stepEdge=abs(abs(p.x)-3.45f);\n"
        "    float path=1.f-smoothstep(.3f,4.2f,stepEdge);\n"
        "    float lantern=.5f+.5f*cos(p.z*1.29f);\n"
        "    power+=.18f+.46f*path*(.22f+.78f*lantern);\n"
        "    colour*=.95f+.05f*grain*sin(67.f*u+sin(41.f*p.y+27.f*p.z));\n"
        "}\n"
        "else if (Kind==1.f)\n"
        "{\n"
        "    power+=.24f+.43f*wall+.36f*pool;\n"
        "    if (colour.g>.37f) power*=.39f;\n"
        "    float centre=lerp(7.33f,14.50f,upper);\n"
        "    float halfH=lerp(.12f,.11f,upper);\n"
        "    if (n.z>.9f && abs(p.y-centre)<halfH && colour.g>colour.r+.04f)\n"
        "    {\n"
        "        float2 uv=float2(frac(u/.58f+.5f)-.5f,(p.y-centre)/halfH*.43f);\n"
        "        float r=length(uv), angle=atan2(uv.y,uv.x+.0001f);\n"
        "        float petals=.23f+.055f*cos(6.f*angle);\n"
        "        float flower=1.f-smoothstep(petals-.045f,petals+.015f,r);\n"
        "        float3 paint=lerp(float3(.49f,.10f,.04f),float3(.91f,.68f,.22f),1.f-smoothstep(.08f,.14f,r));\n"
        "        colour=lerp(colour,paint*1.4f,flower*fine);\n"
        "    }\n"
        "    if (colour.r>colour.g+.045f) colour*=1.f+grain*.1f*sin(u*85.f+sin(p.y*3.f));\n"
        "}\n"
        "else if (Kind==2.f)\n"
        "{\n"
        "    power+=.21f+.38f*wall;\n"
        "    colour*=.982f+.052f*sin(p.x*4.1f+p.z*2.7f)*sin(p.y*11.f);\n"
        "    float rib=.5f+.5f*cos(21.f*u);\n"
        "    colour*=1.f+fine*(rib*rib-.35f)*.46f;\n"
        "}\n"
        "else power+=.65f+.21f*pool;\n"
        "PalaceLight=Light.rgb*colour*power;\n"
        "return colour;"),3880);
    Input(Palace,TEXT("LocalCm"),Local);
    Input(Palace,TEXT("LocalN"),Face);
    Input(Palace,TEXT("Kind"),Kind);
    Input(Palace,TEXT("Day"),Data->BaseColor.Expression,Data->BaseColor.OutputIndex);
    Input(Palace,TEXT("Light"),Data->EmissiveColor.Expression,Data->EmissiveColor.OutputIndex);
    Output(Palace,TEXT("PalaceLight"),CMOT_Float3);
    if (Map)
    {
        auto* Brush=Node<UMaterialExpressionTextureObjectParameter>(M,-420,4720);
        Brush->Texture=Map;
        Brush->SamplerType=SAMPLERTYPE_Masks;
        Brush->ParameterName=TEXT("PalaceInk");
        Brush->UpdateParameterGuid(true,true);
        auto* Tablet=Custom(TEXT("Injeongjeon tablet"),TEXT(
        "// Project the original tilted front. The mask data is already bottom-up.\n"
        "float3 board=float3(LocalCm.y,LocalCm.z,-LocalCm.x)*.01f-float3(0.f,13.93f,7.25f);\n"
        "board.yz=float2(.989f*board.y+.148f*board.z,-.148f*board.y+.989f*board.z);\n"
        "float2 uv=board.xy/float2(3.64f,1.01f)+.5f;\n"
        "float2 gu=ddx(uv),gv=ddy(uv);\n"
        "BoardLight=Glow.rgb;\n"
        "BoardRough=Finish;\n"
        "BoardMetal=Metal;\n"
        "bool raised=Carving.y>2.5f;\n"
        "[branch] if ((!raised && abs(board.z-.055f)>=.004f) || any(abs(uv-.5f)>=.5f)) return Paint.rgb;\n"
        "float ink=Brush.SampleGrad(BrushSampler,uv,gu,gv).a;\n"
        "float3 colour=lerp(float3(.009f,.008f,.006f),float3(.92f,.74f,.37f),ink);\n"
        "BoardLight=Lamp.rgb*colour*1.02f;\n"
        "BoardRough=lerp(.59f,.31f,ink);\n"
        "BoardMetal=.92f*ink;\n"
        "// Fine leaf overlaps and the pull of the lacquer brush change the\n"
        "// specular lobe alone. Fade both at their own projected width.\n"
        "float2 mm=board.xy*1000.f;\n"
        "float footprint=max(length(gu*float2(3640.f,1010.f)),length(gv*float2(3640.f,1010.f)));\n"
        "float close=1.f-smoothstep(.7f,3.8f,footprint);\n"
        "[branch] if (close>0.f)\n"
        "{\n"
        "    float flow=sin(.058f*mm.x+.19f*mm.y);\n"
        "    float lineY=mm.y+flow+.63f*sin(.036f*mm.x);\n"
        "    float brush=sin(lineY*.74f)+.44f*sin(lineY*1.28f+.12f*flow);\n"
        "    float2 seam=abs(frac((mm+.28f*flow)/82.f+.5f)-.5f)*82.f;\n"
        "    float leaf=1.f-smoothstep(.38f,1.03f+footprint,min(seam.x,seam.y));\n"
        "    BoardRough+=close*lerp(.037f*brush,.024f*flow+.081f*leaf,ink);\n"
        "}\n"
        "return colour;"),4620);
        auto* Carving=Node<UMaterialExpressionTextureCoordinate>(M,-420,4890);
        Carving->CoordinateIndex=1;
        Input(Tablet,TEXT("Brush"),Brush);
        Input(Tablet,TEXT("Carving"),Carving);
        Input(Tablet,TEXT("LocalCm"),Local);
        Input(Tablet,TEXT("Paint"),Palace);
        Input(Tablet,TEXT("Glow"),Palace,1);
        Input(Tablet,TEXT("Lamp"),Data->EmissiveColor.Expression,Data->EmissiveColor.OutputIndex);
        Input(Tablet,TEXT("Finish"),Data->Roughness.Expression,Data->Roughness.OutputIndex);
        Input(Tablet,TEXT("Metal"),Data->Metallic.Expression,Data->Metallic.OutputIndex);
        Output(Tablet,TEXT("BoardLight"),CMOT_Float3);
        Output(Tablet,TEXT("BoardRough"),CMOT_Float1);
        Output(Tablet,TEXT("BoardMetal"),CMOT_Float1);
        Data->BaseColor.Connect(0,Tablet);
        Data->EmissiveColor.Connect(1,Tablet);
        Data->Roughness.Connect(2,Tablet);
        Data->Metallic.Connect(3,Tablet);
    }
    else
    {
        Data->BaseColor.Connect(0,Palace);
        Data->EmissiveColor.Connect(1,Palace);
    }
    M->PostEditChange();
    return true;
}
}
