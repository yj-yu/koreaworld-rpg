#pragma once

#include <cmath>

// A change in the directional light's transform invalidates its cached
// virtual shadow maps. Accumulate the error against the *last applied*
// direction, including across 0/360 and close to the zenith.
namespace KoopSunAim
{
struct Heading
{
    float Altitude = 0, Azimuth = 0;
    bool Ready = false, Lit = false;

    bool Follow(float Alt, float Az, bool On)
    {
        if (Ready && Lit == On)
        {
            if (!On || (Alt == Altitude && Az == Azimuth)) return false;

            constexpr double Rad = 0.017453292519943295;
            const double Rise = std::sin(Alt * Rad);
            // Low light casts much longer shadows, so take smaller steps.
            const double Limit = std::sin((.0015 + .012 * Rise * Rise) * Rad * .5);
            const double Vertical = std::sin((double(Alt) - Altitude) * Rad * .5);
            const double Horizontal = std::sin((double(Az) - Azimuth) * Rad * .5);
            if (Vertical * Vertical + std::cos(Alt * Rad) * std::cos(Altitude * Rad)
                * Horizontal * Horizontal < Limit * Limit) return false;
        }
        Altitude = Alt;
        Azimuth = Az;
        Ready = true;
        Lit = On;
        return true;
    }
};

struct Rig
{
    Heading Sun, Moon;
    bool OnStage = false;

    bool Stage()
    {
        if (OnStage) return false;
        OnStage = true;
        Sun = Moon = {};
        return true;
    }

    struct Changes { bool Solar, Lunar; };
    Changes World(float Alt, float Az, bool SunOn, float MoonAlt, float MoonAz, bool MoonOn)
    {
        OnStage = false;
        return {Sun.Follow(Alt, Az, SunOn), Moon.Follow(MoonAlt, MoonAz, MoonOn)};
    }
};
}
