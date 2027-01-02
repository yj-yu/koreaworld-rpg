// Read STR1 through the production KXL1 validator with no engine SDK.
#include "../Source/KOOPWorld/Public/KoopLayers.h"
#include "../Source/KOOPWorld/Public/KoopStreetLight.h"
#include <cassert>
#include <fstream>
#include <iostream>
#include <iterator>
#include <vector>

static void CheckLights()
{
    using namespace KoopStreet;
    StreetLights Plan;
    struct Result
    {
        int Slot;
        Emitter Head;
        float Gain;
        bool Shadow,Fresh;
    };
    std::vector<Result> Drawn;
    std::vector<int> Hidden;
    int Allocated=0;
    auto Present=[&](bool Cinematic=true,float Night=1.f)
    {
        Drawn.clear();
        Hidden.clear();
        Plan.Present(Cinematic,Night,[&](int Slot,const Emitter& Head,float Gain,bool Shadow,bool Fresh)
        {
            assert(Slot>=0 && Slot<=Allocated);
            if (Slot==Allocated) ++Allocated;
            Drawn.push_back({Slot,Head,Gain,Shadow,Fresh});
        },[&](int Slot){Hidden.push_back(Slot);});
    };
    const Emitter Road={-90000.125,6800,991,Fitting::Mast,1.f};
    const Emitter Low={-80000,1600,625,Fitting::Utility,1.f};
    const Emitter Tee={-20000,2000,991,Fitting::Campus,.85f};
    const auto Square=[](double V){return V*V;};
    Plan.Begin(183,267,12000);
    Plan.Offer(Low,Square(10320)); // Halfway through the fade.
    Plan.Offer(Road,Square(3880));
    Plan.Offer(Tee,Square(12000));
    Present();
    assert(Drawn.size()==2 && Allocated==2 && Hidden.empty());
    assert(Drawn[0].Shadow && Drawn[0].Fresh && Drawn[0].Head.North==Road.North);
    assert(!Drawn[1].Shadow && std::abs(Drawn[1].Gain-.5f)<1e-6f);
    const int Kept=Drawn[0].Slot,Free=Drawn[1].Slot;

    // Cross a tile, replace one fixture, reorder the sources and unload
    // the old neighbourhood. A shared lamp keeps its component and shadow.
    Plan.Begin(184,268,12000);
    Plan.Offer(Tee,Square(2500));
    Emitter Shifted=Road;
    Shifted.North+=100000;
    Shifted.East-=100000;
    Plan.Offer(Shifted,Square(4250));
    Plan.Offer(Shifted,Square(4250));
    Present(true,.6f);
    assert(Drawn.size()==2 && Allocated==2 && Hidden.empty());
    assert(Drawn[0].Slot==Free && Drawn[0].Fresh && !Drawn[0].Shadow);
    assert(std::abs(Drawn[0].Gain-.85f*.6f)<1e-6f);
    assert(Drawn[1].Slot==Kept && !Drawn[1].Fresh && Drawn[1].Shadow);
    assert(Drawn[1].Head.North==Shifted.North);

    for (const double D:{4501.,4250.,3999.})
    {
        Plan.Begin(184,268,12000);
        Plan.Offer(Shifted,Square(D));
        Present();
        assert(Drawn.size()==1 && Drawn[0].Slot==Kept && Drawn[0].Shadow==(D<4000));
        if (D>4500) assert(Hidden.size()==1 && Hidden[0]==Free);
        else assert(Hidden.empty());
    }
    Plan.Begin(184,268,12000);
    Plan.Offer(Shifted,Square(3000));
    Present(false);
    assert(!Drawn[0].Shadow && !Drawn[0].Fresh);
    Plan.Begin(184,268,12000);
    Plan.Offer(Shifted,Square(3000));
    Present(true,0);
    assert(Drawn.empty() && Hidden.size()==1 && Hidden[0]==Kept);

    // An extended range and a very dense layout must not spawn unbounded
    // components or leave the last row at full strength.
    Plan.Begin(-41,449,32000);
    for (int I=StreetLights::Limit+40;I>0;--I)
        Plan.Offer({0,double(I)*25,240,Fitting::Canopy,.2f},Square(25.*I));
    Present();
    assert(Drawn.size()==StreetLights::Limit && Allocated==StreetLights::Limit);
    assert(Drawn.front().Gain==.2f && Drawn.back().Gain<.001f);
    Plan.Begin(-41,449,0);
    Plan.Offer(Tee,0);
    Present();
    assert(Drawn.empty() && Hidden.size()==StreetLights::Limit);
    Plan.Begin(-41,449,12000);
    Plan.Offer(Low,Square(1800));
    Present();
    assert(Drawn.size()==1 && Drawn.front().Fresh && Drawn.front().Slot==0);
    assert(Beam(Fitting::Mast).Inner>Beam(Fitting::Utility).Inner);
    assert(Beam(Fitting::Canopy).Radius<Beam(Fitting::Utility).Radius);
    assert(Beam(Fitting::Utility).Aperture<Beam(Fitting::Mast).Aperture);
    std::cout<<"Street lights: rebase, reuse, shadow range, dense streets, daylight and revisit passed.\n";
}

