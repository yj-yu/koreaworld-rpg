#pragma once

#include "KoopFaces.h"
#include "KoopWalks.h"

// One read-only pose library per session, shared by all ordinary street
// instances. KGC1 and KGW1 already provide the authored skeleton, bind
// vertices and motion clips. There is no extra packet or actor command.
namespace KoopPassers
{
using KoopLive::U32;
using KoopCrowd::Collection;
using KoopCrowd::WalkTable;
inline constexpr int Stride=16;
inline constexpr U32 Width=64, MaxHeight=16384;

// Optional per-instance deformation relies on exact ordering. Older
// packages still have all geometry needed by the ordinary prop material.
inline bool Paired(const Collection& Base,const char* Model,double Index,double Digest,double Vertices,double Indices,
    U32* MatchedRow=nullptr)
{
    if (!Base.Session || !Model || !(Index>=0 && Index<double(Base.Rigs.size())) || Index!=std::floor(Index))
        return false;
    U32 Row;
    const auto* R=Base.Find(Model,Row);
    if (R!=&Base.Rigs[U32(Index)] || !R->Binding || R->Binding!=Digest ||
        R->Rest.size()!=Vertices || R->Triangles.size()!=Indices) return false;
    if (MatchedRow) *MatchedRow=Row;
    return true;
}

struct Body
{
    U32 Bind=0,Count=0,Base=0,Clips=0;
    // Append the first row at each loop boundary so bilinear sampling
    // never reads the neighbouring clip, including at the final phase.
    static U32 Offset(U32 Row)
    {
        return Row+(Row<16 ? 0 : Row<32 ? 1+(Row-16)/4 : 5);
    }
    float Source(U32 Row,float Fraction,U32 Recording=0) const
    {
        return float(Recording && Recording<=KoopLayers::WalkClips && Clips && Row<16 ?
            Clips+(Recording-1)*17+Row : Base+Offset(Row))+Fraction;
    }
};

struct Library
{
    Body Bodies[32]{};
    U32 Session=0,Count=0,Height=0;
    bool Build(const Collection& Base,const Collection& Faces,const WalkTable* Walks)
    {
        *this=Library{};
        const auto N=Base.Rigs.size();
        if (!Base.Session || Base.Session!=Faces.Session || !N || N>32 || N!=Faces.Rigs.size() ||
            (Walks && Walks->Poses.size()!=N*WalkTable::Rows)) return false;
        U32 At=0;
        for (U32 I=0;I<N;++I)
        {
            const auto& R=Base.Rigs[I];
            const auto& D=Faces.Rigs[I];
            if (R.Rest.empty() || R.Rest.size()>16384 || !D.Detailed ||
                D.Rest.size()<R.Rest.size() || std::strcmp(R.Name,D.Name)) return false;
            Body& B=Bodies[I];
            B.Bind=At;
            B.Count=U32(R.Rest.size());
            At+=(B.Count+31)/32;
            B.Base=At;
            At+=54;
            if (Walks)
            {
                B.Clips=At;
                At+=KoopLayers::WalkClips*17;
            }
            if (At>MaxHeight) return false;
        }
        Session=Base.Session;
        Count=U32(N);
        Height=At;
        return true;
    }
    template<typename Emit>
    void Write(const Collection& Base,const Collection& Faces,const WalkTable* Walks,Emit Texel) const
    {
        const auto Matrix=[&](U32 Row,const KoopCrowd::Pose& Pose)
        {
            for (U32 Axis=0;Axis<60;++Axis)
            {
                const auto* P=Pose.V+Axis*4;
                Texel(Row*Width+Axis,P[0],P[1],P[2],P[3]);
            }
        };
        for (U32 I=0;I<Count;++I)
        {
            const Body& B=Bodies[I];
            const auto& R=Base.Rigs[I];
            const auto& D=Faces.Rigs[I];
            for (U32 J=0;J<B.Count;++J)
            {
                const auto& V=R.Rest[J];
                const U32 K=B.Bind*Width+J*2,Joint=U32(V.UV[0]);
                Texel(K,V.P[1]*.01f,V.P[2]*.01f,-V.P[0]*.01f,V.UV[1]);
                Texel(K+1,float(Joint>>8),float(Joint&255),D.HeadX*.01f,D.HeadZ*.01f);
            }
            for (U32 J=0;J<48;++J)
            {
                const U32 At=B.Base+Body::Offset(J);
                Matrix(At,R.Rows[J]);
                if (KoopLayers::NextRow(J)<=J) Matrix(At+1,R.Rows[KoopLayers::NextRow(J)]);
            }
            if (Walks && B.Clips)
                for (U32 J=0;J<KoopLayers::WalkClips;++J)
                    for (U32 K=0;K<=16;++K)
                        Matrix(B.Clips+J*17+K,Walks->Poses[I*WalkTable::Rows+J*16+K%16]);
        }
    }
};

// Native instance floats never pass through a half-precision interpolator.
// The material unpacks the exact linear bytes before interpolating colour.
struct Instance
{
    float V[Stride]{};
    void Set(const Body& B,U32 Index,U32 Row,const KoopLive::Actor& A,
        const KoopLayers::Gait& G,const KoopLayers::Face& F,const KoopLayers::Walk& W,
        const KoopLive::Position& Eye,bool Animate,bool Ready)
    {
        V[0]=float(F.Top); V[1]=float(F.Legs); V[2]=float(F.Skin); V[3]=float(F.Hair);
        V[4]=float(128*(Index+1)+F.Flags);
        V[5]=float(B.Count);
        if (!Ready || A.Pitch!=0 || A.Roll!=0 || A.Scale<.4f || A.Scale>2.f) return;
        const KoopLive::Position D{A.At.X-Eye.X,A.At.Y-Eye.Y,A.At.Z-Eye.Z};
        const float Range2=KoopLive::Dot(D,D);
        if (Range2>=7500.f*7500.f) return;
        const float Fade=std::clamp((7500.f-std::sqrt(Range2))/1500.f,0.f,1.f);
        // The stationary rows live in the original KGC1 part of this
        // library. Their per-person phase advances independently of WLK1.
        const bool Moving=Animate && B.Clips && ((Row<16 && W.Clip) || (Row>=16 && Row<24));
        if (!Moving && std::abs(F.Yaw)<.001f) return;
        V[6]=F.Yaw;
        V[7]=float(B.Bind);
        V[8]=Moving ? B.Source(Row,G.Phase,W.Clip) : B.Source(Row,0);
        // A source mode change takes precedence over a style crossfade.
        if (Moving && G.Weight>0 && G.From>=0 && G.From<48)
        {
            V[9]=B.Source(U32(G.From),G.From-float(U32(G.From)));
            V[10]=G.Weight;
        }
        else if (Moving && W.Previous && W.Weight)
        {
            V[9]=B.Source(Row,G.Phase,W.Previous);
            V[10]=float(W.Weight)/65535.f;
        }
        const float Yaw=A.Yaw*.017453292519943295f;
        V[11]=std::sin(Yaw)*A.Scale;
        V[12]=std::cos(Yaw)*A.Scale;
        V[13]=A.Scale;
        V[14]=F.Width;
        V[15]=Moving ? Fade : -Fade;
    }
};
static_assert(sizeof(Instance)==64,"Unexpected street instance stride");
}
