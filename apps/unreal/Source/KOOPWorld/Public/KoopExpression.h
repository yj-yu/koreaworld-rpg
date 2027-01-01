#pragma once
#include "KoopOutfit.h"

// Optional companion, pinned to one verified outfit. The viewer receives
// sparse, head-local movement in cm and sampled weights. It never receives
// a portrait profile, user ID, scripting language or access to a player save.
namespace KoopExpression
{
using KoopLive::U32;
using KoopLive::Byte;
using KoopOutfit::Read;
constexpr U32 Channels=5, Samples=18*60, MaximumVertices=128000;
struct Header
{
    char Tag[4];
    U32 Session,Revision,Total,Indices,Active,ActiveIndices,Changes,Tracks,Frames;
    U32 First[Channels+1];
};
struct Delta { U32 Index; KoopLive::Position Point,Normal; };
struct Weights
{
    float W[Channels];
    bool operator==(const Weights& B) const
    {
        for (U32 J=0;J<Channels;++J) if (W[J]!=B.W[J]) return false;
        return true;
    }
};
static_assert(sizeof(Delta)==28 && sizeof(Header)==64 && sizeof(Weights)==20,"Invalid expression packing");
constexpr U32 MaximumBytes=sizeof(Header)+sizeof(Delta)*Channels*MaximumVertices+Samples*sizeof(Weights);

class View
{
    Header H{};
    const Byte *Records=nullptr,*Keys=nullptr;
    Delta At(U32 I) const { return Read<Delta>(Records+sizeof(Delta)*I); }
public:
    U32 Vertices() const { return H.Active; }
    U32 Indices() const { return H.ActiveIndices; }
    Weights Frame(U32 Tick) const
    {
        return Keys?Read<Weights>(Keys+(Tick%Samples)*sizeof(Weights)):Weights{};
    }
    // Call with positions and normals restored to the neutral pose.
    template<class Callback> void Add(const Weights& W,Callback Emit) const
    {
        for (U32 J=0;J<Channels;++J)
        {
            if (W.W[J]==0) continue;
            for (U32 I=H.First[J];I<H.First[J+1];++I) Emit(At(I),W.W[J]);
        }
    }
    bool Open(const Byte* Data,std::size_t Size,const KoopOutfit::View& Outfit,U32 Session)
    {
        *this=View{};
        if (!Session || !Outfit.Revision() || Size<sizeof(Header) || Size>MaximumBytes ||
            !KoopLive::Setup(Data,Size,"KWE1")) return false;
        const auto Info=Read<Header>(Data);
        if (Info.Session!=Session || Info.Revision!=Outfit.Revision() ||
            Info.Total!=Outfit.Vertices(true) || Info.Indices!=Outfit.Indices(true) ||
            !Info.Active || Info.Active>MaximumVertices || Info.Active>Info.Total ||
            !Info.ActiveIndices || Info.ActiveIndices>Info.Indices || Info.ActiveIndices%3 ||
            (Info.Active==Info.Total)!=(Info.ActiveIndices==Info.Indices) ||
            Info.Tracks!=Channels || Info.Frames!=Samples || Info.First[0] ||
            !Info.Changes || Info.Changes>Channels*Info.Active || Info.First[Channels]!=Info.Changes ||
            Size!=sizeof(Header)+sizeof(Delta)*Info.Changes+Samples*sizeof(Weights)) return false;
        // No triangle can cross from a moving eyelid to a fixed hair card.
        for (U32 I=0;I<Info.Indices;++I)
            if ((I<Info.ActiveIndices)!=(Outfit.At(true,I)<Info.Active)) return false;
        View V;
        V.H=Info;
        V.Records=Data+sizeof(Header);
        V.Keys=V.Records+sizeof(Delta)*Info.Changes;
        for (U32 J=0;J<Channels;++J)
        {
            const U32 Begin=Info.First[J],End=Info.First[J+1];
            if (End<Begin || End>Info.Changes) return false;
            U32 Prev=0;
            for (U32 I=Begin;I<End;++I)
            {
                const auto D=V.At(I);
                if (D.Index>=Info.Active || (I>Begin && D.Index<=Prev) ||
                    !KoopOutfit::Within(D.Point,4.f) || !KoopOutfit::Within(D.Normal,2.001f)) return false;
                Prev=D.Index;
            }
        }
        for (U32 I=0;I<Samples;++I)
        {
            const auto W=V.Frame(I);
            for (U32 J=0;J<Channels;++J)
                if (!(W.W[J]>=(J==2?-1.f:0.f) && W.W[J]<=1.f)) return false;
            if (W.W[0]+W.W[1]>1.00001f) return false;
        }
        *this=V;
        return true;
    }
};
}
