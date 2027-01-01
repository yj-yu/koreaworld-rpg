#pragma once

#include "KoopMatch.h"
#include "KoopActivity.h"

// The people stage writes a 3 x 4 affine per joint. Hip height, stride
// blends and hands differ from a rigid prop. Validate this layer separately
// and keep the original match as the only authority for the field origin.
namespace KoopRoster
{
using KoopLive::U32;
using KoopLive::Byte;
using KoopMatch::Rigid;
using KoopActivity::Read;
using P=KoopLive::Position;
constexpr U32 CountLimit=48, Bones=27, Stride=4+Bones*48;
constexpr U32 FileLimit=32+8192*56+36000*4;
constexpr U32 FineCount=4,FineBones=66,FineFileLimit=8+7u*1024*1024+100000;
constexpr U32 SlotsTotal=CountLimit+FineCount,PaletteSize=CountLimit*Bones+FineCount*FineBones;
static_assert(PaletteSize<=2048,"Joint numbers must be exact in half precision");
constexpr U32 BaseJoint(U32 Slot)
{
    return Slot<CountLimit ? Slot*Bones : CountLimit*Bones+(Slot-CountLimit)*FineBones;
}

inline Rigid ToField(const Rigid& Source)
{
    const auto& M=Source.A;
    // Positions are in metres east, up, south. Use centimetres north,
    // east, up for the rest mesh as well as the pose. C M C^-1.
    return Rigid{{{ M[2][2],-M[2][0],-M[2][1],-100.f*M[2][3]},
                  {-M[0][2], M[0][0], M[0][1], 100.f*M[0][3]},
                  {-M[1][2], M[1][0], M[1][1], 100.f*M[1][3]}}};
}

struct Body
{
    U32 Id=0;
    const Byte* Pose=nullptr;
    U32 Width=Bones;
    Rigid At(U32 Joint) const
    {
        return Pose && Joint<Width ? ToField(Read<Rigid>(Pose+Joint*48)) : Rigid{};
    }
    bool Valid() const
    {
        if (!KoopScene::Id(Id) || !Pose) return false;
        const Rigid Root=At(0);
        for (U32 J=0; J<Width; ++J)
        {
            const auto Row=At(J);
            for (int D=0;D<3;++D)
            {
                const auto L=Row.Dot(D,D);
                if (!(L>=.01f && L<=16.f && std::abs(Row.A[D][3])<=40000.f &&
                    std::abs(Root.A[D][3]-Row.A[D][3])<=800.f)) return false;
            }
        }
        return true;
    }
};
template<U32 Limit,U32 Width>
struct Players
{
    static constexpr U32 RowSize=4+Width*48;
    U32 Field=0,Count=0;
    const Byte* Rows=nullptr;
    Body At(U32 I) const
    {
        if (!Rows || I>=Count) return {};
        const auto* Row=Rows+I*RowSize;
        return {Read<U32>(Row),Row+4,Width};
    }
    bool Open(const Byte* Source,std::size_t Size)
    {
        *this={};
        if (!Source || Size<=4 || Size>4+Limit*RowSize || (Size-4)%RowSize) return false;
        Players Next{Read<U32>(Source),U32((Size-4)/RowSize),Source+4};
        if (!KoopScene::Id(Next.Field)) return false;
        for (U32 I=0; I<Next.Count; ++I)
        {
            const auto Member=Next.At(I);
            if (!Member.Valid()) return false;
            for (U32 J=0; J<I; ++J) if (Next.At(J).Id==Member.Id) return false;
        }
        *this=Next;
        return true;
    }
};

using View=Players<CountLimit,Bones>;
using CloseView=Players<FineCount,FineBones>;

// A high-resolution pose refines one current player. Never treat a lone
// close-up, stale field or recycled identity as another participant.
inline bool Matches(const View& Team,const CloseView& Near)
{
    if (!Near.Rows) return true;
    if (!Team.Rows || Team.Field!=Near.Field || Near.Count>Team.Count) return false;
    for (U32 I=0; I<Near.Count; ++I)
    {
        const auto Full=Near.At(I);
        U32 J=0;
        while (J<Team.Count && Team.At(J).Id!=Full.Id) ++J;
        if (J==Team.Count) return false;
        const auto A=Team.At(J).At(0),B=Full.At(0);
        for (int D=0;D<3;++D) if (std::abs(A.A[D][3]-B.A[D][3])>400.f) return false;
    }
    return true;
}

struct Influence
{
    float Joint,Weight;
};
struct Uniform
{
    KoopActivity::Shape Shape;
    const Byte* Rough=nullptr;
    bool Open(const Byte* Source,std::size_t Size,bool Fine=false)
    {
        *this={};
        KoopActivity::Shape Next;
        if (Fine)
        {
            if (!Source || Size<40 || Size>FineFileLimit || std::memcmp(Source,"KFA1",4)) return false;
            const U32 Length=Read<U32>(Source+4);
            if (Length>Size-8 || !Next.Open(Source+8,Length,true) || Next.Bones!=FineBones ||
                Length+8+Next.Vertices!=Size) return false;
        }
        else if (Size>FileLimit || !Next.Open(Source,Size) || Next.Bones!=Bones ||
            Next.Vertices>8192 || Next.Indices>36000 || Next.Flat || Next.Double || Next.Targets) return false;
        for (U32 I=0; I<Next.Vertices; ++I)
        {
            const auto* Row=Next.Points+I*Next.Stride;
            const auto V=Read<KoopActivity::Basis>(Row);
            const auto S=Read<KoopActivity::Skin>(Row+sizeof(V));
            if (!KoopActivity::Range(V.At,-3.f,3.f) || (!Fine && (S.Weight[2]!=0.f || S.Weight[3]!=0.f))) return false;
        }
        Shape=Next;
        if (Fine) Rough=Source+Size-Next.Vertices;
        return true;
    }
    KoopGeometry::Vertex At(U32 I,U32 Slot,Influence* Extra=nullptr) const
    {
        if (!Shape.Points || I>=Shape.Vertices || Slot>=SlotsTotal || bool(Rough)!=(Slot>=CountLimit)) return {};
        const auto* Row=Shape.Points+I*Shape.Stride;
        const auto V=Read<KoopActivity::Basis>(Row);
        const auto S=Read<KoopActivity::Skin>(Row+sizeof(V));
        const U32 Base=BaseJoint(Slot);
        if (Extra) for (U32 J=2;J<4;++J) Extra[J-2]={float(Base+S.Joint[J]),S.Weight[J]};
        return {{-100.f*V.At.Z,100.f*V.At.X,100.f*V.At.Y},
            {-V.Normal.Z,V.Normal.X,V.Normal.Y},
            {float(Base+S.Joint[0]),S.Weight[0]},{float(Base+S.Joint[1]),S.Weight[1]},
            {V.Colour.X,V.Colour.Y,V.Colour.Z,Rough ? Rough[I]/255.f : .85f}};
    }
};
}
