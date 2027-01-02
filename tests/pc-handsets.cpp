#include "../apps/unreal/Source/KOOPWorld/Public/KoopHandsets.h"
#include "../apps/unreal/Source/KOOPWorld/Public/KoopWalks.h"
#include <cassert>
#include <cstdio>
#include <fstream>
#include <iterator>
#include <set>
#include <string>

using namespace KoopCrowd;
using namespace KoopHandsets;
using Bytes=std::vector<Byte>;
static Bytes File(const std::string& Name)
{
    std::ifstream In(Name,std::ios::binary);
    return {std::istreambuf_iterator<char>(In),std::istreambuf_iterator<char>()};
}
static Position Corner(const Basis& B,float Dx,float Dy,float Dz)
{
    return {B.Origin.X+B.X.X*Dx+B.Y.X*Dy+B.Z.X*Dz,
        B.Origin.Y+B.X.Y*Dx+B.Y.Y*Dy+B.Z.Y*Dz,
        B.Origin.Z+B.X.Z*Dx+B.Y.Z*Dy+B.Z.Z*Dz};
}

struct Contact
{
    U32 Screen=0,Inside=0,Back=0;
    void Check(const Basis& B,const Vertex& V)
    {
        const Position D{V.P[0]-B.Origin.X,V.P[1]-B.Origin.Y,V.P[2]-B.Origin.Z};
        auto Local=[&](Position T){return KoopLive::Dot(T,D)/KoopLive::Dot(T,T);};
        const float Z=-Local(B.X),X=std::abs(Local(B.Y)),Y=std::abs(Local(B.Z));
        if (X<3.3f && Y<7.f && Z>-.04f) ++Screen;
        // Exclude the rounded outer rim and the thumb resting at its edge.
        if (X<3.65f && Y<7.45f)
        {
            if (std::abs(Z)<.37f) ++Inside;
            if (Z>-.9f && Z<-.38f) ++Back;
        }
    }
};

static float Distance(const Vertex& A,const Vertex& B)
{
    const Position D{A.P[0]-B.P[0],A.P[1]-B.P[1],A.P[2]-B.P[2]};
    return std::sqrt(KoopLive::Dot(D,D));
}

struct Turns
{
    U32 Samples=0;
    float Before=0,After=0;
    void Check(const Rig& R,U32 Body)
    {
        const auto Source=File(std::string(R.Name)+".look");
        constexpr auto Size=sizeof(float)+2*sizeof(Pose);
        assert(!Source.empty() && Source.size()%Size==0 && R.Look.Ready);
        LookChain Legacy;
        Pose Empty[2]{};
        assert(!Legacy.Read(Empty,0,0));
        assert(!Legacy.Read(R.Rows,R.HeadX*.01f,.3f));
        const Gait G{};
        const Face Neutral{};
        const Expression Reference(Neutral,Body);
        for (std::size_t At=0;At<Source.size();At+=Size)
        {
            const auto* Record=Source.data()+At;
            Face Look{};
            Look.Yaw=KoopOutfit::Read<float>(Record);
            auto Base=KoopOutfit::Read<Pose>(Record+sizeof(float));
            const auto Posed=KoopOutfit::Read<Pose>(Record+sizeof(float)+sizeof(Pose));
            for (auto& V:Base.V) V=std::round(V*2048.f)/2048.f;
            Pose Now=Base;
            assert(!Legacy.Turn(Now,Look.Yaw) && !R.Look.Turn(Now,0));
            assert(!std::memcmp(&Now,&Base,sizeof(Pose)));
            Expression Old(Look,Body),New(Look,Body);
            New.Turned=R.Look.Turn(Now,Look.Yaw);
            assert(New.Turned);
            for (U32 J=0;J<20;++J) if (J<3 || J>13)
                assert(!std::memcmp(Base.V+J*12,Now.V+J*12,12*sizeof(float)));
            for (const auto& V:R.Rest)
            {
                const auto Ref=Reference.Skin(R,V,Posed,0,G,Neutral);
                Before=std::max(Before,Distance(Ref,Old.Skin(R,V,Base,0,G,Look)));
                After=std::max(After,Distance(Ref,New.Skin(R,V,Now,0,G,Look)));
            }
            ++Samples;
        }
    }
};

