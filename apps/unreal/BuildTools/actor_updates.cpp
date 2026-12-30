// Compare the retained draws against unconditional transforms for the same
// sequence of cars. No engine, graphics device or generated world required.
#include "../Source/KOOPWorld/Public/KoopActorUpdates.h"
#include "../Source/KOOPWorld/Public/KoopFrame.h"
#include <array>
#include <cassert>
#include <iostream>
#include <utility>
#include <vector>

namespace
{
struct Pose
{
    double X, Angle;
    bool Equals(Pose Other, double Tolerance) const
    {
        assert(Tolerance == 0.);
        return X == Other.X && Angle == Other.Angle;
    }
};
struct Axle { double X, Y; };
struct Sample
{
    std::vector<Pose> Cars;
    std::vector<Axle> Wheels;
    const Axle* Angles() const { return Wheels.empty() ? nullptr : Wheels.data(); }
};
using Draw = std::vector<std::array<double,6>>;
Draw Render(const Sample& Frame, bool Steer, bool Spin)
{
    Draw Result;
    for (std::size_t I=0; I<Frame.Cars.size(); ++I)
    {
        const auto Body=Frame.Cars[I];
        const auto Wheel=Frame.Angles() ? Frame.Wheels[I] : Axle{};
        const auto Q=KoopLive::Wheel(Steer ? Wheel.X : 0.,Spin ? Wheel.Y : 0.);
        Result.push_back({Body.X,Body.Angle,Q.X,Q.Y,Q.Z,Q.W});
    }
    return Result;
}
}

int main()
{
    Sample Last;
    std::array<Draw,4> Visible;
    int Writes=0,Kept=0;
    auto Check = [&](const Sample& Next, unsigned Mask)
    {
        const auto Changes=KoopActorUpdates::Compare(
            int(Last.Cars.size()),Last.Cars.data(),Last.Angles(),
            int(Next.Cars.size()),Next.Cars.data(),Next.Angles());
        for (unsigned I=0; I<4; ++I)
        {
            const bool Steer=(I&1)!=0,Spin=(I&2)!=0;
            const auto Full=Render(Next,Steer,Spin);
            const bool Submit=Changes.Upload(false,Steer,Spin);
            assert(Submit == bool(Mask & (1u<<I)));
            if (Submit) { Visible[I]=Full; ++Writes; }
            else ++Kept;
            assert(Visible[I] == Full);
            assert(Changes.Upload(true,Steer,Spin)); // Flight joints and jets
        }
        Last=Next;
    };
    Sample Cars{{{10.,5.},{20.,0.}},{{0.,.1},{.1,.2}}};
    Check(Cars,15);
    for (int I=0; I<120; ++I) Check(Cars,0);
    Cars.Wheels[1].X+=.5;
    Check(Cars,10); // Steering only
    Cars.Wheels[0].Y+=.125;
    Check(Cars,12); // Spin only
    std::swap(Cars.Wheels[0],Cars.Wheels[1]);
    Check(Cars,14);
    Cars.Cars[1].X+=1.e-10;
    Check(Cars,15);
    std::swap(Cars.Cars[0],Cars.Cars[1]);
    Check(Cars,15);
    Cars.Cars[0].Angle-=1.;
    Check(Cars,15);
    auto Parked=Cars;
    Parked.Wheels.clear();
    Check(Parked,14);
    Check(Parked,0);
    Check(Cars,14);
    Cars.Cars.pop_back();
    Cars.Wheels.pop_back();
    Check(Cars,15);
    Check({},15);
    Check(Cars,15);
    std::cout<<"[PASS] Same part poses as unconditional draws, "<<Kept<<" retained, "<<Writes<<" changed\n";
}
