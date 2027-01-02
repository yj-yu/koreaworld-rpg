#pragma once

#include "KoopExpression.h"
#include "KoopPalette.h"

namespace KoopPortrait
{
// A KWE1 head can have one contiguous, independently indexed pair of
// eyes. Derive the layout and channel membership from this outfit only.
// The slots, extra colour file, expressions and rigid hair stay intact.
class EyeSections
{
    using U32=KoopLive::U32;
    using Weights=KoopExpression::Weights;
    struct Span
    {
        U32 Start=0,Count=0;
        bool Append(U32 I)
        {
            if (!Count) Start=I;
            if (I!=Start+Count) return false;
            ++Count;
            return true;
        }
        bool Has(U32 I) const { return I>=Start && I-Start<Count; }
        U32 Source(bool Eye,U32 I) const
        {
            return Eye ? Start+I : I<Start ? I : I+Count;
        }
        U32 Local(bool Eye,U32 I) const
        {
            return Eye ? I-Start : I<Start ? I : I-Count;
        }
    };
    Span Points,Elements;
    U32 FaceMask=0,EyeMask=0;
public:
    bool Split() const { return Points.Count!=0; }
    bool Open(const KoopOutfit::View& Outfit,const KoopPalette::View& Palette,
              const KoopExpression::View& Expression)
    {
        *this={};
        if (!Expression.Vertices() || Expression.Vertices()>Outfit.Vertices(true) ||
            Expression.Indices()>Outfit.Indices(true)) return false;
        EyeSections Plan;
        for (U32 I=0;I<Expression.Vertices();++I)
            if (Palette.At(true,I).Kind==KoopPalette::Surface::Eyes && !Plan.Points.Append(I)) return false;
        if (!Plan.Split() || Plan.Points.Count==Expression.Vertices()) return false;
        for (U32 I=0;I<Expression.Indices();++I)
        {
            const U32 V=Outfit.At(true,I);
            if (V>=Expression.Vertices() || (Plan.Points.Has(V) && !Plan.Elements.Append(I))) return false;
        }
        if (!Plan.Elements.Count || Plan.Elements.Count==Expression.Indices() ||
            Plan.Elements.Start%3 || Plan.Elements.Count%3) return false;
        for (U32 J=0;J<KoopExpression::Channels;++J)
        {
            Weights Channel{};
            Channel.W[J]=1.f;
            Expression.Add(Channel,[&](const KoopExpression::Delta& D,float)
            {
                (Plan.Points.Has(D.Index) ? Plan.EyeMask : Plan.FaceMask)|=1u<<J;
            });
        }
        if (!Plan.FaceMask || !Plan.EyeMask || Plan.FaceMask==Plan.EyeMask) return false;
        *this=Plan;
        return true;
    }
    U32 Vertices(bool Eye,U32 Total) const { return Eye ? Points.Count : Total-Points.Count; }
    U32 Indices(bool Eye,U32 Total) const { return Eye ? Elements.Count : Total-Elements.Count; }
    U32 Source(bool Eye,U32 I) const { return Points.Source(Eye,I); }
    U32 Index(const KoopOutfit::View& Outfit,bool Eye,U32 I) const
    {
        return Points.Local(Eye,Outfit.At(true,Elements.Source(Eye,I)));
    }
    bool Changed(bool Eye,const Weights& Before,const Weights& After) const
    {
        if (!Split()) return !Eye && !(Before==After);
        const U32 Mask=Eye ? EyeMask : FaceMask;
        for (U32 J=0;J<KoopExpression::Channels;++J)
            if ((Mask&(1u<<J)) && Before.W[J]!=After.W[J]) return true;
        return false;
    }
    // Rebuild from neutral with every applicable weight, including those
    // shared by eyelids and eyes. Preserve the source order of additions.
    template<class Callback> void Add(const KoopExpression::View& E,bool Eye,Weights W,Callback Emit) const
    {
        if (!Split())
        {
            if (!Eye) E.Add(W,[&](const KoopExpression::Delta& D,float K){Emit(D.Index,D,K);});
            return;
        }
        const U32 Mask=Eye ? EyeMask : FaceMask;
        for (U32 J=0;J<KoopExpression::Channels;++J) if (!(Mask&(1u<<J))) W.W[J]=0.f;
        E.Add(W,[&](const KoopExpression::Delta& D,float K)
        {
            if (Points.Has(D.Index)==Eye) Emit(Points.Local(Eye,D.Index),D,K);
        });
    }
};
}
