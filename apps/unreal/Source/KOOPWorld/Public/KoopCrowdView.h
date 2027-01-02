#pragma once

#include "KoopFrame.h"
#include <algorithm>
#include <cmath>

namespace KoopCrowd
{
// The camera and unit basis are already validated by KWF4. Rank the same
// candidates within 80 m. Keep a margin for a step, a swinging bag and
// a small camera turn. This is a detail preference, never actor culling.
struct ViewPriority
{
    static constexpr float RadiusSquared=8000.f*8000.f;
    KoopLive::Position Ahead,Up,Side;
    float TanX,TanY;
    bool Enabled;
    ViewPriority(const KoopLive::Camera& V,bool Use) :
        Ahead(V.Ahead),Up(V.Up),
        Side{Up.Y*Ahead.Z-Up.Z*Ahead.Y,Up.Z*Ahead.X-Up.X*Ahead.Z,Up.X*Ahead.Y-Up.Y*Ahead.X},
        TanX(0.f),TanY(0.f),Enabled(Use)
    {
        if (!Enabled) return;
        TanY=std::tan(std::min(V.VerticalFov,179.f)*.00872664626f);
        TanX=TanY*std::min(V.Aspect,32.f);
    }
    float Score(float D,float X,float Y,float Z,float Scale,bool Held,bool Fitted) const
    {
        const float Range=Held ? D*.86f : D;
        if (!Enabled) return Range;
        // Test the full projected height. A person with just a visible
        // shoulder or head at the edge should keep the detailed pose.
        const float Half=96.f*Scale;
        auto Dot=[&](const KoopLive::Position& V){return V.X*X+V.Y*Y+V.Z*(Z+Half);};
        const float Front=Dot(Ahead)+std::abs(Ahead.Z)*Half;
        const float Depth=std::max(0.f,Front);
        const float Margin=(Held ? 72.f : 55.f)*Scale+.025f*Depth;
        const float Across=std::abs(Dot(Side))-std::abs(Side.Z)*Half-Depth*TanX;
        const float Vertical=std::abs(Dot(Up))-std::abs(Up.Z)*Half-Depth*TanY;
        const float Miss=std::max(std::max(Across,Vertical),-Front)-Margin;
        // Blend out in a narrow zone outside the picture. Keep existing
        // fitted residents ahead of generic walkers at a similar range.
        const float Outside=std::clamp(Miss/(120.f+.08f*Depth),0.f,1.f);
        return (Fitted ? Range*.5f : Range)+Outside*RadiusSquared;
    }
};
}
