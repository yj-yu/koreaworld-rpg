#pragma once

#include <algorithm>
#include <cmath>

// The browser owns visibility. Only the choice of height fog and the
// conversion to Unreal's centimetres and exponential density are local.
namespace KoopVisibility
{
struct Sight
{
    float Start=0,End=0,R=0,G=0,B=0;
    bool Valid() const
    {
        auto Colour=[](float X){return X>=0.f && X<=4.f;};
        return Start>=-1.e6f && Start<End && End>0.f && End<=1.e6f &&
            Colour(R) && Colour(G) && Colour(B);
    }
};
static_assert(sizeof(Sight)==20);

struct Profile
{
    float Density,StartCm,Falloff,R,G,B,Sun;

    bool Similar(const Profile& Q) const
    {
        // Compare to the last applied value so small changes accumulate.
        // Head bob should not rebuild a fog proxy on every packet.
        auto Match=[](float X,float Y){return std::abs(X-Y)<.0015f;};
        return std::abs(Density-Q.Density)<.005f*Density && std::abs(StartCm-Q.StartCm)<2.f &&
            Falloff==Q.Falloff && Match(R,Q.R) && Match(G,Q.G) && Match(B,Q.B) && Match(Sun,Q.Sun);
    }
};

inline Profile Fit(const Sight& View,float EyeCm,float Daylight)
{
    // ui.fogFragment.glsl: a negative near plane stores the distance
    // to 1/e transmission. Clear air starts at 55 m with an optical
    // half height of 330 m. Fit the midpoint of the clear smoothstep.
    const bool Thick=View.Start<0.f;
    constexpr float Ln2=.69314718f;
    const float Half=Thick ? -View.Start*Ln2 : .5f*(View.Start+View.End);
    const float Start=Thick ? 0.f : std::min(55.f,.25f*Half);
    const float Falloff=10.f/330.f;
    // Exponential height fog uses a base-two falloff per 1000 cm.
    // The game already lengthened the view at altitude. Anchor it at
    // eye level, keeping a bounded layer over valleys during flight.
    const float Height=std::clamp(EyeCm*.001f*Falloff,-1.f,2.f);
    const float Density=std::min(.25f,10.f*std::exp2(Height)/std::max(.1f,Half-Start));
    // The forward lobe is only present in clear air in the original.
    return {Density,Start*100.f,Falloff,View.R,View.G,View.B,Thick ? 0.f : .32f*std::clamp(Daylight,0.f,1.f)};
}
}
