#pragma once
#include "KoopGateRelief.h"

namespace KoopGiwa
{
// Follow the same lap positions on the sheet and the ribs. The
// raised lip catches a thin band of sky, the next tile tucks below.
inline double Lap(double Row)
{
    const double T=Row-std::floor(Row);
    return .83*(KoopGate::Ease(0.,.03,T)-KoopGate::Ease(.03,1.,T));
}
}
