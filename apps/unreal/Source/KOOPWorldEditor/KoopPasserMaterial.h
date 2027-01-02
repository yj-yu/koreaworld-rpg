#pragma once

// Included after Node and Input inside KoopMaterials. Both expressions
// run on vertices. Interpolate the finished linear tint, never the byte
// triples, dye IDs or the neighbouring citizen's row in the pose table.
inline void BuildPassers(UMaterial* M,UMaterialExpression* Base,
    UMaterialExpression* UV,UMaterialExpression* Tag)
{
    auto* Data=M->GetEditorOnlyData();
    M->MaxWorldPositionOffsetDisplacement=200.f;
    Data->Roughness.Constant=.72f;
    Data->Specular.Constant=.45f;
    const TCHAR* Names[]={TEXT("PassTop"),TEXT("PassLegs"),TEXT("PassSkin"),TEXT("PassHair"),
        TEXT("PassFlags"),TEXT("PassCount"),TEXT("PassYaw"),TEXT("PassBind"),
        TEXT("PassRow"),TEXT("PassOld"),TEXT("PassMix"),TEXT("PassSin"),
        TEXT("PassCos"),TEXT("PassScale"),TEXT("PassWidth"),TEXT("PassFade")};
    UMaterialExpressionPerInstanceCustomData* Slots[16];
    for (int32 I=0;I<16;++I)
    {
        auto* Value=Node<UMaterialExpressionPerInstanceCustomData>(M,-1760,-1300+I*160);
        Value->DataIndex=I;
        Value->ConstDefaultValue=0.f;
        Slots[I]=Value;
    }
    auto Custom=[&](const TCHAR* Title,const FString& Code,int32 Y)
    {
        auto* E=Node<UMaterialExpressionCustom>(M,-660,Y);
        E->Description=Title;
        E->Code=Code;
        E->OutputType=CMOT_Float3;
        E->Inputs.Reset();
        Input(E,TEXT("Ribbon"),UV);
        Input(E,TEXT("RoadTag"),Tag);
        Input(E,TEXT("PassFlags"),Slots[4]);
        Input(E,TEXT("PassCount"),Slots[5]);
        return E;
    };
    const FString PasserAddress = TEXT(
        "float slotX=-Ribbon.x-1.f; float slotY=Ribbon.y;\n"
        "uint body=(uint)RoadTag.x/16u; uint flags=(uint)PassFlags&127u;\n"
        "bool valid=slotX>=0.f && slotX<32.f && slotY>=0.f && slotY*32.f+slotX<PassCount\n"
        " && (uint)PassFlags/128u==body+1u;\n");
    auto* Paint=Custom(TEXT("Passer pigment"),PasserAddress+TEXT(
        "if(!valid || PassSkin<=0.f) return Tint;\n"
        "uint dye=(uint)RoadTag.x&15u; float gain=RoadTag.y;\n"
        "if(dye==0u) return Tint;\n"
        "bool shirt=dye==3u || dye==7u || (dye==5u && (flags&16u)!=0u);\n"
        "if(shirt && (dye==5u || dye==7u) && (flags&2u)!=0u) return float3(.94f,.86f,.68f)*gain;\n"
        "if(dye==6u && (flags&32u)!=0u) return float3(.012f,.012f,.015f)*gain;\n"
        "uint rgb=(uint)((shirt || dye==8u) ? PassTop : (dye==4u ? PassLegs : (dye==2u ? PassHair : PassSkin)));\n"
        "float3 bytes=float3((rgb>>16u)&255u,(rgb>>8u)&255u,rgb&255u);\n"
        "if(dye==8u) return rgb!=0u ? Tint*(bytes/255.f) : Tint;\n"
        "if(shirt || dye==4u || dye==2u) return saturate(bytes*(gain/255.f));\n"
        "float3 skin=clamp(1.f+.84f*(bytes/float3(186.f,118.f,86.f)-1.f),.55f,1.55f);\n"
        "return saturate(Tint*skin);\n"),-1220);
    for (int32 I=0;I<4;++I) Input(Paint,Names[I],Slots[I]);
    Input(Paint,TEXT("Tint"),Base);
    auto* Colour=Node<UMaterialExpressionVertexInterpolator>(M,-380,-1170);
    Colour->Input.Connect(0,Paint);
    Data->BaseColor.Connect(0,Colour);

    // Integer bind texels contain joint IDs. Only the pose rows may use
    // filtering across the non-power-of-two texture height.
    auto* Move=Custom(TEXT("Passer pose"),PasserAddress+TEXT(
        "float3 still=float3(0.f,0.f,0.f);\n"
        "[branch] if(!valid || PassFade==0.f) return still;\n"
        "uint libW,libH; WalkLibrary.GetDimensions(libW,libH);\n"
        "if(libW!=64u || libH<54u) return still;\n"
        "float stepY=1.f/(float)libH;\n"
        "int3 at=int3(2.f*slotX,PassBind+slotY,0);\n"
        "float4 bones=WalkLibrary.Load(at+int3(1,0,0));\n"
        "bool head=bones.x==5.f || bones.y==5.f;\n"
        "[branch] if(!head && PassFade<0.f) return still;\n"
        "float4 rest=WalkLibrary.Load(at);\n"
        "float share=rest.w; rest.w=1.f;\n"
        "if(head){ float s,c; sincos(PassYaw*(bones.x==5.f ? share : 1.f-share),s,c);\n"
        " float2 axis=rest.xz-bones.zw; rest.xz=bones.zw+float2(axis.x*c+axis.y*s,axis.y*c-axis.x*s); }\n"
        "float3 posed=still;\n"
        "[unroll] for(int j=0;j<2;j++){\n"
        " if(j==1 && share>=.999f) break;\n"
        " float first=(j==0 ? bones.x : bones.y)*3.f+.5f; float3 transformed=still;\n"
        " [unroll] for(int a=0;a<3;a++){\n"
        "  float u=(first+(float)a)/64.f;\n"
        "  float4 row=Texture2DSampleLevel(WalkLibrary,WalkLibrarySampler,float2(u,(PassRow+.5f)*stepY),0.f);\n"
        "  [branch] if(PassMix>0.f){ float4 old=Texture2DSampleLevel(WalkLibrary,WalkLibrarySampler,float2(u,(PassOld+.5f)*stepY),0.f); row=lerp(row,old,PassMix); }\n"
        "  transformed[a]=dot(rest,row);\n"
        " }\n"
        " posed=j==0 ? transformed : lerp(transformed,posed,share);\n"
        "}\n"
        "float width=PassFade>0.f ? PassWidth : 1.f;\n"
        "float3 d=float3(-posed.z*width,posed.x*width,posed.y)*100.f-PassLocal;\n"
        "return float3(PassCos*d.x-PassSin*d.y,PassSin*d.x+PassCos*d.y,d.z*PassScale)*abs(PassFade);\n"),-450);
    for (int32 I=6;I<16;++I) Input(Move,Names[I],Slots[I]);
    auto* Local=Node<UMaterialExpressionLocalPosition>(M,-1260,1030);
    Local->IncludedOffsets=EPositionIncludedOffsets::ExcludeOffsets;
    Local->LocalOrigin=ELocalPositionOrigin::Instance;
    Input(Move,TEXT("PassLocal"),Local);
    auto* Library=Node<UMaterialExpressionTextureObjectParameter>(M,-1260,1230);
    Library->ParameterName=TEXT("WalkLibrary");
    Library->Texture=LoadObject<UTexture2D>(nullptr,
        TEXT("/Engine/EngineResources/WhiteSquareTexture.WhiteSquareTexture"));
    Library->SamplerType=SAMPLERTYPE_Color;
    Input(Move,TEXT("WalkLibrary"),Library);
    Data->WorldPositionOffset.Connect(0,Move);
    M->PostEditChange();
}
