#pragma once

// The timetable of the frame benchmark, in seconds since its first tick.
// BuildTools/pace.cpp checks it without an engine.
namespace KoopPace
{
constexpr int Views = 8; // Four cameras at midday, then the same four at dusk.
constexpr double Warm = 10., Hold = 10., End = Warm + Views * Hold;

// The view on screen. A negative value, -1 - view, is warm-up and is never sampled.
// Warm-up draws every view once and the first one last. A model, texture or shader that is
// drawn for the first time is prepared then, so the samples hold drawing and nothing else.
inline int View(double Elapsed)
{
    const auto Step = [](double Time, double Span)
    {
        const int I = Time > 0. ? int(Time / Span) : 0;
        return I < Views ? I : Views - 1;
    };
    if (Elapsed < Warm) return -1 - (Step(Elapsed, Warm / Views) + 1) % Views;
    return Step(Elapsed - Warm, Hold);
}

inline int Pose(int View) { return View < 0 ? -1 - View : View; }
}
