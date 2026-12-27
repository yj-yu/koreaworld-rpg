#pragma once

#include "KoopExpression.h"

// GST1 is scoped to one frame. The offsets are differences between the
// source's original skin matrices and those after applying its gestures.
namespace KoopSocial
{
using KoopLive::Byte;
using KoopLive::U32;
using KoopLive::Position;
using KoopOutfit::Read;
inline constexpr U32 Limit=12,Arms=8,FingersAndArms=46;
struct Header
{
    U32 Index,Id,Revision,Moving;
    float Brow,Jaw;
};
static_assert(sizeof(Header)==24,"Unexpected gesture packing");

struct Gesture
{
    Header H{};
    const Byte* Body=nullptr;
    const Byte* Hands=nullptr;
    static float Value(const Byte* Data,U32 I)
    {
        return Read<std::int16_t>(Data+I*2)/4096.f;
    }
    void Apply(float* Shoulder) const
    {
        if (Body) for (U32 I=0;I<Arms*12;++I) Shoulder[I]+=Value(Body,I);
    }
};

struct Batch
{
    Gesture List[Limit]{};
    U32 Count=0;
    const Gesture* Find(U32 Index) const
    {
        for (U32 I=0;I<Count && List[I].H.Index<=Index;++I)
            if (List[I].H.Index==Index) return List+I;
        return nullptr;
    }
    bool Open(const Byte* Data,std::size_t Size)
    {
        *this=Batch{};
        if (!Data || !Size || Size>Limit*(sizeof(Header)+24*(Arms+FingersAndArms))) return false;
        Batch Next;
        while (Size)
        {
            if (Next.Count>=Limit || Size<sizeof(Header)) return false;
            Gesture& G=Next.List[Next.Count];
            const Header H=Read<Header>(Data);
            if (!H.Id || H.Moving>1 || (H.Revision && !H.Moving) ||
                !KoopLive::Level(H.Brow) || !KoopLive::Level(H.Jaw) ||
                (Next.Count && H.Index<=Next.List[Next.Count-1].H.Index)) return false;
            G.H=H;
            ++Next.Count;
            Data+=sizeof(Header);
            Size-=sizeof(Header);
            if (!H.Moving) continue;
            const U32 N=24*(Arms+(H.Revision?FingersAndArms:0));
            if (Size<N) return false;
            for (U32 J=0;J<N;J+=2)
                if (std::abs(int(Read<std::int16_t>(Data+J)))>6*4096) return false;
            G.Body=Data;
            if (H.Revision) G.Hands=Data+Arms*24;
            Size-=N;
            Data+=N;
        }
        *this=Next;
        return true;
    }
};

// The optional KWH1 belongs to one complete KWO1. Keep the four original
// garment and skin weights per affected vertex, in source coordinates.
struct Binding
{
    U32 Index;
    Position Point,Normal;
    Byte Joint[4],Weight[4];
};
struct BindingHeader
{
    char Tag[4];
    U32 Session,Revision,Body,Indices,Head,Bindings,Lips,Frowns;
};
static_assert(sizeof(Binding)==36 && sizeof(BindingHeader)==36,"Invalid hand packing");
constexpr U32 MaximumBytes=sizeof(BindingHeader)+48000*sizeof(Binding)+
    2*KoopExpression::MaximumVertices*sizeof(KoopExpression::Delta);

class Fit
{
    BindingHeader H{};
    const Byte *Skin=nullptr,*Jaw=nullptr;
public:
    bool Open(const Byte* Data,std::size_t Size,const KoopOutfit::View& V,U32 Session,
        const KoopExpression::View& Curves)
    {
        *this=Fit{};
        if (!Data || !Session || Size<sizeof(H) || Size>MaximumBytes ||
            !KoopLive::Setup(Data,Size,"KWH1")) return false;
        const auto B=Read<BindingHeader>(Data);
        if (!B.Revision || B.Session!=Session || B.Revision!=V.Revision() ||
            B.Body!=V.Vertices(false) || B.Indices!=V.Indices(false) || B.Head>V.Vertices(true) ||
            B.Head>KoopExpression::MaximumVertices || !B.Bindings || B.Bindings>B.Body ||
            B.Lips>B.Head || B.Frowns>B.Head ||
            Size!=sizeof(H)+B.Bindings*sizeof(Binding)+(B.Lips+B.Frowns)*sizeof(KoopExpression::Delta)) return false;
        const Byte* Rows=Data+sizeof(H);
        U32 Last=0;
        for (U32 I=0;I<B.Bindings;++I)
        {
            const auto R=Read<Binding>(Rows+I*sizeof(Binding));
            if (R.Index>=B.Body || (I && R.Index<=Last) || !KoopOutfit::Within(R.Point,4) ||
                !KoopOutfit::Within(R.Normal,1.01f)) return false;
            Last=R.Index;
            U32 Sum=0;
            for (U32 J=0;J<4;++J)
            {
                if (R.Joint[J]>=FingersAndArms) return false;
                Sum+=R.Weight[J];
            }
            if (!Sum || Sum>256) return false;
        }
        const Byte* Changes=Rows+B.Bindings*sizeof(Binding);
        for (U32 I=0;I<B.Lips+B.Frowns;++I)
        {
            const auto D=Read<KoopExpression::Delta>(Changes+I*sizeof(KoopExpression::Delta));
            if (D.Index>=B.Head || (I && I!=B.Lips && D.Index<=Last) || !KoopOutfit::Within(D.Point,4) ||
                !KoopOutfit::Within(D.Normal,4)) return false;
            Last=D.Index;
        }
        H=B;
        Skin=Rows;
        // The arms still work if the optional moving portrait was missing.
        if (B.Head==Curves.Vertices()) Jaw=Changes;
        return true;
    }
    template<class Callback> void Express(float Open,float Frown,Callback Emit) const
    {
        if (!Jaw) return;
        if (Open) for (U32 I=0;I<H.Lips;++I)
            Emit(Read<KoopExpression::Delta>(Jaw+I*sizeof(KoopExpression::Delta)),Open);
        if (Frown) for (U32 I=H.Lips;I<H.Lips+H.Frowns;++I)
            Emit(Read<KoopExpression::Delta>(Jaw+I*sizeof(KoopExpression::Delta)),Frown);
    }
    template<class Callback> void Move(const Gesture* G,Callback Emit) const
    {
        if (!Skin || !G || !G->Hands || G->H.Revision!=H.Revision) return;
        float Matrices[FingersAndArms*12];
        for (U32 J=0;J<FingersAndArms*12;++J) Matrices[J]=Gesture::Value(G->Hands,J);
        for (U32 I=0;I<H.Bindings;++I)
        {
            const auto V=Read<Binding>(Skin+I*sizeof(Binding));
            float P[3]{},N[3]{};
            for (U32 K=0;K<4;++K) if (V.Weight[K])
            {
                const auto* M=Matrices+12*V.Joint[K];
                const float W=V.Weight[K]/255.f;
                for (U32 J=0;J<3;++J,M+=4)
                {
                    P[J]+=W*(V.Point.X*M[0]+V.Point.Y*M[1]+V.Point.Z*M[2]+M[3]);
                    N[J]+=W*(V.Normal.X*M[0]+V.Normal.Y*M[1]+V.Normal.Z*M[2]);
                }
            }
            Emit(V.Index,Position{-100*P[2],100*P[0],100*P[1]},Position{-N[2],N[0],N[1]});
        }
    }
};
}
