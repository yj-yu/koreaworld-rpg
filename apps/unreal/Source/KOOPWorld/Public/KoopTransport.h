#pragma once

#include "KoopFrame.h"

// MOV1 is a drawing list in the same local frame as KWF4. Shapes are
// immutable per session. No global identifiers or executable asset paths.
namespace KoopTransport
{
using KoopLive::U32;
using KoopLive::Byte;
using KoopLive::Position;
inline constexpr U32 Limit=768,ShapeLimit=4u*1024*1024;
struct Item
{
    U32 Shape,Kind;
    Position At;
    float X,Y,Z,W;
    Position Size,Tint;
    U32 Slot;
    bool Valid() const
    {
        const float Length=X*X+Y*Y+Z*Z+W*W;
        const auto Range=[](Position P,float A,float B)
        { return P.X>=A && P.X<=B && P.Y>=A && P.Y<=B && P.Z>=A && P.Z<=B; };
        return Shape && Shape<=0x7fffffffu && Kind && Kind<=8 && Length>=.9997f &&
            Length<=1.0003f && Range(At,-400000.f,400000.f) && Range(Size,.0001f,256.f) &&
            Range(Tint,0.f,4.f) && Slot && Slot<=0x7fffffffu;
    }
};
static_assert(sizeof(Item)==64,"Unexpected transport packing");
// Slot history lives only until the corresponding row disappears. The
// decoder can finish a folding panel a frame after the next shape arrives.
// Prefer the exact revision, then the last completed request for the same
// service. Never keep a rejected input or a vehicle from another service.
struct Continuity
{
    U32 Kind=0,Waiting=0,Bytes=0;
    U32 Select(const Item& Row,bool Ready,bool Failed,bool PreviousReady)
    {
        const U32 Previous=Kind==Row.Kind ? Waiting : 0;
        if (Kind!=Row.Kind) Bytes=0;
        Kind=Row.Kind;
        Waiting=Ready || Failed ? 0 : Row.Shape;
        return Ready ? Row.Shape : !Failed && PreviousReady ? Previous : 0;
    }
    bool Retain(bool Failed,U32& Used) const
    {
        if (Failed || !Bytes || Used>96u*1024*1024-Bytes) return false;
        Used+=Bytes;
        return true;
    }
};

struct Paint
{
    U32 Slot=0,Id=0;
    Position Glow{};
    // Instances of one fitted mesh share a material. Decline a second
    // service with different paint rather than light it with the first.
    bool SameLight(const Paint& Other) const
    {
        return Id==Other.Id && Glow.X==Other.Glow.X && Glow.Y==Other.Glow.Y && Glow.Z==Other.Glow.Z;
    }
    Position Illuminate(Position Lens,float Night) const
    {
        if (Id) return {Lens.X*Glow.X,Lens.Y*Glow.Y,Lens.Z*Glow.Z};
        const float Scale=.12f+.88f*Night;
        return {Lens.X*Scale,Lens.Y*Scale,Lens.Z*Scale};
    }
    bool Matches(const Item& R) const
    {
        if (Slot!=R.Slot || Id>0x7fffffffu) return false;
        if (!Id) return !Glow.X && !Glow.Y && !Glow.Z;
        const auto Valid=[](float X) { return X>=0 && X<=8; };
        if (Id==1) return R.Kind==1 && Valid(Glow.X) && Glow.X==Glow.Y && Glow.Y==Glow.Z;
        return R.Kind>=2 && R.Kind<=4 && Valid(Glow.X) && Valid(Glow.Y) && Valid(Glow.Z);
    }
};
static_assert(sizeof(Paint)==20,"Unexpected paint packing");
struct Batch
{
    const Byte* Source=nullptr;
    U32 Count=0;
    const Byte* Paints=nullptr;
    Paint Colour(U32 Index) const
    {
        Paint P{};
        if (Paints && Index<Count) std::memcpy(&P,Paints+sizeof(Paint)*Index,sizeof(Paint));
        return P;
    }
    bool Bind(const Byte* Bytes,std::size_t Length)
    {
        Paints=nullptr;
        if (!Bytes || !Count || Length!=sizeof(Paint)*Count) return false;
        Paints=Bytes;
        for (U32 I=0;I<Count;++I) if (!Colour(I).Matches(At(I))) { Paints=nullptr; return false; }
        return true;
    }
    Item At(U32 Index) const
    {
        Item I{};
        if (Source && Index<Count) std::memcpy(&I,Source+sizeof(Item)*Index,sizeof(Item));
        return I;
    }
    bool Open(const Byte* Bytes,std::size_t Length)
    {
        *this=Batch{};
        if (!Bytes || !Length || Length>Limit*sizeof(Item) || Length%sizeof(Item)) return false;
        Batch Next{Bytes,U32(Length/sizeof(Item))};
        U32 Slots[2048]{};
        for (U32 I=0;I<Next.Count;++I)
        {
            const auto Row=Next.At(I);
            if (!Row.Valid()) return false;
            U32 Index=(Row.Slot*2654435761u)>>21;
            while (Slots[Index] && Slots[Index]!=Row.Slot) Index=(Index+1)&2047;
            if (Slots[Index]) return false;
            Slots[Index]=Row.Slot;
        }
        *this=Next;
        return true;
    }
};

inline bool OpenShape(KoopGeometry::View& Mesh,const Byte* Bytes,std::size_t Length)
{
    Mesh={};
    KoopGeometry::View Candidate;
    if (Length>ShapeLimit || !Candidate.Open(Bytes,Length)) return false;
    for (U32 I=0;I<Candidate.Vertices;++I)
    {
        const auto V=Candidate.At(I);
        for (const float X:V.P) if (std::abs(X)>40000.f) return false;
        for (const float X:V.N) if (std::abs(X)>1.001f) return false;
        for (const float X:V.Colour) if (X<0 || X>8.f) return false;
        for (const float X:V.UV) if (std::abs(X)>8192.f) return false;
        for (const float X:V.Tags) if (std::abs(X)>8.f) return false;
    }
    Mesh=Candidate;
    return true;
}
}
