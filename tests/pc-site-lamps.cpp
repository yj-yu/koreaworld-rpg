// Production KWR reader and light selection without the engine SDK.
#include "KoopSiteLamps.h"
#include <cassert>
#include <chrono>
#include <fstream>
#include <iomanip>
#include <iostream>
#include <utility>

using namespace KoopStreet;
namespace
{
using Clock=std::chrono::steady_clock;
struct Light
{
    Emitter Source;
    int Slot;
    float Power;
    bool Shadow,Fresh;
};
void Selection()
{
    StreetLights Plan;
    std::vector<Light> Drawn;
    std::array<bool,StreetLights::Limit> Active{};
    int Pool=0;
    const auto Draw=[&](float Night=1.f,bool Cinematic=true)
    {
        Drawn.clear();
        std::array<bool,StreetLights::Limit> InUse{};
        Plan.Present(Cinematic,Night,[&](int Slot,Emitter Source,float Power,bool Shadow,bool Fresh)
        {
            assert(Slot>=0 && Slot<=Pool && Slot<StreetLights::Limit && !InUse[Slot]);
            if (Slot==Pool) ++Pool;
            InUse[Slot]=Active[Slot]=true;
            Drawn.push_back({Source,Slot,Power,Shadow,Fresh});
        },[&](int Slot)
        {
            assert(Slot>=0 && Slot<Pool && Active[Slot] && !InUse[Slot]);
            Active[Slot]=false;
        });
        assert(InUse==Active);
    };
    Emitter Park={-2000,1500,394,Fitting::Park,1.f};
    const Emitter Road={-1000,1500,625,Fitting::Utility,1.f};
    const Emitter Post={-3000,1500,597,Fitting::YardCap,1.f};
    Plan.Begin(42,138,12000);
    Plan.Offer(Park,1);
    Plan.Offer(Road,1);
    Plan.Offer(Post,1);
    Plan.Offer(Park,1);
    Draw(.5f);
    assert(Drawn.size()==3 && !Drawn[0].Shadow && Drawn[1].Shadow && Drawn[2].Shadow);
    assert(Drawn[1].Power==.25f && Drawn[2].Power==.5f);
    const auto Slot=Drawn[1].Slot;
    Park.North+=100000;
    Park.East-=100000;
    for (int I=0;I<3;++I)
    {
        Plan.Begin(43,139,12000);
        if (I==1) Park.Spread=.6f;
        Plan.Offer(Park,2600.*2600.);
        Draw();
        assert(Drawn.size()==1 && Drawn[0].Slot==Slot && Drawn[0].Fresh==(I==1) && Drawn[0].Shadow);
    }
    Plan.Begin(43,139,12000);
    Plan.Offer(Park,12000.*12000.);
    Draw();
    assert(Drawn.empty());
    Plan.Begin(43,139,12000);
    Plan.Offer(Park,100);
    Draw(0);
    assert(Drawn.empty());
    Park={-2000,1500,394,Fitting::Park,1.f};
    Plan.Begin(42,138,12000);
    Plan.Offer(Park,1);
    Plan.Offer({Park.North,Park.East,625,Fitting::Utility,1.f},1);
    Draw();
    assert(Drawn.size()==1 && Drawn[0].Source.Type==Fitting::Utility);
    Plan.Begin(42,138,12000);
    Plan.Offer(Park,1);
    Plan.Offer({Park.North+20,Park.East,597,Fitting::YardCap,1.f},1);
    Draw();
    assert(Drawn.size()==2 && Drawn[0].Power+Drawn[1].Power<1.01f);
    Plan.Begin(42,138,12000);
    Plan.Offer(Park,1);
    Plan.Offer({Park.North,Park.East,1150,Fitting::Mast,1.f},1);
    Draw();
    assert(Drawn.size()==2 && Drawn[0].Power==1.f && Drawn[1].Power==1.f);
    for (const int Roads:{0,489,511,512,599})
    {
        Plan.Begin(42,138,12000);
        constexpr Fitting Types[]={Fitting::Yard,Fitting::Lane,Fitting::Plaza,
                                   Fitting::Footpath,Fitting::Village,Fitting::Garden};
        for (int I=0;I<80;++I)
            Plan.Offer({-1000.,I*700.,626,Types[I%6],1.f},10000.+I*1000.);
        for (int I=0;I<Roads;++I) Plan.Offer({-9000.,I*100.,950,Fitting::Mast,1.f},4000000.+1000.*I);
        Draw();
        int RoadCount=0,Sites=0,Shadows=0;
        for (const auto& L:Drawn)
        {
            if (IsSite(L.Source.Type)) { ++Sites; Shadows+=L.Shadow; }
            else
            {
                ++RoadCount;
                if (Roads<=StreetLights::Limit) assert(L.Power==1);
            }
        }
        assert(RoadCount==std::min(Roads,StreetLights::Limit));
        assert(Sites==std::min(StreetLights::SiteLimit,StreetLights::Limit-RoadCount));
        assert(Shadows==std::min(StreetLights::SiteShadows,Sites));
    }
    Plan.Begin(42,138,12000);
    Plan.Offer(Park,100);
    Draw(1,false);
    assert(Drawn.size()==1 && !Drawn[0].Shadow);
    Plan.Begin(42,138,0);
    Plan.Offer(Park,100);
    Draw();
    assert(Drawn.empty());
    for (auto Type:{Fitting::Utility,Fitting::Canopy,Fitting::Mast,Fitting::Campus})
        assert(Beam(Type,.45f).Outer==Beam(Type).Outer);
    for (auto Type:{Fitting::Yard,Fitting::YardCap,Fitting::Park,Fitting::Lane,Fitting::Plaza,
                   Fitting::Footpath,Fitting::Village,Fitting::Garden})
    {
        const auto A=Beam(Type,1),B=Beam(Type,.45f);
        assert(A.Outer>B.Outer && B.Outer>B.Inner && A.Candela==B.Candela && B.Inner>=0);
        assert(A.Candela<Beam(Fitting::Utility).Candela && A.Radius<Beam(Fitting::Utility).Radius);
    }
}
void Read(const char* Path,int East,int South,int Repeats)
{
    std::ifstream In(Path,std::ios::binary|std::ios::ate);
    assert(In.good() && In.tellg()>0 && In.tellg()<512*1024*1024);
    std::vector<std::uint8_t> Bytes(static_cast<std::size_t>(In.tellg()));
    In.seekg(0);
    assert(In.read(reinterpret_cast<char*>(Bytes.data()),Bytes.size()));
    KoopLive::Tile Record;
    assert(Record.Open(Bytes.data(),Bytes.size(),East,South));
    std::vector<std::pair<KoopLive::Surface,KoopGeometry::View>> Sections;
    Record.Each([&](auto Type,const auto& Mesh) { Sections.emplace_back(Type,Mesh); });
    std::vector<Emitter> Heads;
    const auto Start=Clock::now();
    for (int Run=0;Run<Repeats;++Run)
    {
        SiteLamps Sites;
        Heads.clear();
        for (const auto& Entry:Sections) Sites.Read(Entry.first,Entry.second);
        Sites.Finish([&](const Emitter& E) { Heads.push_back(E); });
        Sites.Finish([](const Emitter&) { assert(false); });
    }
    const auto End=Clock::now();
    StreetLights Plan;
    int Hits=0;
    for (int I=0;I<100;++I)
    {
        Plan.Begin(East,South,12000);
        for (const auto& P:Heads)
        {
            const double X=P.North-Heads[0].North,Y=P.East-Heads[0].East;
            Plan.Offer(P,X*X+Y*Y);
        }
        Plan.Present(true,1.f,[&](int,const Emitter&,float,bool,bool){++Hits;},[](int){});
    }
    const auto Stop=Clock::now();
    std::cout<<std::setprecision(14)<<std::chrono::duration<double,std::micro>(End-Start).count()/Repeats<<' '
        <<std::chrono::duration<double,std::micro>(Stop-End).count()/100<<' '<<Hits/100<<' '<<Heads.size()<<'\n';
    for (const auto& H:Heads)
    {
        const auto B=Beam(H.Type,H.Spread);
        std::cout<<H.North<<' '<<H.East<<' '<<H.Up<<' '<<int(H.Type)<<' '<<H.Gain<<' '
            <<H.Spread<<' '<<B.Candela<<' '<<B.Radius<<' '<<B.Inner<<' '<<B.Outer<<'\n';
    }
}
}
int main(int argc,char** argv)
{
    if (argc==1) Selection();
    else
    {
        assert(argc==5);
        Read(argv[1],std::stoi(argv[2]),std::stoi(argv[3]),std::stoi(argv[4]));
    }
}