// Every diagonal joining skin to cloth needs exactly two opposing faces.
// Check both wrists and the collar against the complete motion library.
static void CheckSeams(const Rig& R,const std::vector<Vertex>& Held,const WalkTable& Walks,U32 Body)
{
    std::set<std::pair<U32,U32>> Crossings;
    for (U32 T=0;T<R.Triangles.size();T+=3) for (U32 K=0;K<3;++K)
    {
        const U32 A=R.Triangles[T+K],B=R.Triangles[T+(K+1)%3];
        const float U=R.Rest[A].Tags[0],V=R.Rest[B].Tags[0];
        if ((U==-2 && V==-8) || (U==-8 && V==-2)) assert(Crossings.emplace(A,B).second);
    }
    assert(!Crossings.empty());
    for (auto [A,B]:Crossings) assert(Crossings.count({B,A}));
    Face F{};
    F.Posture=.3f;
    const Expression E(F,Body);
    for (U32 Clip=0;Clip<=KoopLayers::WalkClips;++Clip)
        for (U32 Row=0;Row<(Clip ? 16u : 48u);++Row)
        {
            Gait G{};
            const KoopLayers::Walk W{0,Byte(Clip),0,0};
            const auto P=Walks.Sample(R,Body,Row,G,W);
            const auto Joint=Wrist(Row,G,W);
            const auto At=[&](U32 I)
            {
                const auto& V=R.Rest[I];
                const bool Holding=Joint && Joint==(U32(V.UV[0])>>8);
                return E.Skin(R,Holding ? Held[I] : V,P,Row,G,F);
            };
            for (auto [A,B]:Crossings) if (A<B)
            {
                const float Gap=Distance(At(A),At(B));
                assert(Gap<15 && Gap-Distance(R.Rest[A],R.Rest[B])<5);
            }
        }
}

