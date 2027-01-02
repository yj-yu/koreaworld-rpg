#pragma once

// Only used by -KoopRealtime. Feed the previous GPU time and the actual
// interval on the game thread, both in ms. No simulation clock or inputs.
namespace KoopRealtime
{
class Scale
{
    static constexpr int Steps[]{67,72,77,83,88,94,100};
    int At=3;
    int Frames=0,Slow=0,Severe=0,Spare=0;
    double Window=0.,Settling=1500.,Clear=0.;

    void Next()
    {
        Window=0.;
        Frames=Slow=Severe=Spare=0;
    }
    void Shift(int Target)
    {
        At=Target;
        Clear=0.;
        Settling=650.; // Ignore the resize and delayed GPU query results.
    }

public:
    int Percent() const {return Steps[At];}

    void Pause()
    {
        Next();
        Clear=0.;
        Settling=1500.;
    }

    static bool Measured(double Gpu) {return Gpu>0. && Gpu<250.;}

    bool Sample(double Gpu,double Elapsed)
    {
        if (!(Elapsed>0. && Elapsed<250.))
        {
            Pause();
            return false;
        }
        if (!Measured(Gpu))
        {
            // A backend with no reliable GPU timer keeps its last resolution.
            Clear=0.;
            Next();
            return false;
        }
        if (Settling>0.)
        {
            Settling-=Elapsed;
            return false;
        }
        ++Frames;
        Window+=Elapsed;
        // A CPU-bound frame or an isolated streaming spike should not
        // blur the picture. Require sustained pressure from the renderer.
        if (Gpu>17.25 && Elapsed<1.32*Gpu+1.5)
        {
            ++Slow;
            if (Gpu>24.) ++Severe;
        }
        if (Gpu<12.75 && Elapsed<19.5) ++Spare;
        if (Window<500. || Frames<8) return false;

        const int Previous=At;
        if (At>0 && 4*Slow>=3*Frames)
            Shift(At-(At>1 && 4*Severe>=3*Frames ? 2 : 1));
        else if (At<6 && 5*Spare>=4*Frames)
        {
            Clear+=Window;
            if (Clear>=3000.) Shift(At+1);
        }
        else Clear=0.;
        Next();
        return Previous!=At;
    }
};
}
