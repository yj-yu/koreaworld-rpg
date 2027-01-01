#pragma once
#include <cstdint>
#include <cmath>

namespace KoopDistrict
{
// A KWR1 prop is still a valid vertex-coloured mesh for every old reader.
// Read the two limbs on the CPU, before GPU half-precision conversion.
// The sign of the second limb distinguishes a reflective triangle.
inline int Code(double A,double B)
{
    B=std::abs(B);
    if (!(A>=-4096. && A<=-1. && B>=1. && B<=4096.) || int(A)!=A || int(B)!=B) return -1;
    return (-1-int(A))*4096+int(B)-1;
}
}
