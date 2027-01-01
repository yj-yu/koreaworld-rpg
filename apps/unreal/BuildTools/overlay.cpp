// Exercise the same C++ layout and pointer mapping as Slate, without an editor.
#include "../Source/KOOPWorld/KoopOverlay.h"
#include <iostream>
#include <iomanip>

using namespace KoopOverlay;

bool Inspect(const Frame& F)
{
    if (F.Hit(722, 406)) return false;
    for (const auto& I : F.Items)
    {
        const Rect B = I.Area;
        if (B.Width <= 0 || B.Height <= 0 || B.X < 0 || B.Y < 0 || B.X+B.Width > Width || B.Y+B.Height > Height)
            return false;
        if (I.Key == Action::Empty) continue;
        if (B.Width < 42 || B.Height < 42) return false;
        for (const auto& J : F.Items)
        {
            if (&I == &J || J.Key == Action::Empty) continue;
            const auto A = J.Area;
            if (A.X < B.X+B.Width && B.X < A.X+A.Width && A.Y < B.Y+B.Height && B.Y < A.Y+A.Height)
                return false;
        }
        for (Scale P : {Scale(1024,768), Scale(1440,900), Scale(2560,1440), Scale(3840,2160), Scale(5120,1440)})
        {
            // Test the reverse transform at the left edge, centre and right edge.
            for (int X : {B.X+1, B.X+B.Width/2, B.X+B.Width-1})
            {
                const float PX = P.Left + P.Zoom*X;
                const float PY = P.Top + P.Zoom*(B.Y+B.Height/2);
                if (F.Hit((PX-P.Left)/P.Zoom, (PY-P.Top)/P.Zoom) != &I) return false;
            }
        }
    }
    for (int J = 0; J < 48; ++J)
        if (F.Seek(F.Track.X+F.Track.Width*J/47.f) != J) return false;
    return F.Seek(-10) == 0 && F.Seek(1800) == 47;
}

int main(int Argc, char** Argv)
{
    const bool Dump = Argc == 2 && std::string(Argv[1]) == "--layout";
    int Count = 0;
    for (bool English : {false, true})
    for (int Mode = 0; Mode < 5; ++Mode)
    for (bool Runtime : {true,false})
    for (int Step : {25, 0, 47})
    for (int Phase = 0; Phase < 4; ++Phase)
    {
        State S;
        S.English = English;
        S.Lab = Mode == 1;
        S.Shore = Mode == 2;
        S.Studio = Mode > 2;
        S.Entrance = Mode == 4;
        S.Local = S.CanThrow = Runtime;
        S.Slot = Step;
        S.Date = S.SelectedDate = "2026-12-15";
        S.Tier = S.Entrance ? "ULTRA" : "DETAIL";
        S.Resident = "589";
        S.Role = "RETIREE";
        S.Baseline = 3.57;
        S.Estimate = 3.64;
        S.Outdoors = 37;
        S.Transit = 5;
        S.MinWage = 10320;
        for (int I = 0; I < 48; ++I) S.Activities[I] = ((I >= 36 && I < 38) || (I >= 13 && I < 16)) ? "OUT" : "HOME";
        S.Best = S.Skips = 12;
        S.Throws = Phase == 3 ? 0 : 1;
        S.Computing = S.Winding = Phase == 1;
        S.Flying = Phase == 2;
        S.Meter = Phase / 3.f;
        S.Offset = Step == 0 ? -1 : (Step == 47 ? 365 : 0);
        S.Wage = Step == 0 ? 5000 : (Step == 47 ? 30000 : 12000);
        const auto F = Layout(S);
        if (!Inspect(F)) return 1;
        ++Count;
        for (const auto& E : F.Items)
        {
            if (E.Key == Action::Calculate && E.Enabled == S.Computing) return 2;
            if (E.Key == Action::Replay && E.Enabled != (Phase == 0)) return 3;
            if ((E.Key == Action::Earlier || E.Key == Action::Decrease) && Step == 0 && E.Enabled) return 4;
            if ((E.Key == Action::Later || E.Key == Action::Increase) && Step == 47 && E.Enabled) return 5;
            if (!Dump || Phase || !Runtime || Step != 25) continue;
            const auto B = E.Area;
            std::cout << English << ' ' << Mode << ' ' << B.X << ' ' << B.Y << ' ' << B.Width << ' ' << B.Height
                      << ' ' << E.Colour << ' ' << E.Size << ' ' << E.Bold << ' ' << E.Center << ' '
                      << static_cast<int>(E.Key) << ' ' << std::quoted(E.Text) << '\n';
        }
    }
    if (!Dump) std::cout << Count << " control layouts tested in five viewport shapes, including all 48 scrub stops.\n";
    return 0;
}
