#pragma once
#include "Public/KoopFrame.h"
#include <algorithm>
#include <cmath>

// The live game supplies cloud cover and wind, in m/s in the UE axes.
// Integrate displacement in metres. A new gust never moves old clouds
// by the new speed multiplied by the lifetime of the session.
namespace KoopClouds
{
class Flow
{
    double North=0.,East=0.,Previous=-1.;
    KoopLive::U32 Session=0,Frame=0;
    static double Cycle(double Metres)
    {
        return Metres-65536.*std::floor(Metres/65536.);
    }
public:
    struct Sample {float NorthMetres,EastMetres,Cover;};
    bool Visible=false;

    Sample Follow(const KoopLive::Frame& F,double Now,float Cover,bool Outside)
    {
        const bool Restart=Previous<0. || F.Session!=Session;
        const double Dt=Now-Previous;
        if (Restart)
        {
            North=East=0.;
            Visible=false;
        }
        else if (Frame!=F.Simulation && Dt>0. && Dt<=.5)
        {
            // Ignore a stale feed, an editor pause or a device sleep.
            // Clamp only implausible vectors from legacy captures.
            const double Speed=std::hypot(double(F.Wind.X),double(F.Wind.Y));
            const double Time=Dt*80./std::max(80.,Speed);
            North=Cycle(North+Time*F.Wind.X);
            East=Cycle(East+Time*F.Wind.Y);
        }
        Previous=Now;
        Frame=F.Simulation;
        Session=F.Session;
        // Preserve the weather through an interior visit. The toggle
        // controls rendering only, with hysteresis near a clear sky.
        Visible=Outside && Cover>(Visible ? .012f : .024f);
        // Rebasing moves local vertices by the opposite amount. Keep
        // the integral tile offset in double precision until wrapping.
        return {float(Cycle(-1000.*F.South-North)),float(Cycle(1000.*F.East-East)),
                std::clamp(Cover,0.f,1.f)};
    }
};
}
