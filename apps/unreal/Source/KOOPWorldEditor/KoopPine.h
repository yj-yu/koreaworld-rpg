#pragma once
#include "KoopGranite.h"

// Shared periodic detail for red pine panelling and turned columns.
// Height in mm, at a nominal scale of 512 x 1024 mm per repeat.
// Relief and ageing are visual estimates made during the editor bake.
namespace KoopPine
{
constexpr int Edge=512,Bytes=4*Edge*Edge;
struct Grain
{
    double Height,Stain,Crack;
};

inline Grain Sample(double U,double V)
{
    using KoopGranite::Noise;
    constexpr double Tau=6.2831853071795864769;
    const double Drift=.016*(Noise(U,V,3,531)-.5)+.006*(Noise(U*2.,V,6,5312)-.5);
    const double X=U+Drift+.002*std::sin(Tau*(3.*U+V));
    const double Late=Noise(X*3.,V,4,77);
    const double Brush=Noise(X*17.,V,7,34);
    const double Fibre=Noise(X*26.,V,11,511);
    const double Rings=Tau*(28.*X+.24*Late+.063*Brush);
    const double Dense=std::pow(.5+.5*std::cos(Rings),4.);
    const double Split=std::abs(Noise(X*7.,V,3,693)-.5);
    const double Age=Noise(X*5.,V,8,996);
    const double Check=std::max(0.,1.-28.*Split)*std::clamp((Age-.46)*6.,0.,1.);
    const double Stain=.48+.28*(Late-.5)+.36*(Brush-.5)+.24*(Fibre-.5)+
                       .16*(.27-Dense)-.56*Check;
    const double Height=.17*Late+.18*Brush+.11*Fibre-.061*Dense-.45*Check;
    return {Height,std::clamp(Stain,0.,1.),Check};
}

inline bool Paint(std::uint8_t* Out,std::size_t Count)
{
    if (!Out || Count!=Bytes) return false;
    std::vector<float> Heights(Edge*Edge);
    auto At=[&](int I,int J)->float& {return Heights[(J+Edge)%Edge*Edge+(I+Edge)%Edge];};
    for (int J=0;J<Edge;++J) for (int I=0;I<Edge;++I)
    {
        const Grain G=Sample((I+.5)/Edge,(J+.5)/Edge);
        const int K=4*(J*Edge+I);
        At(I,J)=float(G.Height);
        Out[K]=std::uint8_t(std::lround(255.*G.Stain));
        Out[K+3]=std::uint8_t(std::lround(255.*G.Crack));
    }
    auto Pack=[](double S){return std::uint8_t(128+std::lround(127.*std::clamp(S/.32,-1.,1.)));};
    for (int J=0;J<Edge;++J) for (int I=0;I<Edge;++I)
    {
        const int K=4*(J*Edge+I);
        Out[K+2]=Pack((At(I-1,J)-At(I+1,J))*.5);
        Out[K+1]=Pack((At(I,J-1)-At(I,J+1))*.25);
    }
    return true;
}
}
