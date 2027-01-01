#include "../Source/KOOPWorld/KoopRealtime.h"
#include <algorithm>
#include <cassert>
#include <iostream>
#include <limits>

using KoopRealtime::Scale;

static int Run(Scale& View,int Frames,double GPU,double Time)
{
    int Moves=0;
    while (Frames-->0)
    {
        const auto Before=View.Percent();
        const bool Changed=View.Sample(GPU,Time);
        assert(Changed==(Before!=View.Percent()));
        assert(View.Percent()>=67 && View.Percent()<=100);
        Moves+=int(Changed);
    }
    return Moves;
}

int main()
{
    constexpr double Frame=1000./60.;
    Scale View;
    assert(View.Percent()==83);
    assert(!Scale::Measured(0.) && !Scale::Measured(250.) && !Scale::Measured(-3.));
    assert(!Scale::Measured(std::numeric_limits<double>::infinity()) && Scale::Measured(19.));
    assert(!Run(View,200,0.,Frame));
    assert(!Run(View,500,11.,38.)); // CPU wait
    assert(!Run(View,500,23.,47.));
    assert(!Run(View,500,16.67,Frame));
    for (int J=0;J<70;++J)
    {
        assert(!Run(View,8,15.,Frame));
        assert(!View.Sample(84.,96.)); // isolated upload
    }
    assert(View.Percent()==83);
    assert(!View.Sample(9.,900.)); // backgrounded
    assert(!Run(View,55,22.,22.));
    assert(View.Percent()==83);
    assert(Run(View,42,22.,22.)==1 && View.Percent()==77);
    assert(Run(View,200,28.,28.)==1 && View.Percent()==67);
    assert(!Run(View,10,0.,Frame) && !View.Sample(std::numeric_limits<double>::quiet_NaN(),Frame));
    assert(!Run(View,160,7.,Frame));
    assert(!Run(View,50,15.,Frame));
    assert(!Run(View,155,7.,Frame));
    assert(Run(View,1600,8.,Frame)==6 && View.Percent()==100);

    // Do not combine two partial slow windows on opposite sides of F8.
    assert(!Run(View,20,22.,22.));
    View.Pause();
    assert(!Run(View,80,22.,22.) && View.Percent()==100);
    assert(Run(View,16,22.,22.)==1 && View.Percent()==94);

    // Feed a synthetic pixel-bound workload back through its own output.
    // Once settled, adjacent steps must not hunt around the frame cap.
    int Transitions=0;
    for (int Cost=7;Cost<=60;++Cost)
    {
        Scale Model;
        for (int I=0;I<4500;++I)
        {
            const double S=Model.Percent()*.01;
            const double GPU=3.+Cost*S*S;
            const bool Moved=Model.Sample(GPU,std::max(Frame,GPU));
            if (Moved) {assert(I<1500);++Transitions;}
        }
        const double Fraction=.01*Model.Percent();
        const double GPU=3.+Cost*Fraction*Fraction;
        assert(Model.Percent()==67 || GPU<=17.25);
        assert(Model.Percent()==100 || GPU>=12.75);
    }
    std::cout<<"[PASS] Realtime scale, 54 load cases, "<<Transitions
             <<" changes, steady for 3000 frames each"<<std::endl;
}