int main(int Argc,char** Argv)
{
    using namespace KoopStreet;
    CheckLights();
    assert(Argc>1 && (KoopLayers::Supported(false)&KoopLayers::StreetData));
    unsigned Entries=0,Lights=0,Bad=0;
    for (int J=1;J<Argc;++J)
    {
        std::ifstream Stream(Argv[J],std::ios::binary);
        assert(Stream);
        std::vector<Byte> Source(std::istreambuf_iterator<char>(Stream),{});
        Source.insert(Source.begin(),0); // unaligned input
        auto Open=[&](KoopLayers::Frame& Read)
        {
            return Read.Open(Source.data()+1,Source.size()-1);
        };
        KoopLayers::Frame Sample;
        assert(Open(Sample));
        const auto& Layout=Sample.Fixtures;
        assert(Layout.Count && Layout.Count<=224 && !Layout.At(Layout.Count).Kind);
        const auto Offset=std::size_t(Layout.Bytes-Source.data());
        assert(!Sample.Secondary.Items);
        if (J==2)
        {
            const auto& Labels=Sample.Labels;
            assert(Labels.Count==1 && Labels.At(0).Style==KoopScene::Plate);
            auto Raw=Source;
            std::memcpy(Raw.data()+Offset-8,"AUX1",4);
            KoopLayers::Frame Stale;
            assert(!Stale.Open(Raw.data()+1,Raw.size()-1));
            const auto Start=std::size_t(Labels.Items-Source.data());
            std::memset(Raw.data()+Start+12,0,4);
            std::memcpy(Raw.data()+Offset-8,"STR1",4);
            assert(!Stale.Open(Raw.data()+1,Raw.size()-1));
        }
        for (U32 I=0;I<Layout.Count;++I)
        {
            auto Row=Layout.At(I);
            const auto L=Row.Head(Layout.Kit,-1),R=Row.Head(Layout.Kit,1);
            const bool Canopy=Row.Kind==Shelter;
            assert(std::abs(std::hypot(L.North-R.North,L.East-R.East)-(Canopy?Layout.Kit.Offset*2:0))<.08f);
            assert(std::abs(L.Up-Row.Up-(Canopy?Layout.Kit.Height:Layout.Kit.Led))<.04f);
            assert(L.Strength==(Canopy?Layout.Kit.Strength:Row.Gain) && L.Strength==R.Strength);
            if (J==1 && I==0)
            {
                assert(Canopy && L.North==-300 && L.East==1600 && L.Up==590 && R.North==100);
            }
            ++Entries;
            Lights+=Canopy?2:1;
        }
        KoopLayers::Frame Broken;
        assert(!Broken.Open(Source.data()+1,Source.size()-2));
        for (unsigned Id=0;Id<11;++Id)
        {
            auto* At=Source.data()+Offset+Id*4;
            U32 Old;
            std::memcpy(&Old,At,4);
            std::memset(At,255,4);
            assert(!Open(Broken) && !Broken.Fixtures.Bytes);
            std::memcpy(At,&Old,4);
            ++Bad;
        }
        // An unknown block is skippable. A duplicate supported tag is not.
        if (J==1)
        {
            assert(Source.size()>17);
            U32 Count=2;
            const std::vector<Byte> Block(Source.begin()+Offset-8,Source.end());
            Source.insert(Source.end(),Block.begin(),Block.end());
            std::memcpy(Source.data()+9,&Count,4);
            assert(!Open(Broken));
            std::memcpy(Source.data()+Offset-8,"AUX1",4);
            assert(Open(Broken) && Broken.Fixtures.Count==Layout.Count);
        }
    }
    std::cout<<"STR1: "<<Entries<<" fixtures, "<<Lights<<" light anchors, "<<Bad<<" damaged fields rejected.\n";
}
