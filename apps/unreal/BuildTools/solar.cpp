#include "../Source/KOOPWorld/KoopSunAim.h"
#include <algorithm>
#include <cassert>
#include <fstream>
#include <iostream>

using namespace KoopSunAim;

static double Error(float Alt, float Az, const Heading& Light)
{
    // Independent reference using the dot product of the two unit rays.
    constexpr double Rad = 0.017453292519943295;
    const double Dot = std::sin(Alt*Rad)*std::sin(Light.Altitude*Rad) +
        std::cos(Alt*Rad)*std::cos(Light.Altitude*Rad)*std::cos((double(Az)-Light.Azimuth)*Rad);
    const double Degrees = std::acos(std::clamp(Dot,-1.,1.))/Rad;
    const double Rise = std::sin(Alt*Rad);
    assert(Degrees <= .001501 + .012*Rise*Rise);
    return Degrees;
}

int main()
{
    Heading H;
    assert(H.Follow(0,359.9995f,true));
    assert(!H.Follow(0,.0005f,true));
    assert(H.Follow(0,.002f,true));
    assert(H.Follow(90,0,true));
    assert(!H.Follow(90,180,true));
    assert(H.Follow(40,200,false));
    assert(!H.Follow(40,20,false));
    assert(H.Follow(40,20,true));
    assert(H.Azimuth==20);
    assert(H.Follow(-5,200,true));

    Rig R;
    auto A = R.World(42,180,true,-3,0,false);
    assert(A.Solar && A.Lunar);
    assert(R.Stage());
    for (int i=0;i<3600;i++) assert(!R.Stage());
    A = R.World(42,180,true,-3,0,false);
    assert(A.Solar && A.Lunar);
    A = R.World(42,180,true,-3,0,false);
    assert(!A.Solar && !A.Lunar);

    std::ifstream Sky("suntrack.bin", std::ios::binary);
    assert(Sky);
    for (const char* Place : {"Seoul", "Pohang", "Jeju", "Busan"})
    {
        R = {};
        int Solar = 0, Lunar = 0;
        double Peak = 0;
        for (int i=0;i<3600;++i)
        {
            float F[4];
            Sky.read(reinterpret_cast<char*>(F),sizeof F);
            assert(Sky);
            const bool SunOn = F[0]>-2, MoonOn = F[0]<7 && F[2]>0;
            const auto Turn=R.World(F[0],F[1],SunOn,F[2],F[3],MoonOn);
            Solar += Turn.Solar;
            Lunar += Turn.Lunar;
            if (SunOn) Peak=std::max(Peak,Error(F[0],F[1],R.Sun));
            else assert(Solar==1);
            if (MoonOn) Peak=std::max(Peak,Error(F[2],F[3],R.Moon));
            else assert(Lunar==1);
        }
        assert(Solar+Lunar>2 && Solar<250 && Lunar<250);
        std::cout << Place << " 3600 packets: " << Solar << " sun and " << Lunar
            << " moon rotations, max " << Peak << " degrees\n";
    }
    assert(Sky.peek()==std::char_traits<char>::eof());
}
