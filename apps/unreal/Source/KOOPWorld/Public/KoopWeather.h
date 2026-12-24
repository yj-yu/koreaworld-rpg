#pragma once

#include "KoopLayers.h"
#include <cmath>

// A finite volume of GPU particles in national coordinates. The material
// receives centimetres relative to the camera, never a million-metre float.
// Simulation time, collision and surface traction still belong to the game.
namespace KoopWeather
{
using KoopLive::Position;
using KoopLive::U32;

inline float Fraction(double V)
{
    return float(V-std::floor(V));
}

struct Field
{
    // Span in metres in the two horizontal axes, vertical span in metres.
    // The paired volumes overlap, so cards never switch LOD in mid-air.
    Position NearPhase{},FarPhase{},Breeze{},Fall{};
    double North=0,East=0,Age=0;
    U32 LastMode=0;

    bool Advance(const KoopLayers::Frame& Layers,double Seconds,float PixelAngle)
    {
        const auto& F=Layers.Base.State;
        const auto& A=Layers.Atmosphere;
        if (!Layers.HasAir || F.Inside || !(A.Density>0) || !(A.Opacity>0) ||
            (F.Weather!=2 && F.Weather!=3))
        {
            LastMode=0;
            return false;
        }
        if (LastMode!=F.Weather)
        {
            LastMode=F.Weather;
            North=East=Age=Seconds=0;
        }
        const bool Snow=F.Weather==3;
        // Same wind multipliers as the game's emitter at 15 or 20 m.
        const double Carry=Snow ? .45 : .72;
        if (!(Seconds>=0 && Seconds<=.5)) Seconds=0;
        Age+=Seconds;
        North+=Carry*A.North*Seconds;
        East+=Carry*A.East*Seconds;
        const auto& Eye=F.View.Eye;
        const double X=North+double(F.South)*1000.-.01*Eye.X;
        const double Y=East-double(F.East)*1000.-.01*Eye.Y;
        const double Z=-.01*Eye.Z;
        auto Phases=[=](double Span,double Height)
        {
            return Position{Fraction(X/Span),Fraction(Y/Span),Fraction(Z/Height)};
        };
        NearPhase=Snow ? Phases(32,20) : Phases(28,20);
        FarPhase=Snow ? Phases(160,68) : Phases(96,54);
        // Round each vertical trajectory to whole cycles per 1024 seconds.
        // This bounds shader precision over multi-day play sessions.
        Breeze={float(A.North*Carry),float(A.East*Carry),Fraction(Age/1024.)};
        Fall={A.Density,Snow ? 1.f : 0.f,PixelAngle};
        return true;
    }
};

struct Light
{
    float Wet,Snow,Cloud,Dust,Flash;
};

inline Light World(const KoopLayers::Frame& Layers)
{
    const auto& F=Layers.Base.State;
    const auto& A=Layers.Atmosphere;
    auto Greater=[](float X,float Y){return X>Y ? X : Y;};
    if (!Layers.HasAir) return {F.Wet,F.Snow,F.Cloud,0,0};
    return {
        Greater(F.Wet,A.Film),
        Greater(F.Snow,A.Frost), // falling snow greys the sky, the ground whitens as it settles
        Greater(F.Cloud,Greater(F.Wet,.95f*A.Falling)),A.Dust,A.Flash
    };
}
}
