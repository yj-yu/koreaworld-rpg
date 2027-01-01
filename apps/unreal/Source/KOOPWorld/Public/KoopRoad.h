#pragma once

#include "KoopMesh.h"
#include <cmath>

// KWM1 has two spare channels on opaque ribbons. Split their integers
// before passing them to UE. Even a half-float vertex buffer represents
// every integer up to 2048 exactly. Classify bits before interpolation.
namespace KoopRoad
{
struct Survey
{
    float R=0, G=0, B=0;
    float LineX=0,LineY=0,MarkX=0,MarkY=0;

    explicit Survey(const KoopGeometry::Vertex& V)
        : R(V.Colour[0]),G(V.Colour[1]),B(V.Colour[2])
    {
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
