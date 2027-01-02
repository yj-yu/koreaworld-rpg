// Replay the live renderer's slot assignments without an engine SDK.
#include "../Source/KOOPWorld/Public/KoopLocalLights.h"
#include "../Source/KOOPWorld/Public/KoopStreet.h"
#include "../Source/KOOPWorld/Public/KoopVehicleLights.h"
#include <cassert>
#include <iostream>
#include <limits>

namespace
{
using namespace KoopLocalLights;

void StreetFixtures()
{
    const KoopStreet::Mount Kit{200,310,.8f,700};
    const KoopStreet::Pose Stop{KoopStreet::Shelter,-.5f,.5f,0,1,0,1};
    const auto A = Stop.Head(Kit,-1), B = Stop.Head(Kit,1);
    const auto Left = StreetKey(A.North,A.East,A.Up,5,-8,Fixture::Canopy);
    const auto Right = StreetKey(B.North,B.East,B.Up,5,-8,Fixture::Canopy);
    assert(Left != Right);
    assert(Left == StreetKey(A.North+100000,A.East-100000,A.Up,6,-7,Fixture::Canopy));
    assert(Right != StreetKey(B.North,B.East,B.Up,5,-8,Fixture::Campus));

    Pool<Anchor> Lights;
    std::vector<int> Hidden;
    auto Hide = [&](int Slot){ Hidden.push_back(Slot); };
    Lights.Add(Left,1,0);
    Lights.Add(Right,1,1);
    const auto& Initial = Lights.Finish(1,Streets,Hide);
    assert(Initial.size()==2 && Initial[0].Shadow && !Initial[1].Shadow);
    const int Saved = Initial[1].Slot;
    // A new light sorts ahead of a survivor, another tile reports it twice.
    const auto Road = StreetKey(-20,0,0,5,-8,Fixture::Road);
    Lights.Add(Right,1,0);
    Lights.Add(Road,9,1);
    Lights.Add(Road,4,2);
    const auto& Next = Lights.Finish(1,Streets,Hide);
    assert(Next.size()==2 && Next[1].Slot==Saved && Next[1].Source==0 && Next[1].Shadow);
    assert(Next[0].Slot!=Saved && Next[0].Source==2 && !Next[0].Shadow && Hidden.empty());
    Lights.Add(Right,1,0);
    const auto& Day = Lights.Finish(0,Streets,Hide);
    assert(Day.size()==1 && !Day[0].Shadow && Day[0].Slot==Saved);
    assert(Hidden.size()==1 && Hidden.back()!=Saved);
    Lights.Add(Left,std::numeric_limits<double>::quiet_NaN(),0);
    assert(Lights.Finish(12,Streets,Hide).empty());
    assert(Lights.Finish(12,Streets,Hide).empty());
    assert(Hidden.size()==2 && Hidden.back()==Saved);
    assert(!Lights.VisibleCount() && !Lights.ShadowCount());
}

void StreetBudget()
{
    Pool<int> Lights;
    auto Stay = [](int){ assert(false); };
    for (int Frame=0; Frame<180; ++Frame)
    {
        // Dense square, reverse all input rows and jitter across 45 m.
        for (int I=0; I<96; ++I)
        {
            const int Id = Frame%2 ? 95-I : I;
            const double D = Frame%2 && Id<12 ? 4510 : 4490;
            Lights.Add(Id,D*D,I);
        }
        const auto& Rows = Lights.Finish(12,Streets,Stay);
        assert(Rows.size()==96);
        assert(Lights.VisibleCount()==96 && Lights.ShadowCount()==12);
        for (const auto& Row : Rows)
        {
            assert(Row.Slot==Row.Id && Row.Shadow==(Row.Id<12));
            assert(Row.Source==(Frame%2 ? 95-Row.Id : Row.Id));
        }
    }
    Lights.Add(95,1,0);
    Lights.Add(0,5100.*5100.,1);
    Lights.Add(1,5000.*5000.,2);
    Lights.Add(94,4500.*4500.,3);
    int Retired = 0;
    const auto& Exit = Lights.Finish(12,Streets,[&](int){ ++Retired; });
    assert(!Exit[0].Shadow && Exit[1].Shadow && !Exit[2].Shadow && Exit[3].Shadow);
    assert(Retired==92 && Exit[3].Slot==95);
}

void VehicleLenses()
{
    assert(!Project(0,0,0,0,1,75,70).Visible());
    const auto Bike = Project(1,0,0,0,1,0,0);
    assert(!Bike.Lights[0].On() && !Bike.Lights[1].On());
    assert(Bike.Lights[2].On() && Bike.Lights[3].On());
    const auto Stop = Project(0,0,1,0,1,75,70);
    assert(!Stop.Headlights() && Stop.Lights[1].On() && Stop.Lights[3].On());
    for (unsigned Bits=0; Bits<32; ++Bits)
    for (unsigned Weather=0; Weather<=4; ++Weather)
    for (float Night : {0.f,.2f,1.f})
    {
        const auto Car = Project(Night,Weather,0,Bits,.5f,75,70);
        for (int I=0; I<Vehicle::Count; ++I)
        {
            const auto S = KoopLive::RoadBeam(Night,Weather,0,Bits,Vehicle::Side(I));
            const auto& Beam = Car.Lights[I];
            const bool Head = Vehicle::Head(I);
            const float Power = Head ? 270.f*S.Low : 4.5f*(std::max)(S.Tail,.7f*S.Amber);
            assert(Beam.Intensity==Power && Beam.Amber==(!Head && S.Amber>0));
        }
    }
}

void TrafficBudget()
{
    Pool<unsigned> Cars;
    auto Stay = [](int){ assert(false); };
    for (int Frame=0; Frame<120; ++Frame)
    {
        // The driver and a brake-only car consume no traffic shadows.
        Cars.Add(0,0,0,false);
        Cars.Add(1,1,1,false);
        for (unsigned I=0; I<4; ++I)
        {
            const unsigned Id = Frame%2 ? 5-I : 2+I;
            const double D = Id==5 && Frame%2 ? 1950. : 2000.;
            Cars.Add(Id,D*D,int(I+2));
        }
        const auto& Rows = Cars.Finish(3,Traffic,Stay);
        assert(Cars.VisibleCount()==6 && Cars.ShadowCount()==3);
        for (const auto& Row : Rows)
        {
            assert(Row.Slot==int(Row.Id));
            assert(Row.Shadow==(Row.Id>=2 && Row.Id<=4));
        }
    }
    Cars.Add(2,2800.*2800.,0);
    Cars.Add(3,2900.*2900.,1);
    Cars.Add(4,2600.*2600.,2);
    Cars.Add(5,1500.*1500.,3);
    int Hidden = 0;
    const auto& Near = Cars.Finish(2,Traffic,[&](int){ ++Hidden; });
    assert(Hidden==2 && Near.size()==4);
    assert(!Near[0].Shadow && !Near[1].Shadow && Near[2].Shadow && Near[3].Shadow);
    Cars.Add(50,2600.*2600.,0);
    const auto& New = Cars.Finish(3,Traffic,[&](int){ ++Hidden; });
    assert(!New[0].Shadow && New[0].Slot==0 && Hidden==6);
    assert(Cars.Finish(3,Traffic,[&](int){ ++Hidden; }).empty() && Hidden==7);
}
}

int main()
{
    StreetFixtures();
    StreetBudget();
    VehicleLenses();
    TrafficBudget();
    std::cout<<"Verified fixture anchors, rebasing, vehicle beams, shadow limits and slot reuse.\n";
}
