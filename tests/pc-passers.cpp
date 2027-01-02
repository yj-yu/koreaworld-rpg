#include "../apps/unreal/Source/KOOPWorld/Public/KoopPassers.h"
#include "../apps/unreal/Source/KOOPWorld/Public/KoopPosePrefetch.h"
#include "../apps/unreal/Source/KOOPWorld/Public/KoopFacewear.h"
#include <cassert>
#include <cstdio>
#include <fstream>
#include <iterator>
#include <string>

using namespace KoopPassers;
using namespace KoopCrowd;
using Bytes=std::vector<Byte>;
static Bytes File(const std::string& Name)
{
    std::ifstream In(Name,std::ios::binary);
    return {std::istreambuf_iterator<char>(In),std::istreambuf_iterator<char>()};
}

// Standalone equivalent of FCrc::MemCrc32. Compare with the producer's
// checksums on every original body, not only synthetic packet bytes.
static U32 Stamp(const Byte* P,U32 N)
{
    U32 C=~0u;
    while (N--)
    {
        C^=*P++;
        for (int I=0;I<8;++I) C=(C>>1)^((C&1) ? 0xedb88320u : 0u);
    }
    return ~C;
}

// Emulate half-precision UV conversion and PF_FloatRGBA storage on either
// compiler, including platforms with no binary16 arithmetic type.
static float Half(float X)
{
    assert(std::isfinite(X) && std::abs(X)<=65504.f);
    int E;
    std::frexp(X,&E);
    const int Shift=std::max(-24,E-11);
    return std::ldexp(std::nearbyint(std::ldexp(X,-Shift)),Shift);
}

struct Texel { float V[4]; };
struct Sheet
{
    std::vector<Texel> Cells;
    float Component(float At,U32 Axis,U32 C) const
    {
        const U32 Lo=U32(At);
        const auto I=Lo*Width+Axis;
        const float A=Cells.at(I).V[C];
        return A+(Cells.at(I+Width).V[C]-A)*(At-float(Lo));
    }
    Pose Lookup(const Instance& Entry) const
    {
        Pose P;
        const float* V=Entry.V;
        for (U32 I=0;I<240;++I)
        {
            const float A=Component(V[8],I/4,I%4);
            P.V[I]=A+(Component(V[9],I/4,I%4)-A)*V[10];
        }
        return P;
    }
};

struct Accessories
{
    U32 Vertices=0;
    float Worst=0;

    void Check(const Rig& Base,const Rig& R,U32 BodyIndex,const Body& B,const Sheet& Data,const WalkTable& Clips)
    {
        KoopFacewear::Shape Parts;
        Parts.Read(Base,R);
        assert(Parts.Available==(Glasses|FaceMask));
        assert(Parts.Glass.Count+Parts.Mask.Count==R.Rest.size()-Base.Rest.size());
        assert(Parts.Glass.Indices+Parts.Mask.Indices==R.Triangles.size()-Base.Triangles.size());
        KoopFacewear::Shape Missing;
        Missing.Read(Base,Base);
        assert(!Missing.Available);
        auto Invalid=R;
        Invalid.Triangles[Parts.Glass.Start]=Parts.Mask.First;
        Missing.Read(Base,Invalid);
        assert(!Missing.Available);

        KoopLive::Actor A{};
        A.Id=100; A.Scale=1.05f; A.At={2311,-1431,456}; A.Yaw=-33.f;
        Face F{};
        F.Width=1.115f; F.Skin=0xb1794c;
        for (const auto Flags:{0u,U32(Glasses),U32(FaceMask),U32(Glasses|FaceMask)})
        {
            F.Flags=Flags;
            assert(Hidden(R.Rest[Parts.Glass.First],F)==!(Flags&Glasses));
            assert(Hidden(R.Rest[Parts.Mask.First],F)==!(Flags&FaceMask));
        }
        for (U32 Row:{0u,3u,15u,16u,19u,20u,23u,24u,31u,32u,47u})
            for (int Mode:{0,1,2})
            {
                Gait G{0,.625f,19.25f,16,.22f};
                const KoopLayers::Walk W{0,Byte(Row<16 ? 17 : 0),0,0};
                F.Yaw=Mode ? .785f : 0.f;
                Instance Input{};
                Input.Set(B,BodyIndex,Row,A,G,F,W,{},Mode==2,true);
                KoopFacewear::Anchor Head;
                Head.Set(R,Clips,BodyIndex,Row,A,G,W,Input);
                const bool Animated=Input.V[15]>0;
                const Pose PoseData=Animated ? Data.Lookup(Input) : R.Rows[Row];
                const Expression E(F,A.Id);
                const float Angle=A.Yaw*.017453292519943295f;
                const float C=std::cos(Angle),S=std::sin(Angle);
                const float WidthScale=A.Scale*(Animated ? F.Width : 1.f);
                for (U32 I=U32(Base.Rest.size());I<R.Rest.size();++I)
                {
                    const auto V=E.Skin(R,R.Rest[I],PoseData,Row,G,F);
                    const auto Q=Head.Place(R.Rest[I]);
                    const float X=Q.X-A.At.X-(C*V.P[0]-S*V.P[1])*WidthScale;
                    const float Y=Q.Y-A.At.Y-(C*V.P[1]+S*V.P[0])*WidthScale;
                    const float Z=Q.Z-A.At.Z-A.Scale*V.P[2];
                    Worst=std::max(Worst,std::sqrt(X*X+Y*Y+Z*Z));
                    ++Vertices;
                }
            }
    }
};