int main()
{
    const auto Base=File("Citizens.kgc"),Detailed=File("Faces.kgf"),Motion=File("Walks.kgw");
    Collection Rigs,Faces;
    WalkTable Walks;
    assert(Rigs.Open(Base.data(),Base.size(),52));
    assert(AddFaces(Rigs,Detailed.data(),Detailed.size(),Faces));
    assert(Walks.Open(Rigs,Motion.data(),Motion.size()));
    U32 Points=0;
    Contact Open,Closed;
    Turns Gaze;
    float Peak=0;
    for (U32 I=0;I<Rigs.Rigs.size();++I)
    {
        const auto& R=Faces.Rigs[I];
        Gaze.Check(R,I);
        const auto Data=File(std::string(R.Name)+".bin");
        assert(Data.size()==2*sizeof(Basis)+52*3*sizeof(Position));
        const auto L=KoopOutfit::Read<Basis>(Data.data()),H=KoopOutfit::Read<Basis>(Data.data()+sizeof(Basis));
        assert(Valid(L) && Valid(H));
        assert(Matches(L,9,R) && Matches(H,13,R) && !Matches(L,13,R) && !Matches(H,9,R));
        assert(R.LeftGrip.size()>50 && R.RightGrip.size()>50);
        assert(Rigs.Rigs[I].LeftGrip.empty() && Rigs.Rigs[I].RightGrip.empty());
        auto Held=R.Rest;
        for (U32 Joint:{9,13})
            for (const auto& Move:(Joint==9 ? R.LeftGrip : R.RightGrip))
            {
                auto V=R.Rest[Move.Index];
                assert((U32(V.UV[0])>>8)==Joint && V.UV[1]==1);
                const auto Skin=V.Colour[3];
                Move.Apply(V);
                Held[Move.Index]=V;
                assert(V.Colour[3]==Skin && V.Tags[0]==-2);
                FingerDelta Reader;
                const auto Original=Rigs.Rigs[I].Rest[Move.Index];
                for (float Alpha:{1.f,.5f,.75f,0.f})
                {
                    V=Original;
                    V.Colour[3]=Alpha;
                    assert(!Reader.Read(0,V));
                }
                V=Original;
                V.Tags[0]=-8;
                assert(!Reader.Read(0,V));
                V=Original;
                V.UV[0]=5*257;
                assert(!Reader.Read(0,V));
            }
        CheckSeams(R,Held,Walks,I);
        for (U32 J=0;J<Held.size();++J)
        {
            const auto& V=R.Rest[J];
            const U32 Joint=U32(V.UV[0])>>8;
            if (V.Tags[0]!=-2 || (Joint!=9 && Joint!=13)) continue;
            const auto& Grip=Joint==9 ? L : H;
            Open.Check(Grip,V);
            Closed.Check(Grip,Held[J]);
        }
        auto Stale=L;
        Stale.Origin.Z+=30;
        assert(!Matches(Stale,9,R));
        auto At=Data.data()+2*sizeof(Basis);
        for (const Byte Clip:{15,16,17,0})
        {
            const U32 Begin=Clip ? 0 : 20,End=Clip ? 16 : 24;
            for (U32 Row=Begin;Row<End;++Row)
            {
                Gait G{};
                KoopLayers::Walk W{0,Clip,0,0};
                const U32 Joint=Wrist(Row,G,W);
                assert(Joint==(Clip==16 ? 13u : 9u));
                for (float T:{0.f,.25f,.5f,.75f,.999f})
                {
                    G.Phase=T;
                    const Pose P=Walks.Sample(R,I,Row,G,W);
                    Face F{};
                    F.Posture=T;
                    const Basis B=Attach(Joint==9 ? L : H,Joint,R,P,Row,G,F,9);
                    assert(Valid(B));
                    if (T) continue;
                    for (const auto Q:{B.Origin,Corner(B,-.39f,3.675f,7.5f),Corner(B,.39f,-3.675f,-7.5f)})
                    {
                        const Position S=KoopOutfit::Read<Position>(At);
                        At+=sizeof(Position);
                        const Position D{S.X-Q.X,S.Y-Q.Y,S.Z-Q.Z};
                        Peak=std::max(Peak,std::sqrt(KoopLive::Dot(D,D)));
                        ++Points;
                    }
                }
                G.Weight=.01f;
                assert(!Wrist(Row,G,W));
                G.Weight=0;
                W.Weight=1;
                assert(!Wrist(Row,G,W));
            }
        }
        assert(At==Data.data()+Data.size());
    }
    assert(Peak<.14f);
    std::printf("%u source turns, peak error %.4f to %.4f cm\n",Gaze.Samples,Gaze.Before,Gaze.After);
    assert(Gaze.After<.16f && Gaze.After<Gaze.Before);
    std::printf("Fingertips in front of display %u to %u, inside case %u to %u, against back %u to %u\n",
        Open.Screen,Closed.Screen,Open.Inside,Closed.Inside,Open.Back,Closed.Back);
    assert(Open.Screen && Open.Inside && !Closed.Screen && !Closed.Inside && Closed.Back>Open.Back);
    for (U32 I=0;I<48;++I)
    {
        assert(bool(Wrist(I,Gait{},{}))==(I>=20 && I<24));
        assert(!Wrist(I,Gait{},{0,8,0,0}));
        assert(bool(Wrist(I,Gait{},{0,15,0,0}))==(I<16));
    }
    std::printf("[PASS] %u handset centre and corner checks, maximum %.4f cm from source\n",Points,Peak);

    const auto Clothes=File("Outfit.kwo");
    KoopOutfit::View V;
    assert(V.Open(Clothes.data(),Clothes.size(),52,8));
    Track Phone;
    for (const Byte Id:{15,16,17})
    {
        auto B=File(std::to_string(Id)+".kph");
        assert(B.size()==Track::Size);
        assert(!Phone.Open(nullptr,0,V,52) && !Phone.Open(B.data(),B.size()-1,V,52) &&
            !Phone.Open(B.data(),B.size(),V,34));
        assert(Phone.Open(B.data(),B.size(),V,52));
        Basis Result{};
        const KoopLayers::Walk W{0,Id,0,0};
        Closeup Fit;
        for (U32 I=0;I<16;++I)
        {
            Fit.Current={I,(I+1)%16,.5f};
            assert(Phone.Sample(Fit,W,Result));
            assert(std::abs(Result.Origin.X-.5f*(Phone.Frames[I].Origin.X+Phone.Frames[(I+1)%16].Origin.X))<.001f);
        }
        assert(!Phone.Sample(Fit,{0,4,0,0},Result) && !Phone.Sample(Fit,{0,Id,1,100},Result));
        Fit.Weight=1;
        assert(!Phone.Sample(Fit,W,Result));
        Fit.Weight=0;
        Fit.Current={16,17,0};
        assert(!Phone.Sample(Fit,W,Result));
        Fit.Current={0,1,0};
        for (const U32 Index:{0,8,12,16,20,24,28})
        {
            B[Index]^=128;
            assert(!Phone.Open(B.data(),B.size(),V,52) && !Phone.Sample(Fit,W,Result));
            B[Index]^=128;
        }
        std::memset(B.data()+32,0xff,sizeof(float));
        assert(!Phone.Open(B.data(),B.size(),V,52));
    }
    std::puts("[PASS] Fitted phone uses the active gesture and wardrobe only");
}
