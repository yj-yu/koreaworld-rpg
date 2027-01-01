#pragma once
#include "KoopGranite.h"
#include "KoopGateRelief.h"

namespace KoopGraniteWear
{
// Two continuous fields at the original local centimetres. Evaluate in
// the editor so rebasing, camera movement and weather cannot move a patch.
inline double Vein(KoopGate::Vec P,double Width,double Rise,std::uint32_t Seed)
{
    constexpr int Period=128;
    const double X=P[0]/(Width*Period),Y=P[1]/(Width*Period),Z=P[2]/Rise;
    const int K=int(std::floor(Z));
    const double T=KoopGate::Ease(0.,1.,Z-K);
    auto Row=[&](int I)
    {
        return KoopGranite::Noise(X,Y,Period,Seed+std::uint32_t(I)*0x9e3779b9u);
    };
    return (1.-T)*Row(K)+T*Row(K+1);
}

inline void Stain(KoopGate::Point& Sample,double Seed)
{
    const auto P=KoopGate::Position(Sample);
    const double Streak=Vein(P,9.,56.,6713u);
    const double Beds=Vein(P,56.,31.,673u);
    const double Veins=Vein(P,16.,12.,793u);
    const double Salt=Vein(P,6.,5.,741u);
    const double Foot=1.-KoopGate::Ease(7.,56.,P[2]);
    const double Shade=.5-.5*P[0]/std::max(1.,std::hypot(P[0],P[1]));
    const double Film=.37*Beds+.22*Streak+.23*Veins+.18*Salt+
        .09*(Shade-.5)+.124*Foot+.034*std::sin(Seed);
    const double Iron=.49*Vein(P,38.,17.,3337u)+.27*Streak+.24*(1.-Salt)+
        .086*std::cos(Seed*1.74);
    // UV1 is unused by this web primitive. Preserve zero for the uncut
    // inner lining and the distant source, including its original grain.
    Sample.Tags[0]=float(std::clamp(Film,.01,1.));
    Sample.Tags[1]=float(std::clamp(Iron,0.,1.));
}
}
