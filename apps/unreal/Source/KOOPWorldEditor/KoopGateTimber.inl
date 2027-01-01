// Included by KoopMaterials.h. The build key for this finish covers
// its own shader and geometry as well as the shared material inputs.
struct FGateDye
{
    const TCHAR* Pin;
    int32 X,Y;
};
inline constexpr FGateDye GateDyes[]={
    {TEXT("Rail"),320,488}, {TEXT("Backing"),320,522},
    {TEXT("Collar"),320,449}, {TEXT("LacquerRed"),300,450},
    {TEXT("Bud"),64,616}, {TEXT("Petal"),88,616},
    {TEXT("Heart"),100,616}, {TEXT("HeartEdge"),81,616},
    {TEXT("RedEdge"),104,616}, {TEXT("BlueEdge"),110,616},
    {TEXT("LeafEdge"),116,616}, {TEXT("BlackEdge"),121,616},
    {TEXT("BeamGold"),547,532}, {TEXT("BeamRed"),547,520},
    {TEXT("BeamJade"),547,515}, {TEXT("BeamEdge"),547,514},
    {TEXT("StripeA"),527,498}, {TEXT("StripeB"),527,504},
    {TEXT("StripeC"),527,509}, {TEXT("StripeD"),527,514}
};

template <typename TCustom>
inline void GateTimber(UMaterial* M,const TCustom& Custom,UMaterialExpression* Paint,
                     UMaterialExpression* Roughness,UMaterialExpression* Glow,const FLinearColor* Joinery)
{
    auto* Data=M->GetEditorOnlyData();
    auto* Lacquer=Custom(TEXT("Gate timber"),TEXT(
        "// Keep the browser's colour and emissive map registered on UV0.\n"
        "// UV1 labels only faces formed from a known timber chart.\n"
        "float2 p=Ribbon*1024.f;\n"
        "float2 pixel=fwidth(p);\n"
        "float width=max(pixel.x,pixel.y);\n"
        "LacquerNormal=float3(0.f,0.f,1.f);\n"
        "LacquerRough=Finish;\n"
        "LacquerAO=1.f;\n"
        "LacquerGlow=Lamps*Paint;\n"
        "[branch] if (RoadTag.x<.5f) return Tint*Paint;\n"
        "float beam=1.f-step(1.5f,RoadTag.x);\n"
        "float lotus=step(2.5f,RoadTag.x)-step(3.5f,RoadTag.x);\n"
        "float endGrain=step(1.5f,RoadTag.x)-step(3.5f,RoadTag.x);\n"
        "float lattice=step(3.5f,RoadTag.x)-step(4.5f,RoadTag.x)+step(5.5f,RoadTag.x);\n"
        "float cup=saturate(RoadTag.y);\n"
        "float cover=1.f-smoothstep(2.6f,7.2f,width);\n"
        "float wet=saturate(Wetness)*endGrain;\n"
        "// Sheltered wood takes no snow. Only the vertical flowers facing\n"
        "// the lip of the roof can take spray.\n"
        "[branch] if (cover<=0.f && wet<=0.f) return Tint*Paint;\n"
        "float group=frac((p.x-448.f)/128.f)*128.f;\n"
        "float axis=group<32.f ? 17.25f : group<64.f ? 48.25f : group<96.f ? 79.75f : 111.25f;\n"
        "float2 disk=lerp(float2((group-axis)*1.60f,p.y-976.4f),p-float2(64.5f,616.5f),lotus);\n"
        "float rub=0.f;\n"
        "float stain=0.f;\n"
        "float grain=0.f;\n"
        "float2 slope=0.f.xx;\n"
        "[branch] if (cover>0.f) {\n"
        "    float fine=1.f-smoothstep(.27f,.88f,width);\n"
        "    float mid=1.f-smoothstep(.71f,2.45f,width);\n"
        "    float2 xy=p-float2(256.f,424.f);\n"
        "    float cut=abs(frac((xy.x-xy.y+118.f)/13.f+.5f)-.5f);\n"
        "    float joint=abs(frac((xy.x+xy.y+117.f)/13.f+.5f)-.5f);\n"
        "    float angle=lattice*smoothstep(.01f,.19f,abs(cut-joint))*sign(cut-joint);\n"
        "    float2 direction=normalize(float2(1.f,angle));\n"
        "    direction=lerp(direction,disk*rsqrt(max(.12f,dot(disk,disk))),endGrain);\n"
        "    float transverse=lerp(dot(direction,xy),length(disk),endGrain);\n"
        "    float2 cloud=sin(p*float2(.164f,-.123f)+p.yx*float2(.083f,.051f));\n"
        "    float waves=transverse+.67f*cloud.x+.24f*cloud.y;\n"
        "    float fibre=sin(waves*1.79f+1.3f*sin(waves*.213f+.5f*cloud.y));\n"
        "    float pore=sin(waves*3.73f+1.23f*fibre+cloud.x);\n"
        "    stain=.51f*cloud.x+.33f*cloud.y+.16f*mid*fibre;\n"
        "    grain=.64f*mid*fibre+.36f*fine*pore;\n"
        "    rub=smoothstep(.66f,1.f,stain+.27f*fine*pore)*(1.f-cup);\n"
        "    slope=direction*(.027f*grain+.019f*fine*pore)+.007f*mid*cloud;\n"
        "    // Street grille only. The physical frame is unchanged, with its\n"
        "    // lattice bevel and contact shade evaluated in the original chart.\n"
        "    [branch] if (RoadTag.x>5.5f && width<3.2f) {\n"
        "        float2 bands=frac(float2(xy.x-xy.y+118.f,xy.x+xy.y+117.f)/13.f+.5f)-.5f;\n"
        "        float2 dist=13.f*abs(bands);\n"
        "        float d=min(dist.x,dist.y);\n"
        "        float rim=min(min(xy.x,256.f-xy.x),min(xy.y,128.f-xy.y));\n"
        "        float weight=smoothstep(18.f,20.45f,rim)*(1.f-smoothstep(.6f,3.2f,width));\n"
        "        float t=saturate((d-1.46f)/2.45f);\n"
        "        float2 bevel=lerp(float2(1.f,-1.f)*sign(bands.x),sign(bands.yy),\n"
        "            smoothstep(-.52f,.52f,dist.x-dist.y));\n"
        "        slope+=bevel*float2(1.25f,1.47f)*(2.95f*t*(1.f-t)*weight);\n"
        "        float height=1.74f-1.64f*t*t*(3.f-2.f*t);\n"
        "        cup=lerp(cup,1.f-smoothstep(.05f,1.9f,height),weight);\n"
        "    }\n"
        "}\n"
        "float dark=cup*cover;\n"
        "float water=wet*(.43f+.27f*dark+.09f*stain*cover);\n"
        "float rough=lerp(Finish,.506f+.069f*beam+.11f*cup+.038f*grain+.048f*stain-.071f*rub,cover);\n"
        "LacquerRough=clamp(lerp(rough,.262f,water),.23f,.89f);\n"
        "LacquerAO=1.f-.187f*dark;\n"
        "LacquerNormal=normalize(float3(slope*cover*(1.f-.54f*water),1.f));\n"
        "// At a distance use the existing mip chain. Up close reconstruct\n"
        "// the diamond edges and the two spiral colours directly from this\n"
        "// bake's atlas samples. Both pigment and glow follow the same edge.\n"
        "float3 dye=Paint;\n"
        "[branch] if (RoadTag.x>3.5f && width<1.8f) {\n"
        "    float2 q=p-float2(256.f,424.f);\n"
        "    float soften=1.f-smoothstep(.48f,1.8f,width);\n"
        "    if (lattice>.5f) {\n"
        "        float2 dist=abs(frac((float2(q.x-q.y+118.f,q.x+q.y+117.f)/13.f)+.5f)-.5f)*13.f;\n"
        "        float aa=.16f+.57f*(pixel.x+pixel.y);\n"
        "        float bar=1.f-smoothstep(2.39f-aa,2.39f+aa,min(dist.x,dist.y));\n"
        "        float border=min(min(q.x,256.f-q.x),min(q.y,128.f-q.y));\n"
        "        float3 cutout=lerp(Backing.rgb,Rail.rgb,bar);\n"
        "        dye=lerp(dye,cutout,soften*smoothstep(18.78f,19.53f,border));\n"
        "    } else {\n"
        "        float2 local=float2(q.x-128.f*step(128.f,q.x),q.y);\n"
        "        float r=length(local-64.5f);\n"
        "        float aa=.21f+.46f*width;\n"
        "        float edge=.038f+width*.117f;\n"
        "        float spiral=1.f-smoothstep(.50f-edge,.50f+edge,cup);\n"
        "        float3 carved=lerp(Rail.rgb,Backing.rgb,spiral);\n"
        "        float3 rim=lerp(carved,Collar.rgb,smoothstep(37.3f-aa,37.3f+aa,r));\n"
        "        rim=lerp(rim,LacquerRed.rgb,smoothstep(40.35f-aa,40.35f+aa,r));\n"
        "        dye=lerp(dye,rim,soften*(1.f-smoothstep(42.f,44.6f,r)));\n"
        "    }\n"
        "}\n"
        "// The painter puts eight petals on both types of beam end. Fold\n"
        "// one quadrant twice to get an exact eightfold repeat without a\n"
        "// loop or a texture lookup. Preserve the different petal centres.\n"
        "[branch] if ((endGrain+beam)>.5f && width<1.5f) {\n"
        "    float palace=step(Backing.g,Rail.g);\n"
        "    float x=frac((p.x-516.f)/63.f)*63.f-31.5f;\n"
        "    float2 rosette=float2(x,p.y-lerp(508.5f,532.5f,palace));\n"
        "    float radius=lerp(24.f,lerp(61.f,57.f,palace),lotus);\n"
        "    float2 d=abs(lerp(disk,rosette,beam))/lerp(radius,lerp(24.f,18.f,palace),beam);\n"
        "    float bounced=palace*beam;\n"
        "    float brush=1.f-smoothstep(.48f,1.5f,width);\n"
        "    if (bounced>.5f) {\n"
        "        float h=p.y-501.1f+.20833f*abs(x);\n"
        "        float feather=.17f+.55f*width;\n"
        "        float3 bands=lerp(StripeA.rgb,StripeB.rgb,smoothstep(5.f-feather,5.f+feather,h));\n"
        "        bands=lerp(bands,StripeC.rgb,smoothstep(10.f-feather,10.f+feather,h));\n"
        "        bands=lerp(bands,StripeD.rgb,smoothstep(15.f-feather,15.f+feather,h));\n"
        "        float sash=smoothstep(-feather,feather,h)*(1.f-smoothstep(20.f-feather,20.f+feather,h));\n"
        "        dye=lerp(dye,bands,brush*sash*(1.f-smoothstep(23.8f,24.7f,abs(x))));\n"
        "    }\n"
        "    float2 sector=float2(max(d.x,d.y),min(d.x,d.y));\n"
        "    float2 next=float2(sector.x+sector.y,sector.x-sector.y)*.70710678f;\n"
        "    float radial=lerp(.40f,.55f,palace);\n"
        "    float petal=length(float2(max(sector.x,next.x)-radial,min(sector.y,next.y)));\n"
        "    float r=length(d);\n"
        "    float aa=.008f+width*lerp(.035f,.009f,lotus);\n"
        "    float3 gold=lerp(Bud.rgb,BeamGold.rgb,bounced);\n"
        "    float3 red=lerp(Petal.rgb,BeamRed.rgb,bounced);\n"
        "    float3 bloom=red;\n"
        "    float3 wood=lerp(Heart.rgb,lerp(BlueEdge.rgb,BeamJade.rgb,bounced),palace);\n"
        "    if (palace>.5f) {\n"
        "        bloom=lerp(bloom,gold,smoothstep(.176f-aa,.176f+aa,petal));\n"
        "        wood=lerp(wood,bloom,1.f-smoothstep(.235f-aa,.235f+aa,petal));\n"
        "        float3 button=lerp(gold,red,smoothstep(.195f-aa,.195f+aa,r));\n"
        "        wood=lerp(wood,button,1.f-smoothstep(.225f-aa,.225f+aa,r));\n"
        "        wood=lerp(wood,lerp(BlackEdge.rgb,BeamEdge.rgb,bounced),smoothstep(.966f-aa,.966f+aa,r));\n"
        "    } else {\n"
        "        wood=lerp(wood,bloom,1.f-smoothstep(.19f-aa,.19f+aa,petal));\n"
        "        float3 button=lerp(gold,HeartEdge.rgb,smoothstep(.276f-aa,.276f+aa,r));\n"
        "        wood=lerp(wood,button,1.f-smoothstep(.31f-aa,.31f+aa,r));\n"
        "        wood=lerp(wood,RedEdge.rgb,smoothstep(.62f-aa,.62f+aa,r));\n"
        "        wood=lerp(wood,BlueEdge.rgb,smoothstep(.715f-aa,.715f+aa,r));\n"
        "        wood=lerp(wood,LeafEdge.rgb,smoothstep(.81f-aa,.81f+aa,r));\n"
        "        wood=lerp(wood,BlackEdge.rgb,smoothstep(.905f-aa,.905f+aa,r));\n"
        "    }\n"
        "    float amount=brush*(1.f-smoothstep(.95f,1.04f,r));\n"
        "    dye=lerp(dye,wood,amount);\n"
        "}\n"
        "LacquerGlow=Lamps*dye;\n"
        "dye*=Tint*(1.f+(.036f*stain+.029f*grain)*cover-.071f*dark);\n"
        "dye=lerp(dye,float3(.214f,.095f,.042f),.059f*rub*cover);\n"
        "return saturate(dye*(1.f-.25f*water));\n"),-300);
    Input(Lacquer,TEXT("Paint"),Paint);
    Input(Lacquer,TEXT("Finish"),Roughness);
    Input(Lacquer,TEXT("Lamps"),Glow);
    for (int32 I=0;I<int32(UE_ARRAY_COUNT(GateDyes));++I)
    {
        auto* Dye=Node<UMaterialExpressionConstant4Vector>(M,-1300,-3900+I*172);
        Dye->Constant=Joinery[I];
        Input(Lacquer,GateDyes[I].Pin,Dye);
    }
    Output(Lacquer,TEXT("LacquerNormal"),CMOT_Float3);
    Output(Lacquer,TEXT("LacquerRough"),CMOT_Float1);
    Output(Lacquer,TEXT("LacquerAO"),CMOT_Float1);
    Output(Lacquer,TEXT("LacquerGlow"),CMOT_Float3);
    Data->BaseColor.Connect(0,Lacquer);
    Data->Normal.Connect(1,Lacquer);
    Data->Roughness.Connect(2,Lacquer);
    Data->AmbientOcclusion.Connect(3,Lacquer);
    Data->EmissiveColor.Connect(4,Lacquer);
}
