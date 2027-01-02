#pragma once

#include "KoopLayers.h"
#include "KoopCrowdMotion.h"
#include "KoopCrowdFeet.h"
#include "KoopCrowdLook.h"
#include <vector>
#include <utility>

// A local, transient projection of the very same civilian GLBs and signed
// 3x4 pose matrices used by the web renderer. Independent of the engine.
namespace KoopCrowd
{
using KoopLive::U32;
using KoopLive::Byte;
using KoopLayers::Gait;
using Vertex=KoopGeometry::Vertex;

struct Pose
{
    float V[20*12]{};
    void Mix(const Pose& A,const Pose& B,float T)
    {
        for (unsigned I=0;I<20*12;++I) V[I]=A.V[I]+(B.V[I]-A.V[I])*T;
    }
};

// Local UE cm and normal deltas in KGM1. The first five channels follow
// KWE1, followed by jaw opening and a frown. Only face vertices own tracks.
struct Morph
{
    std::int16_t D[7][6];
};
static_assert(sizeof(Morph)==84,"Invalid face motion packing");

struct Rig
{
    char Name[32]{};
    U32 Binding=0;
    bool Bag=false;
    // Only populated on the optional copy with procedural facial features.
    bool Detailed=false,ShortCuff=false,AllowTint=false;
    float HeadX=0,HeadZ=0,Waist=0,HairMean=1;
    U32 First=0;
    std::vector<Morph> Tracks;
    Pose Rows[48];
    std::vector<Vertex> Rest;
    std::vector<U32> Triangles;
    std::vector<FaceDelta> Expressions;
    std::vector<FingerDelta> LeftGrip,RightGrip;
    LookChain Look;
    ShoeBindings Shoes;

    // Blend matrices once per body. Both joints, grip and normals follow
    // the same sample. Do not extrapolate from speed during a pause.
    Pose Sample(U32 Row,const Gait& G) const
    {
        Pose Out;
        if (Row>=48 || !(G.From>=0 && G.From<48) || G.Next>=48) return Out;
        Out.Mix(Rows[Row],Rows[KoopLayers::NextRow(Row)],G.Phase);
        if (G.Weight>0)
        {
            Pose Last;
            Last.Mix(Rows[U32(G.From)],Rows[G.Next],G.From-float(U32(G.From)));
            Out.Mix(Out,Last,G.Weight);
        }
        return Out;
    }
    Vertex Skin(const Vertex& V,const Pose& P,U32 Row,const Gait& G) const
    {
        const auto Joint=U32(V.UV[0]);
        const U32 A=Joint>>8,B=Joint&255;
        const float Weight=V.UV[1];
        Vertex Out=V;
        // Restore metre coordinates for the source rig, then rotate back
        // to local UE centimetres. Discard bone indices after posing.
        float X[3]{},N[3]{};
        for (int I=0;I<3;++I)
        {
            const auto* F=P.V+A*12+I*4;
            const auto* T=P.V+B*12+I*4;
            float C[4];
            for (int J=0;J<4;++J) C[J]=T[J]+Weight*(F[J]-T[J]);
            X[I]=C[0]*V.P[1]+C[1]*V.P[2]-C[2]*V.P[0]+C[3]*100.f;
            N[I]=C[0]*V.N[1]+C[1]*V.N[2]-C[2]*V.N[0];
        }
        const bool Sitting=(Row>=24 && Row<28) || (G.From>=24 && G.From<28);
        if (Bag && Sitting && (A==12 || A==13))
            X[1]+=(A==13 ? 36.f : 18.f)*G.Weight*(1.f-G.Weight);
        Out.P[0]=-X[2]; Out.P[1]=X[0]; Out.P[2]=X[1];
        const float L=std::sqrt(N[0]*N[0]+N[1]*N[1]+N[2]*N[2]);
        if (L>.00001f)
        {
            Out.N[0]=-N[2]/L; Out.N[1]=N[0]/L; Out.N[2]=N[1]/L;
        }
        Out.UV[0]=Out.UV[1]=0;
        return Out;
    }
};

struct Collection
{
    std::vector<Rig> Rigs;
    U32 Session=0;
    static constexpr U32 Budget=8*1024*1024;

