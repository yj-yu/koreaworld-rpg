#pragma once
#include <cmath>

namespace KoopLake
{
// Stream and bed frequencies are integral multiples of .01 radians/m.
// Keep the phase close to zero even across a trip through the country.
// Only the two periodic waves use this origin. Hits stay in local metres
// and the rain cell hash already repeats at one kilometre.
inline float Offset(double Metres)
{
    constexpr double Period=200.*3.14159265358979323846;
    return float(std::remainder(Metres,Period));
}
inline float Shift(int Kilometres)
{
    return Offset(double(Kilometres)*1000.);
}
}
