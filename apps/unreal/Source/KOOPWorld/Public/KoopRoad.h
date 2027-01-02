#pragma once

#include "KoopMesh.h"
#include <cmath>

// KWM1 has two spare channels on opaque ribbons. Split their integers
// before passing them to UE. Even a half-float vertex buffer represents
// every integer up to 2048 exactly. Classify bits before interpolation.
namespace KoopRoad
{
inline bool IsWaterWalk(float Tag)
{
    return Tag==-16.f || Tag==-17.f || Tag==-18.f;
}
// Long footways use the same five metres per UV unit as the road.
// Store the whole units and the signed remainder separately before
// half precision conversion. Lane control W carries the residual.
inline float WalkHigh(float V) { return std::round(V); }

struct Survey
{
    float R=0, G=0, B=0;
    float LineX=0,LineY=0,MarkX=0,MarkY=0;

    explicit Survey(const KoopGeometry::Vertex& V)
        : R(V.Colour[0]),G(V.Colour[1]),B(V.Colour[2])
    {
        if (IsWaterWalk(V.Tags[0]))
        {
            LineX=V.UV[1]-WalkHigh(V.UV[1]);
            return;
        }
        // Decode while the KWM tag is still float32. A procedural mesh
        // retains much more precision in metres than in a fraction of 1.
        if (V.Tags[0]>=1.f && V.Tags[0]<1.5f && V.Tags[1]>4.f)
        {
            LineX=(V.Tags[0]-1.f)*64.f;
            return;
        }
        const float Alpha=V.Colour[3];
        if (!(Alpha>=0 && Alpha<1)) return;
        if (V.Tags[0]==2.25f) { LineX=(Alpha-.5f)*128; return; }
        if (V.Tags[0]<10 || G<.125f || G>=.1875f) return;
        const float Style=(G-.125f)*4194304.f, Paint=Alpha*16777216.f;
        const float Kerb=Style-std::floor(Style);
        if ((Kerb!=0 && Kerb!=.25f) || Paint!=std::floor(Paint)) return;
        const auto Code=std::uint32_t(Style), Dashes=std::uint32_t(Paint);
        LineX=float((Code&511u)+((Dashes>>22u)<<9u));
        // Keep the web sign above the nine high style bits. Even the
        // largest signed line code (1535) still fits in a half exactly.
        LineY=float((Code>>9u)+(Kerb!=0 ? 1024u : 512u));
        MarkX=float(Dashes&2047u);
        MarkY=float((Dashes>>11u)&2047u);
        G=.5f*(R+B);
    }
};
}