    const Rig* Find(const char* Model,U32& Row) const
    {
        U32 Length;
        if (!KoopLayers::Split(Model,Length,Row) || Length>=32) return nullptr;
        for (const Rig& R:Rigs)
            if (!R.Name[Length] && !std::memcmp(Model,R.Name,Length)) return &R;
        return nullptr;
    }

    bool Open(const Byte* P,std::size_t Size,U32 Wanted,U32 (*Checksum)(const Byte*,U32)=nullptr)
    {
        if (!P || !Wanted || Size<16 || Size>Budget || !KoopLive::Setup(P,Size,"KGC1")) return false;
        U32 Words[4];
        std::memcpy(Words,P,sizeof(Words));
        if (Words[1]!=Wanted || !Words[2] || Words[2]>32 || Words[3]) return false;
        std::size_t At=16;
        std::vector<Rig> Next;
        Next.reserve(Words[2]);
        for (U32 K=0;K<Words[2];++K)
        {
            if (Size-At<40) return false;
            Rig& R=Next.emplace_back();
            std::memcpy(R.Name,P+At,32);
            if (!KoopLive::ModelName(R.Name) || std::memcmp(R.Name,"kr-",3)) return false;
            const auto L=std::strlen(R.Name);
            if (L<=3 || L>25) return false;
            for (std::size_t I=3;I<L;++I)
                if (R.Name[I]!='-' && !(R.Name[I]>='a' && R.Name[I]<='z')) return false;
            for (U32 J=0;J<K;++J) if (!std::strcmp(Next[J].Name,R.Name)) return false;
            U32 Bytes,Flag;
            std::memcpy(&Bytes,P+At+32,4);
            std::memcpy(&Flag,P+At+36,4);
            At+=40;
            const auto First=At;
            KoopGeometry::View M;
            if (Bytes>Size-At || Flag>1 || !M.Open(P+At,Bytes) ||
                M.Vertices>16384 || M.Indices>65536) return false;
            R.Bag=Flag!=0;
            At+=Bytes;
            R.Rest.reserve(M.Vertices);
            R.Triangles.reserve(M.Indices);
            for (U32 I=0;I<M.Vertices;++I)
            {
                auto V=M.At(I);
                const auto Joint=std::round(V.UV[0]);
                if (!(Joint>=0 && Joint<=19*256+19) || (U32(Joint)&255)>=20 ||
                    std::abs(Joint-V.UV[0])>.001f || !KoopLive::Level(V.UV[1])) return false;
                for (float V0:V.P) if (std::abs(V0)>350.f) return false;
                for (float V0:V.N) if (std::abs(V0)>1.01f) return false;
                for (float V0:V.Colour) if (!KoopLive::Level(V0)) return false;
                V.UV[0]=Joint;
                R.Rest.push_back(V);
            }
            R.Shoes.Read(R.Rest);
            for (U32 I=0;I<M.Indices;++I) R.Triangles.push_back(M.Index(I));
            if (Size-At<48*20*12*2) return false;
            for (auto& PoseRow:R.Rows)
                for (float& Value:PoseRow.V)
                {
                    std::int16_t Q;
                    std::memcpy(&Q,P+At,2);
                    At+=2;
                    Value=Q/2048.f;
                    if (std::abs(Value)>4.f) return false;
                }
            // Match the baked KWM instance to this exact rest mesh and
            // all 48 poses. Exclude the session and container headers.
            if (Checksum)
            {
                const U32 Digest=Checksum(P+First,U32(At-First));
                R.Binding=Digest ? Digest : 1u;
            }
        }
        if (At!=Size) return false;
        Rigs=std::move(Next);
        Session=Wanted;
        return true;
    }
};
}
