#pragma once
#include <algorithm>
#include <cmath>
#include <cstddef>
#include <cstdint>
#include <vector>

// Cook one periodic, linear tile for all gate stones. One texel spans
// 0.8 mm at the fine scale. These are visual estimates, not a scan.
namespace KoopGranite
{
constexpr int Edge=512;
constexpr int Bytes=4*Edge*Edge;

inline double Hash(int X,int Y,int Period,std::uint32_t Seed)
{
    auto Wrap=[&](int I){return std::uint32_t((I%Period+Period)%Period);};
    std::uint32_t H=(Wrap(X)+Wrap(Y)*Period)^Seed;
    H^=H>>16u;
    H*=0x7feb352du;
    H^=H>>15u;
    H*=0x846ca68bu;
    H^=H>>16u;
    return (H>>8u)*(1./16777216.);
}

inline double Noise(double U,double V,int Period,std::uint32_t Seed)
{
    U*=Period;
    V*=Period;
    const int X=int(std::floor(U)),Y=int(std::floor(V));
    auto Ease=[](double T){return T*T*(3.-2.*T);};
    const double A=Ease(U-X),B=Ease(V-Y);
    auto Row=[&](int J){return (1.-A)*Hash(X,J,Period,Seed)+A*Hash(X+1,J,Period,Seed);};
    return (1.-B)*Row(Y)+B*Row(Y+1);
}

struct Grain
{
    double Height,Reflectance,Pore;
};
inline Grain Sample(double U,double V)
{
    // Offset the grain boundaries using the same slow folds as the
    // pits. Periodic cells continue across every texture boundary.
    const double Bed=Noise(U,V,8,92773u)-.5;
    const double Cloud=Noise(U,V,23,461327u)-.5;
    const double Grit=Noise(U,V,287,73405u)-.5;
    const double Jitter=Noise(U,V,86,2177u)-.5;
    const double X=U*97.+2.55*Cloud+.58*Jitter;
    const double Y=V*97.+2.35*Bed+.76*Grit;
    const int I=int(std::floor(X)),J=int(std::floor(Y));
    double Nearest=8.,Second=8.,Crystal=0.;
    for (int A=I-1;A<=I+1;++A) for (int B=J-1;B<=J+1;++B)
    {
        const double Dx=X-A-.18-.64*Hash(A,B,97,7729u);
        const double Dy=Y-B-.18-.64*Hash(A,B,97,15718u);
        const double D=Dx*Dx+Dy*Dy;
        if (D<Nearest)
        {
            Second=Nearest;
            Nearest=D;
            Crystal=Hash(A,B,97,6913u);
        }
        else if (D<Second) Second=D;
    }
    auto Clamp=[](double T){return std::clamp(T,0.,1.);};
    const double Body=Clamp(5.*(Second-Nearest));
    const double Quartz=Body*Clamp(6.*(Crystal-.76));
    const double Mica=Body*Clamp(13.*(.153-Crystal));
    const double Pit=Clamp((Nearest+.52*Jitter-.44)*3.9);
    const double Chisel=Noise(U,V,49,1733u)-.5;
    const double Height=.35*Bed+.25*Cloud+.16*Chisel+.09*Grit+
        .077*Body+.047*Quartz-.094*Mica-.212*Pit;
    const double Reflectance=.48+.13*Bed+.15*Cloud+.18*Chisel+.31*Grit+
        .10*Jitter+.059*Body+.132*Quartz-.372*Mica-.251*Pit;
    const double Pore=.42-.27*Chisel-.23*Jitter-.17*Quartz+.27*Mica+.48*Pit;
    return {Height,Clamp(Reflectance),Clamp(Pore)};
}

inline bool Paint(std::uint8_t* Bgra,std::size_t Count)
{
    if (!Bgra || Count!=Bytes) return false;
    std::vector<float> Relief(Edge*Edge);
    auto At=[&](int X,int Y)->float& {return Relief[(Y+Edge)%Edge*Edge+(X+Edge)%Edge];};
    auto Byte=[](double V){return std::uint8_t(std::lround(255.*std::clamp(V,0.,1.)));};
    for (int Y=0;Y<Edge;++Y) for (int X=0;X<Edge;++X)
    {
        const auto G=Sample((X+.5)/Edge,(Y+.5)/Edge);
        At(X,Y)=float(G.Height);
        const int K=4*(Y*Edge+X);
        Bgra[K]=Byte(G.Reflectance);
        Bgra[K+3]=Byte(G.Pore);
    }
    // Negative height derivatives over 1.6 mm. Encode signed slopes
    // around byte 128 so a flat mip has an exactly upright normal.
    auto Slope=[](double D){return std::uint8_t(128+std::lround(127.*std::clamp(D/.40,-1.,1.)));};
    for (int Y=0;Y<Edge;++Y) for (int X=0;X<Edge;++X)
    {
        const int K=4*(Y*Edge+X);
        Bgra[K+2]=Slope(At(X-1,Y)-At(X+1,Y));
        Bgra[K+1]=Slope(At(X,Y-1)-At(X,Y+1));
    }
    return true;
}
}