static float Dye(const Instance& Entry,const Vertex& Source,U32 Channel)
{
    const auto* V=Entry.V;
    const U32 Kind=U32(Half(Source.Tags[0]))&15,Flags=U32(V[4])&127;
    const float Gain=Half(Source.Tags[1]),Tint=Source.Colour[Channel];
    if (!Kind || !V[2]) return Tint;
    const bool Shirt=Kind==3 || Kind==7 || (Kind==5 && (Flags&Sleeves));
    const float Cuff[]={.94f,.86f,.68f},Tights[]={.012f,.012f,.015f},Reference[]={186,118,86};
    if (Shirt && (Kind==5 || Kind==7) && (Flags&Ivory)) return Cuff[Channel]*Gain;
    if (Kind==6 && (Flags&Winter)) return Tights[Channel]*Gain;
    const U32 RGB=U32(V[Shirt || Kind==8 ? 0 : Kind==4 ? 1 : Kind==2 ? 3 : 2]);
    const float B=float((RGB>>(16-Channel*8))&255);
    if (Kind==8) return RGB ? Tint*B/255.f : Tint;
    if (Shirt || Kind==4 || Kind==2) return std::min(1.f,B*Gain/255.f);
    return std::min(1.f,Tint*std::clamp(1.f+.84f*(B/Reference[Channel]-1.f),.55f,1.55f));
}

static void CheckLookahead(const Collection& Data)
{
    using KoopPosePrefetch::Plan;
    Plan::Candidate C{};
    for (U32 Body=0;Body<Data.Rigs.size();++Body) for (U32 Row=0;Row<48;++Row)
    {
        Plan Window;
        Window.Begin();
        const bool Slow=Row>=16 && Row<32;
        Window.Consider(Body,Row,.2f);
        if (Slow)
        {
            assert(!Window.Take(C));
            Window.Consider(Body,Row,.9f);
        }
        // Two citizens using the same clip request each future row once.
        Window.Consider(Body,Row,.9f);
        U32 Next=Row;
        for (int I=0;I<(Slow?1:2);++I)
        {
            Next=KoopLayers::NextRow(Next);
            assert(Window.Take(C) && C.Body==Body && C.Row==Next);
            const auto Key=std::string(Data.Rigs[Body].Name)+"_"+std::to_string(Next);
            U32 Verified;
            assert(Data.Find(Key.c_str(),Verified)==&Data.Rigs[Body] && Verified==Next);
        }
        assert(!Window.Take(C));
        Window.Begin();
        Window.Consider(Body,Row,.7f);
        assert(!Window.Take(C));
    }
    Plan Window;
    Window.Consider(32,15,.9f);
    Window.Consider(31,48,.9f);
    Window.Consider(31,15,-1.f);
    assert(!Window.Take(C));
    Window.Consider(31,15,.9f);
    Window.Consider(31,0,.1f);
    // Row zero is already on screen. A new session can predict it again.
    assert(Window.Take(C) && C.Row==1 && C.Body==31);
    assert(Window.Take(C) && C.Row==2 && C.Body==31);
    assert(!Window.Take(C));
    Window={};
    Window.Consider(31,15,.1f);
    assert(Window.Take(C) && C.Row==0);
}

