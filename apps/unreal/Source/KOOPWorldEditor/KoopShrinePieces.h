#pragma once
#include "KoopGateRelief.h"

// Discover the original connected pieces in the quantized web GLB. A
// component may share colour and position with its neighbour, never IDs.
namespace KoopJeongjeon
{
using Id=KoopGate::Id;
using Vec=KoopGate::Vec;
using Point=KoopGate::Point;
using View=KoopGeometry::View;
inline constexpr double Turn=6.2831853071795864769;

struct Part
{
    std::vector<Id> Points,Faces;
};

inline std::vector<Part> Pieces(const View& Source)
{
    std::vector<Id> Parent(Source.Vertices);
    for (Id I=0;I<Source.Vertices;++I) Parent[I]=I;
    auto Root=[&](Id K)
    {
        while (K!=Parent[K])
        {
            Parent[K]=Parent[Parent[K]];
            K=Parent[K];
        }
        return K;
    };
    for (Id T=0;T<Source.Indices;T+=3)
    {
        const Id A=Root(Source.Index(T));
        for (Id I=1;I<3;++I) Parent[Root(Source.Index(T+I))]=A;
    }
    std::vector<Id> Index(Source.Vertices,~Id(0));
    std::vector<Part> Result;
    for (Id I=0;I<Source.Vertices;++I)
    {
        auto& Slot=Index[Root(I)];
        if (Slot==~Id(0))
        {
            Slot=Id(Result.size());
            Result.emplace_back();
        }
        Result[Slot].Points.push_back(I);
    }
    for (Id T=0;T<Source.Indices;T+=3)
        Result[Index[Root(Source.Index(T))]].Faces.push_back(T);
    return Result;
}
}
