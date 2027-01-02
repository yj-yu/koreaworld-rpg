#pragma once

#include "KoopFrame.h"
#include <algorithm>
#include <vector>

// Keep all material inputs, topology and winding. Give a dense source
// section narrower render and shadow bounds without cutting triangles.
// Run on the tile worker before the scene proxy or camera index exists.
namespace KoopBlocks
{
using U32=std::uint32_t;
struct Cluster
{
    int East=0, North=0;
    std::vector<U32> Source;
    std::vector<U32> Indices;
};

inline bool Eligible(KoopLive::Surface Type,const KoopGeometry::View& Mesh)
{
    using S=KoopLive::Surface;
    if (Mesh.Indices<18000 || Mesh.Indices>2400000 || Mesh.Vertices>400000) return false;
    if (Type==S::Model)
    {
        // Leave the district batches, fallbacks, wire spans, movable
        // elements and masked sections intact. Their order has meaning.
        const float Tag=Mesh.At(0).Tags[0];
        if (Tag!=32.f && Tag!=33.f && Tag!=59.f) return false;
        for (U32 I=1;I<Mesh.Vertices;I++) if (Mesh.At(I).Tags[0]!=Tag) return false;
        return true;
    }
    return Type==S::Road || Type==S::Glass || Type==S::Wall || Type==S::Shop || Type==S::Detail;
}

// Input is a validated, finite KWM1 view. Always leave the original
// section available for distant context, a bad fit or excess replication.
inline std::vector<Cluster> Partition(const KoopGeometry::View& Mesh,int Metres)
{
    if ((Metres!=125 && Metres!=250) || Mesh.Indices<3 || Mesh.Indices>2400000 ||
        Mesh.Vertices>400000 || !Mesh.Vertices || Mesh.Indices%3) return {};
    float MinX=1.e9f,MinY=1.e9f,MaxX=-1.e9f,MaxY=-1.e9f;
    for (U32 I=0;I<Mesh.Vertices;I++)
    {
        const auto V=Mesh.At(I);
        if (!(std::abs(V.P[0])<360000.f && std::abs(V.P[1])<360000.f)) return {};
        MinX=std::min(V.P[0],MinX); MinY=std::min(V.P[1],MinY);
        MaxX=std::max(V.P[0],MaxX); MaxY=std::max(V.P[1],MaxY);
    }
    const float Span=std::max(MaxX-MinX,MaxY-MinY);
    if (Span<Metres*140.f || Span>155000.f) return {};
    const int Plan=Metres*100;
    const int X0=int(std::floor(MinX/Plan)),Y0=int(std::floor(MinY/Plan));
    const int Width=int(std::floor(MaxX/Plan))-X0+1;
    const int Height=int(std::floor(MaxY/Plan))-Y0+1;
    if (Width<1 || Height<1 || Width*Height>225) return {};
    std::vector<Cluster> Work(Width*Height);
    for (U32 I=0;I<Mesh.Indices;I+=3)
    {
        double SumX=0,SumY=0;
        U32 Points[3];
        for (U32 K=0;K<3;K++)
        {
            const U32 P=Mesh.Index(I+K);
            if (P>=Mesh.Vertices) return {};
            Points[K]=P;
            const auto V=Mesh.At(P);
            SumX+=V.P[0]; SumY+=V.P[1];
        }
        const int X=int(std::floor(SumX/(3*Plan)))-X0,Y=int(std::floor(SumY/(3*Plan)))-Y0;
        if (X<0 || Y<0 || X>=Width || Y>=Height) return {};
        auto& C=Work[X+Width*Y];
        C.North=X+X0; C.East=Y+Y0;
        C.Indices.insert(C.Indices.end(),Points,Points+3);
    }
    Work.erase(std::remove_if(Work.begin(),Work.end(),[](const Cluster& C){return C.Indices.empty();}),Work.end());
    if (Work.size()<2 || Work.size()>64) return {};
    std::vector<U32> Map(Mesh.Vertices,~U32(0));
    U32 Total=0;
    for (auto& C:Work)
    {
        for (auto& I:C.Indices)
        {
            auto& Local=Map[I];
            if (Local==~U32(0))
            {
                Local=U32(C.Source.size());
                C.Source.push_back(I);
                if (++Total>Mesh.Vertices+Mesh.Vertices/10) return {};
            }
            I=Local;
        }
        for (const auto I:C.Source) Map[I]=~U32(0);
    }
    return Work;
}
}
