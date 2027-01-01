#pragma once
#include <algorithm>

namespace KoopArc
{
    inline constexpr int RippleSlots = 6;
    inline constexpr double RippleLifetime = 0.8;

    // Slots start at the most recent contact. The launch at index zero has
    // no surface disturbance. Clear every unused slot when a replay stops.
    template<class Points, class Write>
    void Ripples(const Points& Contacts, int Count, double Flight, Write Set)
    {
        int Index = Count - 1;
        while (Index > 0 && Contacts[Index].W >= Flight) --Index;
        for (int Slot = 0; Slot < RippleSlots; ++Slot)
        {
            if (Index > 0 && Flight - Contacts[Index].W < RippleLifetime)
            {
                const auto& Hit = Contacts[Index--];
                Set(Slot, Hit.Y*.01, -Hit.X*.01, Flight-Hit.W);
            }
            else Set(Slot, 0., 0., 0.);
        }
    }

    // Interpolate two consecutive contacts. The time and distance come from
    // the shared process. Gravity is in cm/s^2 here.
    inline double Rise(double Duration, double Age, double Gravity)
    {
        const double T = std::clamp(Age, 0.0, Duration);
        return 0.5 * Gravity * T * (Duration - T);
    }
}
