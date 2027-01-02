#pragma once

#include "KoopCloseup.h"
#include "KoopOutfit.h"

// An object held in the source pose, never a new action. No extra frame
// fields. During a gesture change neither hand is a reliable anchor yet.
namespace KoopHandsets
{
using KoopLive::Byte;
using KoopLive::U32;
using KoopLive::Position;
using KoopOutfit::Basis;

inline U32 Wrist(U32 Row,const KoopCrowd::Gait& G,const KoopLayers::Walk& W)
{
    if (G.Weight!=0 || W.Weight) return 0;
    if (Row>=20 && Row<24 && !W.Clip) return 9; // standScreen
    if (Row>=16) return 0;
    return W.Clip==16 ? 13u : (W.Clip==15 || W.Clip==17 ? 9u : 0u);
}

inline bool Valid(const Basis& B)
{
    if (!KoopOutfit::Usable(B)) return false;
    const float X=KoopLive::Dot(B.X,B.X),Y=KoopLive::Dot(B.Y,B.Y),Z=KoopLive::Dot(B.Z,B.Z);
    return X>.09f && X<3.f && std::abs(X-Y)<.08f && std::abs(X-Z)<.08f &&
        std::abs(KoopLive::Dot(B.X,B.Y))<.04f && std::abs(KoopLive::Dot(B.X,B.Z))<.04f &&
        std::abs(KoopLive::Dot(B.Y,B.Z))<.04f;
}

// The rig name can survive a new model bake. Check that the loaded hand
// actually reaches this bind-space grip before drawing anything on it.
inline bool Matches(const Basis& B,U32 Joint,const KoopCrowd::Rig& R)
{
    if ((Joint!=9 && Joint!=13) || !Valid(B)) return false;
    for (const auto& V:R.Rest)
    {
        const U32 Pair=U32(V.UV[0]);
        if ((V.UV[1]>=.5f ? Pair>>8 : Pair&255)!=Joint) continue;
        const Position D{V.P[0]-B.Origin.X,V.P[1]-B.Origin.Y,V.P[2]-B.Origin.Z};
        if (KoopLive::Dot(D,D)<=16.f) return true;
    }
    return false;
}

// Put the bind frame through the same quantised wrist and torso bend as
// a point of skin. This includes the measured size of the original rig.
inline Basis Attach(const Basis& Bind,U32 Joint,const KoopCrowd::Rig& R,const KoopCrowd::Pose& P,
    U32 Row,const KoopCrowd::Gait& G,const KoopCrowd::Face& F,U32 Id)
{
    if (Joint!=9 && Joint!=13) return {};
    const KoopCrowd::Expression E(F,Id);
    const auto Point=[&](Position D)
    {
        KoopCrowd::Vertex V{};
        V.UV[0]=float(Joint*257);
        V.UV[1]=1;
        V.P[0]=Bind.Origin.X+D.X;
        V.P[1]=Bind.Origin.Y+D.Y;
        V.P[2]=Bind.Origin.Z+D.Z;
        V=R.Detailed ? E.Skin(R,V,P,Row,G,F) : R.Skin(V,P,Row,G);
        return Position{V.P[0],V.P[1],V.P[2]};
    };
    const Position O=Point({});
    const auto Axis=[&](Position D)
    {
        const Position T=Point(D);
        return Position{T.X-O.X,T.Y-O.Y,T.Z-O.Z};
    };
    return {Axis(Bind.X),Axis(Bind.Y),Axis(Bind.Z),O};
}

// Optional fitted companion. A different revision, shape or hand must
// never draw a prop on the previous occupant of a reused close-up slot.
struct Track
{
    static constexpr U32 Size=sizeof(KoopOutfit::Header)+16*sizeof(Basis);
    U32 Clip=0;
    Basis Frames[16]{};

    bool Open(const Byte* Data,std::size_t Length,const KoopOutfit::View& Outfit,U32 Session)
    {
        Clip=0;
        if (!Data || Length!=Size || !Session || !Outfit.Revision() ||
            !KoopLive::Setup(Data,Length,"KPH1")) return false;
        const auto H=KoopOutfit::Read<KoopOutfit::Header>(Data);
        if (H.Session!=Session || H.Revision!=Outfit.Revision() || H.Count<15 || H.Count>17 ||
            H.Body!=Outfit.Vertices(false) || H.BodyIndices!=Outfit.Indices(false) ||
            H.Rigid!=Outfit.Vertices(true) || H.RigidIndices!=Outfit.Indices(true)) return false;
        std::memcpy(Frames,Data+sizeof(H),sizeof(Frames));
        for (const auto& B:Frames) if (!Valid(B)) return false;
        Clip=H.Count;
        return true;
    }
    bool Sample(const KoopCrowd::Closeup& Fit,const KoopLayers::Walk& W,Basis& Result) const
    {
        const auto S=Fit.Current;
        if (!Clip || Clip!=W.Clip || W.Weight || Fit.Weight!=0 || S.A>=16 || S.B>=16 ||
            !(S.Alpha>=0 && S.Alpha<=1)) return false;
        const auto Mix=[&](Position A,Position B)
        {
            return Position{A.X+(B.X-A.X)*S.Alpha,A.Y+(B.Y-A.Y)*S.Alpha,A.Z+(B.Z-A.Z)*S.Alpha};
        };
        const auto& A=Frames[S.A];
        const auto& B=Frames[S.B];
        Result={Mix(A.X,B.X),Mix(A.Y,B.Y),Mix(A.Z,B.Z),Mix(A.Origin,B.Origin)};
        return Valid(Result);
    }
};
}