int main()
{
    const auto Base=File("Citizens.kgc"),Detailed=File("Faces.kgf"),Motion=File("Walks.kgw");
    const auto Bindings=File("Bindings.bin");
    Collection Rigs,Faces,Legacy;
    WalkTable Walks;
    assert(Rigs.Open(Base.data(),Base.size(),52,Stamp));
    CheckLookahead(Rigs);
    assert(Legacy.Open(Base.data(),Base.size(),52));
    assert(Bindings.size()==Rigs.Rigs.size()*sizeof(U32));
    assert(AddFaces(Rigs,Detailed.data(),Detailed.size(),Faces));
    assert(Walks.Open(Rigs,Motion.data(),Motion.size()));
    Library Map,Fallback;
    assert(!Map.Build(Rigs,Rigs,&Walks));
    assert(Fallback.Build(Rigs,Faces,nullptr));
    assert(Map.Build(Rigs,Faces,&Walks));
    assert(Map.Height>Fallback.Height && Map.Height<=MaxHeight);
    Sheet SheetData;
    SheetData.Cells.resize(Map.Height*Width);
    Map.Write(Rigs,Faces,&Walks,[&](U32 I,float X,float Y,float Z,float W){
        SheetData.Cells.at(I)={{Half(X),Half(Y),Half(Z),Half(W)}};
    });
    float Peak=0,ColourError=0;
    U32 Vertices=0,Turns=0,HairPoints=0,HairIndices=0;
    Accessories Props;
    for (U32 K=0;K<Map.Count;++K)
    {
        const auto& R=Faces.Rigs[K];
        const Body& B=Map.Bodies[K];
        Props.Check(Rigs.Rigs[K],R,K,B,SheetData,Walks);
        const auto Data=File(std::string(R.Name)+"_0.kwm");
        KoopGeometry::View Static;
        assert(Static.Open(Data.data(),Data.size()) && Static.Vertices==B.Count);
        U32 Expected;
        std::memcpy(&Expected,Bindings.data()+K*4,4);
        const std::string Id=std::string(R.Name)+"_0";
        const auto* Model=Id.c_str();
        const U32 N=Static.Vertices,T=Static.Indices;
        assert(Paired(Rigs,Model,K,Expected,N,T));
        // The street shell is shared by static poses, the animated GPU
        // instances and the close-up face rig. A coarser or denser trim
        // must keep the head joint, original dye and finite unit normals.
        auto Hair=[&](U32 I){return R.Rest[I].Tags[0]==-1.f-float(KoopPalette::Surface::Hair);};
        U32 Points=0,Indices=0;
        for (U32 I=0;I<N;++I) if (Hair(I))
        {
            const auto& V=R.Rest[I];
            assert(V.Tags[1]==2 && V.UV[0]==5*257 && V.UV[1]==1);
            assert(std::abs(V.N[0]*V.N[0]+V.N[1]*V.N[1]+V.N[2]*V.N[2]-1.f)<.0001f);
            assert(KoopLive::Level(V.Colour[3]));
            ++Points;
        }
        for (U32 J=0;J<T;J+=3)
        {
            const bool A=Hair(R.Triangles[J]);
            assert(A==Hair(R.Triangles[J+1]) && A==Hair(R.Triangles[J+2]));
            if (A) Indices+=3;
        }
        assert(Points && Indices);
        HairPoints+=Points;
        HairIndices+=Indices;
        U32 Resolved=0;
        assert(Paired(Rigs,(std::string(R.Name)+"_47").c_str(),K,Expected,N,T,&Resolved));
        assert(Resolved==47);
        assert(!Paired(Rigs,(std::string(R.Name)+"_48").c_str(),K,Expected,N,T));
        assert(!Paired(Rigs,"kr-absent_0",K,Expected,N,T));
        assert(!Paired(Rigs,Model,K+1,Expected,N,T));
        assert(!Paired(Rigs,Model,K+.5,Expected,N,T));
        assert(!Paired(Rigs,Model,-1,Expected,N,T));
        assert(!Paired(Rigs,Model,K,0,N,T));
        assert(!Paired(Rigs,Model,K,Expected^1,N,T));
        assert(!Paired(Rigs,Model,K,Expected,N+1,T));
        assert(!Paired(Rigs,Model,K,Expected,N,T-3));
        assert(!Paired(Legacy,Model,K,Expected,N,T));
        if (K==0)
        {
            // Legal, same-sized older art with a different vertex order,
            // then the same rest mesh with a changed joint sample.
            Bytes Mixed=Base;
            Collection Other;
            const auto First=Mixed.begin()+16+40+16;
            std::swap_ranges(First,First+56,First+56);
            assert(Other.Open(Mixed.data(),Mixed.size(),52,Stamp));
            assert(!Paired(Other,Model,K,Expected,N,T));
            Mixed=Base;
            U32 Length;
            std::memcpy(&Length,Mixed.data()+16+32,4);
            Mixed.at(16+40+Length)^=1;
            assert(Other.Open(Mixed.data(),Mixed.size(),52,Stamp));
            assert(!Paired(Other,Model,K,Expected,N,T));
        }
        KoopLive::Actor A{};
        A.Scale=.96f; A.Yaw=-33; A.At={4500,0,0};
        Face F{};
        F.Skin=0xb1794c; F.Hair=0x171028; F.Top=0x234aab; F.Legs=0x27282a; F.Yaw=.44f;
        Gait G{0,.58f,0,1,0};
        KoopLayers::Walk W{0,1,0,0};
        for (U32 Row=16;Row<24;++Row)
        {
            for (float Phase:{0.f,.53f,.999f})
            {
                const Gait Idle{0,Phase,15.7f,0,Row%2 ? .25f : 0.f};
                Instance Hold{},Light{};
                Hold.Set(B,K,Row,A,Idle,{},{},{},true,true);
                Light.Set(B,K,Row,A,Idle,{},{},{},false,true);
                assert(Hold.V[15]==1 && !Light.V[15]);
                const auto Ref=R.Sample(Row,Idle),Test=SheetData.Lookup(Hold);
                for (U32 I=0;I<240;++I) assert(std::abs(Ref.V[I]-Test.V[I])<.0015f);
            }
        }
        for (U32 Flags:{0u,2u,4u,16u,18u,32u,64u,80u})
        {
            F.Flags=Flags;
            Instance Entry{};
            Entry.Set(B,K,0,A,G,F,W,{},true,true);
            assert(U32(Entry.V[4])/128==K+1 && U32(Entry.V[5])==B.Count);
            for (U32 I=0;I<B.Count;++I)
            {
                const auto V=Static.At(I);
                assert(U32(Half(V.UV[1])*32-Half(V.UV[0])-1)==I);
                assert(U32(Half(V.Tags[0]))/16==K);
                if (Hidden(R.Rest[I],F)) continue;
                const Pigment Source(R,R.Rest[I],F);
                for (U32 C=0;C<3;++C)
                    ColourError=std::max(ColourError,std::abs(Source.Linear[C]-Dye(Entry,V,C)));
            }
        }
        F.Flags=0;
        for (U32 Clip=1;Clip<=KoopLayers::WalkClips;++Clip)
        {
            const U32 Row=Clip%3 ? Clip%16 : 15;
            W.Clip=Byte(Clip);
            W.Previous=Byte(25-Clip);
            W.Weight=Clip%2 ? 24230 : 0;
            G.From=19.37f; G.Next=16; G.Weight=Clip%4==0 ? .35f : 0.f;
            Instance Entry{};
            Entry.Set(B,K,Row,A,G,F,W,{},true,true);
            assert(Entry.V[15]==1.f);
            const auto Original=Walks.Sample(R,K,Row,G,W),Sample=SheetData.Lookup(Entry);
            Rig Approx;
            const Expression E(F,73);
            for (U32 I=0;I<B.Count;++I)
            {
                auto V=R.Rest[I];
                const auto Ref=E.Skin(R,V,Original,Row,G,F);
                const U32 J=B.Bind*Width+I*2;
                const auto* Bind=SheetData.Cells.at(J).V;
                const auto* Joint=SheetData.Cells.at(J+1).V;
                V.P[0]=-Bind[2]*100; V.P[1]=Bind[0]*100; V.P[2]=Bind[1]*100;
                V.UV[0]=Joint[0]*256+Joint[1]; V.UV[1]=Bind[3];
                Approx.HeadX=Joint[2]*100; Approx.HeadZ=Joint[3]*100;
                if (Joint[0]==5 || Joint[1]==5) ++Turns;
                const auto Out=E.Skin(Approx,V,Sample,Row,G,F);
                for (U32 C=0;C<3;++C) Peak=std::max(Peak,std::abs(Ref.P[C]-Out.P[C]));
                ++Vertices;
            }
        }
        Instance Light{},Missing{},Far{},Blend{},Bare{};
        Light.Set(B,K,0,A,G,F,W,{},false,true);
        Missing.Set(B,K,0,A,G,F,W,{},true,false);
        Bare.Set(Fallback.Bodies[K],K,0,A,G,F,W,{},true,true);
        assert(Light.V[15]==-1 && Bare.V[15]==-1 && !Missing.V[15]);
        assert(Missing.V[0]==float(F.Top));
        A.At.X=6750;
        Blend.Set(B,K,0,A,G,F,W,{},true,true);
        A.At.X=7500;
        Far.Set(B,K,0,A,G,F,W,{},true,true);
        assert(Blend.V[15]==.5f && !Far.V[15] && Far.V[2]==float(F.Skin));
    }
    std::printf("%u rigs, %u posed vertices, %u head influences, %u bytes. Peak %.6g cm, RGB %.6g\n",
        Map.Count,Vertices,Turns,Width*Map.Height*8,Peak,ColourError);
    assert(Vertices>0 && Turns>0 && Peak<.25f && ColourError<.001f);
    // Baseline for the nine original 22 x 12 shells before fitting the
    // finer fringe. This cost is paid for every visible street instance.
    assert(HairPoints<=1743 && HairIndices<=3201*3);
    std::printf("%u hair vertices, %u hair triangles\n",HairPoints,HairIndices/3);
    std::printf("%u mask and glasses samples, peak %.5g cm\n",Props.Vertices,Props.Worst);
    assert(Props.Vertices && Props.Worst<.25f);
}
