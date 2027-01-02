#pragma once

#include "KoopGateRelief.h"

// The two coastal finishes retain their Nanite clusters. On other RHIs
// LOD0 uses a bounded triangle fallback and LOD1 is the source mesh.
// All distances below are in the original local centimetres.
namespace KoopCoastal
{
struct Levels
{
    float Screen=0.f;
    float Fraction=0.f;

    static Levels Choose(bool Gallery,const KoopGeometry::View& Base,std::uint32_t NearFaces)
    {
        if (!Base.Vertices || NearFaces<=Base.Indices/3) return {};
        const std::uint32_t Budget=Gallery ? 110000u : 30000u;
        auto Lo=KoopGate::Position(Base.At(0)),Hi=Lo;
        for (std::uint32_t I=1;I<Base.Vertices;++I)
        {
            const auto P=Base.At(I);
            for (int K=0;K<3;++K)
            {
                Lo[K]=std::min(Lo[K],double(P.P[K]));
                Hi[K]=std::max(Hi[K],double(P.P[K]));
            }
        }
        const double Radius=.5*KoopGate::Length(KoopGate::Delta(Hi,Lo));
        if (!(Radius>0.)) return {};
        // Approximate a 64 degree vertical field of view, leaving 38 m
        // beyond the bounding sphere. Use screen size so zooming in can
        // bring detail back. A single asset can span a pair of towers.
        return {float(std::clamp(1.6*Radius/(Radius+3800.),.038,.89)),
                float(std::min(1.,double(Budget)/NearFaces))};
    }
};
}
