#pragma once

#include "KoopFaces.h"
#include "KoopExpression.h"

// Reuse the web's stride and transition clock. KWO1 has sixteen idle
// samples. A citizen's four idle samples cover that same complete cycle.
namespace KoopCrowd
{
struct Step
{
    U32 A=0,B=0;
    float Alpha=0;
};
inline Step FittedStep(U32 Row,float Phase)
{
    const bool Idle=Row>=16 && Row<20;
    const U32 Base=Idle ? 16u : (Row>=32 ? 32u : 0u);
    const float Value=float(Row-Base)+(Phase<1 ? Phase : 1.f);
    const float T=Idle ? 4*Value : Value;
    const U32 I=U32(T);
    return {Base+I%16,Base+(I+1)%16,T-float(I)};
}

struct Closeup
{
    Step Current,Previous;
    float Weight=0,Yaw=0,Pitch=0,Frown=0,Jaw=0;
    KoopExpression::Weights Curves{};
    const KoopSocial::Gesture* Action=nullptr;
    GroundContact Ground;

    bool Set(U32 Row,const Gait& G,const Face& F,U32 Id,const KoopSocial::Gesture* Cue=nullptr,
             const Rig* Model=nullptr)
    {
        // A phone pose adds arms to the outfit's idle cycle. Without
        // matching offsets stay on the ordinary four crowd poses.
        const bool Reading=Cue && Cue->Reading() && Cue->Hands;
        const auto Fits=[&](U32 R){ return R<20 || (Reading && R<24) || (R>=32 && R<48); };
        const auto Base=[](U32 R){return R>=20 && R<24 ? R-4 : R;};
        if (!Fits(Row) || (G.Weight>0 && !Fits(U32(G.From)))) return false;
        Current=FittedStep(Base(Row),G.Phase);
        Weight=G.Weight;
        if (Weight>0) Previous=FittedStep(Base(U32(G.From)),G.From-float(U32(G.From)));
        // Match the blink and glance on either side of a detail change.
        // Map to the fitted portrait's curved upper and lower eyelid arcs.
        Ground={};
        if (Cue && Cue->FittedLegs && Model)
        {
            Pose P=Model->Sample(Row,G);
            Cue->Apply(P.V);
            Ground=GroundContact(Cue,P);
        }
        const Expression E(F,Id,Cue,Ground.Closed);
        Action=Cue;
        Curves=E.Curves;
        Frown=E.Frown;
        Jaw=E.Jaw;
        Yaw=-F.Yaw;
        // The fitted head rotates at the neck. Keep the gentle nod
        // from the crowd pose when the portrait takes its place.
        Pitch=-1.25f*E.Bend;
        return true;
    }
};

// KWO1 poses the body and attaches the rigid head separately. Keep the
// original skin weights where a fitted head meets the neck. A nod or turn
// rotates these vertices about the same interpolated head pivot.
class Neck
{
    struct Link
    {
        std::uint16_t Index;
        Byte Weight,Pad;
    };
    struct Header
    {
        char Tag[4];
        U32 Session,Revision,Vertices,Indices,Count;
    };
    static_assert(sizeof(Header)==24 && sizeof(Link)==4,"Invalid neck packing");
    std::vector<Link> Links;
    using Position=KoopLive::Position;
    static Position Mix(Position A,Position B,float T)
    {
        return {A.X+(B.X-A.X)*T,A.Y+(B.Y-A.Y)*T,A.Z+(B.Z-A.Z)*T};
    }
public:
    static constexpr U32 MaximumBytes=sizeof(Header)+48000*sizeof(Link);
    bool Open(const Byte* Data,std::size_t Size,const KoopOutfit::View& V,U32 Session)
    {
        Links.clear();
        if (!Data || !Session || Size<sizeof(Header) || Size>MaximumBytes ||
            !KoopLive::Setup(Data,Size,"KNK1")) return false;
        const auto H=KoopOutfit::Read<Header>(Data);
        if (H.Session!=Session || !H.Revision || H.Revision!=V.Revision() ||
            H.Vertices!=V.Vertices(false) || H.Indices!=V.Indices(false) || !H.Count ||
            H.Count>H.Vertices || Size!=sizeof(Header)+H.Count*sizeof(Link)) return false;
        const Byte* Rows=Data+sizeof(Header);
        U32 Last=0;
        for (U32 I=0;I<H.Count;++I)
        {
            const auto L=KoopOutfit::Read<Link>(Rows+I*sizeof(Link));
            if (L.Index>=H.Vertices || (I && L.Index<=Last) || !L.Weight || L.Pad) return false;
            Last=L.Index;
        }
        Links.resize(H.Count);
        std::memcpy(Links.data(),Rows,Links.size()*sizeof(Link));
        return true;
    }
    template<class Buffer,class Poses> void Turn(const Poses& V,const Closeup& G,Buffer& Points,Buffer& Normals) const
    {
        if (Links.empty() || (!G.Yaw && !G.Pitch)) return;
        const auto Origin=[&](Step S)
        {
            return Mix(V.Transform(S.A).Origin,V.Transform(S.B).Origin,S.Alpha);
        };
        auto Pivot=Origin(G.Current);
        if (G.Weight>0) Pivot=Mix(Pivot,Origin(G.Previous),G.Weight);
        if (G.Action && G.Action->FittedLegs) Pivot=G.Action->Head().Origin;
        const float CY=std::cos(G.Yaw),SY=std::sin(G.Yaw),CP=std::cos(G.Pitch),SP=std::sin(G.Pitch);
        // The same yaw * pitch order as the head's quaternion. Caller
        // normalizes normals after all pose corrections have been applied.
        const auto Rotate=[&](auto& A,Position O,float W)
        {
            const auto X=A.X-O.X,Y=A.Y-O.Y,Z=A.Z-O.Z;
            const auto Tilt=X*CP+Z*SP;
            A.X+=(Tilt*CY-Y*SY-X)*W;
            A.Y+=(Tilt*SY+Y*CY-Y)*W;
            A.Z+=(Z*CP-X*SP-Z)*W;
        };
        for (const auto L:Links)
        {
            const float W=L.Weight/255.f;
            Rotate(Points[L.Index],Pivot,W);
            Rotate(Normals[L.Index],Position{},W);
        }
    }
};
}
