// Exercise the actual light selector without launching an editor or renderer.
#include "KoopEntryLight.h"
#include <cassert>
#include <iomanip>
#include <iostream>
#include <limits>

using namespace KoopStreet;
namespace
{
using KoopEntry::Mount;
using KoopEntry::Point;
constexpr auto Marker=Fitting::PathMarker;
constexpr auto Door=Fitting::VillaEntry;
constexpr Point Lo={-83.,-38.,236.},Hi={-57.,-12.,236.},Led={1.,.78,.45};
constexpr Point Unit={1.,1.,1.};
void Geometry()
{
    Mount M;
    M.Observe(Door,{-19.65,-69.,300.},{-19.35,69.,514.},{.12,.09,.04});
    M.Observe(Door,Lo,Hi,{.12,.09,.04});
    M.Observe(Door,Lo,{-56.,-12.,236.},Led);
    M.Observe(Marker,Lo,Hi,Led);
    assert(!M.Fits(Unit));
    M.Observe(Door,Lo,Hi,Led);
    assert(M.Fits(Unit) && M.Fits({.5,1.,1.}));
    assert(!M.Fits({0.,1.,1.}) && !M.Fits({1.,-1.,1.}) && !M.Fits({1.,1.,2.}));
    assert(!M.Fits({.3,1.,1.}) && !M.Fits({1.,.5,1.}));
    assert(M.Local.Close({-70.,-25.,232.5},.001));
    M.Observe(Door,Lo,Hi,Led);
    assert(!M.Fits(Unit));
    Mount Hood;
    Hood.Observe(Marker,{-3.21,-5.,65.75},{-2.99,5.,77.25},{1.,.65,.29});
    assert(Hood.Fits(Unit) && !Hood.Fits({.5,1.,1.}));
    assert(Hood.Local.Close({-10.51,0.,71.5},.001));
    constexpr double Rad=3.141592653589793/180.;
    for (auto Kind:{Marker,Door})
    {
        const auto B=Beam(Kind);
        assert(IsSite(Kind) && B.Candela>0 && B.Aperture>0 && B.Green>0 && B.Blue>0);
        assert(B.Inner>0 && B.Inner<B.Outer && B.Outer<Tilt(Kind) && Tilt(Kind)+B.Outer<90);
        const double Height=Kind==Door ? 232.5 : 71.5;
        assert(Height/std::cos(Tilt(Kind)*Rad)<B.Radius);
        // The finite aperture must stay in front of the model at every
        // allowed scale, even for the shallowest half-depth vestibule.
        if (Kind==Door)
        {
            assert(-70.*.5+B.Aperture < -21.3*.5);
            assert(25.+B.Radius*std::sin(B.Outer*Rad)+B.Aperture < 177.*.999);
            assert(232.5+B.Aperture < Lo.U);
        }
        else assert(Hood.Local.N+B.Aperture < -9.);
    }
}

void Budget()
{
    StreetLights Plan;
    constexpr Emitter Source={-50.,60.,232.5,Door,1.f,1.f,30.f};
    std::array<bool,StreetLights::Limit> Active{};
    int Roads=0,Sites=0,Shadows=0,Entries=0,FirstSlot=-1;
    bool Refresh=false;
    float Gain=0;
    const auto Draw=[&](float Night=1.f,bool Cinematic=true)
    {
        Roads=Sites=Shadows=Entries=0;
        std::array<bool,StreetLights::Limit> Seen{};
        Plan.Present(Cinematic,Night,[&](int Slot,const Emitter& Head,float Power,bool Shadow,bool Fresh)
        {
            assert(Slot>=0 && Slot<StreetLights::Limit && !Seen[Slot]);
            Seen[Slot]=Active[Slot]=true;
            const auto B=Beam(Head.Type,Head.Spread);
            assert(B.Radius>0 && B.Candela>0 && Power>=0 && Power<=1);
            if (!IsSite(Head.Type))
            {
                assert(Tilt(Head.Type)==0 && Power==1.f);
                ++Roads;
                return;
            }
            ++Sites;
            Shadows+=Shadow;
            if (IsEntry(Head.Type))
            {
                assert(Shadow && Cinematic);
                if (!Entries++) { FirstSlot=Slot; Refresh=Fresh; Gain=Power; }
            }
        },[&](int Slot)
        {
            assert(Slot>=0 && Slot<StreetLights::Limit && !Seen[Slot] && Active[Slot]);
            Active[Slot]=false;
        });
        assert(Seen==Active && Roads+Sites<=StreetLights::Limit &&
            Sites<=StreetLights::SiteLimit && Shadows<=StreetLights::SiteShadows);
    };
    auto Lamp=Source;
    auto Single=[&](double D=400.,float Night=1.f,bool Cinematic=true)
    {
        Plan.Begin(1,-1,12000.);
        Plan.Offer(Lamp,D*D);
        Plan.Offer(Lamp,D*D);
        Draw(Night,Cinematic);
    };
    Single();
    assert(Entries==1 && Refresh && Gain==1.f);
    const auto Slot=FirstSlot;
    Single(400.,.5f);
    assert(Entries==1 && !Refresh && FirstSlot==Slot && Gain==.25f);
    Lamp.Yaw=-75.f;
    Single();
    assert(Entries==1 && Refresh && FirstSlot==Slot);
    Single(2100.);
    assert(Entries==1 && Gain>0 && Gain<.2f);
    Single(2200.);
    assert(Entries==0);
    Single(400.,0.f);
    assert(Entries==0);
    Single(400.,-1.f);
    assert(Entries==0);
    Single(400.,1.f,false);
    assert(Entries==0);
    Lamp.Gain=-1.f;
    Single();
    assert(Entries==0);
    Lamp=Source;
    Lamp.Yaw=std::numeric_limits<float>::quiet_NaN();
    Single();
    assert(Entries==0);
    for (int Count:{0,480,510,512})
    {
        Plan.Begin(1,-1,12000.);
        for (int I=0;I<Count;++I)
            Plan.Offer({-1100.,double(I)*10,920.,Fitting::Mast,1.f},5000.*5000.);
        for (int I=0;I<64;++I)
        {
            const double D=200.+I*22.;
            Plan.Offer({0.,D,232.,I%2?Door:Marker,1.f},D*D);
            Plan.Offer({800.,D,580.,Fitting::Park,1.f},D*D+800.*800.);
        }
        Draw();
        assert(Roads==Count);
        assert(Entries==std::min(StreetLights::SiteShadows,StreetLights::Limit-Count));
        assert(Sites==std::min(StreetLights::SiteLimit,StreetLights::Limit-Count));
    }
}
}

int main()
{
    Geometry();
    Budget();
    // Verify the active GLB or KWM aperture against the same production
    // matcher. No package identity, source ID or file path enters the test.
    int Kind;
    Point A{},B{},C{};
    while (std::cin>>Kind)
    {
        assert(std::cin>>A.N>>A.E>>A.U>>B.N>>B.E>>B.U>>C.N>>C.E>>C.U);
        Mount Light;
        Light.Observe(Kind==1?Marker:Door,A,B,C);
        if (!Light.Fits(Unit)) { std::cout<<"none\n"; continue; }
        const auto BeamData=Beam(Light.Type);
        std::cout<<std::setprecision(14)<<Light.Local.N<<' '<<Light.Local.E<<' '<<Light.Local.U<<' '
            <<Tilt(Light.Type)<<' '<<BeamData.Inner<<' '<<BeamData.Outer<<' '<<BeamData.Radius<<' '
            <<BeamData.Candela<<'\n';
    }
}
