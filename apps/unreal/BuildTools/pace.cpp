// The frame benchmark must draw every view before it samples one. With only the first view
// warmed, the first sight of the others, a stall of 100 to 350 ms, was counted as their slowest frame.
#include "../Source/KOOPWorld/KoopPace.h"
#include <iostream>

int main()
{
    using namespace KoopPace;
    bool Seen[Views]{};
    int Last = 0, Changes = 0;
    const int Start = int(Warm * 1000), Stop = int(End * 1000), Each = int(Hold * 1000);
    for (int Ms = 0; Ms < Start; ++Ms)
    {
        const int Now = View(Ms / 1000.);
        if (Now >= 0) return 1;
        if (Now == Last) continue;
        if (Seen[Pose(Now)]) return 2;
        Seen[Pose(Now)] = true;
        Last = Now;
        ++Changes;
    }
    for (const bool Drawn : Seen) if (!Drawn) return 3;
    // The first sampled view is already on screen, so its samples start without a cut.
    if (Changes != Views || Pose(Last) != 0 || Pose(View(0.)) == 0) return 4;
    for (int Ms = Start; Ms < Stop; ++Ms)
        if (View(Ms / 1000.) != (Ms - Start) / Each) return 5;
    if (View(End + 5.) != Views - 1 || View(-1.) >= 0) return 6;
    std::cout << "Benchmark: " << Views << " views drawn in " << Warm << " s of warm-up, then sampled " << Hold << " s each.\n";
    return 0;
}
