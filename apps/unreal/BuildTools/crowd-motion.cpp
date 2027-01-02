#include "../Source/KOOPWorld/Public/KoopFaces.h"
#include <cassert>
#include <chrono>
#include <fstream>
#include <iostream>
#include <iterator>

using namespace KoopCrowd;
using Point=KoopLive::Position;
using Bytes=std::vector<Byte>;
static Bytes Read(const char* Path)
{
    std::ifstream In(Path,std::ios::binary);
    assert(In);
    return Bytes(std::istreambuf_iterator<char>(In),std::istreambuf_iterator<char>());
}

struct ContactStats
{
    double Before=0,After=0;
    float Depth=0,Residual=0;
    int Samples=0,Frames=0;
    void Check(const Rig& R,float Stride,int Steps=128,float Yaw=0,float Width=1,float Scale=1)
    {
        FootContact Track;
        KoopLive::Actor A{};
        A.Scale=Scale;
        A.Yaw=Yaw;
        const float Angle=Yaw*.01745329252f,DX=std::cos(Angle),DY=std::sin(Angle);
        std::vector<Point> Raw(R.Rest.size()),Fixed(Raw),PrevRaw(Raw),PrevFixed(Raw);
        U32 Last[2]{};
        float Low[2]{};
        auto At=[&](U32 J){return Fixed[J];};
        auto Move=[&](U32 J,Point D,float W)
        {
            assert(std::abs(D.X)<=6 && std::abs(D.Y)<=1.5f && D.Z>=-1 && D.Z<=4.6f);
            auto& V=Fixed[J];
            V.X+=D.X*W; V.Y+=D.Y*W; V.Z+=D.Z*W;
        };
        for (int I=0;I<Steps;++I)
        {
            const U32 Row=16*I/Steps;
            Gait G{};
            G.Phase=16.f*I/Steps-Row;
            const auto P=R.Sample(Row,G);
            for (const auto& Q:R.Shoes.Points)
            {
                const auto V=R.Skin(R.Rest[Q.Index],P,Row,G);
                Raw[Q.Index]={V.P[0],V.P[1],V.P[2]};
                const U32 Joint=U32(R.Rest[Q.Index].UV[0])>>8;
                assert(Q.Side<2 && Joint==15+Q.Side*3+U32(Q.Sole));
                assert(Q.Weight>=0 && Q.Weight<=1);
                if (Q.Sole) assert(Q.Weight==1);
            }
            Fixed=Raw;
            // The three.js +Z forward axis becomes local -X. stepWalkPhase
            // multiplies the source stride by both height and body width.
            const float Travel=-Stride*Width*Scale*I/Steps;
            A.At.X=Travel*DX;
            A.At.Y=Travel*DY;
            Track.Apply(R.Shoes,A,Row,G.Phase,0,Width,float(I)/Steps,At,Move);
            for (U32 K=0;K<2;++K)
            {
                U32 J=0;
                float Z=1000;
                for (const auto& Q:R.Shoes.Points) if (Q.Sole && Q.Side==K && Raw[Q.Index].Z<Z)
                {
                    J=Q.Index;
                    Z=Raw[J].Z;
                }
                assert(Z<1000);
                const U32 L=Last[K];
                if (I && Low[K]<.8f && Z<.8f && Raw[L].Z<Z+1.5f)
                {
                    Before+=std::abs(Raw[L].X-PrevRaw[L].X-Stride/Steps)*Width*Scale;
                    After+=std::abs(Fixed[L].X-PrevFixed[L].X-Stride/Steps)*Width*Scale;
                    ++Samples;
                }
                Last[K]=J;
                Low[K]=Z;
            }
            Depth=std::max(Depth,-std::min(Low[0],Low[1]));
            Residual=std::max(Residual,std::abs(std::min(Fixed[Last[0]].Z,Fixed[Last[1]].Z)));
            ++Frames;
            PrevRaw=Raw; PrevFixed=Fixed;
        }
        const auto Unlock=[](U32,Point D,float){assert(D.X==0 && D.Y==0);};
        A.At.X+=900;
        Track.Apply(R.Shoes,A,0,0,0,Width,1,At,Unlock);
        A.Yaw+=32;
        Track.Apply(R.Shoes,A,0,.1f,0,Width,1.1f,At,Unlock);
        Track.Apply(R.Shoes,A,0,.2f,0,Width,1.6f,At,Unlock);
        auto Skip=[](U32,Point,float){assert(false);};
        Track.Apply(R.Shoes,A,20,0,0,1,1,At,Skip);
        Track.Apply(R.Shoes,A,0,0,.1f,1,1,At,Skip);
        Track.Apply({},A,0,0,0,1,1,At,Skip);
        assert(!Track.Tracking);
        Track.Apply(R.Shoes,A,16,0,0,Width,2,At,Unlock);
        assert(!Track.Tracking);
    }
};

