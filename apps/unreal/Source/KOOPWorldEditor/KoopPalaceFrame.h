#pragma once
#include "../KOOPWorld/Public/KoopMesh.h"

// Keep the source gilded frame. Only the detached proxy strokes behind
// the three painted characters move with the web material's vertex hook.
namespace KoopPalace
{
struct Board
{
    float X,Y,Z;

    explicit Board(const KoopGeometry::Vertex& V)
    {
        const float Height=V.P[2]*.01f-13.93f;
        const float Depth=-V.P[0]*.01f-7.25f;
        X=V.P[1]*.01f;
        Y=.989f*Height+.148f*Depth;
        Z=-.148f*Height+.989f*Depth;
    }

    bool Proxy() const
    {
        return std::abs(X)<1.31f && std::abs(Y)<.456f && std::abs(Z)<.2f;
    }
};

struct Frame : KoopGeometry::View
{
    bool Read(const KoopGeometry::View& Input)
    {
        // Refuse a new model if a cut would stretch the moulding.
        std::uint32_t Moved=0;
        for (std::uint32_t I=0;I<Input.Indices;I+=3)
        {
            int N=0;
            for (int K=0;K<3;++K)
                if (Board(Input.At(Input.Index(I+K))).Proxy()) ++N;
            if (N && N!=3) return false;
            if (N) ++Moved;
        }
        if (!Moved || Moved==Input.Indices/3) return false;
        static_cast<KoopGeometry::View&>(*this)=Input;
        return true;
    }

    KoopGeometry::Vertex At(std::size_t I) const
    {
        auto V=KoopGeometry::View::At(I);
        if (Board(V).Proxy()) V.P[0]+=17.f;
        return V;
    }
};
}