static double Time(const Collection& C,bool On)
{
    using Clock=std::chrono::steady_clock;
    const auto Start=Clock::now();
    double Sum=0;
    for (const auto& R:C.Rigs)
    {
        FootContact Track;
        KoopLive::Actor A{};
        A.Scale=1;
        std::vector<Point> Out(R.Rest.size());
        for (int I=0;I<128;++I)
        {
            const U32 Row=I/8;
            Gait G{};
            G.Phase=float(I%8)/8;
            const auto P=R.Sample(Row,G);
            Face F{};
            F.Smile=float(I)/128;
            Expression E(F,1);
            auto Next=On ? R.Expressions.begin() : R.Expressions.end();
            for (U32 J=0;J<R.Rest.size();++J)
            {
                const auto* D=(Next!=R.Expressions.end() && Next->Index==J) ? &*Next++ : nullptr;
                const auto V=E.Skin(R,R.Rest[J],P,Row,G,F,D);
                Out[J]={V.P[0],V.P[1],V.P[2]};
            }
            A.At.X=-float(I);
            if (On) Track.Apply(R.Shoes,A,Row,G.Phase,0,1,float(I)/128,
                [&](U32 J){return Out[J];},[&](U32 J,Point D,float W)
                {
                    auto& V=Out[J];
                    V.X+=D.X*W; V.Y+=D.Y*W; V.Z+=D.Z*W;
                });
            for (const auto V:Out) Sum+=V.X+V.Y+V.Z;
        }
    }
    assert(std::isfinite(Sum) && Sum!=0);
    return std::chrono::duration<double,std::micro>(Clock::now()-Start).count()/(128*C.Rigs.size());
}

int main()
{
    const auto K=Read("rig.kgc"),O=Read("plain.kgc"),F=Read("face.kgf"),Ref=Read("moves.bin");
    Collection Src,Old,C,Legacy;
    assert(Src.Open(K.data(),K.size(),1) && Old.Open(O.data(),O.size(),1));
    assert(AddFaces(Src,F.data(),F.size(),C) && AddFaces(Old,F.data(),F.size(),Legacy));
    std::size_t At=0;
    auto Next=[&]()
    {
        float V;
        assert(At+4<=Ref.size());
        std::memcpy(&V,Ref.data()+At,4);
        At+=4;
        return V;
    };
    float Error=0;
    auto Compare=[&](float V){Error=std::max(Error,std::abs(10*V-Next()));};
    ContactStats Stats,Slow,Fast;
    U32 Count=0,Moving=0;
    for (U32 I=0;I<C.Rigs.size();++I)
    {
        const auto& R=C.Rigs[I];
        const auto& B=Legacy.Rigs[I];
        assert(B.Expressions.empty() && Src.Rigs[I].Expressions.empty());
        assert(R.Rest.size()==B.Rest.size() && R.Triangles==B.Triangles);
        Face Happy{};
        Happy.Smile=1;
        Happy.Skin=0xbd8271;
        Happy.Hair=0x573c22;
        Happy.Top=0x4466a4;
        Happy.Legs=0x2c374c;
        Happy.Flags=Winter|Sleeves;
        Expression E(Happy,1);
        E.Lid=1; E.Sink=1; E.Gaze=.45f;
        Gait G{};
        const auto P=R.Sample(16,G);
        for (U32 J=0;J<R.Rest.size();++J)
        {
            assert(!std::memcmp(&R.Rest[J],&B.Rest[J],sizeof(Vertex)));
            const Pigment X(R,R.Rest[J],Happy),Y(B,B.Rest[J],Happy);
            assert(X.Kind==Y.Kind && X.Roughness==Y.Roughness && !std::memcmp(X.Linear,Y.Linear,sizeof(X.Linear)));
            if (J<Src.Rigs[I].Rest.size())
            {
                // The fallback without a KGF1 also ignores raw alpha.
                const Pigment U(Src.Rigs[I],Src.Rigs[I].Rest[J],Happy),V(Old.Rigs[I],Old.Rigs[I].Rest[J],Happy);
                assert(U.Kind==V.Kind && U.Roughness==V.Roughness && !std::memcmp(U.Linear,V.Linear,sizeof(U.Linear)));
            }
        }
        const float Stride=Next();
        assert(R.Expressions.size()==U32(Next()));
        for (const auto& D:R.Expressions)
        {
            assert(D.Index==U32(Next()));
            const auto& V=R.Rest[D.Index];
            assert(V.Tags[0]==-1.f-Next());
            for (auto X:D.Blink) Compare(X);
            for (auto X:D.Joy) Compare(X);
            Compare(D.Look);
            const auto A=E.Skin(R,V,P,16,G,Happy);
            const auto M=E.Skin(R,V,P,16,G,Happy,&D);
            if (std::memcmp(A.P,M.P,sizeof(A.P))) ++Moving;
            ++Count;
        }
        Stats.Check(R,Stride);
        Slow.Check(R,Stride,30,93,.9f,1.02f);
        Fast.Check(R,Stride,60,-32,1.12f,.96f);
    }
    std::cout<<Moving<<"/"<<Count<<" motions, peak channel error "<<Error<<" mm, "
             <<Stats.Frames<<" poses, ground "<<Stats.Depth<<" to "<<Stats.Residual<<" cm, "
             <<Stats.Samples<<" support samples, slip "<<Stats.Before<<" to "<<Stats.After<<" cm."<<std::endl;
    assert(At==Ref.size() && Count>2000 && Moving>2000 && Error<.26f);
    assert(Stats.Frames>=1152 && Stats.Residual<.01f && Stats.Samples>500 && Stats.After<Stats.Before*.7);
    for (const auto S:{Slow,Fast})
        assert(S.Residual<.01f && S.Samples>300 && S.After<S.Before*.8);
    std::cout<<"[PASS] Near pose CPU without "<<Time(C,false)<<" us, with "<<Time(C,true)<<" us.\n";
}
